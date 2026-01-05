<template>
  <el-drawer
    v-model="visible"
    title="告警详情"
    direction="rtl"
    size="650px"
    class="alarm-detail-drawer"
  >
    <div v-loading="loading" class="drawer-content">
      <!-- 基本信息 -->
      <el-card shadow="never" class="info-card">
        <template #header>
          <div class="card-header">
            <span>基本信息</span>
            <div class="header-tags">
              <AlarmLevelTag :level="alarmData.alarmLevel" :show-icon="true" />
              <AlarmStatusTag :status="alarmData.alarmStatus" :show-icon="true" />
            </div>
          </div>
        </template>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="告警编码" :span="2">
            {{ alarmData.alarmCode || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="告警类型" :span="2">
            {{ alarmData.alarmTypePath || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="告警来源">
            <el-tag :type="alarmData.alarmSource === 'SYSTEM' ? 'primary' : 'success'" size="small">
              {{ alarmData.alarmSource === 'SYSTEM' ? '系统自动' : '人工上报' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="触发次数">
            {{ alarmData.triggerCount || 1 }}
          </el-descriptions-item>
          <el-descriptions-item label="触发时间" :span="2">
            {{ formatDateTime(alarmData.createTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="持续时间" :span="2">
            <span class="duration-text">{{ formatDuration(alarmData.durationSeconds) }}</span>
          </el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- 告警内容 -->
      <el-card shadow="never" class="info-card">
        <template #header>
          <span>告警内容</span>
        </template>
        <div class="alarm-content-box">
          <p class="alarm-content-text">{{ alarmData.alarmContent || '-' }}</p>
          <div v-if="alarmData.triggerValue || alarmData.thresholdValue" class="alarm-values">
            <el-tag v-if="alarmData.triggerValue" type="danger" effect="plain">
              触发值: {{ alarmData.triggerValue }}
            </el-tag>
            <el-tag v-if="alarmData.thresholdValue" type="warning" effect="plain">
              阈值: {{ alarmData.thresholdValue }}
            </el-tag>
          </div>
        </div>
      </el-card>

      <!-- 位置信息 -->
      <el-card shadow="never" class="info-card">
        <template #header>
          <span>位置信息</span>
        </template>
        <el-descriptions :column="1" border>
          <el-descriptions-item label="关联设备">
            {{ alarmData.deviceName || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="位置">
            {{ alarmData.locationName || '-' }}
          </el-descriptions-item>
        </el-descriptions>
        <div class="location-actions">
          <el-button type="primary" link @click="handleLocateOnMap">
            <el-icon><Location /></el-icon>
            在地图上定位
          </el-button>
          <el-button type="primary" link @click="handleViewVideo">
            <el-icon><VideoCamera /></el-icon>
            查看视频监控
          </el-button>
        </div>
      </el-card>

      <!-- 联动控制结果 -->
      <el-card v-if="linkageExecutions.length > 0" shadow="never" class="info-card">
        <template #header>
          <span>联动控制结果</span>
        </template>
        <div class="linkage-list">
          <div 
            v-for="execution in linkageExecutions" 
            :key="execution.id" 
            class="linkage-item"
            :class="{ 'is-failed': execution.executionStatus === 'FAILED' }"
          >
            <div class="linkage-status">
              <el-icon v-if="execution.executionStatus === 'SUCCESS'" class="status-icon success">
                <CircleCheck />
              </el-icon>
              <el-icon v-else-if="execution.executionStatus === 'FAILED'" class="status-icon failed">
                <CircleClose />
              </el-icon>
              <el-icon v-else-if="execution.executionStatus === 'EXECUTING'" class="status-icon executing">
                <Loading />
              </el-icon>
              <el-icon v-else class="status-icon pending">
                <Clock />
              </el-icon>
            </div>
            <div class="linkage-info">
              <div class="linkage-title">
                {{ getLinkageActionLabel(execution.actionType) }}
                <span v-if="execution.targetDeviceName" class="target-device">
                  - {{ execution.targetDeviceName }}
                </span>
              </div>
              <div class="linkage-meta">
                <span v-if="execution.startTime">{{ formatDateTime(execution.startTime) }}</span>
                <span v-if="execution.durationMs" class="duration">耗时: {{ execution.durationMs }}ms</span>
              </div>
              <div v-if="execution.executionResult" class="linkage-result">
                {{ execution.executionResult }}
              </div>
              <div v-if="execution.errorMessage" class="linkage-error">
                {{ execution.errorMessage }}
              </div>
              <div v-if="execution.manualIntervention" class="manual-intervention">
                <el-tag type="danger" size="small">需要人工介入</el-tag>
              </div>
            </div>
          </div>
        </div>
      </el-card>

      <!-- 处理时间轴 -->
      <el-card shadow="never" class="info-card">
        <template #header>
          <span>处理时间轴</span>
        </template>
        <el-timeline>
          <el-timeline-item
            :timestamp="formatDateTime(alarmData.createTime)"
            placement="top"
            type="danger"
          >
            <div class="timeline-content">
              <div class="timeline-title">告警触发</div>
              <div class="timeline-desc">{{ alarmData.alarmContent }}</div>
            </div>
          </el-timeline-item>
          
          <el-timeline-item
            v-if="alarmData.acknowledgeTime"
            :timestamp="formatDateTime(alarmData.acknowledgeTime)"
            placement="top"
            type="warning"
          >
            <div class="timeline-content">
              <div class="timeline-title">告警确认</div>
              <div class="timeline-desc">
                确认人: {{ alarmData.acknowledgeUserName || '-' }}
              </div>
              <div v-if="alarmData.acknowledgeRemark" class="timeline-remark">
                {{ alarmData.acknowledgeRemark }}
              </div>
            </div>
          </el-timeline-item>
          
          <el-timeline-item
            v-if="alarmData.handleTime"
            :timestamp="formatDateTime(alarmData.handleTime)"
            placement="top"
            type="primary"
          >
            <div class="timeline-content">
              <div class="timeline-title">告警处理</div>
              <div class="timeline-desc">
                处理人: {{ alarmData.handleUserName || '-' }}
              </div>
              <div v-if="alarmData.handleMeasure" class="timeline-remark">
                处理措施: {{ alarmData.handleMeasure }}
              </div>
              <div v-if="alarmData.handleResult" class="timeline-result">
                <el-tag :type="getHandleResultType(alarmData.handleResult)" size="small">
                  {{ getHandleResultLabel(alarmData.handleResult) }}
                </el-tag>
              </div>
            </div>
          </el-timeline-item>
          
          <el-timeline-item
            v-if="alarmData.closeTime"
            :timestamp="formatDateTime(alarmData.closeTime)"
            placement="top"
            type="success"
          >
            <div class="timeline-content">
              <div class="timeline-title">告警关闭</div>
              <div class="timeline-desc">
                关闭人: {{ alarmData.closeUserName || '-' }}
              </div>
              <div v-if="alarmData.closeReason" class="timeline-result">
                <el-tag :type="getCloseReasonType(alarmData.closeReason)" size="small">
                  {{ getCloseReasonLabel(alarmData.closeReason) }}
                </el-tag>
              </div>
              <div v-if="alarmData.closeRemark" class="timeline-remark">
                {{ alarmData.closeRemark }}
              </div>
            </div>
          </el-timeline-item>
          
          <!-- 未完成的步骤 -->
          <el-timeline-item
            v-if="!alarmData.acknowledgeTime && alarmData.alarmStatus !== 'CLOSED'"
            timestamp=""
            placement="top"
            :hollow="true"
          >
            <div class="timeline-content pending">
              <div class="timeline-title">待确认</div>
            </div>
          </el-timeline-item>
          
          <el-timeline-item
            v-if="!alarmData.handleTime && alarmData.alarmStatus !== 'CLOSED'"
            timestamp=""
            placement="top"
            :hollow="true"
          >
            <div class="timeline-content pending">
              <div class="timeline-title">待处理</div>
            </div>
          </el-timeline-item>
          
          <el-timeline-item
            v-if="!alarmData.closeTime"
            timestamp=""
            placement="top"
            :hollow="true"
          >
            <div class="timeline-content pending">
              <div class="timeline-title">待关闭</div>
            </div>
          </el-timeline-item>
        </el-timeline>
      </el-card>
    </div>

    <template #footer>
      <div class="drawer-footer">
        <el-button @click="visible = false">关 闭</el-button>
        <el-button 
          v-if="alarmData.alarmStatus === 'PENDING'" 
          type="success" 
          @click="handleAcknowledge"
        >
          确认告警
        </el-button>
        <el-button 
          v-if="alarmData.alarmStatus === 'ACKNOWLEDGED'" 
          type="warning" 
          @click="handleHandle"
        >
          处理告警
        </el-button>
        <el-button 
          v-if="alarmData.alarmStatus === 'HANDLING'" 
          type="danger" 
          @click="handleClose"
        >
          关闭告警
        </el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { 
  Location, VideoCamera, CircleCheck, CircleClose, Loading, Clock 
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import * as AlarmApi from '@/api/alarm'
import type { AlarmRespVO } from '@/api/alarm/types'
import AlarmLevelTag from './AlarmLevelTag.vue'
import AlarmStatusTag from './AlarmStatusTag.vue'

defineOptions({ name: 'AlarmDetailDrawer' })

const emit = defineEmits(['refresh'])

// ======================= 状态定义 =======================

const visible = ref(false)
const loading = ref(false)
const alarmData = reactive<any>({
  id: undefined,
  alarmCode: '',
  alarmTypeId: undefined,
  alarmCategoryId: undefined,
  alarmModelId: undefined,
  alarmTypePath: '',
  alarmLevel: '',
  alarmStatus: '',
  alarmSource: '',
  alarmContent: '',
  deviceId: undefined,
  deviceName: '',
  locationId: undefined,
  locationName: '',
  triggerValue: '',
  thresholdValue: '',
  triggerCount: 1,
  escalationLevel: 0,
  durationSeconds: 0,
  acknowledgeTime: '',
  acknowledgeUserName: '',
  acknowledgeRemark: '',
  handleTime: '',
  handleUserName: '',
  handleMeasure: '',
  handleResult: '',
  closeTime: '',
  closeUserName: '',
  closeReason: '',
  closeRemark: '',
  createTime: ''
})
const linkageExecutions = ref<any[]>([])

// ======================= 方法定义 =======================

/** 打开抽屉 */
const open = async (alarm: AlarmRespVO) => {
  visible.value = true
  loading.value = true
  
  // 先设置基本数据
  Object.assign(alarmData, alarm)
  linkageExecutions.value = []
  
  try {
    // 加载详情
    const detail = await AlarmApi.getAlarmDetail(alarm.id)
    if (detail) {
      Object.assign(alarmData, detail)
    }
    
    // 加载联动执行记录
    const executions = await AlarmApi.getAlarmLinkageExecutions(alarm.id)
    linkageExecutions.value = executions || []
  } catch (error) {
    console.error('加载告警详情失败:', error)
  } finally {
    loading.value = false
  }
}

/** 确认告警 */
const handleAcknowledge = () => {
  visible.value = false
  emit('refresh')
  // 这里可以打开确认对话框
}

/** 处理告警 */
const handleHandle = () => {
  visible.value = false
  emit('refresh')
  // 这里可以打开处理对话框
}

/** 关闭告警 */
const handleClose = () => {
  visible.value = false
  emit('refresh')
  // 这里可以打开关闭对话框
}

/** 在地图上定位 */
const handleLocateOnMap = () => {
  ElMessage.info('地图定位功能开发中...')
}

/** 查看视频监控 */
const handleViewVideo = () => {
  ElMessage.info('视频监控功能开发中...')
}

/** 格式化持续时间 */
const formatDuration = (seconds?: number) => {
  if (!seconds) return '-'
  
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  
  if (hours > 0) {
    return `${hours}时${minutes}分${secs}秒`
  } else if (minutes > 0) {
    return `${minutes}分${secs}秒`
  } else {
    return `${secs}秒`
  }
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

/** 获取联动动作标签 */
const getLinkageActionLabel = (actionType: string) => {
  const labels: Record<string, string> = {
    'NOTIFICATION': '发送通知',
    'WORK_ORDER': '创建工单',
    'DEVICE_CONTROL': '设备控制',
    'VIDEO_LINKAGE': '视频联动',
    'ACCESS_CONTROL': '门禁控制',
    'FIRE_CONTROL': '消防控制',
    'SCRIPT': '执行脚本',
    'API_CALL': '调用API'
  }
  return labels[actionType] || actionType
}

/** 获取处理结果类型 */
const getHandleResultType = (result: string) => {
  switch (result) {
    case 'RESOLVED':
      return 'success'
    case 'UNRESOLVED':
      return 'warning'
    case 'FALSE_ALARM':
      return 'info'
    default:
      return 'info'
  }
}

/** 获取处理结果标签 */
const getHandleResultLabel = (result: string) => {
  const labels: Record<string, string> = {
    'RESOLVED': '已解决',
    'UNRESOLVED': '未解决',
    'FALSE_ALARM': '误报'
  }
  return labels[result] || result
}

/** 获取关闭原因类型 */
const getCloseReasonType = (reason: string) => {
  switch (reason) {
    case 'HANDLED':
      return 'success'
    case 'FALSE_ALARM':
      return 'info'
    case 'OTHER':
      return 'warning'
    default:
      return 'info'
  }
}

/** 获取关闭原因标签 */
const getCloseReasonLabel = (reason: string) => {
  const labels: Record<string, string> = {
    'HANDLED': '已处理',
    'FALSE_ALARM': '误报',
    'OTHER': '其他'
  }
  return labels[reason] || reason
}

defineExpose({ open })
</script>


<style lang="scss" scoped>
.alarm-detail-drawer {
  :deep(.el-drawer__header) {
    margin-bottom: 0;
    padding-bottom: 16px;
    border-bottom: 1px solid #ebeef5;
  }
}

.drawer-content {
  padding: 16px;
  
  .info-card {
    margin-bottom: 16px;
    
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      
      .header-tags {
        display: flex;
        gap: 8px;
      }
    }
  }
}

// 告警内容
.alarm-content-box {
  .alarm-content-text {
    margin: 0 0 12px;
    line-height: 1.6;
    color: #303133;
  }
  
  .alarm-values {
    display: flex;
    gap: 12px;
  }
}

// 位置操作
.location-actions {
  margin-top: 12px;
  display: flex;
  gap: 16px;
}

// 联动列表
.linkage-list {
  .linkage-item {
    display: flex;
    padding: 12px;
    border-radius: 4px;
    background-color: #f5f7fa;
    margin-bottom: 8px;
    
    &:last-child {
      margin-bottom: 0;
    }
    
    &.is-failed {
      background-color: #fef0f0;
    }
    
    .linkage-status {
      margin-right: 12px;
      
      .status-icon {
        font-size: 20px;
        
        &.success {
          color: #67c23a;
        }
        
        &.failed {
          color: #f56c6c;
        }
        
        &.executing {
          color: #409eff;
          animation: spin 1s linear infinite;
        }
        
        &.pending {
          color: #909399;
        }
      }
    }
    
    .linkage-info {
      flex: 1;
      
      .linkage-title {
        font-weight: 500;
        color: #303133;
        
        .target-device {
          color: #606266;
          font-weight: normal;
        }
      }
      
      .linkage-meta {
        font-size: 12px;
        color: #909399;
        margin-top: 4px;
        
        .duration {
          margin-left: 12px;
        }
      }
      
      .linkage-result {
        font-size: 13px;
        color: #606266;
        margin-top: 4px;
      }
      
      .linkage-error {
        font-size: 13px;
        color: #f56c6c;
        margin-top: 4px;
      }
      
      .manual-intervention {
        margin-top: 8px;
      }
    }
  }
}

// 时间轴
.timeline-content {
  .timeline-title {
    font-weight: 500;
    color: #303133;
    margin-bottom: 4px;
  }
  
  .timeline-desc {
    font-size: 13px;
    color: #606266;
  }
  
  .timeline-remark {
    font-size: 13px;
    color: #909399;
    margin-top: 4px;
    padding: 8px;
    background-color: #f5f7fa;
    border-radius: 4px;
  }
  
  .timeline-result {
    margin-top: 8px;
  }
  
  &.pending {
    .timeline-title {
      color: #c0c4cc;
    }
  }
}

// 持续时间
.duration-text {
  color: #e6a23c;
  font-weight: 500;
}

// 底部按钮
.drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid #ebeef5;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
