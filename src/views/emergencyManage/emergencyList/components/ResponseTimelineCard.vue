<template>
  <div class="response-timeline-card" v-loading="loading">
    <div class="card-header">
      <Icon icon="ep:clock" class="header-icon" />
      <span class="header-title">事件脉络</span>
    </div>
    <div class="header-divider"></div>

    <div class="card-content">
      <div v-if="timelineList.length === 0 && !loading" class="empty-timeline">
        <el-empty description="暂无时间轴记录" :image-size="80" />
      </div>

      <div v-else class="timeline-container">
      <el-timeline style="padding-left: 3px;">
        <el-timeline-item
          v-for="(item, index) in timelineList"
          :key="index"
          :timestamp="formatDateTime(item.timestamp || item.createTime || item.createdAt)"
          placement="top"
          :type="getRecordType(item.type || item.actionType)"
          :icon="getRecordIcon(item.type || item.actionType)"
          size="large"
        >
          <el-card class="timeline-record-card" shadow="hover">
            <div class="record-header">
              <div class="record-title">
                <Icon :icon="getRecordIcon(item.type || item.actionType)" class="mr-5px" />
                {{ getRecordTitle(item.type || item.actionType, item) }}
              </div>
              <el-tag :type="getRecordTagType(item.type || item.actionType)" size="small">
                {{ getTypeText(item.type || item.actionType) }}
              </el-tag>
            </div>
            <div class="record-content">
              {{ getRecordContent(item.type || item.actionType, item) }}
            </div>
            <div v-if="getRecordOperator(item)" class="record-footer">
              <span class="record-user">
                <Icon icon="ep:user" class="mr-5px" />
                {{ getRecordOperator(item) }}
              </span>
              <span v-if="item.duration" class="record-duration">
                <Icon icon="ep:time" class="mr-5px" />
                耗时: {{ item.duration }}
              </span>
            </div>
            <!-- 任务相关额外信息 -->
            <div v-if="item.type === 'task' && item.taskName" class="record-task-info">
              <el-tag size="small" type="info">{{ item.taskName }}</el-tag>
              <el-tag v-if="item.taskStatus" :type="getTaskStatusTagType(item.taskStatus)" size="small">
                {{ getTaskStatusLabel(item.taskStatus) }}
              </el-tag>
            </div>
          </el-card>
        </el-timeline-item>
      </el-timeline>
    </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import dayjs from 'dayjs'
import * as ResponseApi from '@/api/emergency/responses'

defineOptions({ name: 'ResponseTimelineCard' })

interface Props {
  responseId: number
}

const props = defineProps<Props>()

const loading = ref(false)
const timelineList = ref<any[]>([])

// 格式化日期时间
const formatDateTime = (dateTime: string) => {
  if (!dateTime) return '-'
  return dayjs(dateTime).format('YYYY-MM-DD HH:mm:ss')
}

// 获取记录类型
const getRecordType = (type: string): 'success' | 'info' | 'warning' | 'danger' | 'primary' => {
  if (!type) return 'info'
  const map: Record<string, 'success' | 'info' | 'warning' | 'danger' | 'primary'> = {
    start: 'success',
    complete: 'success',
    suspend: 'warning',
    resume: 'info',
    upgrade: 'warning',
    cancel: 'danger',
    task: 'info',
    task_complete: 'success',
    task_start: 'info',
    response_start: 'success',
    response_upgrade: 'warning',
    response_cancel: 'danger'
  }
  return map[type] || 'info'
}

// 获取记录图标
const getRecordIcon = (type: string) => {
  if (!type) return 'ep:document'
  const map: Record<string, string> = {
    start: 'ep:video-play',
    complete: 'ep:check',
    suspend: 'ep:video-pause',
    resume: 'ep:refresh-right',
    upgrade: 'ep:arrow-up',
    cancel: 'ep:close',
    task: 'ep:list',
    task_complete: 'ep:circle-check',
    task_start: 'ep:video-play',
    response_start: 'ep:video-play',
    response_upgrade: 'ep:arrow-up',
    response_cancel: 'ep:close'
  }
  return map[type] || 'ep:document'
}

// 获取类型文本
const getTypeText = (type: string) => {
  if (!type) return '未知'
  const map: Record<string, string> = {
    start: '开始',
    complete: '完成',
    suspend: '暂停',
    resume: '恢复',
    upgrade: '升级',
    cancel: '取消',
    task: '任务',
    task_complete: '任务完成',
    task_start: '任务开始',
    response_start: '响应启动',
    response_upgrade: '响应升级',
    response_cancel: '响应取消'
  }
  return map[type] || type
}

// 获取记录标签类型
const getRecordTagType = (type: string): 'success' | 'info' | 'warning' | 'danger' => {
  if (!type) return 'info'
  const map: Record<string, 'success' | 'info' | 'warning' | 'danger'> = {
    start: 'success',
    complete: 'success',
    suspend: 'warning',
    resume: 'info',
    upgrade: 'warning',
    cancel: 'danger',
    task: 'info',
    task_complete: 'success',
    task_start: 'info',
    response_start: 'success',
    response_upgrade: 'warning',
    response_cancel: 'danger'
  }
  return map[type] || 'info'
}

