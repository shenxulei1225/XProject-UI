<template>
  <div class="task-operations-card" v-loading="loading">
    <div class="card-header">
      <div class="header-left">
        <Icon icon="ep:list" class="header-icon" />
        <span class="header-title">{{ responseInfo?.responseNo ? '响应步骤' : '预警步骤' }}</span>
        <span v-if="!isEventTerminated" class="badge-text">待处理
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
          v-if="!isEventTerminated && taskStats.pending === 0"
          type="danger"
          size="small"
          @click="handleEmergencyClose"
        >
          应急终止
        </el-button>
        <el-button v-if="!isEventTerminated" type="primary" size="small" @click="openReportDialog">
          上报信息
        </el-button>
        <el-button
          v-if="!isEventTerminated && currentEventStatus === 'warning'"
          type="primary"
          size="small"
          @click="openStartResponseDialog"
        >
          启动响应
        </el-button>
        <el-button
          v-else-if="!isEventTerminated"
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
        <template v-for="task in taskTree" :key="task.id">
          <div class="task-item" :class="{
            'task-completed': task.status === 'completed',
            'task-pending': task.status === 'pending' || task.status === 'UNASSIGNED',
            'task-processing': task.status === 'processing' || task.status === 'in_progress'
          }">
            <div class="task-header">
              <div class="task-info">
                <el-button v-if="task.children && task.children.length > 0" link type="primary" size="small"
                  @click="toggleTaskExpand(task.id)" class="task-expand-btn" style="padding: 0; margin-right: 4px;">
                  <Icon :icon="isTaskExpanded(task.id) ? 'ep:arrow-down' : 'ep:arrow-right'" />
                </el-button>
                <el-tag :type="getTaskStatusTagType(task.status)" size="small" class="task-status-tag">
                  {{ getTaskStatusLabel(task.status) }}
                </el-tag>
                <span class="task-name">{{ task.title || task.name || task.taskName || '未命名任务' }}</span>
                <span v-if="shouldShowTimeRemaining(task)" class="task-time-remaining"
                  :class="{ 'time-overdue': isTimeOverdue(task.dueTime) }">
                  {{ getTimeRemaining(task.dueTime) }}
                </span>
              </div>
              <div class="task-actions">
                <el-button v-if="canTerminateTask(task)" type="danger" size="small"
                  @click="openTerminateTaskDialog(task)">
                  终止
                </el-button>
                <el-button v-if="canStartTask(task)" type="primary" size="small" @click="handleStartTask(task)">
                  开始
                </el-button>
                <el-button v-if="canCompleteTask(task)" type="success" size="small"
                  @click="openCompleteTaskDialog(task)">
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
            <div v-for="child in task.children" :key="child.id" class="task-item task-child" :class="{
              'task-completed': child.status === 'completed',
              'task-pending': child.status === 'pending' || child.status === 'UNASSIGNED',
              'task-processing': child.status === 'processing' || child.status === 'in_progress'
            }">
              <div class="task-header">
                <div class="task-info">
                  <el-tag :type="getTaskStatusTagType(child.status)" size="small" class="task-status-tag">
                    {{ getTaskStatusLabel(child.status) }}
                  </el-tag>
                  <span class="task-name" style="font-size: 14px;">{{ child.taskType === 'COMMAND_STEP' ? '指令-' : ''
                    }}{{ child.title || child.name || child.taskName || '未命名任务' }}</span>
                  <span v-if="shouldShowTimeRemaining(child)" class="task-time-remaining"
                    :class="{ 'time-overdue': isTimeOverdue(child.dueTime) }">
                    {{ getTimeRemaining(child.dueTime) }}
                  </span>
                </div>
                <div class="task-actions">
                  <el-button v-if="canTerminateTask(child)" type="danger" size="small"
                    @click="openTerminateTaskDialog(child)">
                    终止
                  </el-button>
                  <el-button v-if="canStartTask(child)" type="primary" size="small" @click="handleStartTask(child)">
                    开始
                  </el-button>
                  <el-button v-if="canFillForm(child)" type="primary" size="small" @click="openFillFormDialog(child)">
                    填报
                  </el-button>
                  <!-- <el-button v-if="canCompleteTask(child)" type="primary" size="small"
                    @click="openFillFormDialog(child)">
                    填报
                  </el-button> -->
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

    <!-- 完成任务对话框 -->
    <el-dialog v-model="completeTaskDialogVisible" title="完成任务" width="700px" :close-on-click-modal="false">
      <div v-if="currentTask">
        <el-form ref="completeTaskFormRef" :model="completeTaskForm" :rules="completeTaskRules" label-width="100px">
          <el-form-item label="任务名称">
            <el-input :value="currentTask?.title || currentTask?.name || currentTask?.taskName || ''" disabled />
          </el-form-item>
          <el-form-item label="当前状态">
            <el-tag :type="getTaskStatusTagType(currentTask.status)">
              {{ getTaskStatusLabel(currentTask.status) }}
            </el-tag>
          </el-form-item>
          <el-form-item label="完成说明">
            <el-input v-model="completeTaskForm.result" type="textarea" :rows="4" placeholder="请输入任务完成说明（选填）" />
          </el-form-item>
          <el-form-item label="及时上报记录">
            <el-input v-model="completeTaskForm.timelyReport" type="textarea" :rows="3" placeholder="请输入及时上报记录内容（选填）" />
          </el-form-item>
          <el-form-item label="附件上传">
            <UploadFile ref="completeTaskUploadRef" v-model="completeTaskForm.attachments" :file-type="[
              'doc',
              'docx',
              'xls',
              'xlsx',
              'ppt',
              'pptx',
              'txt',
              'pdf',
              'jpg',
              'jpeg',
              'png',
              'gif',
              'mp4',
              'avi',
              'mov',
              'wmv'
            ]" :limit="10" />
          </el-form-item>
        </el-form>
      </div>

      <template #footer>
        <el-button @click="completeTaskDialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="submitCompleteTask" :loading="completeTaskLoading">
          确 定
        </el-button>
      </template>
    </el-dialog>

    <!-- 终止任务对话框 -->
    <el-dialog v-model="terminateTaskDialogVisible" title="终止任务" width="700px" :close-on-click-modal="false">
      <div v-if="currentTask">
        <el-form ref="terminateTaskFormRef" :model="terminateTaskForm" :rules="terminateTaskRules" label-width="100px">
          <el-form-item label="任务名称">
            <el-input :value="currentTask?.title || currentTask?.name || currentTask?.taskName || ''" disabled />
          </el-form-item>
          <el-form-item label="当前状态">
            <el-tag :type="getTaskStatusTagType(currentTask.status)">
              {{ getTaskStatusLabel(currentTask.status) }}
            </el-tag>
          </el-form-item>
          <el-form-item label="终止原因" prop="reason">
            <el-input v-model="terminateTaskForm.reason" type="textarea" :rows="4" placeholder="请输入终止原因（必填）" />
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="terminateTaskForm.remark" type="textarea" :rows="3" placeholder="请输入备注（选填）" />
          </el-form-item>
        </el-form>
      </div>

      <template #footer>
        <el-button @click="terminateTaskDialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="submitTerminateTask" :loading="terminateTaskLoading">
          确 定
        </el-button>
      </template>
    </el-dialog>

    <!-- 上报信息对话框 -->
    <el-dialog v-model="reportDialogVisible" title="上报信息" width="700px" :close-on-click-modal="false">
      <el-form ref="reportFormRef" :model="reportForm" :rules="reportRules" label-width="120px">
        <el-form-item label="上报分类" prop="reportCategory">
          <el-select v-model="reportForm.reportCategory" placeholder="请选择上报分类" style="width: 100%">
            <el-option label="内部上报" value="INTERNAL" />
            <el-option label="外部上报" value="EXTERNAL" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="reportForm.reportCategory === 'EXTERNAL'" label="上报单位" prop="reportOrgName" required>
          <el-input v-model="reportForm.reportOrgName" placeholder="请输入上报单位" />
        </el-form-item>
        <el-form-item v-if="reportForm.reportCategory === 'EXTERNAL'" label="上报人姓名" prop="reporterName" required>
          <el-input v-model="reportForm.reporterName" placeholder="请输入上报人姓名" />
        </el-form-item>
        <el-form-item v-if="reportForm.reportCategory === 'EXTERNAL'" label="联系方式">
          <el-input v-model="reportForm.reporterContact" placeholder="请输入联系方式（选填）" />
        </el-form-item>
        <el-form-item v-if="reportForm.reportCategory !== 'EXTERNAL'" label="上报内容" prop="content">
          <el-input v-model="reportForm.content" type="textarea" :rows="6" placeholder="请输入上报内容" />
        </el-form-item>
        <el-form-item v-else label="上报表单" prop="content" required>
          <div class="report-form-picker">
            <el-button v-if="!reportSelectedFormInfo?.formId" type="primary" size="small" plain
              @click="openReportFormSelectDialog">
              点击选择上报表单
            </el-button>
            <el-tag v-else type="success" effect="light" closable @close="clearReportFormSelection"
              @click="handleEditSelectedReportForm" class="report-form-tag">
              {{ reportSelectedFormInfo?.formName || '未命名表单' }}（点击可修改）
            </el-tag>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="reportDialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="submitReport" :loading="reportLoading">
          确 定
        </el-button>
      </template>
    </el-dialog>

    <!-- 选择上报表单弹窗 -->
    <el-dialog v-model="reportFormSelectDialogVisible" title="选择上报表单" width="800px" :close-on-click-modal="false">
      <el-table :data="reportFormList" v-loading="reportFormListLoading" style="width: 100%" size="small">
        <el-table-column prop="name" label="表单名称" min-width="200" />
        <el-table-column prop="remark" label="描述" min-width="220" />
        <el-table-column label="操作" width="120" align="center">
          <template #default="{ row }">
            <el-button type="primary" link @click="handlePickReportForm(row)">选择</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="report-form-pagination">
        <el-pagination layout="prev, pager, next" :current-page="reportFormPagination.pageNo"
          :page-size="reportFormPagination.pageSize" :total="reportFormPagination.total"
          @current-change="handleReportFormPageChange" />
      </div>
    </el-dialog>

    <!-- 填写上报表单弹窗 -->
    <el-dialog v-model="reportFillDialogVisible"
      :title="currentReportFormInfo.formName ? `填写表单：${currentReportFormInfo.formName}` : '填写表单'" width="800px"
      :close-on-click-modal="false">
      <div v-if="reportFillLoading" class="report-fill-loading">
        <el-icon class="is-loading">
          <Loading />
        </el-icon>
        <div class="report-fill-loading__text">加载表单中...</div>
      </div>
      <div v-else-if="reportFillData.rule.length > 0">
        <form-create v-model="reportFillData.formData" v-model:api="reportFillApiRef" :rule="reportFillData.rule"
          :option="reportFillData.option" />
      </div>
      <div v-else class="report-fill-empty">
        表单加载失败
      </div>
      <template #footer>
        <el-button @click="reportFillDialogVisible = false">取 消</el-button>
        <el-button type="primary" :loading="reportFillLoading" @click="submitReportFillForm">
          保 存
        </el-button>
      </template>
    </el-dialog>

    <!-- 启动响应对话框 -->
    <el-dialog v-model="startResponseDialogVisible" title="启动应急响应" width="600px" :close-on-click-modal="false">
      <el-form ref="startResponseFormRef" :model="startResponseForm" :rules="startResponseRules" label-width="120px">
        <el-form-item label="选择预案" prop="planId">
          <el-select v-model="startResponseForm.planId" placeholder="请选择预案" style="width: 100%" filterable clearable
            :loading="planOptionsLoading" @change="handlePlanChange">
            <el-option v-for="plan in planOptions" :key="plan.id" :label="plan.planName" :value="plan.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="响应级别" prop="responseLevel">
          <el-select v-model="startResponseForm.responseLevel" placeholder="请先选择预案" style="width: 100%" clearable
            :disabled="!startResponseForm.planId" :loading="startResponsePlanDetailLoading">
            <el-option v-for="level in startResponseAvailableLevels" :key="level.value" :label="level.label"
              :value="level.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="负责人" prop="commandOrg">
          <el-select v-model="startResponseForm.commandOrg" placeholder="请选择负责人" style="width: 100%" clearable
            filterable remote reserve-keyword :remote-method="searchUser" :loading="userLoading"
            @change="handleCommandOrgChange">
            <el-option v-for="user in userList" :key="user.id" :label="user.nickname || user.username"
              :value="user.nickname || user.username" />
          </el-select>
        </el-form-item>
        <el-form-item label="启动原因">
          <el-input v-model="startResponseForm.reason" type="textarea" :rows="4" placeholder="请输入启动原因（选填）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="startResponseDialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="submitStartResponse" :loading="startResponseLoading">确 定</el-button>
      </template>
    </el-dialog>

    <!-- 响应等级变化对话框 -->
    <el-dialog v-model="upgradeResponseDialogVisible" title="响应等级变化" width="600px" :close-on-click-modal="false">
      <el-form ref="upgradeResponseFormRef" :model="upgradeResponseForm" :rules="upgradeResponseRules"
        label-width="120px">
        <el-form-item label="当前响应级别">
          <el-tag type="info">{{ props.responseInfo?.responseLevel || '-' }}级</el-tag>
        </el-form-item>
        <el-form-item label="新的响应级别" prop="newResponseLevel">
          <el-select
            v-model="upgradeResponseForm.newResponseLevel"
            placeholder="请选择新的响应级别"
            style="width: 100%"
            clearable
            :loading="planDetailLoading"
            :disabled="availableResponseLevels.length === 0"
          >
            <el-option
              v-for="level in availableResponseLevels"
              :key="level.value"
              :label="level.isCurrent ? `${level.label}（当前级别）` : level.label"
              :value="level.value"
              :disabled="level.isCurrent"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="新预案（可选）">
          <el-select
            v-model="upgradeResponseForm.newPlanId"
            placeholder="请选择新预案（可选）"
            style="width: 100%"
            filterable
            clearable
            :loading="planOptionsLoading"
            @change="handleUpgradePlanChange"
          >
            <el-option
              v-for="plan in upgradePlanOptions"
              :key="plan.id"
              :label="plan.planName"
              :value="plan.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="调整原因">
          <el-input v-model="upgradeResponseForm.reason" type="textarea" :rows="4" placeholder="请输入调整原因（选填）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="upgradeResponseDialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="submitUpgradeResponse" :loading="upgradeResponseLoading">
          确 定
        </el-button>
      </template>
    </el-dialog>

    <!-- 填报对话框 -->
    <el-dialog v-model="fillFormDialogVisible" title="填报" width="800px" :close-on-click-modal="false">
      <div v-if="currentFillFormTask && fillFormData.rule.length > 0">
        <form-create v-model="fillFormData.formData" v-model:api="fillFormApiRef" :rule="fillFormData.rule"
          :option="fillFormData.option" />
      </div>
      <div v-else-if="fillFormLoading" style="text-align: center; padding: 40px;">
        <el-icon class="is-loading">
          <Loading />
        </el-icon>
        <div style="margin-top: 10px;">加载表单中...</div>
      </div>
      <div v-else style="text-align: center; padding: 40px; color: #909399;">
        表单加载失败
      </div>

      <template #footer>
        <el-button @click="fillFormDialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="submitFillForm" :loading="fillFormLoading">
          提 交
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { formatDate } from '@/utils/formatTime'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import type { ApiAttrs } from '@form-create/element-ui/types/config'
import { Loading } from '@element-plus/icons-vue'
import * as TaskApi from '@/api/emergency/task'
import * as EventApi from '@/api/emergency/event'
import * as ResponseApi from '@/api/emergency/responses'
import * as PlanApi from '@/api/emergency/plan'
import * as CommandApi from '@/api/emergency/command'
import * as FormApi from '@/api/bpm/form'
import * as UserApi from '@/api/system/user'
import { UploadFile } from '@/components/UploadFile'
import { setConfAndFields2 } from '@/utils/formCreate'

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
    planId?: number
  } | null
  eventStatus?: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'success'): void
}>()

