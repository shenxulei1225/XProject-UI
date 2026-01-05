<template>
  <el-drawer
    v-model="visible"
    title="联动执行详情"
    direction="rtl"
    size="600px"
    :destroy-on-close="true"
  >
    <template v-if="execution">
      <!-- 基本信息 -->
      <el-card shadow="never" class="detail-card">
        <template #header>
          <div class="card-header">
            <span>基本信息</span>
            <ExecutionStatusTag :status="execution.executionStatus" />
          </div>
        </template>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="执行ID">{{ execution.id }}</el-descriptions-item>
          <el-descriptions-item label="告警ID">
            <el-link type="primary" @click="handleViewAlarm">{{ execution.alarmId }}</el-link>
          </el-descriptions-item>
          <el-descriptions-item label="联动规则ID">{{ execution.linkageRuleId }}</el-descriptions-item>
          <el-descriptions-item label="动作类型">
            <el-tag :type="getActionTagType(execution.actionType)" size="small">
              {{ getActionTypeLabel(execution.actionType) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="目标设备" :span="2">
            {{ execution.targetDeviceName || '-' }}
          </el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- 执行信息 -->
      <el-card shadow="never" class="detail-card">
        <template #header>
          <span>执行信息</span>
        </template>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="开始时间">
            {{ formatDateTime(execution.startTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="结束时间">
            {{ formatDateTime(execution.endTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="执行耗时">
            <span v-if="execution.durationMs">{{ execution.durationMs }}ms</span>
            <span v-else class="text-gray">-</span>
          </el-descriptions-item>
          <el-descriptions-item label="重试次数">
            <el-tag v-if="execution.retryCount && execution.retryCount > 0" type="warning" size="small">
              {{ execution.retryCount }}次
            </el-tag>
            <span v-else>0次</span>
          </el-descriptions-item>
          <el-descriptions-item label="人工介入" :span="2">
            <el-tag v-if="execution.manualIntervention" type="danger" size="small">
              需要人工介入
            </el-tag>
            <span v-else class="text-gray">无需介入</span>
          </el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- 执行结果 -->
      <el-card shadow="never" class="detail-card">
        <template #header>
          <span>执行结果</span>
        </template>
        <div class="result-content">
          <div v-if="execution.executionResult" class="result-section">
            <div class="result-label">执行结果：</div>
            <el-input
              type="textarea"
              :model-value="execution.executionResult"
              :rows="3"
              readonly
              class="result-textarea"
            />
          </div>
          <div v-if="execution.errorMessage" class="result-section error-section">
            <div class="result-label error-label">错误信息：</div>
            <el-input
              type="textarea"
              :model-value="execution.errorMessage"
              :rows="3"
              readonly
              class="result-textarea error-textarea"
            />
          </div>
          <div v-if="!execution.executionResult && !execution.errorMessage" class="empty-result">
            <el-empty description="暂无执行结果" :image-size="80" />
          </div>
        </div>
      </el-card>

      <!-- 动作配置 -->
      <el-card v-if="execution.actionConfig" shadow="never" class="detail-card">
        <template #header>
          <span>动作配置</span>
        </template>
        <div class="config-content">
          <el-input
            type="textarea"
            :model-value="formatJson(execution.actionConfig)"
            :rows="6"
            readonly
            class="config-textarea"
          />
        </div>
      </el-card>

      <!-- 操作按钮 -->
      <div class="drawer-footer">
        <el-button v-if="canRetry" type="warning" @click="handleRetry">
          <el-icon><RefreshRight /></el-icon>
          重试执行
        </el-button>
        <el-button @click="handleClose">关闭</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { RefreshRight } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as AlarmApi from '@/api/alarm'
import type { LinkageExecutionRespVO } from '@/api/alarm/types'
import ExecutionStatusTag from './ExecutionStatusTag.vue'
import { useRouter } from 'vue-router'

const emit = defineEmits<{
  (e: 'retry'): void
}>()

const router = useRouter()

// ======================= 状态定义 =======================

const visible = ref(false)
const execution = ref<LinkageExecutionRespVO | null>(null)

// ======================= 计算属性 =======================

/** 是否可以重试 */
const canRetry = computed(() => {
  if (!execution.value) return false
  return execution.value.executionStatus === 'FAILED' && (execution.value.retryCount || 0) < 3
})

// ======================= 方法定义 =======================

/** 打开抽屉 */
const open = (data: LinkageExecutionRespVO) => {
  execution.value = data
  visible.value = true
}

/** 关闭抽屉 */
const handleClose = () => {
  visible.value = false
}

/** 查看告警详情 */
const handleViewAlarm = () => {
  if (execution.value) {
    router.push({ path: '/alarmManage/historyAlarm', query: { alarmId: String(execution.value.alarmId) } })
    handleClose()
  }
}

/** 重试执行 */
const handleRetry = async () => {
  if (!execution.value) return
  
  try {
    await ElMessageBox.confirm(
      `确定要重试该联动执行吗？当前已重试 ${execution.value.retryCount || 0} 次。`,
      '重试确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    await AlarmApi.retryLinkageExecution(execution.value.id)
    ElMessage.success('重试请求已发送')
    emit('retry')
    handleClose()
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('重试联动执行失败:', error)
      ElMessage.error('重试失败：' + (error.message || '未知错误'))
    }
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

/** 格式化日期时间 */
const formatDateTime = (dateStr?: string) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

/** 格式化 JSON */
const formatJson = (jsonStr?: string) => {
  if (!jsonStr) return ''
  try {
    return JSON.stringify(JSON.parse(jsonStr), null, 2)
  } catch {
    return jsonStr
  }
}

// ======================= 暴露方法 =======================

defineExpose({
  open
})
</script>

<style lang="scss" scoped>
.detail-card {
  margin-bottom: 16px;
  
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
}

.result-content {
  .result-section {
    margin-bottom: 16px;
    
    &:last-child {
      margin-bottom: 0;
    }
  }
  
  .result-label {
    font-weight: 500;
    margin-bottom: 8px;
    color: #303133;
    
    &.error-label {
      color: #f56c6c;
    }
  }
  
  .result-textarea {
    :deep(.el-textarea__inner) {
      background-color: #f5f7fa;
      font-family: 'Consolas', 'Monaco', monospace;
      font-size: 13px;
    }
  }
  
  .error-textarea {
    :deep(.el-textarea__inner) {
      background-color: #fef0f0;
      color: #f56c6c;
    }
  }
  
  .empty-result {
    padding: 20px 0;
  }
}

.config-content {
  .config-textarea {
    :deep(.el-textarea__inner) {
      background-color: #f5f7fa;
      font-family: 'Consolas', 'Monaco', monospace;
      font-size: 13px;
    }
  }
}

.drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 0;
  border-top: 1px solid #ebeef5;
  margin-top: 16px;
}

.text-gray {
  color: #909399;
}
</style>
