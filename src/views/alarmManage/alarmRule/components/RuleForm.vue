<template>
  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="800px"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      :disabled="isViewMode"
      label-width="100px"
      class="rule-form"
    >
      <el-row :gutter="20">
        <el-col :span="24">
          <el-form-item label="规则名称" prop="ruleName">
            <el-input
              v-model="formData.ruleName"
              placeholder="请输入规则名称"
              maxlength="128"
              show-word-limit
              @blur="generateRuleCode"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="规则类型" prop="ruleType">
            <el-select
              v-model="formData.ruleType"
              placeholder="请选择规则类型"
              style="width: 100%"
              @change="handleRuleTypeChange"
            >
              <el-option label="阈值告警" value="THRESHOLD">
                <div class="option-with-desc">
                  <span>阈值告警</span>
                  <span class="option-desc">数据值超过预设阈值时触发</span>
                </div>
              </el-option>
              <el-option label="变化率告警" value="RATE">
                <div class="option-with-desc">
                  <span>变化率告警</span>
                  <span class="option-desc">数据变化率超过预设范围时触发</span>
                </div>
              </el-option>
              <el-option label="异常模式" value="PATTERN">
                <div class="option-with-desc">
                  <span>异常模式（预警算法）</span>
                  <span class="option-desc">使用智能算法检测数据异常模式</span>
                </div>
              </el-option>
              <el-option label="组合条件" value="COMBINATION">
                <div class="option-with-desc">
                  <span>组合条件</span>
                  <span class="option-desc">多个条件组合满足时触发</span>
                </div>
              </el-option>
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="告警级别" prop="alarmLevel">
            <el-select
              v-model="formData.alarmLevel"
              placeholder="请选择告警级别"
              style="width: 100%"
            >
              <el-option label="紧急" value="EMERGENCY">
                <el-tag type="danger" size="small">紧急</el-tag>
              </el-option>
              <el-option label="严重" value="CRITICAL">
                <el-tag type="warning" size="small">严重</el-tag>
              </el-option>
              <el-option label="警告" value="WARNING">
                <el-tag type="primary" size="small">警告</el-tag>
              </el-option>
              <el-option label="信息" value="INFO">
                <el-tag type="info" size="small">信息</el-tag>
              </el-option>
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="24">
          <el-form-item label="告警归类" prop="alarmTypeId">
            <el-cascader
              v-model="alarmTypeIds"
              :options="alarmTypeTree"
              :props="{ value: 'id', label: 'name', children: 'children', checkStrictly: true }"
              placeholder="请选择告警归类（可选，用于统计分析）"
              clearable
              style="width: 100%"
              @change="handleAlarmTypeChange"
            />
            <div class="form-tip" style="margin-top: 4px;">
              <el-icon><InfoFilled /></el-icon>
              告警归类用于对告警进行分类统计和查询筛选，可不选择。
            </div>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="设备类型" prop="deviceType">
            <el-input
              v-model="formData.deviceType"
              placeholder="请输入适用的设备类型（可选）"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="优先级" prop="priority">
            <el-select
              v-model="formData.priority"
              placeholder="请选择优先级"
              style="width: 100%"
            >
              <el-option label="紧急" :value="100">
                <el-tag type="danger" size="small">紧急</el-tag>
                <span style="margin-left: 8px; color: #909399;">最高优先处理</span>
              </el-option>
              <el-option label="高" :value="75">
                <el-tag type="warning" size="small">高</el-tag>
                <span style="margin-left: 8px; color: #909399;">优先处理</span>
              </el-option>
              <el-option label="中" :value="50">
                <el-tag type="primary" size="small">中</el-tag>
                <span style="margin-left: 8px; color: #909399;">正常处理</span>
              </el-option>
              <el-option label="低" :value="25">
                <el-tag type="info" size="small">低</el-tag>
                <span style="margin-left: 8px; color: #909399;">延后处理</span>
              </el-option>
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <!-- 条件表达式编辑器 -->
      <el-form-item label="条件表达式" prop="conditionExpression" class="condition-editor-item">
        <div class="condition-editor-wrapper">
          <ConditionExpressionEditor
            v-model="formData.conditionExpression"
            :rule-type="formData.ruleType"
            :disabled="isViewMode"
          />
        </div>
      </el-form-item>

      <!-- 告警内容配置 - 用户友好的方式 -->
      <el-form-item label="告警内容" class="alarm-content-item">
        <!-- 告警内容预览卡片 -->
        <div class="alarm-content-preview-card">
          <div class="preview-header">
            <el-icon><View /></el-icon>
            <span>告警内容预览</span>
          </div>
          <div class="preview-body">
            <div class="preview-line">
              <span class="preview-label-inline">设备：</span>
              <el-tag size="small" type="info">设备名称</el-tag>
            </div>
            <div class="preview-line">
              <span class="preview-label-inline">位置：</span>
              <el-tag size="small" type="info">设备位置</el-tag>
            </div>
            <div class="preview-line" v-if="formData.ruleType === 'THRESHOLD'">
              <span class="preview-label-inline">触发条件：</span>
              <span class="preview-text">{{ thresholdPreviewText }}</span>
            </div>
            <div class="preview-line" v-else-if="formData.ruleType === 'RATE'">
              <span class="preview-label-inline">触发条件：</span>
              <span class="preview-text">{{ ratePreviewText }}</span>
            </div>
            <div class="preview-line" v-else-if="formData.ruleType === 'PATTERN'">
              <span class="preview-label-inline">触发条件：</span>
              <span class="preview-text">{{ patternPreviewText }}</span>
            </div>
            <div class="preview-line" v-else>
              <span class="preview-label-inline">触发条件：</span>
              <span class="preview-text">满足组合条件</span>
            </div>
            <div class="preview-line" v-if="customMessage">
              <span class="preview-label-inline">补充说明：</span>
              <span class="preview-text custom-message">{{ customMessage }}</span>
            </div>
          </div>
        </div>
        
        <!-- 用户补充说明输入 -->
        <div class="custom-message-section">
          <div class="section-label">
            <span>补充说明</span>
            <span class="optional-tag">（可选）</span>
          </div>
          <el-input
            v-model="customMessage"
            placeholder="例如：请立即检查设备、需要现场确认、联系维护人员等"
            maxlength="100"
            show-word-limit
            :disabled="isViewMode"
          />
          <div class="form-tip">
            <el-icon><InfoFilled /></el-icon>
            系统会自动生成包含设备名称、位置、触发值等信息的告警内容。您只需添加额外的处理建议或说明。
          </div>
        </div>
      </el-form-item>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="启用状态" prop="enabled">
            <el-switch
              v-model="formData.enabled"
              active-text="启用"
              inactive-text="禁用"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-form-item label="规则描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="2"
          placeholder="请输入规则描述"
          maxlength="500"
          show-word-limit
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button v-if="!isViewMode" type="primary" :loading="submitLoading" @click="handleSubmit">
          确定
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { View, InfoFilled } from '@element-plus/icons-vue'
import * as AlarmApi from '@/api/alarm'
import type { AlarmRuleRespVO, AlarmRuleCreateReqVO } from '@/api/alarm/types'
import ConditionExpressionEditor from './ConditionExpressionEditor.vue'