const loading = ref(false)
const tasks = ref<any[]>([])
const expandedTasks = ref<Set<number>>(new Set())

const timeRefreshTrigger = ref(0)
let timeRefreshTimer: NodeJS.Timeout | null = null
const taskTree = computed(() => {
  const taskMap = new Map<number, any>()
  const rootTasks: any[] = []

  // 第一遍遍历，创建任务映射
  tasks.value.forEach(task => {
    taskMap.set(task.id, { ...task, children: [] })
  })

  // 第二遍遍历，构建树形结构
  tasks.value.forEach(task => {
    const taskNode = taskMap.get(task.id)!
    if (task.parentId && taskMap.has(task.parentId)) {
      // 有父任务，添加到父任务的children
      const parentNode = taskMap.get(task.parentId)!
      parentNode.children.push(taskNode)
    } else {
      // 没有父任务，是根任务
      rootTasks.push(taskNode)
    }
  })

  return rootTasks
})

const flatTasks = computed(() => {
  const result: any[] = []
  const traverse = (nodes: any[]) => {
    nodes.forEach(node => {
      result.push(node)
      if (node.children && node.children.length > 0) {
        traverse(node.children)
      }
    })
  }
  traverse(taskTree.value)
  return result
})

const taskStats = computed(() => {
  const flatTaskList = flatTasks.value
  return {
    total: flatTaskList.length,
    pending: flatTaskList.filter(t => t.status === 'pending' || t.status === 'UNASSIGNED' || t.status === 'processing' || t.status === 'in_progress').length,
    completed: flatTaskList.filter(t => t.status === 'completed').length,
    terminated: flatTaskList.filter(t => t.status === 'terminated').length
  }
})

