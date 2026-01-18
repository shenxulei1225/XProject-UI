<template>
  <el-drawer v-model="visible" :title="detailDrawerTitle" direction="rtl" size="60%" class="eventProcessDrawer"
    :close-on-click-modal="false">
    <el-tabs v-model="detailActiveTab">
      <!-- 事件详情 -->
      <el-tab-pane label="事件详情" name="detail">
        <EventDetailTab :event-detail="currentEventDetail" :get-event-type-name="props.getEventTypeName"
          :get-event-level-label="props.getEventLevelLabel" @confirm="openConfirmDialog"
          @start-response="openStartResponseDialog" @open-response-detail="openResponseDetail"
          @upgrade-response="openUpgradeResponseDialog" @go-to-supplement="detailActiveTab = 'supplement'" />
      </el-tab-pane>

      <!-- 补充上报 -->
      <el-tab-pane label="补充" name="supplement"
        v-if="currentEventDetail?.status !== 'closed' && currentEventDetail?.status !== 'cancelled'">
        <div style="text-align: center; padding: 20px 0;">
          <el-button type="primary" @click="openSupplementDialog">打开补充上报</el-button>
        </div>
        <EventReportDialog v-model="supplementDialogVisible" :event-id="props.event?.id || 0" title="补充上报"
          :enable-attachment="false" :enable-form-select="true" @success="handleSupplementSuccess" />
      </el-tab-pane>

      <!-- 事件研判 -->
      <el-tab-pane label="研判" name="judge"
        v-if="currentEventDetail?.status !== 'closed' && currentEventDetail?.status !== 'cancelled'">
        <EventJudgeTab ref="judgeTabRef" :event-id="props.event?.id || null" :can-judge-event="canJudgeEvent"
          :assess-records="assessRecords" :assess-records-loading="assessRecordsLoading" @cancel="visible = false"
          @success="handleJudgeSuccess" />
      </el-tab-pane>

      <!-- 时间轴 -->
      <el-tab-pane label="时间轴" name="timeline">
        <div class="timeline-container-wrapper">
          <ResponseTimelineCard 
            v-if="detailActiveTab === 'timeline' && (currentResponseInfo?.id || currentEventDetail?.status === 'warning')"
            ref="timelineCardRef"
            :response-id="currentResponseInfo?.id" 
            :event-id="currentEventDetail?.id"
            order-by="asc" />
          <el-empty v-else-if="!props.event?.id" description="暂无事件数据" />
          <el-empty v-else description="该事件尚未启动响应，暂无时间轴记录" :image-size="80" />
        </div>
      </el-tab-pane>
    </el-tabs>

    <!-- 确认事件对话框 -->
    <EventConfirmDialog :visible="confirmDialogVisible" @update:visible="confirmDialogVisible = $event"
      :event-id="props.event?.id || null" :event-type="props.event?.eventType" @success="handleConfirmSuccess" />

    <!-- 启动响应对话框 -->
    <StartResponseDialog :visible="startResponseDialogVisible" @update:visible="startResponseDialogVisible = $event"
      :event-id="props.event?.id || null" :event-type="props.event?.eventType" :current-plan-id="currentResponseInfo?.planId"
      @success="handleStartResponseSuccess" />

    <!-- 升级响应对话框 -->
    <UpgradeResponseDialog :visible="upgradeResponseDialogVisible"
      @update:visible="upgradeResponseDialogVisible = $event" :response-no="currentResponseInfo?.responseNo || ''"
      :current-response-level="currentResponseInfo?.responseLevel" :current-plan-id="currentResponseInfo?.planId"
      @success="handleUpgradeResponseSuccess" />

    <!-- 取消响应对话框 -->
    <CancelResponseDialog :visible="cancelResponseDialogVisible" @update:visible="cancelResponseDialogVisible = $event"
      :response-no="currentResponseInfo?.responseNo || ''" @success="handleCancelResponseSuccess" />
  </el-drawer>
</template>

