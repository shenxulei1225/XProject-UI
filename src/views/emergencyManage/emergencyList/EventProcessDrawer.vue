<template>
  <el-drawer
    v-model="visible"
    :title="detailDrawerTitle"
    direction="rtl"
    size="60%"
    class="eventProcessDrawer"
    :close-on-click-modal="false"
  >
    <el-tabs v-model="detailActiveTab">
      <!-- 事件详情 -->
      <el-tab-pane label="事件详情" name="detail">
        <el-descriptions
          v-if="currentEventDetail"
          :column="2"
          border
          size="small"
        >
          <el-descriptions-item label="事件编号">
            {{ currentEventDetail.eventCode || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="事件状态">
            <el-tag :type="getEventStatusTagType(currentEventDetail.status)">
              {{ getEventStatusLabel(currentEventDetail.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="事件类型">
            {{ getEventTypeName(currentEventDetail.eventType) }}
          </el-descriptions-item>
          <el-descriptions-item label="事件级别">
            {{ getEventLevelLabel(currentEventDetail.eventLevel) }}
          </el-descriptions-item>
          <el-descriptions-item label="发生时间">
            {{
              currentEventDetail.occurredAt
                ? formatDate(new Date(currentEventDetail.occurredAt))
                : '-'
            }}
          </el-descriptions-item>
          <el-descriptions-item label="发现时间">
            {{
              currentEventDetail.discoveredAt
                ? formatDate(new Date(currentEventDetail.discoveredAt))
                : '-'
            }}
          </el-descriptions-item>
          <el-descriptions-item label="上报单位">
            {{ currentEventDetail.reportedBy || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="指挥机构">
            {{ currentEventDetail.commandOrg || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="地址位置" :span="2">
            {{
              currentEventDetail.location?.address ||
              currentEventDetail.locationAddress ||
              '-'
            }}
          </el-descriptions-item>
          <el-descriptions-item label="事件描述" :span="2">
            {{ currentEventDetail.description || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="影响概述" :span="2">
            {{ currentEventDetail.impactSummary || '-' }}
          </el-descriptions-item>
        </el-descriptions>
        <div v-else class="empty-detail">
          暂无事件详情
        </div>
        <div style="margin-top: 16px; text-align: center">
          <el-button
            v-if="canConfirmEvent"
            type="warning"
            @click="openConfirmDialog"
          >
            确认事件
          </el-button>
          <el-button type="primary" @click="detailActiveTab = 'supplement'">
            追加上报
          </el-button>
        </div>
      </el-tab-pane>

      <!-- 补充上报 -->
      <el-tab-pane label="补充" name="supplement">
        <el-form
          ref="supplementFormRef"
          :model="supplementForm"
          :rules="supplementRules"
          label-width="120px"
        >
          <el-form-item label="上报分类" prop="reportCategory">
            <el-select
              v-model="supplementForm.reportCategory"
              placeholder="请选择上报分类"
              style="width: 100%"
            >
              <el-option label="内部上报" value="INTERNAL" />
              <el-option label="外部上报" value="EXTERNAL" />
            </el-select>
          </el-form-item>
          <el-form-item
            v-if="supplementForm.reportCategory === 'EXTERNAL'"
            label="上报机构名称"
            prop="reportOrgName"
          >
            <el-input
              v-model="supplementForm.reportOrgName"
              placeholder="请输入上报机构名称"
            />
          </el-form-item>
          <el-form-item
            v-if="supplementForm.reportCategory === 'EXTERNAL'"
            label="上报人姓名"
            prop="reporterName"
          >
            <el-input
              v-model="supplementForm.reporterName"
              placeholder="请输入上报人姓名"
            />
          </el-form-item>
          <el-form-item
            v-if="supplementForm.reportCategory === 'EXTERNAL'"
            label="上报人联系方式"
            prop="reporterContact"
          >
            <el-input
              v-model="supplementForm.reporterContact"
              placeholder="请输入上报人联系方式"
            />
          </el-form-item>
          <el-form-item label="上报内容" prop="content">
            <el-input
              v-model="supplementForm.content"
              type="textarea"
              :rows="4"
              placeholder="请输入本次补充的具体内容"
            />
          </el-form-item>
          <el-form-item label="附件" prop="attachments">
            <UploadFile
              ref="supplementUploadRef"
              v-model="supplementForm.attachments"
              :file-type="[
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
                'mov'
              ]"
              :file-size="50"
              :limit="10"
            />
          </el-form-item>
          <el-form-item>
            <el-button @click="visible = false">取 消</el-button>
            <el-button type="primary" @click="submitSupplement">确 定</el-button>
          </el-form-item>
        </el-form>
      </el-tab-pane>

      <!-- 事件研判 -->
      <el-tab-pane label="研判" name="judge">
        <el-form
          ref="judgeFormRef"
          :model="judgeForm"
          :rules="judgeRules"
          label-width="110px"
        >
          <el-form-item label="建议响应级别" prop="responseLevel">
            <el-input
              v-model="judgeForm.responseLevel"
              placeholder="请输入建议的响应级别（如 I、II、III 等）"
            />
          </el-form-item>
          <el-form-item label="建议预案" prop="recommendedPlanLevel">
            <el-input
              v-model="judgeForm.recommendedPlanLevel"
              placeholder="请输入建议启动的预案"
            />
          </el-form-item>
          <el-form-item label="研判意见" prop="comment">
            <el-input
              v-model="judgeForm.comment"
              type="textarea"
              :rows="4"
              placeholder="请输入本次研判的意见"
            />
          </el-form-item>
          <el-form-item>
            <el-button @click="visible = false">取 消</el-button>
            <el-button type="primary" @click="submitJudge">确 定</el-button>
          </el-form-item>
        </el-form>
      </el-tab-pane>

      <!-- 时间轴 -->
      <el-tab-pane label="时间轴" name="timeline">
        <EventTimeline v-if="props.event?.id" :event-id="props.event.id" :loading="timelineLoading" />
        <el-empty v-else description="暂无事件数据" />
      </el-tab-pane>
    </el-tabs>

    <!-- 确认事件对话框 -->
    <el-dialog
      v-model="confirmDialogVisible"
      title="确认事件"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="confirmFormRef"
        :model="confirmForm"
        :rules="confirmRules"
        label-width="100px"
      >
        <el-form-item label="确认结果" prop="result">
          <el-radio-group v-model="confirmForm.result">
            <el-radio value="real">真实事件</el-radio>
            <el-radio value="false_alarm">误报</el-radio>
            <el-radio value="ignore">忽略</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="确认意见">
          <el-input
            v-model="confirmForm.comment"
            type="textarea"
            :rows="4"
            placeholder="请输入确认意见（选填）"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="confirmDialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="submitConfirm">确 定</el-button>
      </template>
    </el-dialog>
  </el-drawer>
</template>

<script lang="ts" setup>
import { formatDate } from '@/utils/formatTime'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'
import { UploadFile } from '@/components/UploadFile'
import * as EventApi from '@/api/emergency/event'
import EventTimeline from '../components/EventTimeline.vue'

defineOptions({ name: 'EventProcessDrawer' })

type TabName = 'detail' | 'supplement' | 'judge' | 'timeline'

interface EventBase {
  id: number
  eventCode?: string
  eventType?: string | number
  eventLevel?: string
  status?: string
  occurredAt?: string
  discoveredAt?: string
  location?: {
    address?: string
    building?: string
    floor?: string
    room?: string
  }
  locationAddress?: string
  description?: string
  impactSummary?: string
  reportedBy?: string
  commandOrg?: string
}

const props = defineProps<{
  modelValue: boolean
  event: EventBase | null
  defaultTab?: TabName
  getEventTypeName: (eventTypeId: string | number | undefined) => string
  getEventLevelLabel: (eventLevel: string | undefined) => string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'success'): void
}>()

const visible = computed({
  get: () => props.modelValue,
  set: (val: boolean) => emit('update:modelValue', val)
})

const detailDrawerTitle = computed(() => {
  const base = props.event?.eventCode || props.event?.id || ''
  return base ? `事件处理 - ${base}` : '事件处理'
})

const detailActiveTab = ref<TabName>(props.defaultTab || 'detail')
const timelineLoading = ref(false)

// 是否可以确认事件（只有待响应状态才能确认）
const canConfirmEvent = computed(() => {
  const status = currentEventDetail.value?.status
  return status === 'pending' || status === undefined
})

watch(
  () => props.defaultTab,
  (val) => {
    if (val) {
      detailActiveTab.value = val
    }
  }
)

const currentEventDetail = ref<any | null>(null)

const loadDetail = async () => {
  if (!props.event?.id) {
    currentEventDetail.value = null
    return
  }
  // 先用列表行的数据兜底，接口返回后再覆盖
  currentEventDetail.value = props.event
  try {
    const data: any = await EventApi.getEventById({ id: props.event.id })
    currentEventDetail.value = data?.data || data || currentEventDetail.value
  } catch (error) {
    console.error('获取事件详情失败', error)
  }
}

watch(
  () => visible.value,
  (val) => {
    if (val) {
      detailActiveTab.value = props.defaultTab || 'detail'
      resetSupplementForm()
      resetJudgeForm()
      if (props.event?.id) {
        supplementForm.eventId = props.event.id
        judgeForm.eventId = props.event.id
        loadDetail()
      }
    } else {
      resetSupplementForm()
      resetJudgeForm()
      currentEventDetail.value = null
    }
  }
)

watch(
  () => props.event?.id,
  () => {
    if (visible.value && props.event?.id) {
      supplementForm.eventId = props.event.id
      judgeForm.eventId = props.event.id
      loadDetail()
    }
  }
)

interface AttachmentItem {
  name: string
  url: string
}

/** 补充事件：仅填写补充内容和附件，走 reports 接口 */
const supplementFormRef = ref<FormInstance>()
// 补充上报中的附件上传组件 ref
const supplementUploadRef = ref<{ hasUploading: () => boolean } | null>(null)
const supplementForm = reactive<{
  eventId: number | null
  reportCategory: string
  content: string
  attachments: AttachmentItem[]
  reportOrgName?: string
  reporterName?: string
  reporterContact?: string
}>({
  eventId: null,
  reportCategory: 'INTERNAL',
  content: '',
  attachments: [],
  reportOrgName: '',
  reporterName: '',
  reporterContact: ''
})

const supplementRules = reactive<FormRules>({
  reportCategory: [{ required: true, message: '上报分类不能为空', trigger: 'change' }],
  content: [{ required: true, message: '上报内容不能为空', trigger: 'blur' }]
})

const resetSupplementForm = () => {
  supplementForm.eventId = null
  supplementForm.reportCategory = 'INTERNAL'
  supplementForm.content = ''
  supplementForm.attachments = []
  supplementForm.reportOrgName = ''
  supplementForm.reporterName = ''
  supplementForm.reporterContact = ''
  supplementFormRef.value?.clearValidate()
}

/** 研判表单 */
const judgeFormRef = ref<FormInstance>()
const judgeForm = reactive<{
  eventId: number | null
  responseLevel: string
  recommendedPlanLevel: string
  comment: string
}>({
  eventId: null,
  responseLevel: '',
  recommendedPlanLevel: '',
  comment: ''
})

const judgeRules = reactive<FormRules>({
  responseLevel: [{ required: true, message: '建议响应级别不能为空', trigger: 'blur' }],
  comment: [{ required: true, message: '研判意见不能为空', trigger: 'blur' }]
})

const resetJudgeForm = () => {
  judgeForm.eventId = null
  judgeForm.responseLevel = ''
  judgeForm.recommendedPlanLevel = ''
  judgeForm.comment = ''
  judgeFormRef.value?.clearValidate()
}

const submitSupplement = async () => {
  if (!supplementFormRef.value) return
  const valid = await supplementFormRef.value.validate()
  if (!valid) return

  // 如果附件仍在上传中，则不给提交
  if (supplementUploadRef.value?.hasUploading?.() && supplementUploadRef.value.hasUploading()) {
    ElMessage.error('附件正在上传中，请稍候再提交')
    return
  }

  if (!supplementForm.eventId) {
    ElMessage.error('缺少事件ID，无法补充上报')
    return
  }

  try {
    const payload: any = {
      reportCategory: supplementForm.reportCategory,
      content: supplementForm.content,
      attachments: supplementForm.attachments
    }
    // 外部上报时添加额外字段
    if (supplementForm.reportCategory === 'EXTERNAL') {
      if (supplementForm.reportOrgName) {
        payload.reportOrgName = supplementForm.reportOrgName
      }
      if (supplementForm.reporterName) {
        payload.reporterName = supplementForm.reporterName
      }
      if (supplementForm.reporterContact) {
        payload.reporterContact = supplementForm.reporterContact
      }
    }
    await EventApi.appendEventReportById(supplementForm.eventId, payload)
    ElMessage.success('补充上报成功')
    visible.value = false
    resetSupplementForm()
    emit('success')
  } catch (error) {
    ElMessage.error('补充上报失败，请稍后重试')
    console.error(error)
  }
}

/** 提交事件研判 */
const submitJudge = async () => {
  if (!judgeFormRef.value) return
  const valid = await judgeFormRef.value.validate()
  if (!valid) return
  if (!judgeForm.eventId) {
    ElMessage.error('缺少事件ID，无法进行研判')
    return
  }

  try {
    await EventApi.assessEventById(judgeForm.eventId, {
      responseLevel: judgeForm.responseLevel,
      recommendedPlanLevel: judgeForm.recommendedPlanLevel,
      comment: judgeForm.comment
    })
    ElMessage.success('研判提交成功')
    visible.value = false
    resetJudgeForm()
    emit('success')
  } catch (error) {
    ElMessage.error('研判提交失败，请稍后重试')
    console.error(error)
  }
}

/** 确认事件相关 */
const confirmDialogVisible = ref(false)
const confirmFormRef = ref<FormInstance>()
const confirmForm = reactive<{
  eventId: number | null
  result: 'real' | 'false_alarm' | 'ignore' | ''
  comment: string
}>({
  eventId: null,
  result: '',
  comment: ''
})

const confirmRules = reactive<FormRules>({
  result: [{ required: true, message: '请选择确认结果', trigger: 'change' }]
  // comment 字段非必填，与后端 EventConfirmReqVO 一致
})

const openConfirmDialog = () => {
  if (!props.event?.id) {
    ElMessage.error('缺少事件ID，无法确认')
    return
  }
  confirmForm.eventId = props.event.id
  confirmForm.result = ''
  confirmForm.comment = ''
  confirmFormRef.value?.clearValidate()
  confirmDialogVisible.value = true
}

const resetConfirmForm = () => {
  confirmForm.eventId = null
  confirmForm.result = ''
  confirmForm.comment = ''
  confirmFormRef.value?.clearValidate()
}

const submitConfirm = async () => {
  if (!confirmFormRef.value) return
  const valid = await confirmFormRef.value.validate()
  if (!valid) return
  if (!confirmForm.eventId) {
    ElMessage.error('缺少事件ID，无法确认')
    return
  }

  try {
    const payload: { result: string; comment?: string } = {
      result: confirmForm.result
    }
    // comment 为可选字段，只有当有值时才传递（与后端 EventConfirmReqVO 一致）
    if (confirmForm.comment && confirmForm.comment.trim()) {
      payload.comment = confirmForm.comment.trim()
    }
    await EventApi.confirmEventById(confirmForm.eventId, payload)
    ElMessage.success('事件确认成功')
    confirmDialogVisible.value = false
    resetConfirmForm()
    // 重新加载详情
    await loadDetail()
    emit('success')
  } catch (error: any) {
    ElMessage.error(error?.msg || '事件确认失败，请稍后重试')
    console.error(error)
  }
}

/** 获取事件状态标签 */
const getEventStatusLabel = (status: string | undefined): string => {
  if (!status) return '待响应'
  const map: Record<string, string> = {
    pending: '待响应',
    warning: '预警',
    responding: '响应中',
    processing: '处理中',
    monitoring: '监控中',
    closed: '已关闭',
    cancelled: '已取消'
  }
  return map[status] || status
}

/** 获取事件状态标签类型 */
const getEventStatusTagType = (status: string | undefined): 'success' | 'info' | 'warning' | 'danger' => {
  if (!status) return 'info'
  const map: Record<string, 'success' | 'info' | 'warning' | 'danger'> = {
    pending: 'info',
    warning: 'warning',
    responding: 'warning',
    processing: 'primary',
    monitoring: 'success',
    closed: 'success',
    cancelled: 'danger'
  }
  return map[status] || 'info'
}
</script>


<style lang="scss">
.eventProcessDrawer {
  .el-drawer__header {
    margin-bottom: 10px !important; /* 默认是 20px 或更大 */
  }
}
</style>