const isEventTerminated = computed(() => {
  const status = props.eventStatus
  return status === 'closed' || status === 'cancelled'
})

// 根据任务状态动态推导事件状态：
// 当待处理数量为 0 且当前事件状态不是 processing 时，在前端视图中将事件状态视为 processing
const currentEventStatus = computed(() => {
  if (taskStats.value.pending === 0 && props.eventStatus && props.eventStatus !== 'processing') {
    return 'processing'
  }
  return props.eventStatus || ''
})

// 检查并自动更新事件状态为 processing
const checkAndUpdateEventStatus = async () => {
  // 如果待处理任务数量为0，且当前事件状态不是 processing，且事件状态是 responding（根据状态机，只能从 responding 转换到 processing）
  if (taskStats.value.pending === 0 && 
      props.eventStatus && 
      props.eventStatus !== 'processing' && 
      props.eventStatus === 'responding') {
    try {
      await EventApi.updateEventStatus(props.eventId, {
        targetStatus: 'processing',
        reason: '所有待处理任务已完成，自动进入处理中'
      })
      // 触发父组件刷新事件状态
      emit('success')
    } catch (error: any) {
      // 静默失败，避免影响用户体验
      console.warn('自动更新事件状态失败:', error)
    }
  }
}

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

const currentTask = ref<any>(null)

const fillFormDialogVisible = ref(false)
const fillFormLoading = ref(false)
const currentFillFormTask = ref<any>(null)
const fillFormApiRef = ref<ApiAttrs>()
const fillFormData = ref({
  formData: {},
  rule: [],
  option: {
    submitBtn: false,
    resetBtn: false,
    formData: {}
  }
})
const currentFormInfo = ref<{ formId?: number; formName?: string }>({})

const completeTaskDialogVisible = ref(false)
const completeTaskFormRef = ref<FormInstance>()
const completeTaskLoading = ref(false)
const completeTaskUploadRef = ref<{ hasUploading: () => boolean } | null>(null)

interface AttachmentItem {
  name: string
  url: string
}

const completeTaskForm = reactive({
  result: '',
  remark: '',
  timelyReport: '',
  attachments: [] as AttachmentItem[]
})

