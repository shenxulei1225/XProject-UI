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
          <el-button
            v-if="canStartResponse"
            type="success"
            @click="openStartResponseDialog"
          >
            启动响应
          </el-button>

          
          <el-button
            v-if="canOpenWarningDetail"
            type="warning"
            @click="openResponseDetail"
          >
            预警指挥
          </el-button>
          
          <el-button
            v-if="canOpenResponseDetail"
            type="warning"
            @click="openResponseDetail"
          >
            响应指挥
          </el-button>
          <el-button
            v-if="canUpgradeResponse"
            type="warning"
            @click="openUpgradeResponseDialog"
          >
            升级响应
          </el-button>
          <!-- <el-button
            v-if="canCancelResponse"
            type="danger"
            @click="openCancelResponseDialog"
          >
            取消响应
          </el-button> -->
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
        <el-alert
          v-if="!canJudgeEvent"
          type="primary"
          :closable="false"
          show-icon
          style="margin-bottom: 20px"
        >
          <template #title>
            <span>请先确认事件后才能发起研判</span>
          </template>
        </el-alert>
        <el-form
          v-else
          ref="judgeFormRef"
          :model="judgeForm"
          :rules="judgeRules"
          label-width="110px"
        >
          <el-form-item label="建议响应级别" prop="responseLevel">
            <el-select
              v-model="judgeForm.responseLevel"
              placeholder="请选择建议的响应级别"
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
          <el-form-item label="建议预案级别" prop="recommendedPlanLevel">
            <el-select
              v-model="judgeForm.recommendedPlanLevel"
              placeholder="请选择建议的预案级别（选填）"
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
          <el-form-item label="研判意见">
            <el-input
              v-model="judgeForm.comment"
              type="textarea"
              :rows="4"
              placeholder="请输入本次研判的意见（选填）"
            />
          </el-form-item>
          <el-form-item>
            <el-button @click="visible = false">取 消</el-button>
            <el-button type="primary" @click="submitJudge">确 定</el-button>
          </el-form-item>
        </el-form>

        <!-- 研判记录 -->
        <el-divider content-position="left">研判记录</el-divider>
        <div v-loading="assessRecordsLoading" class="assess-records">
          <el-empty
            v-if="!assessRecordsLoading && assessRecords.length === 0"
            description="暂无研判记录"
            :image-size="100"
          />
          <div v-else class="assess-records-list">
            <el-timeline>
              <el-timeline-item
                v-for="(record, index) in assessRecords"
                :key="index"
                :timestamp="formatDate(new Date(record.createTime || record.createdAt || ''))"
                placement="top"
                type="success"
                size="large"
              >
                <el-card shadow="hover" class="assess-record-card">
                  <div class="assess-record-header">
                    <div class="assess-record-info">
                      <span class="assess-record-label">建议响应级别：</span>
                      <el-tag type="success" size="small">
                        {{ record.responseLevel || '-' }}{{ record.responseLevel ? '级' : '' }}
                      </el-tag>
                    </div>
                    <div v-if="record.recommendedPlanLevel" class="assess-record-info">
                      <span class="assess-record-label">建议预案级别：</span>
                      <el-tag type="info" size="small">
                        {{ record.recommendedPlanLevel }}级
                      </el-tag>
                    </div>
                  </div>
                  <div v-if="record.comment" class="assess-record-comment">
                    <div class="assess-record-label">研判意见：</div>
                    <div class="assess-record-content">{{ record.comment }}</div>
                  </div>
                  <div v-if="record.creatorName || record.creator" class="assess-record-footer">
                    <Icon icon="ep:user" class="mr-5px" />
                    <span>{{ record.creatorName || record.creator || '-' }}</span>
                  </div>
                </el-card>
              </el-timeline-item>
            </el-timeline>
          </div>
        </div>
      </el-tab-pane>

      <!-- 时间轴 -->
      <el-tab-pane label="时间轴" name="timeline">
        <ResponseTimelineCard 
          v-if="detailActiveTab === 'timeline' && currentResponseInfo?.id" 
          :response-id="currentResponseInfo.id" 
        />
        <el-empty v-else-if="!props.event?.id" description="暂无事件数据" />
        <el-empty v-else description="该事件尚未启动响应，暂无时间轴记录" :image-size="80" />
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
        <el-form-item
          v-if="confirmForm.result === 'real'"
          label="选择预案"
          prop="planId"
        >
          <el-select
            v-model="confirmForm.planId"
            placeholder="选择后自动进入预警阶段"
            style="width: 100%"
            filterable
            clearable
            :loading="planOptionsLoading"
          >
            <el-option
              v-for="plan in planOptions"
              :key="plan.id"
              :label="plan.planName"
              :value="plan.id"
            />
          </el-select>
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

    <!-- 启动响应对话框 -->
    <el-dialog
      v-model="startResponseDialogVisible"
      title="启动应急响应"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="startResponseFormRef"
        :model="startResponseForm"
        :rules="startResponseRules"
        label-width="120px"
      >
        <el-form-item label="选择预案" prop="planId">
          <el-select
            v-model="startResponseForm.planId"
            placeholder="请选择预案"
            style="width: 100%"
            filterable
            clearable
            :loading="planOptionsLoading"
            @change="handlePlanChange"
          >
            <el-option
              v-for="plan in planOptions"
              :key="plan.id"
              :label="plan.planName"
              :value="plan.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="响应级别" prop="responseLevel">
          <el-select
            v-model="startResponseForm.responseLevel"
            placeholder="请先选择预案"
            style="width: 100%"
            clearable
            :disabled="!startResponseForm.planId"
            :loading="planDetailLoading"
          >
            <el-option
              v-for="level in availableResponseLevels"
              :key="level.value"
              :label="level.label"
              :value="level.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="负责人" prop="commandOrg">
          <el-select
            v-model="startResponseForm.commandOrg"
            placeholder="请选择负责人"
            style="width: 100%"
            clearable
            filterable
            remote
            reserve-keyword
            :remote-method="searchUser"
            :loading="userLoading"
            @change="handleCommandOrgChange"
          >
            <el-option
              v-for="user in userList"
              :key="user.id"
              :label="user.nickname || user.username"
              :value="user.nickname || user.username"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="启动原因">
          <el-input
            v-model="startResponseForm.reason"
            type="textarea"
            :rows="4"
            placeholder="请输入启动原因（选填）"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="startResponseDialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="submitStartResponse" :loading="startResponseLoading">确 定</el-button>
      </template>
    </el-dialog>

    <!-- 升级响应对话框 -->
    <el-dialog
      v-model="upgradeResponseDialogVisible"
      title="升级应急响应"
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
          <el-tag type="info">{{ currentResponseInfo?.responseLevel || '-' }}</el-tag>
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
        <el-form-item label="新预案（可选）" prop="newPlanId">
          <el-select
            v-model="upgradeResponseForm.newPlanId"
            placeholder="请选择新预案（可选）"
            style="width: 100%"
            filterable
            clearable
            :loading="planOptionsLoading"
          >
            <el-option
              v-for="plan in planOptions"
              :key="plan.id"
              :label="plan.planName"
              :value="plan.id"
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
        <el-button type="primary" @click="submitUpgradeResponse" :loading="upgradeResponseLoading">确 定</el-button>
      </template>
    </el-dialog>

    <!-- 取消响应对话框 -->
    <el-dialog
      v-model="cancelResponseDialogVisible"
      title="取消应急响应"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="cancelResponseFormRef"
        :model="cancelResponseForm"
        :rules="cancelResponseRules"
        label-width="100px"
      >
        <el-form-item label="响应编号">
          <el-tag type="info">{{ currentResponseInfo?.responseNo || '-' }}</el-tag>
        </el-form-item>
        <el-form-item label="取消原因" prop="reason">
          <el-input
            v-model="cancelResponseForm.reason"
            type="textarea"
            :rows="4"
            placeholder="请输入取消原因"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="cancelResponseDialogVisible = false">取 消</el-button>
        <el-button type="danger" @click="submitCancelResponse" :loading="cancelResponseLoading">确 定</el-button>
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
import * as ResponseApi from '@/api/emergency/responses'
import * as PlanApi from '@/api/emergency/plan'
import * as UserApi from '@/api/system/user'
import ResponseTimelineCard from './components/ResponseTimelineCard.vue'
import { DICT_TYPE, getStrDictOptions, getDictLabel } from '@/utils/dict'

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
  response?: {
    id?: number
    responseNo?: string
    responseLevel?: string
    planId?: number
    status?: string
  }
}