defineOptions({ name: 'RuleForm' })

const emit = defineEmits(['success'])

// ======================= 状态定义 =======================

const dialogVisible = ref(false)
const submitLoading = ref(false)
const mode = ref<'create' | 'edit' | 'view'>('create')
const alarmTypeTree = ref<any[]>([])
const alarmTypeIds = ref<number[]>([])
const customMessage = ref('') // 用户补充说明

// 表单数据
const formData = reactive<AlarmRuleCreateReqVO & { id?: number }>({
  ruleName: '',
  ruleCode: '',
  ruleType: 'THRESHOLD',
  alarmTypeId: 0,
  alarmCategoryId: 0,
  alarmModelId: 0,
  alarmLevel: 'WARNING',
  deviceType: '',
  conditionExpression: '',
  alarmContentTemplate: '',
  enabled: true,
  priority: 0,
  description: ''
})

// 表单验证规则
const formRules = {
  ruleName: [
    { required: true, message: '请输入规则名称', trigger: 'blur' },
    { max: 128, message: '规则名称长度不能超过128个字符', trigger: 'blur' }
  ],
  ruleType: [
    { required: true, message: '请选择规则类型', trigger: 'change' }
  ],
  // alarmTypeId 改为可选，用于统计分析
  alarmLevel: [
    { required: true, message: '请选择告警级别', trigger: 'change' }
  ],
  conditionExpression: [
    { required: true, message: '请配置条件表达式', trigger: 'blur' }
  ]
}