const completeTaskRules = reactive<FormRules>({})

// 终止任务对话框
const terminateTaskDialogVisible = ref(false)
const terminateTaskFormRef = ref<FormInstance>()
const terminateTaskLoading = ref(false)

const terminateTaskForm = reactive({
  reason: '',
  remark: ''
})

const terminateTaskRules = reactive<FormRules>({
  reason: [{ required: true, message: '终止原因不能为空', trigger: 'blur' }]
})

const isTitleTask = (task: any): boolean => {
  const taskName = task.title || task.name || task.taskName || ''
  // 匹配"X级响应"格式（X可以是I、II、III、IV、V等罗马数字）和“预警阶段”
  const titlePattern = /^[IVX]+级响应$|^预警阶段$/
  return titlePattern.test(taskName)
}

const shouldShowTimeRemaining = (task: any): boolean => {
  if (!task.dueTime) return false
  const status = task.status
  // 已完成或已终止的任务不显示剩余时间
  if (status === 'completed' || status === 'terminated' || status === 'cancelled') {
    return false
  }
  return true
}

const isTimeOverdue = (dueTime: string | number | Date): boolean => {
  if (!dueTime) return false
  const due = new Date(dueTime).getTime()
  const now = Date.now()
  return now > due
}

const getTimeRemaining = (dueTime: string | number | Date): string => {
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

const loadTasks = async () => {
  if (!props.eventId) {
    tasks.value = []
    return
  }

  loading.value = true
  try {
    let hasResponse = false
    if (props.responseId || props.responseInfo) {
      hasResponse = true
    } else {
      try {
        const responseData: any = await ResponseApi.getResponseByEventId(props.eventId)
        const response = responseData?.data || responseData || null
        if (response && response.id) {
          hasResponse = true
        }
      } catch (error) {
        console.log('通过事件ID获取响应信息失败（可能还未启动响应）:', error)
      }
    }
    
    const stage = hasResponse ? 2 : (props.eventStatus === 'warning' ? 1 : 2)
    const data: any = await TaskApi.getTasksByEventId({
      eventId: props.eventId,
      stage: stage,
      groupByStage: true
    })

    let taskList: any[] = []
    if (data?.allTasks) {
      const result = data.allTasks
      if (result?.allTasks && Array.isArray(result.allTasks)) {
        taskList = result.allTasks
      } else if (Array.isArray(result)) {
        taskList = result
      }
    } else if (Array.isArray(data)) {
      taskList = data
    }

    tasks.value = taskList.filter(task => !isTitleTask(task) && task.status !== 'terminated')

    const commandPromises: Promise<any>[] = []
    tasks.value.forEach(task => {
      if (task.taskType === 'COMMAND_STEP' && task.commandId) {
        commandPromises.push(
          CommandApi.getCommandTemplateById(task.commandId).then(command => {
            task.commandInfo = command
            task.formId = command?.formId
          }).catch(error => {
            console.error(`获取指令信息失败 (commandId: ${task.commandId}):`, error)
          })
        )
      }
    })

    await Promise.all(commandPromises)

    const parentTaskIds = new Set<number>()
    tasks.value.forEach(task => {
      if (task.parentId) {
        parentTaskIds.add(task.parentId)
      }
    })
    parentTaskIds.forEach(parentId => {
      expandedTasks.value.add(parentId)
    })

    // 加载任务完成后，检查是否需要自动更新事件状态
    await checkAndUpdateEventStatus()
  } catch (error: any) {
    console.error('加载任务列表失败:', error)
    ElMessage.error(error?.msg || '加载任务列表失败')
    tasks.value = []
  } finally {
    loading.value = false
  }
}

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

const canStartTask = (task: any): boolean => {
  const status = task.status
  if (isFillFormTask(task)) {
    return false
  }
  return status === 'pending' || status === 'UNASSIGNED'
}

const isFillFormTask = (task: any): boolean => {
  return task.taskType === 'COMMAND_STEP' && task.formId != null && task.formId > 0
}

// 填报任务是否可以填报：指令任务 + 绑定表单 + 状态为待处理
const canFillForm = (task: any): boolean => {
  const status = task.status
  // 只在“待处理”状态显示填报按钮，不再包含 UNASSIGNED
  return isFillFormTask(task) && status === 'pending'
}

const canCompleteTask = (task: any): boolean => {
  const status = task.status
  return status === 'processing' || status === 'in_progress'
}

const canTerminateTask = (task: any): boolean => {
  const status = task.status
  return status === 'pending' || status === 'UNASSIGNED' || status === 'processing' || status === 'in_progress'
}

const handleEmergencyClose = async () => {
  if (!props.eventId) {
    ElMessage.error('缺少事件ID，无法终止事件')
    return
  }

  try {
    await ElMessageBox.confirm(
      `
      所有任务都已完成，确认终止当前应急事件吗？<br/><br/>
      终止前请再次核对以下条件是否全部满足：<br/>
      ① 现场人员完全脱险；<br/>
      ② 设施险情得到有效控制；<br/>
      ③ 环境污染得到有效控制；<br/>
      ④ 被疏散的人员处于安全场所。
      `,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        // type: 'warning',
        closeOnClickModal: false,
        dangerouslyUseHTMLString: true
      }
    )

    await EventApi.closeEventById(props.eventId, {
      reason: '前端手动触发事件终止'
    })
    ElMessage.success('事件终止成功')
    emit('success')
  } catch (error: any) {
    // 取消确认不会提示错误，只在真正接口异常时提示
    if (error === 'cancel' || error === 'close') {
      return
    }
    console.error('事件终止失败:', error)
    ElMessage.error(error?.msg || error?.message || '事件终止失败，请稍后重试')
  }
}

const handleStartTask = async (task: any) => {
  if (!task?.id) {
    ElMessage.error('缺少任务信息')
    return
  }

  try {
    // 1. 先启动当前任务
    await TaskApi.startTask(task.id)
    
    // 2. 如果是子任务，检查父任务状态
    if (task.parentId) {
      // 查找父任务
      const parentTask = tasks.value.find(t => t.id === task.parentId)
      if (parentTask) {
        // 如果父任务状态是待处理，且父任务不是标题任务，则将父任务状态改为处理中
        const isParentPending = parentTask.status === 'pending' || parentTask.status === 'UNASSIGNED'
        if (isParentPending && !isTitleTask(parentTask)) {
          try {
            await TaskApi.startTask(parentTask.id)
          } catch (parentError: any) {
            // 父任务启动失败不影响当前任务，只记录错误
            console.warn('父任务启动失败:', parentError)
          }
        }
      }
    }
    
    // 3. 如果是父任务，将所有未处理的子任务状态改为处理中
    const childTasks = tasks.value.filter(t => t.parentId === task.id)
    if (childTasks.length > 0) {
      const pendingChildTasks = childTasks.filter(
        child => child.status === 'pending' || child.status === 'UNASSIGNED'
      )
      // 并行启动所有未处理的子任务
      const childStartPromises = pendingChildTasks.map(async (childTask) => {
        try {
          await TaskApi.startTask(childTask.id)
        } catch (childError: any) {
          // 某个子任务启动失败不影响其他子任务，只记录错误
          console.warn(`子任务 ${childTask.id} 启动失败:`, childError)
        }
      })
      await Promise.all(childStartPromises)
    }
    
    ElMessage.success('任务开始成功')
    await loadTasks()
    emit('success')
  } catch (error: any) {
    ElMessage.error(error?.msg || error?.message || '任务开始失败，请稍后重试')
    console.error(error)
  }
}

