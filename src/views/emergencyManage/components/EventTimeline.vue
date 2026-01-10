<template>
  <div class="event-timeline" v-loading="actualLoading">
    <el-timeline v-if="timelineList && timelineList.length > 0">
      <el-timeline-item
        v-for="(item, index) in timelineList"
        :key="index"
        :timestamp="formatDateTime(item.timestamp)"
        placement="top"
        :type="getRecordType(item.type)"
        :icon="getRecordIcon(item.type)"
        size="large"
      >
        <el-card class="record-card" shadow="hover">
          <div class="record-header">
            <div class="record-title">
              <Icon :icon="getRecordIcon(item.type)" class="mr-5px" />
              {{ getRecordTitle(item.type, item.data) }}
            </div>
            <el-tag :type="getRecordTagType(item.type)" size="small">{{ getTypeText(item.type) }}</el-tag>
          </div>
          <div class="record-content">{{ getRecordContent(item.type, item.data) }}</div>
          <div v-if="getRecordOperator(item.data)" class="record-footer">
            <span class="record-user">
              <Icon icon="ep:user" class="mr-5px" />
              {{ getRecordOperator(item.data) }}
            </span>
          </div>
        </el-card>
      </el-timeline-item>
    </el-timeline>
    <el-empty v-else-if="!actualLoading" description="暂无时间轴记录" />
  </div>
</template>

<script lang="ts" setup>
import dayjs from 'dayjs'
import { getEventTimeline } from '@/api/emergency/event'

defineOptions({ name: 'EventTimeline' })

interface TimelineItem {
  type: string
  timestamp: string
  data: Record<string, any>
}

interface Props {
  eventId: number | string
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  loading: false
})

// 使用内部 loading 状态，如果外部传入了 loading prop，则使用外部的
const actualLoading = computed(() => props.loading || loading.value)

const timelineList = ref<TimelineItem[]>([])

// 格式化日期时间
const formatDateTime = (dateTime: string) => {
  if (!dateTime) return '-'
  return dayjs(dateTime).format('YYYY-MM-DD HH:mm:ss')
}

// 获取记录类型
const getRecordType = (type: string): 'success' | 'info' | 'warning' | 'danger' | 'primary' => {
  const map: Record<string, 'success' | 'info' | 'warning' | 'danger' | 'primary'> = {
    report: 'primary',
    assess: 'success',
    handling: 'warning',
    task: 'info',
    upgrade: 'warning',
    cancel: 'danger'
  }
  return map[type] || 'info'
}

// 获取记录图标
const getRecordIcon = (type: string) => {
  const map: Record<string, string> = {
    report: 'ep:bell',
    assess: 'ep:check',
    handling: 'ep:setting',
    task: 'ep:list',
    upgrade: 'ep:arrow-up',
    cancel: 'ep:close'
  }
  return map[type] || 'ep:document'
}

// 获取类型文本
const getTypeText = (type: string) => {
  const map: Record<string, string> = {
    report: '上报',
    assess: '研判',
    handling: '处置',
    task: '任务',
    upgrade: '升级',
    cancel: '取消'
  }
  return map[type] || '未知'
}

// 获取记录标签类型
const getRecordTagType = (type: string): 'success' | 'info' | 'warning' | 'danger' => {
  const map: Record<string, 'success' | 'info' | 'warning' | 'danger'> = {
    report: 'info',
    assess: 'success',
    handling: 'warning',
    task: 'info',
    upgrade: 'warning',
    cancel: 'danger'
  }
  return map[type] || 'info'
}

// 获取记录标题
const getRecordTitle = (type: string, data: Record<string, any>) => {
  const map: Record<string, string> = {
    report: '事件上报',
    assess: '事件研判',
    handling: '事件处置',
    task: '任务执行',
    upgrade: '响应升级',
    cancel: '响应取消'
  }
  return map[type] || '事件记录'
}

// 获取记录内容
const getRecordContent = (type: string, data: Record<string, any>) => {
  if (!data) return ''
  
  // 根据不同类型返回不同的内容
  switch (type) {
    case 'report':
      return data.content || data.reportContent || '事件上报'
    case 'assess':
      return data.comment || data.assessComment || '事件研判'
    case 'handling':
      return data.content || data.handlingContent || '事件处置'
    case 'task':
      return data.content || data.taskContent || data.name || '任务执行'
    case 'upgrade':
      return data.reason || data.upgradeReason || '响应升级'
    case 'cancel':
      return data.reason || data.cancelReason || '响应取消'
    default:
      return JSON.stringify(data)
  }
}

// 获取操作人
const getRecordOperator = (data: Record<string, any>) => {
  if (!data) return ''
  return data.operator || data.operatorName || data.creator || data.creatorName || ''
}

const loading = ref(false)

// 加载时间轴数据
const loadTimeline = async (pageNo = 1, pageSize = 100) => {
  if (!props.eventId) return
  
  loading.value = true
  try {
    const res = await getEventTimeline(props.eventId, {
      pageNo,
      pageSize
    })
    
    if (res && res.list) {
      timelineList.value = res.list
    } else {
      timelineList.value = []
    }
  } catch (error) {
    console.error('加载时间轴失败:', error)
    timelineList.value = []
  } finally {
    loading.value = false
  }
}

// 监听 eventId 变化
watch(() => props.eventId, (newId, oldId) => {
  if (newId && newId !== oldId) {
    // 当 eventId 变化时，重新加载数据
    loadTimeline()
  } else if (!newId) {
    timelineList.value = []
  }
})

// 组件挂载时，如果 eventId 存在，则加载数据
onMounted(() => {
  if (props.eventId) {
    loadTimeline()
  }
})

defineExpose({
  loadTimeline
})
</script>

<style lang="scss" scoped>
.event-timeline {
  :deep(.el-timeline) {
    padding-left: 0;

    .el-timeline-item {
      padding-bottom: 20px;

      .el-timeline-item__timestamp {
        color: #909399;
        font-size: 12px;
      }
    }
  }

  .record-card {
    margin-bottom: 0;
    border-radius: 8px;

    .record-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;

      .record-title {
        font-weight: 600;
        color: #303133;
        display: flex;
        align-items: center;
      }
    }

    .record-content {
      color: #606266;
      line-height: 1.6;
      margin-bottom: 8px;
      word-break: break-word;
    }

    .record-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 8px;
      border-top: 1px solid #f0f0f0;
      font-size: 12px;
      color: #909399;

      .record-user {
        display: flex;
        align-items: center;
      }
    }
  }
}
</style>