<script lang="ts" setup>
import { ref, computed, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import EventReportDialog from '@/components/EventReportDialog/index.vue'
import * as EventApi from '@/api/emergency/event'
import * as ResponseApi from '@/api/emergency/responses'
import ResponseTimelineCard from './components/ResponseTimelineCard.vue'
import EventDetailTab from './components/EventDetailTab.vue'
import EventJudgeTab from './components/EventJudgeTab.vue'
import EventConfirmDialog from './components/dialogs/EventConfirmDialog.vue'
import StartResponseDialog from './components/dialogs/StartResponseDialog.vue'
import UpgradeResponseDialog from './components/dialogs/UpgradeResponseDialog.vue'
import CancelResponseDialog from './components/dialogs/CancelResponseDialog.vue'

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
      if (props.event?.id) {
        if (judgeTabRef.value) {
          judgeTabRef.value.setEventId(props.event.id)
        }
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
        // 打开抽屉时加载预案列表数据（如果需要）
        // loadPlanOptions(props.event?.eventType)
        // 如果默认tab是研判，加载研判记录
        if (detailActiveTab.value === 'judge') {
          loadAssessRecords()
        }
      }
    } else {
      if (judgeTabRef.value) {
        judgeTabRef.value.resetForm()
      }
      currentEventDetail.value = null
      confirmDialogVisible.value = false
      assessRecords.value = []
      supplementDialogVisible.value = false
    }
  }
)

watch(
  () => props.event?.id,
  () => {
    if (visible.value && props.event?.id) {
      if (judgeTabRef.value) {
        judgeTabRef.value.setEventId(props.event.id)
      }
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
    // 切换到时间轴 tab 时，确保滚动监听正确初始化
    if (val === 'timeline') {
      nextTick(() => {
        // 延迟一下，确保组件已经渲染完成
        setTimeout(() => {
          if (timelineCardRef.value) {
            // 重新加载时间轴数据，确保滚动监听正确绑定
            // loadTimeline 内部会自动重新绑定滚动监听
            timelineCardRef.value.loadTimeline()
          }
        }, 200)
      })
    }
  }
)


/** 补充上报 */
const supplementDialogVisible = ref(false)

const openSupplementDialog = () => {
  if (!props.event?.id) {
    ElMessage.error('缺少事件ID，无法补充上报')
    return
  }
  supplementDialogVisible.value = true
}

const handleSupplementSuccess = () => {
  supplementDialogVisible.value = false
  emit('success')
}

/** 研判表单 */
const judgeTabRef = ref<InstanceType<typeof EventJudgeTab>>()

/** 时间轴组件引用 */
const timelineCardRef = ref<InstanceType<typeof ResponseTimelineCard>>()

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


/** 研判成功处理 */
const handleJudgeSuccess = async () => {
  visible.value = false
  await loadAssessRecords()
  emit('success')
}

/** 对话框状态 */
const confirmDialogVisible = ref(false)
const startResponseDialogVisible = ref(false)
const upgradeResponseDialogVisible = ref(false)
const cancelResponseDialogVisible = ref(false)

// 预案选项管理（如果需要预加载）
// const { loadPlanOptions } = usePlanOptions()

/** 打开确认事件对话框 */
const openConfirmDialog = () => {
  if (!props.event?.id) {
    ElMessage.error('缺少事件ID，无法确认')
    return
  }
  confirmDialogVisible.value = true
}

/** 确认事件成功处理 */
const handleConfirmSuccess = async () => {
  await loadDetail()
  emit('success')
}

/** 打开启动响应对话框 */
const openStartResponseDialog = () => {
  if (!props.event?.id) {
    ElMessage.error('缺少事件ID，无法启动响应')
    return
  }
  startResponseDialogVisible.value = true
}

/** 启动响应成功处理 */
const handleStartResponseSuccess = async () => {
  await loadDetail()
  emit('success')
}

/** 打开升级响应对话框 */
const openUpgradeResponseDialog = () => {
  const response = currentResponseInfo.value
  if (!response?.responseNo) {
    ElMessage.error('缺少响应编号，无法升级响应')
    return
  }
  upgradeResponseDialogVisible.value = true
}

/** 升级响应成功处理 */
const handleUpgradeResponseSuccess = async () => {
  await loadDetail()
  emit('success')
}

/** 取消响应成功处理 */
const handleCancelResponseSuccess = async () => {
  await loadDetail()
  emit('success')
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
    margin-bottom: 10px !important;
    /* 默认是 20px 或更大 */
  }

  // 确保 drawer body 有正确的高度
  :deep(.el-drawer__body) {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    padding: 20px;
  }

  // 确保 tabs 有正确的高度
  :deep(.el-tabs) {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
  }

  // 确保 tabs 内容区域有正确的高度
  :deep(.el-tabs__content) {
    flex: 1;
    overflow: hidden;
    min-height: 0;
  }

  :deep(.el-tab-pane) {
    height: 100%;
    overflow: hidden;
  }

  .timeline-container-wrapper {
    height: 100%;
    overflow: hidden;
  }
}
</style>