const openCompleteTaskDialog = (task: any) => {
  currentTask.value = task
  completeTaskForm.result = ''
  completeTaskForm.remark = ''
  completeTaskForm.timelyReport = ''
  completeTaskForm.attachments = []
  completeTaskFormRef.value?.clearValidate()
  completeTaskDialogVisible.value = true
}

const submitCompleteTask = async () => {
  if (!completeTaskFormRef.value) return

  const valid = await completeTaskFormRef.value.validate()
  if (!valid) return

  if (!currentTask.value?.id) {
    ElMessage.error('缺少任务信息')
    return
  }

  if (completeTaskUploadRef.value?.hasUploading?.() && completeTaskUploadRef.value.hasUploading()) {
    ElMessage.error('附件正在上传中，请稍候再提交')
    return
  }

  completeTaskLoading.value = true
  try {
    const payload: any = {}
    if (completeTaskForm.result?.trim()) {
      payload.comment = completeTaskForm.result.trim()
    }
    if (completeTaskForm.attachments && completeTaskForm.attachments.length > 0) {
      payload.attachments = completeTaskForm.attachments
    }
    if (completeTaskForm.timelyReport?.trim()) {
      payload.timelyReport = completeTaskForm.timelyReport.trim()
    }
    await TaskApi.completeTask(currentTask.value.id, payload)
    ElMessage.success('任务完成成功')
    completeTaskDialogVisible.value = false
    await loadTasks()
    // loadTasks 中已经会调用 checkAndUpdateEventStatus，这里只需要触发父组件刷新
    emit('success')
  } catch (error: any) {
    ElMessage.error(error?.msg || error?.message || '任务完成失败，请稍后重试')
    console.error(error)
  } finally {
    completeTaskLoading.value = false
  }
}

const openTerminateTaskDialog = (task: any) => {
  currentTask.value = task
  terminateTaskForm.reason = ''
  terminateTaskForm.remark = ''
  terminateTaskFormRef.value?.clearValidate()
  terminateTaskDialogVisible.value = true
}

const submitTerminateTask = async () => {
  if (!terminateTaskFormRef.value) return

  const valid = await terminateTaskFormRef.value.validate()
  if (!valid) return

  if (!currentTask.value?.id) {
    ElMessage.error('缺少任务信息')
    return
  }

  if (!terminateTaskForm.reason?.trim()) {
    ElMessage.error('终止原因不能为空')
    return
  }

  terminateTaskLoading.value = true
  try {
    const payload: any = {
      reason: terminateTaskForm.reason.trim()
    }
    if (terminateTaskForm.remark?.trim()) {
      payload.remark = terminateTaskForm.remark.trim()
    }
    await TaskApi.terminateTask(currentTask.value.id, payload)
    ElMessage.success('终止成功，已移除任务')
    terminateTaskDialogVisible.value = false
    await loadTasks()
    emit('success')
  } catch (error: any) {
    ElMessage.error(error?.msg || error?.message || '任务终止失败，请稍后重试')
    console.error(error)
  } finally {
    terminateTaskLoading.value = false
  }
}

const openFillFormDialog = async (task: any) => {
  if (!task?.id || !task?.formId) {
    ElMessage.error('缺少任务信息或表单信息')
    return
  }

  currentFillFormTask.value = task
  fillFormDialogVisible.value = true
  fillFormLoading.value = true

  fillFormData.value = {
    formData: {},
    rule: [],
    option: {
      submitBtn: false,
      resetBtn: false,
      formData: {}
    }
  }
  currentFormInfo.value = {}

  try {
    // 打开填报弹窗时只加载表单，不改变任务状态
    const formData = await FormApi.getForm(task.formId)
    setConfAndFields2(fillFormData.value, formData.conf, formData.fields)
    currentFormInfo.value = {
      formId: task.formId,
      formName: formData.name || ''
    }
    fillFormData.value.option = {
      ...fillFormData.value.option,
      submitBtn: false,
      resetBtn: false
    }
  } catch (error: any) {
    console.error('加载表单失败:', error)
    ElMessage.error(error?.msg || '加载表单失败，请稍后重试')
    fillFormDialogVisible.value = false
  } finally {
    fillFormLoading.value = false
  }
}

const submitFillForm = async () => {
  if (!fillFormApiRef.value || !currentFillFormTask.value?.id) {
    ElMessage.error('缺少表单信息或任务信息')
    return
  }

  try {
    await fillFormApiRef.value.validate()

    fillFormLoading.value = true

    const formData = fillFormData.value.formData

    const formSubmissionData = {
      isFormSubmission: true,
      formId: currentFormInfo.value.formId,
      formName: currentFormInfo.value.formName || '',
      formData: formData
    }

    const payload: any = {
      comment: JSON.stringify(formSubmissionData)
    }

    const taskId = currentFillFormTask.value.id

    // 提交时：先将任务状态改为“开始任务”，再延时 300ms 改为“已完成”
    try {
      await TaskApi.startTask(taskId)
    } catch (startError: any) {
      // 如果任务已经是处理中等状态，则开始失败可以忽略，继续后续完成逻辑
      console.warn('填报提交时启动任务失败（可能任务已在处理中）:', startError)
    }

    await new Promise(resolve => setTimeout(resolve, 300))

    await TaskApi.completeTask(taskId, payload)
    ElMessage.success('填报提交成功')
    fillFormDialogVisible.value = false
    await loadTasks()
    // loadTasks 中已经会调用 checkAndUpdateEventStatus，这里只需要触发父组件刷新
    emit('success')
  } catch (error: any) {
    if (error && !error.msg && !error.message) {
      return
    }
    console.error('提交填报失败:', error)
    ElMessage.error(error?.msg || error?.message || '提交填报失败，请稍后重试')
  } finally {
    fillFormLoading.value = false
  }
}

const romanLevels = ['I', 'II', 'III', 'IV', 'V']