// 组件引用
const formRef = ref()

// ======================= 计算属性 =======================

const dialogTitle = computed(() => {
  const titleMap = {
    create: '新增告警规则',
    edit: '编辑告警规则',
    view: '查看告警规则'
  }
  return titleMap[mode.value]
})

const isViewMode = computed(() => mode.value === 'view')
const isEditMode = computed(() => mode.value === 'edit')

// 解析条件表达式获取预览文本
const parsedCondition = computed(() => {
  try {
    if (!formData.conditionExpression) return null
    return JSON.parse(formData.conditionExpression)
  } catch {
    return null
  }
})

// 阈值告警预览文本
const thresholdPreviewText = computed(() => {
  const condition = parsedCondition.value
  if (!condition) return '当前值超过阈值'
  
  const field = condition.field || '监测值'
  const operator = condition.operator || '>'
  const value = condition.value ?? '阈值'
  
  const operatorMap: Record<string, string> = {
    '>': '大于',
    '>=': '大于等于',
    '<': '小于',
    '<=': '小于等于',
    '==': '等于',
    '!=': '不等于'
  }
  
  return `${field} ${operatorMap[operator] || operator} ${value}`
})

// 变化率告警预览文本
const ratePreviewText = computed(() => {
  const condition = parsedCondition.value
  if (!condition) return '数据变化率异常'
  
  const field = condition.field || '监测值'
  const threshold = condition.rateThreshold ?? condition.value ?? '阈值'
  const window = condition.timeWindow || 60
  
  return `${field} 在 ${window} 秒内变化率超过 ${threshold}%`
})

// 异常模式预览文本
const patternPreviewText = computed(() => {
  const condition = parsedCondition.value
  if (!condition) return '检测到异常模式'
  
  const patternType = condition.patternType || 'CONSECUTIVE_SAME'
  const patternMap: Record<string, string> = {
    'CONSECUTIVE_SAME': '连续相同值（传感器故障）',
    'SUDDEN_CHANGE': '数据突变',
    'TREND': '持续上升/下降趋势',
    'PERIODIC_FLUCTUATION': '周期性波动异常'
  }
  
  return patternMap[patternType] || '检测到异常模式'
})

// ======================= 监听器 =======================

// 监听 customMessage 变化，自动生成模板
watch(customMessage, (newVal) => {
  generateAlarmContentTemplate()
})

// 监听规则类型变化，重新生成模板
watch(() => formData.ruleType, () => {
  generateAlarmContentTemplate()
})

// 监听条件表达式变化，重新生成模板
watch(() => formData.conditionExpression, () => {
  generateAlarmContentTemplate()
})

// ======================= 方法定义 =======================

/** 生成告警内容模板 */
const generateAlarmContentTemplate = () => {
  // 基础模板（系统自动生成部分）
  let template = '【${alarmLevel}】${deviceName}（${locationName}）'
  
  // 根据规则类型添加触发条件描述
  switch (formData.ruleType) {
    case 'THRESHOLD':
      template += '：${fieldName}当前值 ${triggerValue}，${operator} 阈值 ${thresholdValue}'
      break
    case 'RATE':
      template += '：${fieldName}变化率异常，当前变化率 ${rateValue}%'
      break
    case 'PATTERN':
      template += '：检测到${patternDescription}'
      break
    case 'COMBINATION':
      template += '：满足组合告警条件'
      break
    default:
      template += '：触发告警条件'
  }
  
  // 添加用户补充说明
  if (customMessage.value && customMessage.value.trim()) {
    template += `。${customMessage.value.trim()}`
  }
  
  formData.alarmContentTemplate = template
}

