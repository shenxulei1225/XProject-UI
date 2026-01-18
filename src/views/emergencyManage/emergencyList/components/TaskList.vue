<template>
  <div class="card-content">
    <div v-if="tasks.length === 0 && !loading" class="empty-tasks">
      <el-empty description="暂无任务" :image-size="80" />
    </div>

    <div v-else class="task-list">
      <template v-for="task in taskTree" :key="task.id">
        <div
          class="task-item"
          :class="{
            'task-completed': task.status === 'completed',
            'task-pending': task.status === 'pending' || task.status === 'UNASSIGNED',
            'task-processing': task.status === 'processing' || task.status === 'in_progress'
          }"
        >
          <div class="task-header">
            <div class="task-info">
              <el-button
                v-if="task.children && task.children.length > 0"
                link
                type="primary"
                size="small"
                @click="toggleTaskExpand(task.id)"
                class="task-expand-btn"
                style="padding: 0; margin-right: 4px;"
              >
                <Icon :icon="isTaskExpanded(task.id) ? 'ep:arrow-down' : 'ep:arrow-right'" />
              </el-button>
              <el-tag :type="getTaskStatusTagType(task.status)" size="small" class="task-status-tag">
                {{ getTaskStatusLabel(task.status) }}
              </el-tag>
              <span class="task-name">
                {{ task.title || task.name || task.taskName || '未命名任务' }}
              </span>
              <span
                v-if="shouldShowTimeRemaining(task)"
                class="task-time-remaining"
                :class="{ 'time-overdue': isTimeOverdue(task.dueTime) }"
              >
                {{ getTimeRemaining(task.dueTime) }}
              </span>
            </div>
            <div class="task-actions">
              <el-button
                v-if="canTerminateTask(task)"
                type="danger"
                size="small"
                @click="$emit('terminate-task', task)"
              >
                终止
              </el-button>
              <el-button
                v-if="canStartTask(task)"
                type="primary"
                size="small"
                @click="$emit('start-task', task)"
              >
                开始
              </el-button>
              <el-button
                v-if="canCompleteTask(task)"
                type="success"
                size="small"
                @click="$emit('complete-task', task)"
              >
                完成
              </el-button>
            </div>
          </div>
          <div class="task-content">
            <div v-if="task.content || task.description" class="task-description">
              {{ task.content || task.description }}
            </div>
            <div class="task-meta">
              <span v-if="task.assignee" class="task-meta-item">
                <Icon icon="ep:user" />
                执行人: {{ task.assigneeName || task.assignee }}
              </span>
              <span v-if="task.dueTime" class="task-meta-item">
                <Icon icon="ep:clock" />
                截止时间: {{ formatDate(new Date(task.dueTime)) }}
              </span>
              <span v-if="task.taskCode" class="task-meta-item">
                <Icon icon="ep:document" />
                任务编号: {{ task.taskCode }}
              </span>
            </div>
          </div>
        </div>

        <template v-if="task.children && task.children.length > 0 && isTaskExpanded(task.id)">
          <div
            v-for="child in task.children"
            :key="child.id"
            class="task-item task-child"
            :class="{
              'task-completed': child.status === 'completed',
              'task-pending': child.status === 'pending' || child.status === 'UNASSIGNED',
              'task-processing': child.status === 'processing' || child.status === 'in_progress'
            }"
          >
            <div class="task-header">
              <div class="task-info">
                <el-tag :type="getTaskStatusTagType(child.status)" size="small" class="task-status-tag">
                  {{ getTaskStatusLabel(child.status) }}
                </el-tag>
                <span class="task-name" style="font-size: 14px;">
                  {{ child.taskType === 'COMMAND_STEP' ? '指令-' : '' }}
                  {{ child.title || child.name || child.taskName || '未命名任务' }}
                </span>
                <span
                  v-if="shouldShowTimeRemaining(child)"
                  class="task-time-remaining"
                  :class="{ 'time-overdue': isTimeOverdue(child.dueTime) }"
                >
                  {{ getTimeRemaining(child.dueTime) }}
                </span>
              </div>
              <div class="task-actions">
                <el-button
                  v-if="canTerminateTask(child)"
                  type="danger"
                  size="small"
                  @click="$emit('terminate-task', child)"
                >
                  终止
                </el-button>
                <el-button
                  v-if="canStartTask(child)"
                  type="primary"
                  size="small"
                  @click="$emit('start-task', child)"
                >
                  开始
                </el-button>
                <el-button
                  v-if="canCompleteTask(child)"
                  type="success"
                  size="small"
                  @click="$emit('complete-task', child)"
                >
                  完成
                </el-button>
                <el-button
                  v-if="canFillForm(child)"
                  type="primary"
                  size="small"
                  @click="$emit('fill-form', child)"
                >
                  填报
                </el-button>
              </div>
            </div>
            <div class="task-content">
              <div v-if="child.content || child.description" class="task-description">
                {{ child.content || child.description }}
              </div>
            </div>
          </div>
        </template>
      </template>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { formatDate } from '@/utils/formatTime'