const convertPlanLevelsToResponseOptions = (planLevels: number[] | string[] | null | undefined): Array<{ value: string; label: string }> => {
  if (!planLevels || !Array.isArray(planLevels) || planLevels.length === 0) {
    return []
  }

  const sortedLevels = [...planLevels]
    .map(level => {
      if (typeof level === 'string') {
        const index = romanLevels.indexOf(level)
        return index >= 0 ? index + 1 : null
      }
      return Number(level)
    })
    .filter((level): level is number => level !== null && !isNaN(level) && level >= 1 && level <= 5)
    .sort((a, b) => a - b)

  return sortedLevels.map(level => {
    const roman = romanLevels[level - 1]
    return {
      value: roman,
      label: `${roman}级`
    }
  })
}

const availableResponseLevels = ref<Array<{ value: string; label: string; isCurrent?: boolean }>>([])
const planDetailLoading = ref(false)

const planOptions = ref<Array<{ id: number; planName: string; planNo?: string }>>([])
const planOptionsLoading = ref(false)

const loadPlanOptions = async () => {
  planOptionsLoading.value = true
  try {
    const params: any = {
      pageNo: 1,
      pageSize: 100
    }

    const data = await PlanApi.getPlanPage(params)
    const list = Array.isArray(data) ? data : (data?.list || data?.records || [])
    planOptions.value = list
  } catch (error) {
    console.error('加载预案列表失败:', error)
    ElMessage.error('加载预案列表失败，请稍后重试')
    planOptions.value = []
  } finally {
    planOptionsLoading.value = false
  }
}

const reportDialogVisible = ref(false)
const reportFormRef = ref<FormInstance>()
const reportLoading = ref(false)
const reportFormSelectDialogVisible = ref(false)
const reportSelectedFormInfo = ref<{ formId?: number; formName?: string; formData?: any } | null>(null)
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

const reportFormList = ref<any[]>([])
const reportFormListLoading = ref(false)
const reportFormPagination = reactive({
  pageNo: 1,
  pageSize: 10,
  total: 0
})

const reportFillDialogVisible = ref(false)
const reportFillLoading = ref(false)
const reportFillApiRef = ref<ApiAttrs>()
const reportFillData = ref({
  formData: {},
  rule: [],
  option: {
    submitBtn: false,
    resetBtn: false,
    formData: {}
  }
})
const currentReportFormInfo = reactive<{ formId?: number; formName?: string }>({})

const validateReportContent = (_rule: any, value: any, callback: any) => {
  if (reportForm.reportCategory === 'EXTERNAL') {
    if (!reportSelectedFormInfo.value?.formId) {
      callback(new Error('请选择并填写上报表单'))
      return
    }
    callback()
    return
  }

  if (!value || !String(value).trim()) {
    callback(new Error('上报内容不能为空'))
    return
  }
  callback()
}

const validateReportOrgName = (_rule: any, value: any, callback: any) => {
  if (reportForm.reportCategory !== 'EXTERNAL') {
    callback()
    return
  }
  if (!value || !String(value).trim()) {
    callback(new Error('上报单位不能为空'))
    return
  }
  callback()
}

const validateReporterName = (_rule: any, value: any, callback: any) => {
  if (reportForm.reportCategory !== 'EXTERNAL') {
    callback()
    return
  }
  if (!value || !String(value).trim()) {
    callback(new Error('上报人姓名不能为空'))
    return
  }
  callback()
}