/** 从模板中提取用户补充说明 */
const extractCustomMessage = (template: string): string => {
  if (!template) return ''
  
  // 查找最后一个句号后的内容作为用户补充说明
  // 模板格式：【级别】设备（位置）：条件描述。用户补充说明
  const lastDotIndex = template.lastIndexOf('。')
  if (lastDotIndex > 0 && lastDotIndex < template.length - 1) {
    // 检查句号前的内容是否是系统生成的部分
    const beforeDot = template.substring(0, lastDotIndex)
    if (beforeDot.includes('${') || beforeDot.includes('当前值') || 
        beforeDot.includes('变化率') || beforeDot.includes('检测到') ||
        beforeDot.includes('组合告警')) {
      return template.substring(lastDotIndex + 1).trim()
    }
  }
  return ''
}

/** 打开对话框 */
const open = async (openMode: 'create' | 'edit' | 'view', row?: AlarmRuleRespVO) => {
  mode.value = openMode
  dialogVisible.value = true
  
  // 加载告警类型树
  await loadAlarmTypeTree()
  
  if (row && (openMode === 'edit' || openMode === 'view')) {
    // 编辑或查看模式，填充数据
    Object.assign(formData, {
      id: row.id,
      ruleName: row.ruleName,
      ruleCode: row.ruleCode,
      ruleType: row.ruleType,
      alarmTypeId: row.alarmTypeId,
      alarmCategoryId: row.alarmCategoryId,
      alarmModelId: row.alarmModelId,
      alarmLevel: row.alarmLevel,
      deviceType: row.deviceType || '',
      conditionExpression: row.conditionExpression,
      alarmContentTemplate: row.alarmContentTemplate || '',
      enabled: row.enabled,
      priority: row.priority || 0,
      description: row.description || ''
    })
    // 设置告警类型级联选择器的值（支持部分层级）
    const typeIds: number[] = []
    if (row.alarmCategoryId) typeIds.push(row.alarmCategoryId)
    if (row.alarmModelId) typeIds.push(row.alarmModelId)
    if (row.alarmTypeId) typeIds.push(row.alarmTypeId)
    alarmTypeIds.value = typeIds
    // 提取用户补充说明
    customMessage.value = extractCustomMessage(row.alarmContentTemplate || '')
  } else {
    // 新增模式，重置表单
    resetForm()
  }
}

/** 加载告警类型树 */
const loadAlarmTypeTree = async () => {
  try {
    const res = await AlarmApi.getAlarmTypeTree()
    alarmTypeTree.value = res || []
  } catch (error) {
    console.error('加载告警类型树失败:', error)
  }
}

/** 重置表单 */
const resetForm = () => {
  formData.id = undefined
  formData.ruleName = ''
  formData.ruleCode = ''
  formData.ruleType = 'THRESHOLD'
  formData.alarmTypeId = 0
  formData.alarmCategoryId = 0
  formData.alarmModelId = 0
  formData.alarmLevel = 'WARNING'
  formData.deviceType = ''
  formData.conditionExpression = ''
  formData.alarmContentTemplate = ''
  formData.enabled = true
  formData.priority = 0
  formData.description = ''
  alarmTypeIds.value = []
  customMessage.value = ''
  formRef.value?.resetFields()
}

/** 处理规则类型变化 */
const handleRuleTypeChange = () => {
  // 切换规则类型时，清空条件表达式
  formData.conditionExpression = ''
}

