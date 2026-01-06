<template>
  <el-dialog
    v-model="dialogVisible"
    title="规则测试"
    width="700px"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <div class="rule-test-dialog">
      <!-- 规则信息 -->
      <div class="rule-info">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="规则名称">{{ ruleData?.ruleName }}</el-descriptions-item>
          <el-descriptions-item label="规则编码">{{ ruleData?.ruleCode }}</el-descriptions-item>
          <el-descriptions-item label="规则类型">
            <el-tag :type="getRuleTypeTagType(ruleData?.ruleType)">
              {{ getRuleTypeLabel(ruleData?.ruleType) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="告警级别">
            <AlarmLevelTag :level="ruleData?.alarmLevel" />
          </el-descriptions-item>
        </el-descriptions>
      </div>

      <!-- 条件表达式 -->
      <div class="condition-section">
        <div class="section-title">触发条件</div>
        <div class="condition-display">
          <div class="condition-readable">{{ readableCondition }}</div>
        </div>
      </div>

      <!-- 测试数据输入 -->
      <div class="test-data-section">
        <div class="section-title">
          测试数据
          <el-tooltip content="输入 JSON 格式的测试数据，用于验证规则是否能正确匹配" placement="top">
            <el-icon class="help-icon"><QuestionFilled /></el-icon>
          </el-tooltip>
        </div>
        <el-input
          v-model="testData"
          type="textarea"
          :rows="5"
          placeholder="请输入 JSON 格式的测试数据，例如：&#10;{&#10;  &quot;waterLevel&quot;: 55,&#10;  &quot;temperature&quot;: 38&#10;}"
        />
        <div class="test-data-tips">
          <span>提示：根据条件表达式中的字段名输入对应的测试值</span>
          <el-button link type="primary" size="small" @click="generateSampleData">
            生成示例数据
          </el-button>
        </div>
      </div>

      <!-- 测试结果 -->
      <div v-if="testResult" class="test-result-section">
        <div class="section-title">测试结果</div>
        <el-alert
          :title="testResult.matched ? '规则匹配成功' : '规则未匹配'"
          :type="testResult.matched ? 'success' : 'info'"
          :closable="false"
          show-icon
        >
          <template #default>
            <div class="result-content">
              <div v-if="testResult.matchResult" class="result-item">
                <span class="result-label">匹配说明：</span>
                <span>{{ testResult.matchResult }}</span>
              </div>
              <div v-if="testResult.generatedAlarmContent" class="result-item">
                <span class="result-label">生成的告警内容：</span>
                <span>{{ testResult.generatedAlarmContent }}</span>
              </div>
              <div v-if="testResult.alarmLevel" class="result-item">
                <span class="result-label">告警级别：</span>
                <AlarmLevelTag :level="testResult.alarmLevel" />
              </div>
              <div v-if="testResult.executionTimeMs" class="result-item">
                <span class="result-label">执行耗时：</span>
                <span>{{ testResult.executionTimeMs }} ms</span>
              </div>
              <div v-if="testResult.errorMessage" class="result-item error">
                <span class="result-label">错误信息：</span>
                <span>{{ testResult.errorMessage }}</span>
              </div>
            </div>
          </template>
        </el-alert>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">关闭</el-button>
        <el-button type="primary" :loading="testing" @click="handleTest">
          <el-icon><CaretRight /></el-icon>
          执行测试
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { QuestionFilled, CaretRight } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import * as AlarmApi from '@/api/alarm'
import type { AlarmRuleRespVO, AlarmRuleTestRespVO } from '@/api/alarm/types'
import AlarmLevelTag from '../../components/AlarmLevelTag.vue'

defineOptions({ name: 'RuleTestDialog' })

// ======================= 状态定义 =======================

const dialogVisible = ref(false)
const testing = ref(false)
const ruleData = ref<AlarmRuleRespVO | null>(null)
const testData = ref('')
const testResult = ref<AlarmRuleTestRespVO | null>(null)

// ======================= 计算属性 =======================

/** 将条件表达式转换为人类可读的描述 */
const readableCondition = computed(() => {
  if (!ruleData.value?.conditionExpression) return '未配置条件'
  
  try {
    const condition = JSON.parse(ruleData.value.conditionExpression)
    const ruleType = condition.type || ruleData.value.ruleType
    
    switch (ruleType) {
      case 'THRESHOLD':
        return formatThresholdCondition(condition)
      case 'RATE':
        return formatRateCondition(condition)
      case 'PATTERN':
        return formatPatternCondition(condition)
      case 'COMBINATION':
        return formatCombinationCondition(condition)
      default:
        return '未知条件类型'
    }
  } catch {
    return '条件格式错误'
  }
})

/** 格式化阈值条件 */
const formatThresholdCondition = (condition: any) => {
  const field = getFieldLabel(condition.field)
  const operator = getOperatorLabel(condition.operator)
  const value = condition.value
  const unit = condition.unit || ''
  const description = condition.description ? `（${condition.description}）` : ''
  
  return `当 ${field} ${operator} ${value}${unit} 时触发告警${description}`
}

/** 格式化变化率条件 */
const formatRateCondition = (condition: any) => {
  const field = getFieldLabel(condition.field)
  const timeWindow = formatTimeWindow(condition.timeWindow)
  const rateThreshold = condition.rateThreshold
  const direction = getDirectionLabel(condition.direction)
  const unit = condition.unit || ''
  
  return `当 ${field} 在 ${timeWindow} 内${direction}变化超过 ${rateThreshold}${unit} 时触发告警`
}

/** 格式化模式条件 */
const formatPatternCondition = (condition: any) => {
  const field = getFieldLabel(condition.field)
  const patternType = getPatternTypeLabel(condition.patternType)
  const count = condition.count
  const timeWindow = formatTimeWindow(condition.timeWindow)
  const description = condition.description ? `（${condition.description}）` : ''
  
  return `当 ${field} 在 ${timeWindow} 内出现 ${patternType}（${count}次）时触发告警${description}`
}

/** 格式化组合条件 */
const formatCombinationCondition = (condition: any) => {
  const logic = condition.logic === 'AND' ? '同时满足' : '满足任一'
  const conditions = condition.conditions || []
  
  if (conditions.length === 0) return '未配置组合条件'
  
  const conditionTexts = conditions.map((c: any) => {
    const field = getFieldLabel(c.field)
    const operator = getOperatorLabel(c.operator)
    const value = c.value
    return `${field} ${operator} ${value}`
  })
  
  return `${logic}以下条件时触发告警：\n• ${conditionTexts.join('\n• ')}`
}

/** 获取字段显示名称 */
const getFieldLabel = (fieldCode: string) => {
  const fieldMap: Record<string, string> = {
    waterLevel: '水位',
    temperature: '温度',
    humidity: '湿度',
    pressure: '压力',
    flowRate: '流量',
    voltage: '电压',
    current: '电流',
    pm25: 'PM2.5',
    coLevel: 'CO浓度',
    smokeLevel: '烟雾浓度',
    visibility: '能见度'
  }
  return fieldMap[fieldCode] || fieldCode
}

/** 获取运算符显示名称 */
const getOperatorLabel = (operator: string) => {
  const operatorMap: Record<string, string> = {
    '>': '大于',
    '>=': '大于等于',
    '<': '小于',
    '<=': '小于等于',
    '==': '等于',
    '!=': '不等于'
  }
  return operatorMap[operator] || operator
}

/** 获取变化方向显示名称 */
const getDirectionLabel = (direction: string) => {
  const directionMap: Record<string, string> = {
    UP: '上升',
    DOWN: '下降',
    ANY: ''
  }
  return directionMap[direction] || ''
}

/** 获取模式类型显示名称 */
const getPatternTypeLabel = (patternType: string) => {
  const patternMap: Record<string, string> = {
    CONSECUTIVE_SAME: '连续相同值',
    PERIODIC_FLUCTUATION: '周期性波动',
    SUDDEN_CHANGE: '突变',
    TREND: '趋势变化'
  }
  return patternMap[patternType] || patternType
}

/** 格式化时间窗口 */
const formatTimeWindow = (seconds: number) => {
  if (seconds >= 3600) {
    return `${seconds / 3600}小时`
  } else if (seconds >= 60) {
    return `${seconds / 60}分钟`
  } else {
    return `${seconds}秒`
  }
}

// ======================= 方法定义 =======================

/** 打开对话框 */
const open = (rule: AlarmRuleRespVO) => {
  ruleData.value = rule
  testData.value = ''
  testResult.value = null
  dialogVisible.value = true
  
  // 自动生成示例数据
  generateSampleData()
}

/** 关闭对话框 */
const handleClose = () => {
  dialogVisible.value = false
  ruleData.value = null
  testData.value = ''
  testResult.value = null
}

/** 执行测试 */
const handleTest = async () => {
  if (!ruleData.value) return
  
  // 验证测试数据
  if (!testData.value.trim()) {
    ElMessage.warning('请输入测试数据')
    return
  }
  
  try {
    JSON.parse(testData.value)
  } catch {
    ElMessage.error('测试数据格式不正确，请输入有效的 JSON')
    return
  }
  
  testing.value = true
  testResult.value = null
  
  try {
    const result = await AlarmApi.testAlarmRule({
      ruleId: ruleData.value.id,
      ruleType: ruleData.value.ruleType,
      conditionExpression: ruleData.value.conditionExpression,
      testData: testData.value
    })
    testResult.value = result
  } catch (error: any) {
    console.error('测试失败:', error)
    testResult.value = {
      matched: false,
      errorMessage: error.message || '测试执行失败'
    }
  } finally {
    testing.value = false
  }
}

/** 生成示例数据 */
const generateSampleData = () => {
  if (!ruleData.value?.conditionExpression) return
  
  try {
    const condition = JSON.parse(ruleData.value.conditionExpression)
    const sampleData: Record<string, any> = {}
    
    switch (condition.type || ruleData.value.ruleType) {
      case 'THRESHOLD':
        if (condition.field) {
          // 生成一个超过阈值的测试值
          const threshold = condition.value || 0
          sampleData[condition.field] = threshold + 5
        }
        break
      case 'RATE':
        if (condition.field) {
          sampleData[condition.field] = 100
          sampleData[`${condition.field}_previous`] = 50
        }
        break
      case 'PATTERN':
        if (condition.field) {
          sampleData[condition.field] = 'ABNORMAL'
        }
        break
      case 'COMBINATION':
        if (condition.conditions && Array.isArray(condition.conditions)) {
          condition.conditions.forEach((c: any) => {
            if (c.field) {
              const threshold = c.value || 0
              sampleData[c.field] = threshold + 5
            }
          })
        }
        break
    }
    
    testData.value = JSON.stringify(sampleData, null, 2)
  } catch (error) {
    console.error('生成示例数据失败:', error)
    testData.value = '{\n  "field": "value"\n}'
  }
}

/** 获取规则类型标签类型 */
const getRuleTypeTagType = (ruleType?: string) => {
  const typeMap: Record<string, string> = {
    THRESHOLD: 'primary',
    RATE: 'success',
    PATTERN: 'warning',
    COMBINATION: 'danger'
  }
  return typeMap[ruleType || ''] || 'info'
}

/** 获取规则类型标签文本 */
const getRuleTypeLabel = (ruleType?: string) => {
  const labelMap: Record<string, string> = {
    THRESHOLD: '阈值告警',
    RATE: '变化率告警',
    PATTERN: '异常模式',
    COMBINATION: '组合条件'
  }
  return labelMap[ruleType || ''] || ruleType
}

// 暴露方法
defineExpose({ open })
</script>

<style lang="scss" scoped>
.rule-test-dialog {
  .rule-info {
    margin-bottom: 20px;
  }
  
  .section-title {
    font-size: 14px;
    font-weight: 500;
    color: #303133;
    margin-bottom: 12px;
    display: flex;
    align-items: center;
    gap: 4px;
    
    .help-icon {
      color: #909399;
      cursor: help;
    }
  }
  
  .condition-section {
    margin-bottom: 20px;
    
    .condition-display {
      background-color: #f5f7fa;
      border-radius: 4px;
      padding: 12px;
      
      .condition-readable {
        font-size: 14px;
        color: #303133;
        line-height: 1.8;
        white-space: pre-wrap;
      }
    }
  }
  
  .test-data-section {
    margin-bottom: 20px;
    
    :deep(.el-textarea__inner) {
      font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
      font-size: 12px;
    }
    
    .test-data-tips {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 8px;
      font-size: 12px;
      color: #909399;
    }
  }
  
  .test-result-section {
    .result-content {
      margin-top: 8px;
      
      .result-item {
        margin-bottom: 8px;
        font-size: 13px;
        
        &:last-child {
          margin-bottom: 0;
        }
        
        .result-label {
          color: #606266;
          font-weight: 500;
          margin-right: 8px;
        }
        
        &.error {
          color: #f56c6c;
        }
      }
    }
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
