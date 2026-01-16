<template>
  <div class="response-detail-view" v-loading="loading">
    <!-- 顶部导航栏 -->
    <div class="response-detail-header">
      <el-button type="primary" :icon="ArrowLeft" @click="handleBack">
        返回
      </el-button>
      <div class="header-title">
        <span class="title-text">事件详情</span>
        <!-- <el-tag v-if="responseInfo?.responseNo" type="info" size="large" class="response-tag">
          {{ responseInfo.responseNo }}
        </el-tag> -->
      </div>
    </div>

    <!-- 主要内容区域 -->
    <div class="response-detail-content">
      <!-- 顶部：事件信息 -->
      <div class="content-top">
        <div class="event-info">
          <div class="event-title">
            <div class="event-title-left">
              {{ eventDetail?.eventCode }}{{ eventDetail?.eventType ? `-${getEventTypeNameFn(eventDetail?.eventType)}` : '' }}
              <el-tag v-if="eventDetail?.status&&eventDetail?.status!='warning'" :type="getEventStatusTagType(eventDetail?.status)">
                {{ getEventStatusLabel(eventDetail?.status) }}
              </el-tag>
              <el-tag v-else :type="getEventStatusTagType(eventDetail?.status)">
                预警中
              </el-tag>
            </div>
            <div class="event-title-right" v-if="getLocationText(eventDetail) !== '-'">
              <el-icon class="location-icon"><Location /></el-icon>
              <span class="location-text">{{ getLocationText(eventDetail) }}</span>
            </div>
          </div>
          <div class="event-divider"></div>
          <div class="event-info-list">
            <div class="info-item">
              <span class="info-label">事件级别:{{ getEventLevelLabelFn(eventDetail?.eventLevel) }}</span>
            </div>
            <div class="info-item" v-if="currentPlanName">
              <span class="info-label">当前预案:{{ currentPlanName }}</span>
            </div>
            <div class="info-item" v-if="responseInfo?.responseLevel">
              <span class="info-label">响应级别:{{ responseInfo.responseLevel }}级</span>
            </div>
            <div class="info-item" v-if="eventDetail?.description">
              <span class="info-label">事件描述:{{ eventDetail.description }}</span>
            </div>
            <!-- <div class="info-item">
              <span class="info-label">响应状态:{{ getResponseStatusLabel(responseInfo?.status) }}</span>
            </div> -->
            <!-- <div class="info-item">
              <span class="info-label">发生时间:{{ eventDetail?.occurredAt ? formatDate(new Date(eventDetail.occurredAt)) : '-' }}</span>
            </div> -->
            <div class="info-item">
              <span class="info-label">发现时间:{{ eventDetail?.discoveredAt ? formatDate(new Date(eventDetail.discoveredAt)) : '-' }}</span>
            </div>
            <!-- <div class="info-item">
              <span class="info-label">上报单位:{{ eventDetail?.reportedBy || '-' }}</span>
            </div> -->
            <div class="info-item">
              <span class="info-label">指挥人:{{ eventDetail?.commandOrg || '-' }}</span>
            </div>
            <div class="info-item" v-if="eventDetail?.impactSummary">
              <span class="info-label">影响概述:{{ eventDetail.impactSummary }}</span>
            </div>
            <div class="info-item" v-if="normalizedAttachments.length&&false" style="width: 100%">
              <span class="info-label">附件:</span>
              <div class="event-attachments">
                <div v-if="imageAttachments.length" class="event-attachments__images">
                  <el-image
                    v-for="(img, idx) in imageAttachments"
                    :key="img.url"
                    :src="img.url"
                    :preview-src-list="imagePreviewUrls"
                    :initial-index="idx"
                    fit="cover"
                    preview-teleported
                    class="event-attachments__image"
                  />
                </div>
                <div v-if="fileAttachments.length" class="event-attachments__files">
                  <el-link
                    v-for="file in fileAttachments"
                    :key="file.url"
                    :href="file.url"
                    target="_blank"
                    type="primary"
                    :underline="false"
                    class="event-attachments__file"
                  >
                    {{ file.name || file.url }}
                  </el-link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部：任务和时间轴 -->
      <div class="content-bottom">
        <div class="content-bottom-left">
          <TaskOperationsCard
            v-if="eventDetail?.id"
            :event-id="eventDetail.id"
            :response-id="responseInfo?.id"
            :response-status="responseInfo?.status"
            :response-info="responseInfo"
            :event-status="eventDetail?.status"
            @success="handleTaskSuccess"
          />
        </div>
        <div class="content-bottom-right">
          <ResponseTimelineCard 
            v-if="responseInfo?.id || eventDetail?.status === 'warning'" 
            ref="timelineCardRef" 
            :response-id="responseInfo?.id" 
            :event-id="eventDetail?.id"
            order-by="desc"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { nextTick } from 'vue'