const props = defineProps<{
  modelValue: boolean
  event: EventBase | null
  defaultTab?: TabName
  autoOpenConfirm?: boolean
  autoOpenStartResponse?: boolean
  getEventTypeName: (eventTypeId: string | number | undefined) => string
  getEventLevelLabel: (eventLevel: string | undefined) => string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'success'): void
  (e: 'openResponseDetail', event: EventBase): void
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

// 是否可以确认事件（只有待响应状态才能确认）
const canConfirmEvent = computed(() => {
  const status = currentEventDetail.value?.status
  return status === 'pending' || status === undefined
})

// 是否可以研判（只有确认后（状态不是pending）才能研判）
const canJudgeEvent = computed(() => {
  const status = currentEventDetail.value?.status
  return status && status !== 'pending' && status !== undefined
})

// 是否可以启动响应（事件已确认且未启动响应）
const canStartResponse = computed(() => {
  const status = currentEventDetail.value?.status
  // 如果状态是这些值，表示已经有响应，不能再次启动
  // responding: 响应中, processing: 处理中, monitoring: 监控中, closed: 已关闭, cancelled: 已取消
  const hasResponseStatus = ['responding', 'processing', 'monitoring', 'closed', 'cancelled'].includes(status)
  // 只有确认后（状态不是pending）且没有响应状态时才能启动
  return status && status !== 'pending' && !hasResponseStatus
})