const reportRules = reactive<FormRules>({
  reportCategory: [{ required: true, message: '上报分类不能为空', trigger: 'change' }],
  content: [{ validator: validateReportContent, trigger: 'change' }],
  reportOrgName: [{ validator: validateReportOrgName, trigger: 'blur' }],
  reporterName: [{ validator: validateReporterName, trigger: 'blur' }]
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
  clearReportFormSelection()
  resetReportFillData()
  reportFormRef.value?.clearValidate()
  reportDialogVisible.value = true
}

const loadReportFormList = async () => {
  reportFormListLoading.value = true
  try {
    const params = {
      pageNo: reportFormPagination.pageNo,
      pageSize: reportFormPagination.pageSize
    }
    const data = await FormApi.getFormPage(params)
    const list = Array.isArray(data?.list) ? data.list : (data?.records || [])
    reportFormList.value = list
    reportFormPagination.total = data?.total || data?.totalCount || list.length
  } catch (error: any) {
    console.error('加载上报表单列表失败:', error)
    ElMessage.error(error?.msg || '加载上报表单列表失败，请稍后重试')
    reportFormList.value = []
  } finally {
    reportFormListLoading.value = false
  }
}

const openReportFormSelectDialog = async () => {
  reportFormPagination.pageNo = 1
  reportFormSelectDialogVisible.value = true
  await loadReportFormList()
}

const handleReportFormPageChange = (page: number) => {
  reportFormPagination.pageNo = page
  loadReportFormList()
}

const resetReportFillData = () => {
  reportFillData.value = {
    formData: {},
    rule: [],
    option: {
      submitBtn: false,
      resetBtn: false,
      formData: {}
    }
  }
  currentReportFormInfo.formId = undefined
  currentReportFormInfo.formName = ''
}

const handlePickReportForm = (row: any) => {
  if (!row?.id) return
  reportFormSelectDialogVisible.value = false
  openReportFillDialog(row.id, row.name || '未命名表单')
}

const openReportFillDialog = async (formId: number, formName: string) => {
  if (!formId) {
    ElMessage.error('缺少表单ID')
    return
  }
  reportFillDialogVisible.value = true
  reportFillLoading.value = true
  resetReportFillData()
  currentReportFormInfo.formId = formId
  currentReportFormInfo.formName = formName

  try {
    const formData = await FormApi.getForm(formId)
    setConfAndFields2(reportFillData.value, formData.conf, formData.fields)

    if (reportSelectedFormInfo.value?.formId === formId && reportSelectedFormInfo.value.formData) {
      reportFillData.value.formData = { ...reportSelectedFormInfo.value.formData }
    }

    reportFillData.value.option = {
      ...reportFillData.value.option,
      submitBtn: false,
      resetBtn: false
    }
  } catch (error: any) {
    console.error('加载上报表单失败:', error)
    ElMessage.error(error?.msg || '加载上报表单失败，请稍后重试')
    reportFillDialogVisible.value = false
  } finally {
    reportFillLoading.value = false
  }
}

const submitReportFillForm = async () => {
  if (!reportFillApiRef.value || !currentReportFormInfo.formId) {
    ElMessage.error('缺少表单信息')
    return
  }

  try {
    await reportFillApiRef.value.validate()
    reportFillLoading.value = true
    const savedData = {
      formId: currentReportFormInfo.formId,
      formName: currentReportFormInfo.formName || '',
      formData: JSON.parse(JSON.stringify(reportFillData.value.formData || {}))
    }
    reportSelectedFormInfo.value = savedData
    reportForm.content = JSON.stringify({
      type: reportForm.reportCategory,
      formId: savedData.formId,
      formName: savedData.formName,
      formData: savedData.formData
    })
    reportFillDialogVisible.value = false
    ElMessage.success('表单已保存到上报内容，可继续提交')
  } catch (error: any) {
    if (error && !error.msg && !error.message) return
    console.error('保存上报表单失败:', error)
    ElMessage.error(error?.msg || error?.message || '保存上报表单失败，请稍后重试')
  } finally {
    reportFillLoading.value = false
  }
}

const clearReportFormSelection = () => {
  reportSelectedFormInfo.value = null
  reportForm.content = ''
  resetReportFillData()
}

const handleEditSelectedReportForm = () => {
  if (!reportSelectedFormInfo.value?.formId) return
  openReportFillDialog(reportSelectedFormInfo.value.formId, reportSelectedFormInfo.value.formName || '未命名表单')
}

watch(
  () => reportForm.reportCategory,
  (val) => {
    if (val === 'INTERNAL') {
      clearReportFormSelection()
      reportForm.content = ''
    } else {
      reportForm.content = ''
      // 外部上报时切换后重新校验
      reportFormRef.value?.clearValidate('content')
    }
  }
)

const submitReport = async () => {
  if (!reportFormRef.value) return
  const valid = await reportFormRef.value.validate()
  if (!valid) return

  if (!props.eventId) {
    ElMessage.error('缺少事件ID，无法上报信息')
    return
  }

  if (reportForm.reportCategory === 'EXTERNAL') {
    if (!reportSelectedFormInfo.value?.formId) {
      ElMessage.error('请先选择并填写上报表单')
      return
    }
    reportForm.content = JSON.stringify({
      type: reportForm.reportCategory,
      formId: reportSelectedFormInfo.value.formId,
      formName: reportSelectedFormInfo.value.formName || '',
      formData: reportSelectedFormInfo.value.formData || {}
    })
  }

  reportLoading.value = true
  try {
    const payload: any = {
      content: reportForm.content
    }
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
      await EventApi.appendExternalEventReportById(props.eventId, payload)
    } else {
      payload.reportCategory = reportForm.reportCategory
      await EventApi.appendEventReportById(props.eventId, payload)
    }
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

const startResponseDialogVisible = ref(false)
const startResponseFormRef = ref<FormInstance>()
const startResponseLoading = ref(false)
const startResponseForm = reactive<{
  eventId: number | null
  responseLevel: string
  planId: number | null
  reason: string
  commandOrg: string
}>({
  eventId: null,
  responseLevel: '',
  planId: null,
  reason: '',
  commandOrg: ''
})

const startResponseRules = reactive<FormRules>({
  responseLevel: [{ required: true, message: '请选择响应级别', trigger: 'change' }],
  planId: [{ required: true, message: '请选择预案', trigger: 'change' }],
  commandOrg: [{ required: true, message: '请选择负责人', trigger: 'change' }],
  reason: [{ required: false, message: '请输入启动原因', trigger: 'blur' }]
})

const startResponseAvailableLevels = ref<Array<{ value: string; label: string }>>([])
const startResponsePlanDetailLoading = ref(false)

const userList = ref<Array<{ id: number; nickname?: string; username?: string }>>([])
const userLoading = ref(false)

const searchUser = async (query = '') => {
  userLoading.value = true
  try {
    const params: any = {
      pageNo: 1,
      pageSize: 20
    }
    if (query) {
      params.nickname = query
    }
    const data = await UserApi.getUserPage(params)
    userList.value = data.list || []
  } catch (error) {
    console.error('搜索用户失败', error)
    userList.value = []
  } finally {
    userLoading.value = false
  }
}

const handleCommandOrgChange = (_value: string) => {
}

const handlePlanChange = async (planId: number | null) => {
  startResponseForm.responseLevel = ''

  if (!planId) {
    startResponseAvailableLevels.value = []
    return
  }

  startResponsePlanDetailLoading.value = true
  try {
    const result: any = await PlanApi.getPlanById({ id: planId })

    let planLevels: number[] | string[] = []
    if (Array.isArray(result?.planLevels)) {
      planLevels = result.planLevels
    } else if (typeof result?.planLevels === 'number') {
      planLevels = Array.from({ length: result.planLevels }, (_, i) => i + 1)
    }

    startResponseAvailableLevels.value = convertPlanLevelsToResponseOptions(planLevels)

    if (startResponseAvailableLevels.value.length === 0) {
      ElMessage.warning('该预案未配置响应流程，无法选择响应级别')
    }
  } catch (error) {
    console.error('获取预案详情失败:', error)
    ElMessage.error('获取预案详情失败，请稍后重试')
    startResponseAvailableLevels.value = []
  } finally {
    startResponsePlanDetailLoading.value = false
  }
}

const openStartResponseDialog = async () => {
  if (!props.eventId) {
    ElMessage.error('缺少事件ID，无法启动响应')
    return
  }

  startResponseForm.eventId = props.eventId
  startResponseForm.responseLevel = ''
  startResponseForm.reason = ''
  startResponseForm.commandOrg = ''
  startResponseAvailableLevels.value = []
  userList.value = []

  if (props.responseInfo?.planId) {
    startResponseForm.planId = props.responseInfo.planId
    await handlePlanChange(props.responseInfo.planId)
  } else {
    startResponseForm.planId = null
  }

  await Promise.all([
    searchUser(),
    loadPlanOptions()
  ])

  startResponseFormRef.value?.clearValidate()
  startResponseDialogVisible.value = true
}

const submitStartResponse = async () => {
  if (!startResponseFormRef.value) return
  const valid = await startResponseFormRef.value.validate()
  if (!valid) return
  if (!startResponseForm.eventId) {
    ElMessage.error('缺少事件ID，无法启动响应')
    return
  }

  startResponseLoading.value = true
  try {
    const payload: {
      eventId: number
      responseLevel: string
      planId: number
      reason?: string
      commandOrg?: string
    } = {
      eventId: startResponseForm.eventId,
      responseLevel: startResponseForm.responseLevel,
      planId: startResponseForm.planId!
    }
    if (startResponseForm.reason && startResponseForm.reason.trim()) {
      payload.reason = startResponseForm.reason.trim()
    }
    if (startResponseForm.commandOrg && startResponseForm.commandOrg.trim()) {
      payload.commandOrg = startResponseForm.commandOrg.trim()
    }

    await ResponseApi.startResponse(payload)
    ElMessage.success('应急响应启动成功')
    startResponseDialogVisible.value = false
    await loadTasks()
    emit('success')
  } catch (error: any) {
    ElMessage.error(error?.msg || '应急响应启动失败，请稍后重试')
    console.error(error)
  } finally {
    startResponseLoading.value = false
  }
}

const upgradeResponseDialogVisible = ref(false)
const upgradeResponseFormRef = ref<FormInstance>()
const upgradeResponseLoading = ref(false)
const upgradeResponseForm = reactive<{
  responseNo: string
  newResponseLevel: string
  newPlanId: number | null
  reason: string
}>({
  responseNo: '',
  newResponseLevel: '',
  newPlanId: null,
  reason: ''
})

const upgradeResponseRules = reactive<FormRules>({
  newResponseLevel: [{ required: true, message: '请选择新的响应级别', trigger: 'change' }]
})

// 升级响应弹窗中可选择的新预案列表：不包含当前正在使用的预案
const upgradePlanOptions = computed(() => {
  const currentPlanId = props.responseInfo?.planId
  if (!currentPlanId) {
    return planOptions.value
  }
  return planOptions.value.filter(plan => plan.id !== currentPlanId)
})

// 根据预案加载可用的响应级别选项
const loadAvailableResponseLevelsByPlanId = async (planId: number, currentLevel?: string) => {
  if (!planId) {
    availableResponseLevels.value = []
    return
  }

  planDetailLoading.value = true
  try {
    const result: any = await PlanApi.getPlanById({ id: planId })

    let planLevels: number[] | string[] = []
    if (Array.isArray(result?.planLevels)) {
      planLevels = result.planLevels
    } else if (typeof result?.planLevels === 'number') {
      planLevels = Array.from({ length: result.planLevels }, (_, i) => i + 1)
    }

    const allLevels = convertPlanLevelsToResponseOptions(planLevels)

    availableResponseLevels.value = allLevels.map(level => ({
      ...level,
      isCurrent: currentLevel ? level.value === currentLevel : false
    }))

    if (availableResponseLevels.value.length === 0) {
      ElMessage.warning('该预案中没有可用的响应级别')
    }
  } catch (error) {
    console.error('获取预案详情失败:', error)
    ElMessage.error('获取预案详情失败，请稍后重试')
    availableResponseLevels.value = []
  } finally {
    planDetailLoading.value = false
  }
}

// 打开响应等级变化对话框
const openUpgradeResponseDialog = async () => {
  const response = props.responseInfo
  if (!response?.responseNo) {
    ElMessage.error('缺少响应编号')
    return
  }

  upgradeResponseForm.responseNo = response.responseNo
  upgradeResponseForm.newResponseLevel = ''
  upgradeResponseForm.newPlanId = null
  upgradeResponseForm.reason = ''
  upgradeResponseFormRef.value?.clearValidate()

  await loadPlanOptions()

  const planId = response.planId
  if (!planId) {
    ElMessage.error('缺少预案ID，无法获取响应级别选项')
    availableResponseLevels.value = []
    upgradeResponseDialogVisible.value = true
    return
  }

  await loadAvailableResponseLevelsByPlanId(planId, response.responseLevel)
  upgradeResponseDialogVisible.value = true
}

// 选择新预案时：1）清空新的响应级别；2）按所选预案加载响应级别选项
const handleUpgradePlanChange = async (planId: number | null) => {
  upgradeResponseForm.newResponseLevel = ''

  if (!planId) {
    // 未选择新预案时，恢复为当前预案的级别选项
    const response = props.responseInfo
    if (response?.planId) {
      await loadAvailableResponseLevelsByPlanId(response.planId, response.responseLevel)
    } else {
      availableResponseLevels.value = []
    }
    return
  }

  await loadAvailableResponseLevelsByPlanId(planId)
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
      newPlanId?: number
      reason: string
    } = {
      newResponseLevel: upgradeResponseForm.newResponseLevel,
      reason: upgradeResponseForm.reason || ''
    }

    // newPlanId 为可选字段，只有当有值时才传递
    if (upgradeResponseForm.newPlanId) {
      payload.newPlanId = upgradeResponseForm.newPlanId
    }

    await ResponseApi.upgradeResponse(upgradeResponseForm.responseNo, payload)
    ElMessage.success('响应等级变化成功')
    upgradeResponseDialogVisible.value = false
    await loadTasks()
    emit('success')
  } catch (error: any) {
    ElMessage.error(error?.msg || '响应等级变化失败，请稍后重试')
    console.error(error)
  } finally {
    upgradeResponseLoading.value = false
  }
}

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

