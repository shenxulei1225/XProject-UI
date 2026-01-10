<template>
  <el-card class="event-info-card" shadow="hover">
    <template #header>
      <div class="card-header">
        <Icon icon="ep:info-filled" class="header-icon" />
        <span class="header-title">事件基本信息</span>
      </div>
    </template>

    <el-descriptions :column="2" border size="default">
      <el-descriptions-item label="事件编号" :span="2">
        <span class="event-code">{{ event?.eventCode || '-' }}</span>
      </el-descriptions-item>
      <el-descriptions-item label="事件状态">
        <el-tag :type="getEventStatusTagType(event?.status)">
          {{ getEventStatusLabel(event?.status) }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="响应状态">
        <el-tag v-if="response?.status" :type="getResponseStatusTagType(response.status)">
          {{ getResponseStatusLabel(response?.status) }}
        </el-tag>
        <span v-else>-</span>
      </el-descriptions-item>
      <el-descriptions-item label="事件类型">
        {{ getEventTypeName(event?.eventType) }}
      </el-descriptions-item>
      <el-descriptions-item label="事件级别">
        {{ getEventLevelLabel(event?.eventLevel) }}
      </el-descriptions-item>
      <el-descriptions-item label="响应级别">
        <el-tag v-if="response?.responseLevel" type="warning">
          {{ response.responseLevel }}级
        </el-tag>
        <span v-else>-</span>
      </el-descriptions-item>
      <el-descriptions-item label="发生时间">
        {{ event?.occurredAt ? formatDate(new Date(event.occurredAt)) : '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="发现时间">
        {{ event?.discoveredAt ? formatDate(new Date(event.discoveredAt)) : '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="上报单位">
        {{ event?.reportedBy || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="指挥机构">
        {{ event?.commandOrg || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="地址位置" :span="2">
        {{ 
          event?.location?.address || 
          event?.locationAddress || 
          (event?.location ? `${event.location.building || ''}${event.location.floor ? `${event.location.building ? '-' : ''}${event.location.floor}层` : ''}${event.location.room ? `${event.location.floor || event.location.building ? '-' : ''}${event.location.room}` : ''}` : '') ||
          '-' 
        }}
      </el-descriptions-item>
      <el-descriptions-item label="事件描述" :span="2">
        <div class="description-content">{{ event?.description || '-' }}</div>
      </el-descriptions-item>
      <el-descriptions-item label="影响概述" :span="2">
        <div class="description-content">{{ event?.impactSummary || '-' }}</div>
      </el-descriptions-item>
    </el-descriptions>
  </el-card>
</template>

<script lang="ts" setup>
import { formatDate } from '@/utils/formatTime'
import { getDictLabel, DICT_TYPE } from '@/utils/dict'

defineOptions({ name: 'EventInfoCard' })

interface Props {
  event: any
  response?: any
  getEventTypeName: (eventTypeId: string | number | undefined) => string
  getEventLevelLabel: (eventLevel: string | undefined) => string
}

const props = defineProps<Props>()

/** 获取事件状态标签 */
const getEventStatusLabel = (status: string | undefined): string => {
  if (!status) {
    return getDictLabel(DICT_TYPE.EVENT_STATUS, 'pending') || '待响应'
  }
  return getDictLabel(DICT_TYPE.EVENT_STATUS, status) || status
}

/** 获取事件状态标签类型 */
const getEventStatusTagType = (status: string | undefined): 'success' | 'info' | 'warning' | 'danger' => {
  if (!status) return 'info'
  const map: Record<string, 'success' | 'info' | 'warning' | 'danger'> = {
    pending: 'info',
    warning: 'warning',
    responding: 'warning',
    processing: 'info',
    monitoring: 'success',
    closed: 'success',
    cancelled: 'danger'
  }
  return map[status] || 'info'
}

/** 获取响应状态标签 */
const getResponseStatusLabel = (status: string | undefined): string => {
  if (!status) return '-'
  const statusMap: Record<string, string> = {
    executing: '执行中',
    completed: '已完成',
    cancelled: '已取消',
    suspended: '已暂停'
  }
  return statusMap[status] || status
}

/** 获取响应状态标签类型 */
const getResponseStatusTagType = (status: string | undefined): 'success' | 'info' | 'warning' | 'danger' => {
  if (!status) return 'info'
  const map: Record<string, 'success' | 'info' | 'warning' | 'danger'> = {
    executing: 'warning',
    completed: 'success',
    cancelled: 'danger',
    suspended: 'info'
  }
  return map[status] || 'info'
}
</script>

<style lang="scss" scoped>
.event-info-card {
  .card-header {
    display: flex;
    align-items: center;
    gap: 8px;

    .header-icon {
      font-size: 18px;
      color: #409eff;
    }

    .header-title {
      font-size: 16px;
      font-weight: 600;
      color: #303133;
    }
  }

  .event-code {
    font-weight: 600;
    color: #409eff;
    font-size: 14px;
  }

  .description-content {
    color: #606266;
    line-height: 1.6;
    word-break: break-word;
    white-space: pre-wrap;
  }
}
</style>

