<template>
  <el-dialog
    v-model="dialogVisible"
    title="联动规则测试"
    width="700px"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <div class="linkage-test-dialog">
      <!-- 规则信息 -->
      <el-descriptions :column="2" border class="rule-info">
        <el-descriptions-item label="规则名称">{{ ruleData?.ruleName }}</el-descriptions-item>
        <el-descriptions-item label="规则编码">{{ ruleData?.ruleCode }}</el-descriptions-item>
        <el-descriptions-item label="执行模式">
          <el-tag :type="ruleData?.executionMode === 'PARALLEL' ? 'success' : 'primary'" size="small">
            {{ ruleData?.executionMode === 'PARALLEL' ? '并行执行' : '串行执行' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="联动动作数">
          {{ parseActions(ruleData?.actions).length }} 个
        </el-descriptions-item>
      </el-descriptions>

      <!-- 测试选项 -->
      <div class="test-options">
        <el-form :model="testOptions" label-width="100px">
          <el-form-item label="模拟执行">
            <el-switch
              v-model="testOptions.dryRun"
              active-text="是"
              inactive-text="否"
            />
            <span class="option-tip">模拟执行不会实际控制设备</span>
          </el-form-item>
        </el-form>
      </div>

      <!-- 测试结果 -->
      <div v-if="testResult" class="test-result">
        <el-divider content-position="left">测试结果</el-divider>
        
        <!-- 总体结果 -->
        <el-alert
          :title="testResult.success ? '测试成功' : '测试失败'"
          :type="testResult.success ? 'success' : 'error'"
          :description="testResult.message || testResult.resultMessage"
          show-icon
          :closable="false"
          class="result-alert"
        />

        <!-- 执行耗时 -->
        <div class="execution-time">
          <el-icon><Timer /></el-icon>
          总执行耗时：{{ testResult.executionTimeMs || testResult.totalExecutionTimeMs || 0 }} ms
        </div>

        <!-- 动作执行结果列表 -->
        <div v-if="testResult.actionResults && testResult.actionResults.length > 0" class="action-results">
          <div class="results-title">动作执行详情</div>
          <el-table :data="testResult.actionResults" border stripe size="small">
            <el-table-column label="动作类型" width="120" align="center">
              <template #default="{ row }">
                <el-tag :type="getActionTagType(row.actionType)" size="small">
                  {{ getActionTypeLabel(row.actionType) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="目标设备" prop="targetDeviceName" min-width="120" show-overflow-tooltip>
              <template #default="{ row }">
                {{ row.targetDeviceName || '-' }}
              </template>
            </el-table-column>
            <el-table-column label="执行状态" width="100" align="center">
              <template #default="{ row }">
                <el-tag :type="row.success ? 'success' : 'danger'" size="small">
                  {{ row.success ? '成功' : '失败' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="执行结果" min-width="150" show-overflow-tooltip>
              <template #default="{ row }">
                <span v-if="row.success" class="text-success">{{ row.message || row.result || '执行成功' }}</span>
                <span v-else class="text-danger">{{ row.errorMessage || row.message || '执行失败' }}</span>
              </template>
            </el-table-column>
            <el-table-column label="耗时" width="80" align="center">
              <template #default="{ row }">
                {{ row.executionTimeMs || 0 }} ms
              </template>
            </el-table-column>
          </el-table>
        </div>

        <!-- 错误信息 -->
        <div v-if="testResult.errorMessage" class="error-message">
          <el-alert
            title="错误信息"
            type="error"
            :description="testResult.errorMessage"
            show-icon
            :closable="false"
          />
        </div>
      </div>

      <!-- 联动动作预览 -->
      <div v-if="!testResult" class="actions-preview">
        <el-divider content-position="left">联动动作预览</el-divider>
        <div class="action-list">
          <div
            v-for="(action, index) in parseActions(ruleData?.actions)"
            :key="index"
            class="action-item"
          >
            <div class="action-order">{{ index + 1 }}</div>
            <div class="action-content">
              <el-tag :type="getActionTagType(action.actionType)" size="small">
                {{ getActionTypeLabel(action.actionType) }}
              </el-tag>
              <span class="action-name">{{ action.actionName || getActionTypeLabel(action.actionType) }}</span>
              <span v-if="action.targetDeviceName" class="action-target">
                → {{ action.targetDeviceName }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">关闭</el-button>
        <el-button
          type="primary"
          :loading="testing"
          @click="handleTest"
        >
          {{ testResult ? '重新测试' : '开始测试' }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { Timer } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import * as AlarmApi from '@/api/alarm'
import type { LinkageRuleRespVO, LinkageRuleTestRespVO, LinkageActionConfig } from '@/api/alarm/types'

defineOptions({ name: 'LinkageTestDialog' })

// ======================= 状态定义 =======================

const dialogVisible = ref(false)
const testing = ref(false)
const ruleData = ref<LinkageRuleRespVO | null>(null)
const testResult = ref<LinkageRuleTestRespVO | null>(null)

const testOptions = reactive({
  dryRun: true
})

// ======================= 方法定义 =======================

/** 打开对话框 */
const open = (rule: LinkageRuleRespVO) => {
  ruleData.value = rule
  testResult.value = null
  testOptions.dryRun = true
  dialogVisible.value = true
}

/** 关闭对话框 */
const handleClose = () => {
  dialogVisible.value = false
  ruleData.value = null
  testResult.value = null
}

/** 执行测试 */
const handleTest = async () => {
  if (!ruleData.value) return
  
  testing.value = true
  testResult.value = null
  
  try {
    const result = await AlarmApi.testLinkageRule({
      linkageRuleId: ruleData.value.id,
      conditionExpression: ruleData.value.conditionExpression,
      actions: ruleData.value.actions,
      executionMode: ruleData.value.executionMode,
      dryRun: testOptions.dryRun
    })
    
    testResult.value = result
    
    if (result.success) {
      ElMessage.success('测试成功')
    } else {
      ElMessage.warning('测试完成，部分动作执行失败')
    }
  } catch (error: any) {
    console.error('测试失败:', error)
    testResult.value = {
      success: false,
      message: '测试执行异常',
      errorMessage: error.message || '未知错误'
    }
    ElMessage.error('测试执行异常')
  } finally {
    testing.value = false
  }
}

/** 解析联动动作配置 */
const parseActions = (actionsStr?: string): LinkageActionConfig[] => {
  if (!actionsStr) return []
  try {
    return JSON.parse(actionsStr)
  } catch {
    return []
  }
}

/** 获取动作类型标签类型 */
const getActionTagType = (actionType: string) => {
  const typeMap: Record<string, string> = {
    NOTIFICATION: 'primary',
    WORK_ORDER: 'info',
    DEVICE_CONTROL: 'success',
    VIDEO_LINKAGE: 'warning',
    ACCESS_CONTROL: '',
    FIRE_CONTROL: 'danger',
    SCRIPT: 'info',
    API_CALL: 'info'
  }
  return typeMap[actionType] || 'info'
}

/** 获取动作类型标签文本 */
const getActionTypeLabel = (actionType: string) => {
  const labelMap: Record<string, string> = {
    NOTIFICATION: '发送通知',
    WORK_ORDER: '创建工单',
    DEVICE_CONTROL: '设备控制',
    VIDEO_LINKAGE: '视频联动',
    ACCESS_CONTROL: '门禁控制',
    FIRE_CONTROL: '消防控制',
    SCRIPT: '执行脚本',
    API_CALL: '调用API'
  }
  return labelMap[actionType] || actionType
}

// 暴露方法
defineExpose({ open })
</script>

<style lang="scss" scoped>
.linkage-test-dialog {
  max-height: 60vh;
  overflow-y: auto;
}

.rule-info {
  margin-bottom: 16px;
}

.test-options {
  background-color: #f5f7fa;
  padding: 16px;
  border-radius: 4px;
  margin-bottom: 16px;
  
  .option-tip {
    margin-left: 12px;
    font-size: 12px;
    color: #909399;
  }
  
  :deep(.el-form-item) {
    margin-bottom: 0;
  }
}

.test-result {
  .result-alert {
    margin-bottom: 16px;
  }
  
  .execution-time {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
    padding: 8px 12px;
    background-color: #f5f7fa;
    border-radius: 4px;
    font-size: 14px;
    color: #606266;
  }
  
  .action-results {
    .results-title {
      font-weight: 500;
      margin-bottom: 12px;
      color: #303133;
    }
  }
  
  .error-message {
    margin-top: 16px;
  }
}

.actions-preview {
  .action-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  
  .action-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    background-color: #fafafa;
    border: 1px solid #e4e7ed;
    border-radius: 4px;
    
    .action-order {
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: #409eff;
      color: #fff;
      border-radius: 50%;
      font-size: 12px;
      font-weight: 500;
    }
    
    .action-content {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      
      .action-name {
        font-weight: 500;
        color: #303133;
      }
      
      .action-target {
        color: #606266;
        font-size: 13px;
      }
    }
  }
}

.text-success {
  color: #67c23a;
}

.text-danger {
  color: #f56c6c;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
