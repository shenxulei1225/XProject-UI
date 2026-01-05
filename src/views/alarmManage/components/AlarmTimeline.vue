<template>
  <div class="alarm-timeline">
    <el-timeline>
      <!-- 告警触发 -->
      <el-timeline-item
        :timestamp="formatDateTime(alarmData.createTime)"
        placement="top"
        type="danger"
      >
        <div class="timeline-content">
          <div class="timeline-title">告警触发</div>
          <div class="timeline-desc">{{ alarmData.alarmContent || '-' }}</div>
          <div v-if="alarmData.triggerValue || alarmData.thresholdValue" class="timeline-values">
            <el-tag v-if="alarmData.triggerValue" type="danger" size="small" effect="plain">
              触发值: {{ alarmData.triggerValue }}
            </el-tag>
            <el-tag v-if="alarmData.thresholdValue" type="warning" size="small" effect="plain">
              阈值: {{ alarmData.thresholdValue }}
            </el-tag>
          </div>
        </div>
      </el-timeline-item>
      
      <!-- 告警确认 -->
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
      
      <!-- 告警处理 -->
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
      
      <!-- 告警关闭 -->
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
      <template v-if="showPendingSteps">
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
      </template>
    </el-timeline>
  </div>
</template>

<script setup lang="ts">
/**
 * 告警时间轴组件
 * 
 * 显示告警处理的完整生命周期：触发 → 确认 → 处理 → 关闭
 * 
 * @example
 * <AlarmTimeline :alarm-data="alarmData" />
 * <AlarmTimeline :alarm-data="alarmData" :show-pending-steps="false" />
 */
import { computed } from 'vue'

defineOptions({ name: 'AlarmTimeline' })

// ======================= Props 定义 =======================

interface AlarmTimelineData {
  /** 告警内容 */
  alarmContent?: string
  /** 告警状态 */
  alarmStatus?: string
  /** 触发值 */
  triggerValue?: string
  /** 阈值 */
  thresholdValue?: string
  /** 创建时间 */
  createTime?: string
  /** 确认时间 */
  acknowledgeTime?: string
  /** 确认人姓名 */
  acknowledgeUserName?: string
  /** 确认备注 */
  acknowledgeRemark?: string
  /** 处理时间 */
  handleTime?: string
  /** 处理人姓名 */
  handleUserName?: string
  /** 处理措施 */
  handleMeasure?: string
  /** 处理结果 */
  handleResult?: string
  /** 关闭时间 */
  closeTime?: string
  /** 关闭人姓名 */
  closeUserName?: string
  /** 关闭原因 */
  closeReason?: string
  /** 关闭备注 */
  closeRemark?: string
}

const props = withDefaults(defineProps<{
  /** 告警数据 */
  alarmData: AlarmTimelineData
  /** 是否显示待处理步骤 */
  showPendingSteps?: boolean
}>(), {
  showPendingSteps: true
})

// ======================= 方法定义 =======================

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

/** 获取处理结果类型 */
const getHandleResultType = (result?: string) => {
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
const getHandleResultLabel = (result?: string) => {
  const labels: Record<string, string> = {
    'RESOLVED': '已解决',
    'UNRESOLVED': '未解决',
    'FALSE_ALARM': '误报'
  }
  return labels[result || ''] || result || '-'
}

/** 获取关闭原因类型 */
const getCloseReasonType = (reason?: string) => {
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
const getCloseReasonLabel = (reason?: string) => {
  const labels: Record<string, string> = {
    'HANDLED': '已处理',
    'FALSE_ALARM': '误报',
    'OTHER': '其他'
  }
  return labels[reason || ''] || reason || '-'
}
</script>

<style lang="scss" scoped>
.alarm-timeline {
  padding: 8px 0;
  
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
    
    .timeline-values {
      display: flex;
      gap: 8px;
      margin-top: 8px;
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
}
</style>