import { ArrowLeft, Location } from '@element-plus/icons-vue'
import { formatDate } from '@/utils/formatTime'
import { getDictLabel, DICT_TYPE } from '@/utils/dict'
import { getEventStatusLabel, getEventStatusTagType } from '@/utils/emergency/eventStatus'
import * as EventApi from '@/api/emergency/event'
import * as ResponseApi from '@/api/emergency/responses'
import * as PlanApi from '@/api/emergency/plan'
import TaskOperationsCard from './components/TaskOperationsCard.vue'
import ResponseTimelineCard from './components/ResponseTimelineCard.vue'

defineOptions({ name: 'ResponseDetailView' })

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
  event: EventBase | null
  getEventTypeName?: (eventTypeId: string | number | undefined) => string
  getEventLevelLabel?: (eventLevel: string | undefined) => string
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'success'): void
}>()

const loading = ref(false)
const eventDetail = ref<any>(null)
const responseInfo = ref<any>(null)
const currentPlanName = ref<string>('')
const timelineCardRef = ref<InstanceType<typeof ResponseTimelineCard> | null>(null)

interface AttachmentItem {
  name: string
  url: string
}

const isImageUrl = (url: string) => {
  const clean = (url || '').split('?')[0].toLowerCase()
  return ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'].some((ext) => clean.endsWith(ext))
}

const normalizedAttachments = computed<AttachmentItem[]>(() => {
  const raw = eventDetail.value?.attachments
  if (raw && typeof raw === 'object' && !Array.isArray(raw) && Array.isArray((raw as any).photos)) {
    return (raw as any).photos
      .filter((it: any) => it && (it.url || it.name))
      .map((it: any) => ({ name: it.name || '', url: it.url || '' }))
      .filter((it: AttachmentItem) => !!it.url)
  }
  if (Array.isArray(raw)) {
    return raw
      .filter((it: any) => it && (it.url || it.name))
      .map((it: any) => (typeof it === 'string'
        ? { name: (it as string).split('/').pop() || it, url: it as string }
        : { name: it.name || '', url: it.url || '' }))
      .filter((it: AttachmentItem) => !!it.url)
  }
  if (typeof raw === 'string') {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((url) => ({ name: url.split('/').pop() || url, url }))
  }
  return []
})

const imageAttachments = computed(() => normalizedAttachments.value.filter((it) => isImageUrl(it.url)))
const fileAttachments = computed(() => normalizedAttachments.value.filter((it) => !isImageUrl(it.url)))
const imagePreviewUrls = computed(() => imageAttachments.value.map((it) => it.url))

/** 加载当前响应关联的预案名称 */
const loadPlanName = async (planId?: number) => {
  if (!planId) {
    currentPlanName.value = ''
    return
  }
  try {
    const result: any = await PlanApi.getPlanById({ id: planId })
    currentPlanName.value = result?.planName || ''
  } catch (error) {
    console.error('获取预案名称失败:', error)
    currentPlanName.value = ''
  }
}

// 获取事件类型名称（如果没有传入prop，则使用默认方法）
const getEventTypeNameFn = (id: string | number | undefined): string => {
  if (props.getEventTypeName) {
    return props.getEventTypeName(id)
  }
  if (!id && id !== 0) return '-'
  return String(id)
}

// 获取事件级别标签（如果没有传入prop，则使用默认方法）
const getEventLevelLabelFn = (level: string | undefined): string => {
  if (props.getEventLevelLabel) {
    return props.getEventLevelLabel(level)
  }
  if (!level) return '暂未定级'
  return getDictLabel(DICT_TYPE.EVENT_LEVELS, level) || level || '暂未定级'
}

// 事件状态展示口径已抽到：@/utils/emergency/eventStatus

/** 获取地址位置文本 */
const getLocationText = (event: any): string => {
  if (!event) return '-'
  if (event.location?.address) return event.location.address
  if (event.locationAddress) return event.locationAddress
  if (event.location) {
    const parts: string[] = []
    if (event.location.building) parts.push(event.location.building)
    if (event.location.floor) parts.push(event.location.floor + '层')
    if (event.location.room) parts.push(event.location.room)
    if (parts.length > 0) return parts.join('-')
  }
  return '-'
}

/** 加载事件详情 */
const loadEventDetail = async () => {
  if (!props.event?.id) {
    eventDetail.value = null
    return
  }

  loading.value = true
  try {
    const data: any = await EventApi.getEventById({ id: props.event.id })
    eventDetail.value = data?.data || data || props.event
    // 从事件详情中获取响应信息
    if (eventDetail.value?.response?.id) {
      // 如果事件详情中有响应ID，直接获取响应详情
      await loadResponseDetail(eventDetail.value.response.id)
    } else {
      // 如果事件详情中没有响应信息，尝试通过事件ID获取响应
      await loadResponseByEventId(props.event.id)
    }
  } catch (error) {
    console.error('获取事件详情失败:', error)
    eventDetail.value = props.event
    // 即使获取事件详情失败，也尝试通过事件ID获取响应
    if (props.event.id) {
      await loadResponseByEventId(props.event.id)
    }
  } finally {
    loading.value = false
  }
}