watch(
  () => tasks.value.length,
  () => {
    const hasTasksWithDueTime = tasks.value.some(task => task.dueTime)
    if (hasTasksWithDueTime) {
      startTimeRefresh()
    } else {
      stopTimeRefresh()
    }
  },
  { immediate: true }
)

watch(
  () => tasks.value.map(task => task.dueTime).join(','),
  () => {
    const hasTasksWithDueTime = tasks.value.some(task => task.dueTime)
    if (hasTasksWithDueTime) {
      startTimeRefresh()
    } else {
      stopTimeRefresh()
    }
  },
  { immediate: true }
)

onUnmounted(() => {
  stopTimeRefresh()
})
</script>

<style lang="scss" scoped>
.task-operations-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  padding: 10px 24px;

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
      color: #343b5f;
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

    &.task-child {
      margin-left: 44px;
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

        .task-time-remaining {
          font-size: 12px;
          color: #303133;
          margin-left: 8px;
          font-weight: normal;
          white-space: nowrap;

          &.time-overdue {
            color: #f56c6c;
            font-weight: 500;
          }
        }
      }

      .task-actions {
        display: flex;
        gap: 8px;
        flex-shrink: 0;

        // 默认隐藏“终止”按钮，鼠标悬停任务行时再显示
        .el-button--danger {
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.2s ease;
        }

        // 悬停当前任务行时，仅显示“终止”按钮
        .task-item:hover & .el-button--danger {
          opacity: 1;
          pointer-events: auto;
        }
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

  // 鼠标移到任务行上时，显示“终止”按钮（危险按钮）
  .task-item:hover {
    .task-actions .el-button--danger {
      opacity: 1;
      pointer-events: auto;
    }
  }

  .report-form-picker {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .report-form-tip {
    margin-top: 8px;
    color: #909399;
    font-size: 12px;
  }

  .report-form-pagination {
    display: flex;
    justify-content: flex-end;
    margin-top: 12px;
  }

  .report-fill-loading,
  .report-fill-empty {
    text-align: center;
    padding: 40px;
    color: #909399;
  }

  .report-fill-loading__text {
    margin-top: 8px;
  }

  .report-form-tag {
    cursor: pointer;
  }
}
</style>
