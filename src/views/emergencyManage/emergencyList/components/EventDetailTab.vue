<template>
  <div>
    <el-descriptions v-if="eventDetail" :column="2" border size="small">
      <el-descriptions-item label="事件编号">
        {{ eventDetail.eventCode || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="事件状态">
        <el-tag :type="getEventStatusTagType(eventDetail?.status)">
          {{ getEventStatusLabel(eventDetail?.status) }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="事件类型">
        {{ getEventTypeName(eventDetail.eventType) }}
      </el-descriptions-item>
      <el-descriptions-item label="事件级别">
        {{ getEventLevelLabel(eventDetail.eventLevel) }}
      </el-descriptions-item>
      <!-- <el-descriptions-item label="发生时间">
        {{
          eventDetail.occurredAt
            ? formatDate(new Date(eventDetail.occurredAt))
            : '-'
        }}
      </el-descriptions-item> -->
      <el-descriptions-item label="发现时间">
        {{
          eventDetail.discoveredAt
            ? formatDate(new Date(eventDetail.discoveredAt))
            : '-'
        }}
      </el-descriptions-item>
      <!-- <el-descriptions-item label="上报单位">
        {{ eventDetail.reportedBy || '-' }}
      </el-descriptions-item> -->
      <el-descriptions-item label="联系人">
        {{ eventDetail.contactPerson || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="指挥人">
        {{ eventDetail.commandOrg || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="联系方式">
        {{ eventDetail.contactPhone || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="地址位置" :span="2">
        {{
          eventDetail.location?.address ||
          eventDetail.locationAddress ||
          '-'
        }}
      </el-descriptions-item>
      <el-descriptions-item label="事件描述" :span="2">
        {{ eventDetail.description || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="影响概述" :span="2">
        {{ eventDetail.impactSummary || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="附件" :span="2">
        <EventAttachments :event-detail="eventDetail" />
      </el-descriptions-item>
    </el-descriptions>
    <div v-else class="empty-detail">
      暂无事件详情
    </div>
    <div style="margin-top: 16px; text-align: center">
      <el-button v-if="canConfirmEvent" type="warning" @click="$emit('confirm')">
        确认事件
      </el-button>
      <el-button v-if="canStartResponse" type="success" @click="$emit('startResponse')">
        启动响应
      </el-button>
      <el-button v-if="canOpenWarningDetail" type="warning" @click="$emit('openResponseDetail')">
        预警指挥
      </el-button>
      <el-button v-if="canOpenResponseDetail" type="warning" @click="$emit('openResponseDetail')">
        响应指挥
      </el-button>
      <el-button v-if="canUpgradeResponse" type="warning" @click="$emit('upgradeResponse')">
        升级响应
      </el-button>
      <el-button type="primary" @click="$emit('goToSupplement')"
        v-if="eventDetail?.status !== 'closed' && eventDetail?.status !== 'cancelled'">
        追加上报
      </el-button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { formatDate } from '@/utils/formatTime'
import { getEventStatusLabel, getEventStatusTagType } from '@/utils/emergency/eventStatus'
import EventAttachments from './EventAttachments.vue'

defineOptions({ name: 'EventDetailTab' })

interface Props {
  eventDetail: any
  getEventTypeName: (eventTypeId: string | number | undefined) => string
  getEventLevelLabel: (eventLevel: string | undefined) => string
}

const props = defineProps<Props>()

defineEmits<{
  (e: 'confirm'): void
  (e: 'startResponse'): void
  (e: 'openResponseDetail'): void
  (e: 'upgradeResponse'): void
  (e: 'goToSupplement'): void
}>()

// 是否可以确认事件（只有待响应状态才能确认）
const canConfirmEvent = computed(() => {
  const status = props.eventDetail?.status
  return status === 'pending' || status === undefined
})

// 是否可以启动响应（事件已确认且未启动响应）
const canStartResponse = computed(() => {
  const status = props.eventDetail?.status
  // 如果状态是这些值，表示已经有响应，不能再次启动
  const hasResponseStatus = ['responding', 'processing', 'monitoring', 'closed', 'cancelled'].includes(status)
  // 只有确认后（状态不是pending）且没有响应状态时才能启动
  return status && status !== 'pending' && !hasResponseStatus
})

// 是否可以升级响应（已有响应且状态为执行中）
const canUpgradeResponse = computed(() => {
  console.log(props.eventDetail)
  if(props.eventDetail&&props.eventDetail.status){
    if(props.eventDetail.status === 'closed'||props.eventDetail.status === 'cancelled'){
      return false
    }
  }
  const response = props.eventDetail?.response
  return response && response.status === 'executing'
})

// 是否可以打开预警指挥（事件状态为预警中）
const canOpenWarningDetail = computed(() => {
  const status = props.eventDetail?.status
  return status === 'warning'
})

// 是否可以打开响应指挥（事件状态为响应中）
const canOpenResponseDetail = computed(() => {
  const status = props.eventDetail?.status
  return status === 'responding'
})
</script>

<style lang="scss" scoped>
.empty-detail {
  text-align: center;
  color: #909399;
  padding: 40px 0;
}
</style>

