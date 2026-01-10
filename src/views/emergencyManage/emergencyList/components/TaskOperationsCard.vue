<template>
  <div class="task-operations-card" v-loading="loading">
    <div class="card-header">
      <div class="header-left">
        <Icon icon="ep:list" class="header-icon" />
        <span class="header-title">任务操作</span>
        <span class="badge-text">待处理
          <span style="color: #fff;background-color: #f56c6c;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          display: inline-block;
          text-align: center;
          line-height: 20px;">{{ taskStats.pending }}</span>
        </span>
      </div>
      <div class="header-actions">
        <el-button
          type="primary"
          size="small"
          @click="openReportDialog"
        >
          上报信息
        </el-button>
        <el-button
          type="primary"
          size="small"
          @click="openUpgradeResponseDialog"
        >
          响应等级调整
        </el-button>
      </div>
    </div>
    <div class="header-divider"></div>

    <div class="card-content">
      <div v-if="tasks.length === 0 && !loading" class="empty-tasks">
        <el-empty description="暂无任务" :image-size="80" />
      </div>

      <div v-else class="task-list">
      <div
        v-for="task in tasks"
        :key="task.id"
        class="task-item"
        :class="{ 
          'task-completed': task.status === 'completed', 
          'task-pending': task.status === 'pending' || task.status === 'UNASSIGNED', 
          'task-processing': task.status === 'processing' || task.status === 'in_progress' 
        }"
      >
        <div class="task-header">
          <div class="task-info">
            <el-tag :type="getTaskStatusTagType(task.status)" size="small" class="task-status-tag">
              {{ getTaskStatusLabel(task.status) }}
            </el-tag>
            <span class="task-name">{{ task.title || task.name || task.taskName || '未命名任务' }}</span>
          </div>
          <div class="task-actions">
            <el-button
              v-if="canOperateTask(task)"
              link
              type="primary"
              size="small"
              @click="openTaskDialog(task, 'operate')"
            >
              操作
            </el-button>
            <el-button
              link
              type="info"
              size="small"
              @click="openTaskDialog(task, 'detail')"
            >
              详情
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
    </div>
    </div>

    <!-- 任务操作/详情对话框 -->
    <el-dialog
      v-model="taskDialogVisible"
      :title="taskDialogTitle"
      width="700px"
      :close-on-click-modal="false"
    >
      <div v-if="currentTask">
        <!-- 任务详情 -->
        <el-descriptions v-if="dialogMode === 'detail'" :column="2" border size="default">
          <el-descriptions-item label="任务名称" :span="2">
            {{ currentTask.title || currentTask.name || currentTask.taskName || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="任务编号">
            {{ currentTask.taskCode || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="任务类型">
            {{ currentTask.taskType || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="任务状态">
            <el-tag :type="getTaskStatusTagType(currentTask.status)">
              {{ getTaskStatusLabel(currentTask.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="优先级">
            <el-tag :type="getPriorityTagType(currentTask.priority)">
              {{ getPriorityLabel(currentTask.priority) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="执行人">
            {{ currentTask.assigneeName || currentTask.assignee || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="创建时间">
            {{ currentTask.createTime ? formatDate(new Date(currentTask.createTime)) : '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="开始时间">
            {{ currentTask.startTime ? formatDate(new Date(currentTask.startTime)) : '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="完成时间">
            {{ currentTask.completeTime ? formatDate(new Date(currentTask.completeTime)) : '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="截止时间">
            {{ currentTask.dueTime ? formatDate(new Date(currentTask.dueTime)) : '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="任务阶段">
            {{ currentTask.stage === 'WARNING' ? '预警' : currentTask.stage === 'RESPONSE' ? '响应' : currentTask.stage || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="是否关键">
            {{ currentTask.isKey ? '是' : '否' }}
          </el-descriptions-item>
          <el-descriptions-item label="任务内容" :span="2">
            <div class="task-description-content">{{ currentTask.content || currentTask.description || '-' }}</div>
          </el-descriptions-item>
          <el-descriptions-item v-if="currentTask.executionRecords" label="执行记录" :span="2">
            <div class="task-description-content">{{ JSON.stringify(currentTask.executionRecords) }}</div>
          </el-descriptions-item>
        </el-descriptions>

        <!-- 任务操作表单 -->
        <el-form
          v-else-if="dialogMode === 'operate'"
          ref="taskFormRef"
          :model="taskForm"
          :rules="taskRules"
          label-width="100px"
        >
          <el-form-item label="任务名称">
            <el-input :value="currentTask?.title || currentTask?.name || currentTask?.taskName || ''" disabled />
          </el-form-item>
          <el-form-item label="当前状态">
            <el-tag :type="getTaskStatusTagType(currentTask.status)">
              {{ getTaskStatusLabel(currentTask.status) }}
            </el-tag>
          </el-form-item>
          <el-form-item v-if="currentTask.status === 'pending' || currentTask.status === 'UNASSIGNED' || currentTask.status === 'processing' || currentTask.status === 'in_progress'" label="操作类型" prop="action">
            <el-select v-model="taskForm.action" placeholder="请选择操作" style="width: 100%">
              <el-option label="开始任务" value="start" :disabled="currentTask.status !== 'pending' && currentTask.status !== 'UNASSIGNED'" />
              <el-option label="完成任务" value="complete" :disabled="currentTask.status === 'completed' || currentTask.status === 'terminated'" />
              <el-option label="终止任务" value="terminate" :disabled="currentTask.status === 'completed' || currentTask.status === 'terminated'" />
            </el-select>
          </el-form-item>
          <el-form-item v-if="taskForm.action === 'complete'" label="完成说明" prop="result">
            <el-input
              v-model="taskForm.result"
              type="textarea"
              :rows="4"
              placeholder="请输入任务完成说明"
            />
          </el-form-item>
          <el-form-item v-if="taskForm.action === 'terminate'" label="终止原因" prop="result">
            <el-input
              v-model="taskForm.result"
              type="textarea"
              :rows="4"
              placeholder="请输入终止原因（必填）"
            />
          </el-form-item>
          <el-form-item v-if="taskForm.action === 'complete'" label="及时上报记录">
            <el-input
              v-model="taskForm.timelyReport"
              type="textarea"
              :rows="3"
              placeholder="请输入及时上报记录内容（选填）"
            />
          </el-form-item>
          <el-form-item v-if="taskForm.action !== 'start'" label="备注">
            <el-input
              v-model="taskForm.remark"
              type="textarea"
              :rows="3"
              placeholder="请输入备注（选填）"
            />
          </el-form-item>
        </el-form>
      </div>

      <template #footer>
        <el-button @click="taskDialogVisible = false">取 消</el-button>
        <el-button
          v-if="dialogMode === 'operate'"
          type="primary"
          @click="submitTaskOperation"
          :loading="taskOperationLoading"
        >
          确 定
        </el-button>
      </template>
    </el-dialog>

    <!-- 上报信息对话框 -->
    <el-dialog
      v-model="reportDialogVisible"
      title="上报信息"
      width="700px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="reportFormRef"
        :model="reportForm"
        :rules="reportRules"
        label-width="120px"
      >
        <el-form-item label="上报分类" prop="reportCategory">
          <el-select
            v-model="reportForm.reportCategory"
            placeholder="请选择上报分类"
            style="width: 100%"
          >
            <el-option label="内部上报" value="INTERNAL" />
            <el-option label="外部上报" value="EXTERNAL" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="reportForm.reportCategory === 'EXTERNAL'" label="上报单位">
          <el-input
            v-model="reportForm.reportOrgName"
            placeholder="请输入上报单位（选填）"
          />
        </el-form-item>
        <el-form-item v-if="reportForm.reportCategory === 'EXTERNAL'" label="上报人姓名">
          <el-input
            v-model="reportForm.reporterName"
            placeholder="请输入上报人姓名（选填）"
          />
        </el-form-item>
        <el-form-item v-if="reportForm.reportCategory === 'EXTERNAL'" label="联系方式">
          <el-input
            v-model="reportForm.reporterContact"
            placeholder="请输入联系方式（选填）"
          />
        </el-form-item>
        <el-form-item label="上报内容" prop="content">
          <el-input
            v-model="reportForm.content"
            type="textarea"
            :rows="6"
            placeholder="请输入上报内容"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="reportDialogVisible = false">取 消</el-button>
        <el-button
          type="primary"
          @click="submitReport"
          :loading="reportLoading"
        >
          确 定
        </el-button>
      </template>
    </el-dialog>

    <!-- 响应等级变化对话框 -->
    <el-dialog
      v-model="upgradeResponseDialogVisible"
      title="响应等级变化"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="upgradeResponseFormRef"
        :model="upgradeResponseForm"
        :rules="upgradeResponseRules"
        label-width="120px"
      >
        <el-form-item label="当前响应级别">
          <el-tag type="info">{{ props.responseInfo?.responseLevel || '-' }}</el-tag>
        </el-form-item>
        <el-form-item label="新的响应级别" prop="newResponseLevel">
          <el-select
            v-model="upgradeResponseForm.newResponseLevel"
            placeholder="请选择新的响应级别"
            style="width: 100%"
            clearable
          >
            <el-option
              v-for="dict in responseLevelOptions"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="升级原因">
          <el-input
            v-model="upgradeResponseForm.reason"
            type="textarea"
            :rows="4"
            placeholder="请输入升级原因（选填）"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="upgradeResponseDialogVisible = false">取 消</el-button>
        <el-button
          type="primary"
          @click="submitUpgradeResponse"
          :loading="upgradeResponseLoading"
        >
          确 定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { formatDate } from '@/utils/formatTime'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { getStrDictOptions, DICT_TYPE } from '@/utils/dict'
import * as TaskApi from '@/api/emergency/task'
import * as EventApi from '@/api/emergency/event'
import * as ResponseApi from '@/api/emergency/responses'

defineOptions({ name: 'TaskOperationsCard' })

interface Props {
  eventId: number
  responseId?: number
  responseStatus?: string
  responseInfo?: {
    id?: number
    responseNo?: string
    responseLevel?: string
    status?: string
  } | null
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'success'): void
}>()

const loading = ref(false)
const tasks = ref<any[]>([])

// 任务统计
const taskStats = computed(() => {
  return {
    total: tasks.value.length,
    pending: tasks.value.filter(t => t.status === 'pending' || t.status === 'UNASSIGNED' || t.status === 'processing' || t.status === 'in_progress').length,
    completed: tasks.value.filter(t => t.status === 'completed').length,
    terminated: tasks.value.filter(t => t.status === 'terminated').length
  }
})

// 任务对话框
const taskDialogVisible = ref(false)
const dialogMode = ref<'detail' | 'operate'>('detail')
const currentTask = ref<any>(null)
const taskFormRef = ref<FormInstance>()
const taskOperationLoading = ref(false)

const taskForm = reactive({
  action: '',
  result: '',
  remark: '',
  timelyReport: ''
})

const taskRules = reactive<FormRules>({
  action: [{ required: true, message: '请选择操作类型', trigger: 'change' }],
  result: [
    {
      validator: (_rule, value, callback) => {
        if (taskForm.action === 'complete' && !value?.trim()) {
          callback(new Error('完成任务时，完成说明不能为空'))
        } else if (taskForm.action === 'terminate' && !value?.trim()) {
          callback(new Error('终止任务时，终止原因不能为空'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
})

const taskDialogTitle = computed(() => {
  if (dialogMode.value === 'detail') {
    return '任务详情'
  }
  return '任务操作'
})

/** 加载任务列表 */
const loadTasks = async () => {
  if (!props.eventId) {
    tasks.value = []
    return
  }

  loading.value = true
  try {
    // 使用新接口通过事件ID获取任务列表
    const data: any = await TaskApi.getTasksByEventId({
      eventId: props.eventId,
      stage: 2, // 只获取响应阶段的任务
      groupByStage: true // 不需要分组
    })
    
    // 处理返回的数据结构
    if (data?.allTasks) {
      const result = data.allTasks
      // 新接口返回 allTasks 数组
      if (result?.allTasks && Array.isArray(result.allTasks)) {
        tasks.value = result.allTasks
      } else if (Array.isArray(result)) {
        tasks.value = result
      } else {
        tasks.value = []
      }
    } else if (Array.isArray(data)) {
      tasks.value = data
    } else {
      tasks.value = []
    }
  } catch (error: any) {
    console.error('加载任务列表失败:', error)
    ElMessage.error(error?.msg || '加载任务列表失败')
    tasks.value = []
  } finally {
    loading.value = false
  }
}

/** 获取任务状态标签 */
const getTaskStatusLabel = (status: string | undefined): string => {
  if (!status) return '未知'
  const statusMap: Record<string, string> = {
    UNASSIGNED: '未分配',
    pending: '待处理',
    processing: '处理中',
    in_progress: '处理中',
    completed: '已完成',
    terminated: '已终止',
    suspended: '已暂停',
    cancelled: '已取消'
  }
  return statusMap[status] || status
}

/** 获取任务状态标签类型 */
const getTaskStatusTagType = (status: string | undefined): 'success' | 'info' | 'warning' | 'danger' => {
  if (!status) return 'info'
  const map: Record<string, 'success' | 'info' | 'warning' | 'danger'> = {
    UNASSIGNED: 'info',
    pending: 'info',
    processing: 'warning',
    in_progress: 'warning',
    completed: 'success',
    terminated: 'danger',
    suspended: 'info',
    cancelled: 'danger'
  }
  return map[status] || 'info'
}

/** 获取优先级标签 */
const getPriorityLabel = (priority: string | number | undefined): string => {
  if (priority === undefined || priority === null) return '普通'
  const priorityMap: Record<string | number, string> = {
    LOW: '低',
    NORMAL: '普通',
    HIGH: '高',
    URGENT: '紧急',
    low: '低',
    normal: '普通',
    high: '高',
    urgent: '紧急',
    1: '低',
    2: '普通',
    3: '高',
    4: '紧急'
  }
  return priorityMap[priority] || String(priority)
}

/** 获取优先级标签类型 */
const getPriorityTagType = (priority: string | number | undefined): 'success' | 'info' | 'warning' | 'danger' => {
  if (priority === undefined || priority === null) return 'info'
  const map: Record<string | number, 'success' | 'info' | 'warning' | 'danger'> = {
    LOW: 'info',
    NORMAL: 'info',
    HIGH: 'warning',
    URGENT: 'danger',
    low: 'info',
    normal: 'info',
    high: 'warning',
    urgent: 'danger',
    1: 'info',
    2: 'info',
    3: 'warning',
    4: 'danger'
  }
  return map[priority] || 'info'
}

/** 是否可以操作任务 */
const canOperateTask = (task: any): boolean => {
  const status = task.status
  return status === 'pending' || status === 'UNASSIGNED' || status === 'processing' || status === 'in_progress'
}

/** 打开任务对话框 */
const openTaskDialog = (task: any, mode: 'detail' | 'operate') => {
  currentTask.value = task
  dialogMode.value = mode
  taskForm.action = ''
  taskForm.result = ''
  taskForm.remark = ''
  taskForm.timelyReport = ''
  taskFormRef.value?.clearValidate()
  taskDialogVisible.value = true
}

/** 提交任务操作 */
const submitTaskOperation = async () => {
  if (!taskFormRef.value) return
  
  const valid = await taskFormRef.value.validate()
  if (!valid) return

  if (!currentTask.value?.id) {
    ElMessage.error('缺少任务信息')
    return
  }

  taskOperationLoading.value = true
  try {
    if (taskForm.action === 'start') {
      await TaskApi.startTask(currentTask.value.id)
      ElMessage.success('任务开始成功')
    } else if (taskForm.action === 'complete') {
      if (!taskForm.result?.trim()) {
        ElMessage.error('完成任务时，完成说明不能为空')
        return
      }
      const payload: any = {
        comment: taskForm.result.trim()
      }
      if (taskForm.timelyReport?.trim()) {
        payload.timelyReport = taskForm.timelyReport.trim()
      }
      await TaskApi.completeTask(currentTask.value.id, payload)
      ElMessage.success('任务完成成功')
    } else if (taskForm.action === 'terminate') {
      if (!taskForm.result?.trim()) {
        ElMessage.error('终止任务时，终止原因不能为空')
        return
      }
      const payload = {
        reason: taskForm.result.trim()
      }
      await TaskApi.terminateTask(currentTask.value.id, payload)
      ElMessage.success('任务终止成功')
    }
    
    taskDialogVisible.value = false
    // 重新加载任务列表
    await loadTasks()
    emit('success')
  } catch (error: any) {
    ElMessage.error(error?.msg || error?.message || '任务操作失败，请稍后重试')
    console.error(error)
  } finally {
    taskOperationLoading.value = false
  }
}

// 是否可以升级响应（已有响应且状态为执行中）
const canUpgradeResponse = computed(() => {
  const response = props.responseInfo
  return response && response.responseNo && response.status === 'executing'
})

// 响应级别选项（I/II/III/IV/V）
const responseLevelOptions = computed(() => {
  const dictOptions = getStrDictOptions(DICT_TYPE.ROMAN_NUMBER)
  const romanMap: Record<string, { value: string; label: string }> = {
    '1': { value: 'I', label: 'I级' },
    '2': { value: 'II', label: 'II级' },
    '3': { value: 'III', label: 'III级' },
    '4': { value: 'IV', label: 'IV级' },
    '5': { value: 'V', label: 'V级' },
    'I': { value: 'I', label: 'I级' },
    'II': { value: 'II', label: 'II级' },
    'III': { value: 'III', label: 'III级' },
    'IV': { value: 'IV', label: 'IV级' },
    'V': { value: 'V', label: 'V级' }
  }
  
  if (dictOptions && dictOptions.length > 0) {
    return dictOptions
      .map(item => {
        const numValue = String(item.value)
        if (romanMap[numValue]) {
          return romanMap[numValue]
        }
        if (['I', 'II', 'III', 'IV', 'V'].includes(numValue)) {
          return { value: numValue, label: item.label || `${numValue}级` }
        }
        return null
      })
      .filter((item): item is { value: string; label: string } => item !== null)
  }
  
  return [
    { value: 'I', label: 'I级' },
    { value: 'II', label: 'II级' },
    { value: 'III', label: 'III级' },
    { value: 'IV', label: 'IV级' },
    { value: 'V', label: 'V级' }
  ]
})

// 上报信息相关
const reportDialogVisible = ref(false)
const reportFormRef = ref<FormInstance>()
const reportLoading = ref(false)
const reportForm = reactive<{
  reportCategory: string
  content: string
  reportOrgName?: string
  reporterName?: string
  reporterContact?: string
}>({
  reportCategory: 'INTERNAL',
  content: '',
  reportOrgName: '',
  reporterName: '',
  reporterContact: ''
})

const reportRules = reactive<FormRules>({
  reportCategory: [{ required: true, message: '上报分类不能为空', trigger: 'change' }],
  content: [{ required: true, message: '上报内容不能为空', trigger: 'blur' }]
})

const openReportDialog = () => {
  if (!props.eventId) {
    ElMessage.error('缺少事件ID，无法上报信息')
    return
  }
  reportForm.reportCategory = 'INTERNAL'
  reportForm.content = ''
  reportForm.reportOrgName = ''
  reportForm.reporterName = ''
  reportForm.reporterContact = ''
  reportFormRef.value?.clearValidate()
  reportDialogVisible.value = true
}

const submitReport = async () => {
  if (!reportFormRef.value) return
  const valid = await reportFormRef.value.validate()
  if (!valid) return
  
  if (!props.eventId) {
    ElMessage.error('缺少事件ID，无法上报信息')
    return
  }

  reportLoading.value = true
  try {
    const payload: any = {
      reportCategory: reportForm.reportCategory,
      content: reportForm.content
    }
    // 外部上报时添加额外字段
    if (reportForm.reportCategory === 'EXTERNAL') {
      if (reportForm.reportOrgName) {
        payload.reportOrgName = reportForm.reportOrgName
      }
      if (reportForm.reporterName) {
        payload.reporterName = reportForm.reporterName
      }
      if (reportForm.reporterContact) {
        payload.reporterContact = reportForm.reporterContact
      }
    }
    await EventApi.appendEventReportById(props.eventId, payload)
    ElMessage.success('上报信息成功')
    reportDialogVisible.value = false
    emit('success')
  } catch (error: any) {
    ElMessage.error(error?.msg || '上报信息失败，请稍后重试')
    console.error(error)
  } finally {
    reportLoading.value = false
  }
}

// 响应等级变化相关
const upgradeResponseDialogVisible = ref(false)
const upgradeResponseFormRef = ref<FormInstance>()
const upgradeResponseLoading = ref(false)
const upgradeResponseForm = reactive<{
  responseNo: string
  newResponseLevel: string
  reason: string
}>({
  responseNo: '',
  newResponseLevel: '',
  reason: ''
})

const upgradeResponseRules = reactive<FormRules>({
  newResponseLevel: [{ required: true, message: '请选择新的响应级别', trigger: 'change' }]
})

const openUpgradeResponseDialog = () => {
  const response = props.responseInfo
  if (!response?.responseNo) {
    ElMessage.error('缺少响应编号')
    return
  }
  upgradeResponseForm.responseNo = response.responseNo
  upgradeResponseForm.newResponseLevel = ''
  upgradeResponseForm.reason = ''
  upgradeResponseFormRef.value?.clearValidate()
  upgradeResponseDialogVisible.value = true
}

const submitUpgradeResponse = async () => {
  if (!upgradeResponseFormRef.value) return
  const valid = await upgradeResponseFormRef.value.validate()
  if (!valid) return
  
  if (!upgradeResponseForm.responseNo) {
    ElMessage.error('缺少响应编号，无法升级响应')
    return
  }

  upgradeResponseLoading.value = true
  try {
    const payload: {
      newResponseLevel: string
      reason: string
    } = {
      newResponseLevel: upgradeResponseForm.newResponseLevel,
      reason: upgradeResponseForm.reason || ''
    }
    
    await ResponseApi.upgradeResponse(upgradeResponseForm.responseNo, payload)
    ElMessage.success('响应等级变化成功')
    upgradeResponseDialogVisible.value = false
    emit('success')
  } catch (error: any) {
    ElMessage.error(error?.msg || '响应等级变化失败，请稍后重试')
    console.error(error)
  } finally {
    upgradeResponseLoading.value = false
  }
}

// 监听eventId变化
watch(
  () => props.eventId,
  () => {
    if (props.eventId) {
      loadTasks()
    } else {
      tasks.value = []
    }
  },
  { immediate: true }
)
</script>

<style lang="scss" scoped>
.task-operations-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  padding:10px 24px;

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 16px;

    .header-left {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
    }

    .header-icon {
      font-size: 18px;
      color: #409eff;
    }

    .header-title {
      font-size: 16px;
      font-weight: 600;
      color: #303133;
    }

    .badge-text {
      font-size: 12px;
      color: #909399;
      margin-left: 8px;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .task-badge {
      .badge-text {
        font-size: 12px;
        color: #909399;
      }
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

  .empty-tasks {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 200px;
  }

  .task-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .task-item {
    padding: 16px;
    background: #fff;
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    transition: all 0.3s;

    &:hover {
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      border-color: #409eff;
    }

    &.task-pending {
      border-left: 4px solid #909399;
    }

    &.task-processing {
      border-left: 4px solid #e6a23c;
    }

    &.task-completed {
      border-left: 4px solid #67c23a;
      background: #f5f7fa;
    }

    .task-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;

      .task-info {
        display: flex;
        align-items: center;
        gap: 12px;
        flex: 1;
        min-width: 0;

        .task-status-tag {
          flex-shrink: 0;
        }

        .task-name {
          font-size: 15px;
          font-weight: 600;
          color: #303133;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
      }

      .task-actions {
        display: flex;
        gap: 8px;
        flex-shrink: 0;
      }
    }

    .task-content {
      .task-description {
        color: #606266;
        line-height: 1.6;
        margin-bottom: 12px;
        word-break: break-word;
        display: -webkit-box;
        line-clamp: 2;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .task-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        font-size: 12px;
        color: #909399;

        .task-meta-item {
          display: flex;
          align-items: center;
          gap: 4px;

          .ep-icon {
            font-size: 14px;
          }
        }
      }
    }
  }

  .task-description-content {
    color: #606266;
    line-height: 1.6;
    word-break: break-word;
    white-space: pre-wrap;
  }
}
</style>