// 是否可以升级响应（已有响应且状态为执行中）
const canUpgradeResponse = computed(() => {
  const response = currentEventDetail.value?.response
  return response && response.status === 'executing'
})

// 是否可以取消响应（已有响应且状态为执行中）
const canCancelResponse = computed(() => {
  const response = currentEventDetail.value?.response
  return response && response.status === 'executing'
})

// 是否可以打开预警指挥（事件状态为预警中）
const canOpenWarningDetail = computed(() => {
  const status = currentEventDetail.value?.status
  // 只在响应中状态时显示响应指挥按钮
  return status === 'warning'
})
// 是否可以打开响应指挥（事件状态为响应中）
const canOpenResponseDetail = computed(() => {
  const status = currentEventDetail.value?.status
  // 只在响应中状态时显示响应指挥按钮
  return status === 'responding'
})

// 当前响应信息
const currentResponseInfo = computed(() => {
  return currentEventDetail.value?.response || null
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
  
  // 无论事件详情是否获取成功，都尝试通过事件ID获取响应信息
  await loadResponseByEventId(props.event.id)
}

// 通过事件ID加载响应信息
const loadResponseByEventId = async (eventId: number) => {
  if (!eventId) {
    if (currentEventDetail.value) {
      currentEventDetail.value.response = null
    }
    return
  }

  try {
    // 通过事件ID获取响应
    const data: any = await ResponseApi.getResponseByEventId(eventId)
    const responseData = data?.data || data || null
    
    // 将响应信息设置到 currentEventDetail.value.response
    if (currentEventDetail.value) {
      currentEventDetail.value.response = responseData
    }
  } catch (error) {
    console.error('通过事件ID获取响应失败:', error)
    // 如果响应不存在（404或其他错误），设置为null
    if (currentEventDetail.value) {
      currentEventDetail.value.response = null
    }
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
        loadDetail().then(() => {
          // 如果设置了自动打开确认对话框，则在详情加载完成后自动打开
          if (props.autoOpenConfirm && canConfirmEvent.value) {
            // 延迟打开对话框，确保抽屉动画完成（抽屉动画时长约300ms）
            setTimeout(() => {
              openConfirmDialog()
            }, 350)
          }
          // 如果设置了自动打开启动响应对话框，则在详情加载完成后自动打开
          if (props.autoOpenStartResponse && canStartResponse.value) {
            // 延迟打开对话框，确保抽屉动画完成（抽屉动画时长约300ms）
            setTimeout(() => {
              openStartResponseDialog()
            }, 350)
          }
        })
        console.log('props.event', props.event)
        // 打开抽屉时加载预案列表数据
        loadPlanOptions(props.event?.eventType)
        // 如果默认tab是研判，加载研判记录
        if (detailActiveTab.value === 'judge') {
          loadAssessRecords()
        }
      }
    } else {
      resetSupplementForm()
      resetJudgeForm()
      currentEventDetail.value = null
      confirmDialogVisible.value = false
      assessRecords.value = []
      planOptions.value = []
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

// 监听研判tab的切换，加载研判记录
watch(
  () => detailActiveTab.value,
  (val) => {
    if (val === 'judge' && props.event?.id) {
      loadAssessRecords()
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

// 响应级别选项（I/II/III/IV/V）- 根据后端接口要求，使用罗马数字
const responseLevelOptions = computed(() => {
  const dictOptions = getStrDictOptions(DICT_TYPE.ROMAN_NUMBER)
  // ROMAN_NUMBER 字典返回的可能是数字值（1,2,3,4,5），需要转换为罗马数字（I,II,III,IV,V）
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
  
  // 如果字典已经有值，尝试映射；否则直接使用罗马数字数组
  if (dictOptions && dictOptions.length > 0) {
    return dictOptions
      .map(item => {
        const numValue = String(item.value)
        // 如果映射表中有对应的罗马数字，使用映射值
        if (romanMap[numValue]) {
          return romanMap[numValue]
        }
        // 如果已经是罗马数字（I-V），直接使用
        if (['I', 'II', 'III', 'IV', 'V'].includes(numValue)) {
          return { value: numValue, label: item.label || `${numValue}级` }
        }
        return null
      })
      .filter((item): item is { value: string; label: string } => item !== null)
  }
  
  // 如果没有字典数据，直接返回罗马数字数组
  return [
    { value: 'I', label: 'I级' },
    { value: 'II', label: 'II级' },
    { value: 'III', label: 'III级' },
    { value: 'IV', label: 'IV级' },
    { value: 'V', label: 'V级' }
  ]
})

const judgeRules = reactive<FormRules>({
  responseLevel: [{ required: true, message: '请选择建议响应级别', trigger: 'change' }]
  // comment 和 recommendedPlanLevel 根据后端 EventAssessReqVO 均为可选字段
})

const resetJudgeForm = () => {
  judgeForm.eventId = null
  judgeForm.responseLevel = ''
  judgeForm.recommendedPlanLevel = ''
  judgeForm.comment = ''
  judgeFormRef.value?.clearValidate()
}

/** 研判记录相关 */
const assessRecords = ref<any[]>([])
const assessRecordsLoading = ref(false)

// 加载研判记录
const loadAssessRecords = async () => {
  if (!props.event?.id) {
    assessRecords.value = []
    return
  }
  
  assessRecordsLoading.value = true
  try {
    const data: any = await EventApi.getEventAssessments(props.event.id, {})
    // 兼容不同的数据结构
    if (Array.isArray(data)) {
      assessRecords.value = data
    } else if (data?.list) {
      assessRecords.value = data.list
    } else if (data?.records) {
      assessRecords.value = data.records
    } else if (data?.data) {
      assessRecords.value = Array.isArray(data.data) ? data.data : []
    } else {
      assessRecords.value = []
    }
    // 按时间倒序排列（最新的在前）
    assessRecords.value.sort((a, b) => {
      const timeA = new Date(a.createTime || a.createdAt || 0).getTime()
      const timeB = new Date(b.createTime || b.createdAt || 0).getTime()
      return timeB - timeA
    })
  } catch (error) {
    console.error('加载研判记录失败:', error)
    assessRecords.value = []
  } finally {
    assessRecordsLoading.value = false
  }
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
    const payload: {
      responseLevel: string
      recommendedPlanLevel?: string
      comment?: string
    } = {
      responseLevel: judgeForm.responseLevel
    }
    // recommendedPlanLevel 和 comment 为可选字段，只有当有值时才传递（与后端 EventAssessReqVO 一致）
    if (judgeForm.recommendedPlanLevel && judgeForm.recommendedPlanLevel.trim()) {
      payload.recommendedPlanLevel = judgeForm.recommendedPlanLevel.trim()
    }
    if (judgeForm.comment && judgeForm.comment.trim()) {
      payload.comment = judgeForm.comment.trim()
    }
    await EventApi.assessEventById(judgeForm.eventId, payload)
    ElMessage.success('研判提交成功')
    visible.value = false
    resetJudgeForm()
    // 重新加载研判记录
    await loadAssessRecords()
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
  planId: number | null
  comment: string
}>({
  eventId: null,
  result: '',
  planId: null,
  comment: ''
})

const confirmRules = reactive<FormRules>({
  result: [{ required: true, message: '请选择确认结果', trigger: 'change' }],
  planId: [
    {
      validator: (_rule, value, callback) => {
        if (confirmForm.result === 'real' && !value) {
          callback(new Error('真实事件需选择应急预案'))
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ]
  // comment 字段非必填，与后端 EventConfirmReqVO 一致
})

watch(
  () => confirmForm.result,
  (val) => {
    if (val !== 'real') {
      confirmForm.planId = null
    }
  }
)

const openConfirmDialog = () => {
  if (!props.event?.id) {
    ElMessage.error('缺少事件ID，无法确认')
    return
  }
  confirmForm.eventId = props.event.id
  confirmForm.result = ''
  confirmForm.planId = null
  confirmForm.comment = ''
  confirmFormRef.value?.clearValidate()
  // 确保预案列表已加载
  if (planOptions.value.length === 0) {
    loadPlanOptions(props.event?.eventType)
  }
  confirmDialogVisible.value = true
}

const resetConfirmForm = () => {
  confirmForm.eventId = null
  confirmForm.result = ''
  confirmForm.planId = null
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
  if (confirmForm.result === 'real' && !confirmForm.planId) {
    ElMessage.error('真实事件必须选择应急预案')
    return
  }

  try {
    const payload: { result: string; comment?: string; planId?: number } = {
      result: confirmForm.result
    }
    // 真实事件时必须携带预案ID，供后端自动生成预警任务
    if (confirmForm.result === 'real' && confirmForm.planId) {
      payload.planId = confirmForm.planId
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

/** 获取事件状态标签 - 使用字典 */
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

/** 启动响应相关 */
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
  // reason 根据后端 ResponseStartReqVO 为可选字段
})

// 筛选后的预案选项（用于显示）
const planOptions = ref<Array<{ id: number; planName: string; planNo?: string }>>([])
const planOptionsLoading = ref(false)
const planDetailLoading = ref(false)

// 可用的响应级别选项（根据选择的预案动态生成）
const availableResponseLevels = ref<Array<{ value: string; label: string }>>([])

// 用户列表相关
const userList = ref<Array<{ id: number; nickname?: string; username?: string }>>([])
const userLoading = ref(false)

// 搜索用户（支持分页和过滤）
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

// 处理负责人选择变化
const handleCommandOrgChange = (value: string) => {
  // commandOrg 已经是用户名称，无需额外处理
}

// 罗马数字级别映射
const romanLevels = ['I', 'II', 'III', 'IV', 'V']

// 将数字级别数组转换为罗马数字选项
const convertPlanLevelsToResponseOptions = (planLevels: number[] | string[] | null | undefined): Array<{ value: string; label: string }> => {
  if (!planLevels || !Array.isArray(planLevels) || planLevels.length === 0) {
    return []
  }
  
  // 对级别进行排序，确保顺序正确
  const sortedLevels = [...planLevels]
    .map(level => {
      // 如果是字符串（罗马数字），转换为数字
      if (typeof level === 'string') {
        const index = romanLevels.indexOf(level)
        return index >= 0 ? index + 1 : null
      }
      // 如果是数字，直接使用
      return Number(level)
    })
    .filter((level): level is number => level !== null && !isNaN(level) && level >= 1 && level <= 5)
    .sort((a, b) => a - b)
  
  // 转换为选项格式
  return sortedLevels.map(level => {
    const roman = romanLevels[level - 1]
    return {
      value: roman,
      label: `${roman}级`
    }
  })
}

// 处理预案变更
const handlePlanChange = async (planId: number | null) => {
  // 清空响应级别选择
  startResponseForm.responseLevel = ''
  
  if (!planId) {
    availableResponseLevels.value = []
    return
  }
  
  planDetailLoading.value = true
  try {
    const result: any = await PlanApi.getPlanById({ id: planId })
    
    // 提取 planLevels
    let planLevels: number[] | string[] = []
    if (Array.isArray(result?.planLevels)) {
      planLevels = result.planLevels
    } else if (typeof result?.planLevels === 'number') {
      // 如果是单个数字，转换为数组（兼容旧数据）
      planLevels = Array.from({ length: result.planLevels }, (_, i) => i + 1)
    }
    
    // 转换为响应级别选项
    availableResponseLevels.value = convertPlanLevelsToResponseOptions(planLevels)
    
    if (availableResponseLevels.value.length === 0) {
      ElMessage.warning('该预案未配置响应流程，无法选择响应级别')
    }
  } catch (error) {
    console.error('获取预案详情失败:', error)
    ElMessage.error('获取预案详情失败，请稍后重试')
    availableResponseLevels.value = []
  } finally {
    planDetailLoading.value = false
  }
}

// 加载预案选项（分页列表）
const loadPlanOptions = async (eventType?: string | number) => {

  planOptionsLoading.value = true
  try {
    const params: any = {
      pageNo: 1,
      pageSize: 100,
    }
    
    const data = await PlanApi.getPlanPage(params)
    const list = Array.isArray(data) ? data : (data?.list || data?.records || [])
    
    if(eventType) {
      planOptions.value = list.filter((item: any) => item.planType == eventType)
    } else {
      planOptions.value = list
    }

    console.log('planOptions.value', planOptions.value)
  } catch (error) {
    console.error('加载预案列表失败:', error)
    planOptions.value = []
  } finally {
    planOptionsLoading.value = false
  }
}



const openStartResponseDialog = () => {
  if (!props.event?.id) {
    ElMessage.error('缺少事件ID，无法启动响应')
    return
  }
  startResponseForm.eventId = props.event.id
  startResponseForm.responseLevel = ''
  startResponseForm.planId = null
  startResponseForm.reason = ''
  startResponseForm.commandOrg = ''
  availableResponseLevels.value = []
  userList.value = []
  // 初始化时加载用户列表
  searchUser()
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
    // reason 为可选字段，只有当有值时才传递（与后端 ResponseStartReqVO 一致）
    if (startResponseForm.reason && startResponseForm.reason.trim()) {
      payload.reason = startResponseForm.reason.trim()
    }
    // commandOrg 为必填字段，传递负责人名称
    if (startResponseForm.commandOrg && startResponseForm.commandOrg.trim()) {
      payload.commandOrg = startResponseForm.commandOrg.trim()
    }
    
    await ResponseApi.startResponse(payload)
    ElMessage.success('应急响应启动成功')
    startResponseDialogVisible.value = false
    // 重新加载详情
    await loadDetail()
    emit('success')
  } catch (error: any) {
    ElMessage.error(error?.msg || '应急响应启动失败，请稍后重试')
    console.error(error)
  } finally {
    startResponseLoading.value = false
  }
}

/** 升级响应相关 */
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
  // reason 和 newPlanId 根据后端 ResponseUpgradeReqVO 均为可选字段
})

const openUpgradeResponseDialog = () => {
  const response = currentResponseInfo.value
  if (!response?.responseNo) {
    ElMessage.error('缺少响应编号，无法升级响应')
    return
  }
  upgradeResponseForm.responseNo = response.responseNo
  upgradeResponseForm.newResponseLevel = ''
  upgradeResponseForm.newPlanId = null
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
      newPlanId?: number
      reason: string
    } = {
      newResponseLevel: upgradeResponseForm.newResponseLevel,
      reason: upgradeResponseForm.reason
    }
    // newPlanId 为可选字段，只有当有值时才传递
    if (upgradeResponseForm.newPlanId) {
      payload.newPlanId = upgradeResponseForm.newPlanId
    }
    
    await ResponseApi.upgradeResponse(upgradeResponseForm.responseNo, payload)
    ElMessage.success('响应升级成功')
    upgradeResponseDialogVisible.value = false
    // 重新加载详情
    await loadDetail()
    emit('success')
  } catch (error: any) {
    ElMessage.error(error?.msg || '响应升级失败，请稍后重试')
    console.error(error)
  } finally {
    upgradeResponseLoading.value = false
  }
}

/** 取消响应相关 */
const cancelResponseDialogVisible = ref(false)
const cancelResponseFormRef = ref<FormInstance>()
const cancelResponseLoading = ref(false)
const cancelResponseForm = reactive<{
  responseNo: string
  reason: string
}>({
  responseNo: '',
  reason: ''
})

const cancelResponseRules = reactive<FormRules>({
  reason: [{ required: true, message: '请输入取消原因', trigger: 'blur' }]
})

const openCancelResponseDialog = () => {
  const response = currentResponseInfo.value
  if (!response?.responseNo) {
    ElMessage.error('缺少响应编号，无法取消响应')
    return
  }
  cancelResponseForm.responseNo = response.responseNo
  cancelResponseForm.reason = ''
  cancelResponseFormRef.value?.clearValidate()
  cancelResponseDialogVisible.value = true
}

const submitCancelResponse = async () => {
  if (!cancelResponseFormRef.value) return
  const valid = await cancelResponseFormRef.value.validate()
  if (!valid) return
  if (!cancelResponseForm.responseNo) {
    ElMessage.error('缺少响应编号，无法取消响应')
    return
  }

  cancelResponseLoading.value = true
  try {
    await ResponseApi.cancelResponse(cancelResponseForm.responseNo, {
      reason: cancelResponseForm.reason
    })
    ElMessage.success('响应取消成功')
    cancelResponseDialogVisible.value = false
    // 重新加载详情
    await loadDetail()
    emit('success')
  } catch (error: any) {
    ElMessage.error(error?.msg || '响应取消失败，请稍后重试')
    console.error(error)
  } finally {
    cancelResponseLoading.value = false
  }
}

/** 打开响应指挥视图 */
const openResponseDetail = () => {
  if (!currentEventDetail.value) {
    ElMessage.error('缺少事件信息，无法打开响应指挥')
    return
  }
  // 关闭抽屉
  visible.value = false
  // 通知父组件打开响应详情视图
  emit('openResponseDetail', currentEventDetail.value)
}
</script>


<style lang="scss">
.eventProcessDrawer {
  .el-drawer__header {
    margin-bottom: 10px !important; /* 默认是 20px 或更大 */
  }

  // 研判记录样式
  .assess-records {
    margin-top: 20px;
    min-height: 100px;

    .assess-records-list {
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

      .assess-record-card {
        margin-bottom: 0;
        border-radius: 8px;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);

        .assess-record-header {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
          margin-bottom: 12px;

          .assess-record-info {
            display: flex;
            align-items: center;
            gap: 8px;

            .assess-record-label {
              font-size: 14px;
              color: #606266;
              font-weight: 500;
            }
          }
        }

        .assess-record-comment {
          margin-top: 12px;
          padding-top: 12px;
          border-top: 1px solid #f0f0f0;

          .assess-record-label {
            font-size: 14px;
            color: #606266;
            font-weight: 500;
            margin-bottom: 8px;
          }

          .assess-record-content {
            color: #303133;
            line-height: 1.6;
            word-break: break-word;
            white-space: pre-wrap;
          }
        }

        .assess-record-footer {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 12px;
          padding-top: 12px;
          border-top: 1px solid #f0f0f0;
          font-size: 12px;
          color: #909399;

          .mr-5px {
            margin-right: 5px;
          }
        }
      }
    }
  }

  .empty-detail {
    text-align: center;
    color: #909399;
    padding: 40px 0;
  }
}
</style>