// 获取记录标题
const getRecordTitle = (type: string, data: any) => {
  if (!type) return '操作记录'
  const map: Record<string, string> = {
    start: '响应启动',
    complete: '响应完成',
    suspend: '响应暂停',
    resume: '响应恢复',
    upgrade: '响应升级',
    cancel: '响应取消',
    task: data.taskName ? `任务: ${data.taskName}` : '任务操作',
    task_complete: data.taskName ? `任务完成: ${data.taskName}` : '任务完成',
    task_start: data.taskName ? `任务开始: ${data.taskName}` : '任务开始',
    response_start: '应急响应启动',
    response_upgrade: '应急响应升级',
    response_cancel: '应急响应取消'
  }
  return map[type] || '操作记录'
}

// 获取记录内容
const getRecordContent = (type: string, data: any) => {
  if (!data) return ''
  
  // 根据不同类型返回不同的内容
  switch (type) {
    case 'start':
    case 'response_start':
      return data.reason || data.comment || '应急响应已启动'
    case 'complete':
      return data.result || data.comment || '响应已完成'
    case 'suspend':
      return data.reason || data.comment || '响应已暂停'
    case 'resume':
      return data.reason || data.comment || '响应已恢复'
    case 'upgrade':
    case 'response_upgrade':
      return data.reason || data.comment || `响应级别升级至 ${data.newResponseLevel || data.responseLevel || ''}级`
    case 'cancel':
    case 'response_cancel':
      return data.reason || data.comment || '响应已取消'
    case 'task':
    case 'task_complete':
    case 'task_start':
      return data.result || data.comment || data.content || data.description || '任务操作'
    default:
      return data.comment || data.content || data.description || data.reason || JSON.stringify(data)
  }
}

// 获取操作人
const getRecordOperator = (data: any) => {
  if (!data) return ''
  return data.operator || data.operatorName || data.creator || data.creatorName || data.createdBy || '-'
}

// 获取任务状态标签
const getTaskStatusLabel = (status: string | undefined): string => {
  if (!status) return '-'
  const statusMap: Record<string, string> = {
    pending: '待处理',
    processing: '处理中',
    completed: '已完成',
    suspended: '已暂停',
    cancelled: '已取消'
  }
  return statusMap[status] || status
}

// 获取任务状态标签类型
const getTaskStatusTagType = (status: string | undefined): 'success' | 'info' | 'warning' | 'danger' => {
  if (!status) return 'info'
  const map: Record<string, 'success' | 'info' | 'warning' | 'danger'> = {
    pending: 'info',
    processing: 'warning',
    completed: 'success',
    suspended: 'info',
    cancelled: 'danger'
  }
  return map[status] || 'info'
}

/** 加载时间轴数据 */
const loadTimeline = async (pageNo = 1, pageSize = 100) => {
  if (!props.responseId) {
    timelineList.value = []
    return
  }
  
  loading.value = true
  try {
    const res: any = await ResponseApi.getResponseTimeline(props.responseId, {
      pageNo,
      pageSize
    })
    
    // 兼容不同的数据结构
    if (Array.isArray(res)) {
      timelineList.value = res
    } else if (res?.list) {
      timelineList.value = res.list
    } else if (res?.records) {
      timelineList.value = res.records
    } else if (res?.data) {
      timelineList.value = Array.isArray(res.data) ? res.data : []
    } else {
      timelineList.value = []
    }
    
    // 按时间倒序排列（最新的在前）
    timelineList.value.sort((a, b) => {
      const timeA = new Date(a.timestamp || a.createTime || a.createdAt || 0).getTime()
      const timeB = new Date(b.timestamp || b.createTime || b.createdAt || 0).getTime()
      return timeB - timeA
    })
  } catch (error) {
    console.error('加载时间轴失败:', error)
    timelineList.value = []
  } finally {
    loading.value = false
  }
}

// 监听 responseId 变化
watch(() => props.responseId, (newId, oldId) => {
  if (newId && newId !== oldId) {
    loadTimeline()
  } else if (!newId) {
    timelineList.value = []
  }
}, { immediate: true })

// 暴露刷新方法
defineExpose({
  loadTimeline
})
</script>

<style lang="scss" scoped>
.response-timeline-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #fff;
  padding:10px 24px;

  .card-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-bottom: 16px;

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

  .header-divider {
    height: 1px;
    background: #e4e7ed;
    margin-bottom: 16px;
  }

  .card-content {
    flex: 1;
    overflow-y: auto;
  }

  .empty-timeline {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 200px;
  }

  .timeline-container {
    :deep(.el-timeline) {
      padding-left: 0;

      .el-timeline-item {
        padding-bottom: 20px;

        .el-timeline-item__timestamp {
          color: #909399;
          font-size: 12px;
          margin-bottom: 8px;
        }
      }
    }
  }

  .timeline-record-card {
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
        flex: 1;
        min-width: 0;

        .mr-5px {
          margin-right: 5px;
        }
      }
    }

    .record-content {
      color: #606266;
      line-height: 1.6;
      margin-bottom: 8px;
      word-break: break-word;
      white-space: pre-wrap;
    }

    .record-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 8px;
      border-top: 1px solid #f0f0f0;
      font-size: 12px;
      color: #909399;

      .record-user,
      .record-duration {
        display: flex;
        align-items: center;

        .mr-5px {
          margin-right: 5px;
        }
      }
    }

    .record-task-info {
      display: flex;
      gap: 8px;
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px solid #f0f0f0;
    }
  }
}
</style>