interface TaskItem {
  id: number
  status?: string
  title?: string
  name?: string
  taskName?: string
  content?: string
  description?: string
  assignee?: string
  assigneeName?: string
  dueTime?: string | number | Date
  taskCode?: string
  taskType?: string
  parentId?: number
  children?: TaskItem[]
}

const props = defineProps<{
  tasks: TaskItem[]
  taskTree: TaskItem[]
  loading: boolean
  canStartTask: (task: TaskItem) => boolean
  canCompleteTask: (task: TaskItem) => boolean
  canTerminateTask: (task: TaskItem) => boolean
  canFillForm: (task: TaskItem) => boolean
  getTaskStatusLabel: (status: string | undefined) => string
  getTaskStatusTagType: (status: string | undefined) => 'success' | 'info' | 'warning' | 'danger'
}>()

defineEmits<{
  (e: 'start-task', task: TaskItem): void
  (e: 'complete-task', task: TaskItem): void
  (e: 'terminate-task', task: TaskItem): void
  (e: 'fill-form', task: TaskItem): void
}>()

const expandedTasks = ref<Set<number>>(new Set())

const toggleTaskExpand = (taskId: number) => {
  if (expandedTasks.value.has(taskId)) {
    expandedTasks.value.delete(taskId)
  } else {
    expandedTasks.value.add(taskId)
  }
}

const isTaskExpanded = (taskId: number): boolean => {
  return expandedTasks.value.has(taskId)
}

const timeRefreshTrigger = ref(0)
let timeRefreshTimer: ReturnType<typeof setInterval> | null = null

const shouldShowTimeRemaining = (task: TaskItem): boolean => {
  if (!task.dueTime) return false
  const status = task.status
  if (status === 'completed' || status === 'terminated' || status === 'cancelled') {
    return false
  }
  return true
}

const isTimeOverdue = (dueTime: string | number | Date | undefined): boolean => {
  if (!dueTime) return false
  const due = new Date(dueTime).getTime()
  const now = Date.now()
  return now > due
}

const getTimeRemaining = (dueTime: string | number | Date | undefined): string => {
  if (!dueTime) return ''

  timeRefreshTrigger.value

  const due = new Date(dueTime).getTime()
  const now = Date.now()
  const diff = due - now

  if (diff <= 0) {
    const overdueDiff = Math.abs(diff)
    const overdueDays = Math.floor(overdueDiff / (1000 * 60 * 60 * 24))
    const overdueHours = Math.floor((overdueDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
    const overdueMinutes = Math.floor((overdueDiff % (1000 * 60 * 60)) / (1000 * 60))

    if (overdueDays > 0) {
      return `已超时 ${overdueDays}天${overdueHours}小时`
    } else if (overdueHours > 0) {
      return `已超时 ${overdueHours}小时${overdueMinutes}分钟`
    } else {
      return `已超时 ${overdueMinutes}分钟`
    }
  } else {
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    const seconds = Math.floor((diff % (1000 * 60)) / 1000)

    if (days > 0) {
      return `剩余 ${days}天${hours}小时`
    } else if (hours > 0) {
      return `剩余 ${hours}小时${minutes}分钟`
    } else if (minutes > 0) {
      return `剩余 ${minutes}分钟${seconds}秒`
    } else {
      return `剩余 ${seconds}秒`
    }
  }
}

const startTimeRefresh = () => {
  if (timeRefreshTimer) {
    clearInterval(timeRefreshTimer)
  }

  timeRefreshTimer = setInterval(() => {
    timeRefreshTrigger.value = Date.now()
  }, 1000)
}

const stopTimeRefresh = () => {
  if (timeRefreshTimer) {
    clearInterval(timeRefreshTimer)
    timeRefreshTimer = null
  }
}

// 有子节点的任务默认展开
const initExpandedTasks = () => {
  const next = new Set<number>()
  const traverse = (nodes: TaskItem[]) => {
    nodes.forEach(node => {
      if (node.children && node.children.length > 0) {
        next.add(node.id)
        traverse(node.children)
      }
    })
  }
  traverse(props.taskTree || [])
  expandedTasks.value = next
}

watch(
  () => props.taskTree,
  () => {
    initExpandedTasks()
  },
  { immediate: true, deep: true }
)

watch(
  () => props.tasks,
  () => {
    const hasTasksWithDueTime = props.tasks.some(task => task.dueTime)
    if (hasTasksWithDueTime) {
      startTimeRefresh()
    } else {
      stopTimeRefresh()
    }
  },
  { immediate: true, deep: true }
)

onUnmounted(() => {
  stopTimeRefresh()
})
</script>