/** 自动生成规则编码 */
const generateRuleCode = () => {
  // 仅在新增模式且规则编码为空时自动生成
  if (mode.value === 'create' && !formData.ruleCode && formData.ruleName) {
    // 将规则名称转换为拼音首字母或使用时间戳
    const timestamp = Date.now().toString(36).toUpperCase()
    const prefix = formData.ruleType || 'RULE'
    formData.ruleCode = `${prefix}_${timestamp}`
  }
}

/** 处理告警类型变化 - 支持选择任意层级 */
const handleAlarmTypeChange = (value: number[]) => {
  if (value && value.length > 0) {
    // 支持选择任意层级：分类、模型、或具体类型
    formData.alarmCategoryId = value[0] || 0
    formData.alarmModelId = value.length >= 2 ? value[1] : 0
    formData.alarmTypeId = value.length >= 3 ? value[2] : 0
  } else {
    // 清空选择
    formData.alarmCategoryId = 0
    formData.alarmModelId = 0
    formData.alarmTypeId = 0
  }
}

/** 关闭对话框 */
const handleClose = () => {
  dialogVisible.value = false
  resetForm()
}

/** 提交表单 */
const handleSubmit = async () => {
  try {
    // 表单验证
    await formRef.value?.validate()
    
    // 确保模板已生成
    generateAlarmContentTemplate()
    
    submitLoading.value = true
    
    if (mode.value === 'create') {
      await AlarmApi.createAlarmRule(formData)
      ElMessage.success('创建成功')
    } else if (mode.value === 'edit') {
      await AlarmApi.updateAlarmRule(formData)
      ElMessage.success('更新成功')
    }
    
    emit('success')
    handleClose()
  } catch (error: any) {
    if (error !== false) {
      console.error('提交失败:', error)
    }
  } finally {
    submitLoading.value = false
  }
}

// 暴露方法
defineExpose({ open })
</script>

<style lang="scss" scoped>
.rule-form {
  max-height: 60vh;
  overflow-y: auto;
  padding-right: 10px;
}

.option-with-desc {
  display: flex;
  flex-direction: column;
  
  .option-desc {
    font-size: 12px;
    color: #909399;
  }
}

.condition-editor-item {
  :deep(.el-form-item__content) {
    display: block;
  }
}

.condition-editor-wrapper {
  width: 100%;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 12px;
  background-color: #fafafa;
}

// 告警内容预览卡片样式
.alarm-content-preview-card {
  width: 100%;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background: linear-gradient(135deg, #f5f7fa 0%, #ffffff 100%);
  margin-bottom: 16px;
  overflow: hidden;
  
  .preview-header {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 10px 14px;
    background-color: #f0f2f5;
    border-bottom: 1px solid #e4e7ed;
    font-size: 13px;
    font-weight: 500;
    color: #606266;
    
    .el-icon {
      color: #409eff;
    }
  }
  
  .preview-body {
    padding: 14px;
    
    .preview-line {
      display: flex;
      align-items: center;
      margin-bottom: 8px;
      font-size: 13px;
      
      &:last-child {
        margin-bottom: 0;
      }
      
      .preview-label-inline {
        color: #909399;
        min-width: 70px;
        flex-shrink: 0;
      }
      
      .preview-text {
        color: #303133;
        
        &.custom-message {
          color: #e6a23c;
          font-weight: 500;
        }
      }
      
      .el-tag {
        font-size: 12px;
      }
    }
  }
}

// 用户补充说明区域
.custom-message-section {
  .section-label {
    display: flex;
    align-items: center;
    margin-bottom: 8px;
    font-size: 13px;
    color: #606266;
    
    .optional-tag {
      color: #909399;
      font-size: 12px;
      margin-left: 4px;
    }
  }
}

.form-tip {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 12px;
  color: #909399;
  margin-top: 8px;
  line-height: 1.5;
  
  .el-icon {
    margin-top: 2px;
    flex-shrink: 0;
    color: #409eff;
  }
  
  code {
    background-color: #f5f7fa;
    padding: 2px 6px;
    border-radius: 3px;
    font-family: monospace;
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