/** 通过事件ID加载响应信息 */
const loadResponseByEventId = async (eventId: number) => {
  if (!eventId) {
    responseInfo.value = null
    return
  }

  try {
    // 通过事件ID获取响应
    const data: any = await ResponseApi.getResponseByEventId(eventId)
    responseInfo.value = data?.data || data || null
    console.log('responseInfo', responseInfo.value)
    await loadPlanName(responseInfo.value?.planId)
  } catch (error) {
    console.error('通过事件ID获取响应失败:', error)
    // 如果响应不存在（404或其他错误），设置为null
    responseInfo.value = null
  }
}

/** 加载响应详情 */
const loadResponseDetail = async (responseId: number) => {
  if (!responseId) {
    responseInfo.value = null
    return
  }

  try {
    const data: any = await ResponseApi.getResponseById(responseId)
    responseInfo.value = data?.data || data || null
    await loadPlanName(responseInfo.value?.planId)
  } catch (error) {
    console.error('获取响应详情失败:', error)
    // 如果获取失败，尝试通过事件ID获取响应
    if (props.event?.id) {
      await loadResponseByEventId(props.event.id)
    } else {
      responseInfo.value = eventDetail.value?.response || null
    }
  }
}

/** 返回列表 */
const handleBack = () => {
  emit('back')
}

/** 任务操作成功 */
const handleTaskSuccess = async () => {
  // 重新加载事件详情以获取最新事件状态（包括状态更新）
  if (props.event?.id) {
    await loadEventDetail()
  }
  // 重新加载响应详情以获取最新任务状态
  if (responseInfo.value?.id) {
    await loadResponseDetail(responseInfo.value.id)
  }
  // 刷新时间轴 - 使用 nextTick 确保 DOM 更新完成后再刷新
  await nextTick()
  if (timelineCardRef.value) {
    timelineCardRef.value.loadTimeline()
  }
  emit('success')
}

// 监听event变化
watch(
  () => props.event?.id,
  () => {
    if (props.event?.id) {
      loadEventDetail()
    }
  },
  { immediate: true }
)
</script>

<style lang="scss" scoped>
.response-detail-view {
  // height: 100vh;
  height: calc(100vh - var(--top-tool-height) - 20px);
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
  // overflow: hidden;

  .response-detail-header {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    padding: 10px 24px;
    background: #fff;
    border-bottom: 1px solid #e4e7ed;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);

    .el-button {
      margin-right: 16px;
    }

    .header-title {
      display: flex;
      align-items: center;
      gap: 12px;
      flex: 1;

      .title-text {
        font-size: 18px;
        font-weight: 600;
        color: #303133;
      }

      .response-tag {
        font-size: 14px;
      }
    }
  }

  .response-detail-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 16px;
    // padding: 16px;
    overflow: hidden;
    min-height: 0;
    background: #fff;

    .content-top {
      flex-shrink: 0;
    }

    .event-info {
      // background: #fff;
      padding:10px 24px;
      border-radius: 4px;

      .event-title {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 20px;
        font-weight: 600;
        color: #303133;
        margin-bottom: 16px;
        line-height: 1.5;
        gap: 16px;

        .event-title-left {
          display: flex;
          align-items: center;
          gap: 12px;
          flex: 1;
        }

        .event-title-right {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 14px;
          font-weight: 400;
          color: #606266;
          flex-shrink: 0;

          .location-icon {
            font-size: 16px;
            color: #293056;
          }

          .location-text {
            white-space: nowrap;
            max-width: 300px;
            overflow: hidden;
            text-overflow: ellipsis;
            color: #293056;
            // 下划线
            text-decoration: underline;
            cursor: pointer;
          }
        }
      }

      .event-divider {
        height: 1px;
        background: #e4e7ed;
        margin-bottom: 16px;
      }

      .event-info-list {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;

        .info-item {
          width: calc(25% - 9px);
          font-size: 14px;
          line-height: 1.8;

          .info-label {
            color: #606266;
            word-break: break-word;
          }
        }
      }

      .event-attachments {
        margin-top: 6px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .event-attachments__images {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .event-attachments__image {
        width: 72px;
        height: 72px;
        border-radius: 6px;
        overflow: hidden;
        border: 1px solid #ebeef5;
      }

      .event-attachments__files {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .event-attachments__file {
        display: block;
        max-width: 100%;
        word-break: break-all;
      }
    }

    .content-bottom {
      flex: 1;
      display: flex;
      gap: 16px;
      overflow: hidden;
      min-height: 0;

      .content-bottom-left {
        width: 70%;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }

      .content-bottom-right {
        width: 30%;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
    }
  }
}
</style>
