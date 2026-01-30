<template>
  <div class="response-timeline-card" v-loading="loading">
    <div class="card-header">
      <Icon icon="ep:clock" class="header-icon" />
      <span class="header-title">事件脉络</span>
    </div>
    <div class="header-divider"></div>

    <div class="card-content" ref="scrollContainerRef">
      <div v-if="timelineList.length === 0 && !loading" class="empty-timeline">
        <el-empty description="暂无时间轴记录" :image-size="80" />
      </div>

      <div v-else class="timeline-container">
      <el-timeline style="padding-left: 3px;">
        <el-timeline-item
          v-for="(item, index) in timelineList"
          :key="index"
          :timestamp="formatDateTime(item.timestamp || item.createTime || item.createdAt || 0)"
          placement="top"
          :type="index === 0 ? undefined : 'primary'"
          :icon="index === 0 ? undefined : getRecordIcon(item.type || item.actionType)"
          size="large"
        >
          <template v-if="index === 0" #dot>
            <el-tag type="primary" size="small" class="latest-tag">最新</el-tag>
          </template>
          <template v-else-if="getStatusChangeLabel(item)" #dot>
            <el-tag type="danger" size="small" class="status-tag">
              <span style="display: block; line-height: 1.2;" v-html="formatStatusLabelForTag(getStatusChangeLabel(item))"></span>
            </el-tag>
          </template>
          <el-card class="timeline-record-card" shadow="hover">
            <div class="record-header">
              <div class="record-title">
                <Icon :icon="getRecordIcon(item.type || item.actionType)" class="mr-5px" />
                {{ getRecordTitle(item.type || item.actionType, getItemData(item)) }}
              </div>
              <!-- <el-tag :type="getRecordTagType(item.type || item.actionType)" size="small">
                {{ getTypeText(item.type || item.actionType) }}
              </el-tag> -->
            </div>
            <div class="record-content">
              <!-- 填报表单类型：显示可点击链接 -->
              <template v-if="(item.type || item.actionType) === 'task_status_change' && isFormSubmission(getItemData(item))">
                <span>已填写表单: </span>
                <span 
                  class="form-link" 
                  @click="handleViewFormDetail(getItemData(item))"
                >
                  {{ getFormName(getItemData(item)) }}
                </span>
              </template>
              <!-- 外部上报表单类型：显示可点击链接 -->
              <template v-else-if="(item.type || item.actionType) === 'event_report_external' && isExternalReportForm(getItemData(item))">
                <span>已填写表单: </span>
                <span 
                  class="form-link" 
                  @click="handleViewExternalReportFormDetail(getItemData(item))"
                >
                  {{ getExternalReportFormName(getItemData(item)) }}
                </span>
              </template>
              <!-- 其他类型：显示普通文本 -->
              <template v-else>
                {{ getRecordContent(item.type || item.actionType, getItemData(item)) }}
              </template>
              <!-- 附件按钮 -->
              <div v-if="hasAttachments(getItemData(item))" class="attachment-section">
                <el-button 
                  type="primary" 
                  link 
                  size="small" 
                  @click="handleViewAttachments(getItemData(item))"
                >
                  <Icon icon="ep:paperclip" class="mr-5px" />
                  查看附件 ({{ getAttachmentsCount(getItemData(item)) }})
                </el-button>
              </div>
            </div>
            <!-- 任务相关显示 -->
            <!-- <div v-if="(item.type === 'task_status_change' || item.type === 'task_create' || item.type === 'task_pending' || item.type === 'task_completed') && getItemData(item).taskName" class="record-task-info">
              <el-tag size="small" type="info">{{ getItemData(item).taskName }}</el-tag>
              <el-tag v-if="getItemData(item).taskStatus" :type="getTaskStatusTagType(getItemData(item).taskStatus)" size="small">
                {{ getTaskStatusLabel(getItemData(item).taskStatus) }}
              </el-tag>
              <template v-if="item.type === 'task_status_change' && getItemData(item).fromStatus && getItemData(item).toStatus">
                <el-tag size="small" type="info">
                  {{ getTaskStatusLabel(getItemData(item).fromStatus) }} → {{ getTaskStatusLabel(getItemData(item).toStatus) }}
                </el-tag>
              </template>
            </div> -->
            <!-- 事件评估显示 -->
            <div v-if="item.type === 'event_assess' && (getItemData(item).newLevel || getItemData(item).originalLevel)" class="record-event-assess">
              <template v-if="getItemData(item).originalLevel && getItemData(item).newLevel">
                <el-tag size="small" type="info">原等级: {{ getItemData(item).originalLevel }}级</el-tag>
                <el-tag size="small" type="warning">新等级: {{ getItemData(item).newLevel }}级</el-tag>
              </template>
              <el-tag v-else-if="getItemData(item).newLevel" size="small" type="warning">
                等级: {{ getItemData(item).newLevel }}级
              </el-tag>
            </div>
            <!-- 事件上报显示 -->
            <div v-if="item.type === 'event_report_internal' && getItemData(item).reporterName" class="record-event-report">
                上报人: {{ getItemData(item).reporterName }}
            </div>
            <div v-if="item.type === 'event_report_external' && (getItemData(item).reporterName || getItemData(item).reportOrgName)" class="record-event-report">
                <span v-if="getItemData(item).reportOrgName">上报单位: {{ getItemData(item).reportOrgName }}</span>
                <span v-if="getItemData(item).reporterName" :style="{ marginLeft: getItemData(item).reportOrgName ? '12px' : '0' }">
                    上报人: {{ getItemData(item).reporterName }}
                </span>
            </div>
            <!-- 及时性报告显示 -->
            <div v-if="getTimelyReport(item.type || item.actionType, getItemData(item))" class="record-timely-report">
              <el-tag type="success" size="small">
                <Icon icon="ep:document-checked" class="mr-5px" />
                及时性报告: {{ getTimelyReport(item.type || item.actionType, getItemData(item)) }}
              </el-tag>
            </div>
            <div v-if="getRecordOperator(getItemData(item))" class="record-footer">
              <span class="record-user">
                <Icon icon="ep:user" class="mr-5px" />
                {{ getRecordOperator(getItemData(item)) }}
              </span>
              <span v-if="getItemData(item).duration" class="record-duration">
                <Icon icon="ep:time" class="mr-5px" />
                耗时: {{ getItemData(item).duration }}
              </span>
            </div>
          </el-card>
        </el-timeline-item>
      </el-timeline>
      
      <!-- 加载更多提示 -->
      <div v-if="loadingMore" class="load-more-tip">
        <el-icon class="is-loading"><Loading /></el-icon>
        <span>加载中...</span>
      </div>
      <div v-else-if="!hasMore && timelineList.length > 0" class="load-more-tip">
        <span>没有更多数据了</span>
      </div>
    </div>
    </div>

    <!-- 查看表单详情弹窗 -->
    <el-dialog
      v-model="formDetailDialogVisible"
      title="表单详情"
      width="800px"
      :close-on-click-modal="false"
    >
      <div v-if="formDetailData.rule.length > 0">
        <form-create
          v-model="formDetailData.formData"
          :rule="formDetailData.rule"
          :option="formDetailData.option"
        />
      </div>
      <div v-else-if="formDetailLoading" style="text-align: center; padding: 40px;">
        <el-icon class="is-loading"><Loading /></el-icon>
        <div style="margin-top: 10px;">加载表单中...</div>
      </div>
      <div v-else style="text-align: center; padding: 40px; color: #909399;">
        表单加载失败
      </div>
    </el-dialog>

    <!-- 附件预览弹窗 -->
    <el-dialog
      v-model="attachmentDialogVisible"
      title="附件预览"
      width="900px"
      :close-on-click-modal="false"
    >
      <div class="attachment-list">
        <div 
          v-for="(attachment, index) in attachmentList" 
          :key="index" 
          class="attachment-item"
        >
          <div class="attachment-header">
            <Icon :icon="getAttachmentIcon(attachment)" class="attachment-icon" />
            <span class="attachment-name">{{ getAttachmentName(attachment) }}</span>
            <el-button 
              type="primary" 
              link 
              size="small" 
              @click="handlePreviewAttachment(attachment)"
            >
              预览
            </el-button>
            <el-button 
              type="primary" 
              link 
              size="small" 
              @click="handleDownloadAttachment(attachment)"
            >
              下载
            </el-button>
          </div>
          <!-- 图片预览 -->
          <div v-if="isImage(attachment)" class="attachment-preview">
            <img 
              :src="attachment" 
              :alt="getAttachmentName(attachment)"
              @error="handleImageError"
              style="max-width: 100%; max-height: 500px; border-radius: 4px;"
            />
          </div>
        </div>
        <el-empty v-if="attachmentList.length === 0" description="暂无附件" />
      </div>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, watch, onMounted, onUnmounted, onUpdated, nextTick } from 'vue'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'
import { Loading } from '@element-plus/icons-vue'
import FormCreate from '@form-create/element-ui'
import * as ResponseApi from '@/api/emergency/responses'
import * as EventApi from '@/api/emergency/event'
import * as FormApi from '@/api/bpm/form'
import { setConfAndFields2 } from '@/utils/formCreate'
import { getEventStatusLabel } from '@/utils/emergency/eventStatus'

defineOptions({ name: 'ResponseTimelineCard' })

interface Props {
  responseId?: number
  eventId?: number
  orderBy?: 'asc' | 'desc' // 排序方式：asc-正序，desc-倒序，默认为desc
}

const props = defineProps<Props>()

const loading = ref(false)
const timelineList = ref<any[]>([])

// 分页相关状态
const currentPage = ref(1)
const pageSize = ref(30) // 减少初始加载数量，使用虚拟滚动加载更多
const hasMore = ref(true) // 是否还有更多数据
const loadingMore = ref(false) // 是否正在加载更多

// 表单详情弹窗相关状态
const formDetailDialogVisible = ref(false)
const formDetailLoading = ref(false)
const formDetailData = ref({
  formData: {},
  rule: [],
  option: {
    submitBtn: false,
    resetBtn: false,
    formData: {}
  }
})

// 附件预览弹窗相关状态
const attachmentDialogVisible = ref(false)
const attachmentList = ref<string[]>([])

// 需要过滤的时间轴数据type值数组
const filteredTypes = ref<string[]>(['task_pending'])

// 格式化日期时间
const formatDateTime = (dateTime: string | number) => {
  if (!dateTime) return '-'
  // 如果是数字时间戳
  if (typeof dateTime === 'number') {
    // 如果是秒级时间戳（10位数字），转换为毫秒级
    let timestamp = dateTime.toString().length === 10 ? dateTime * 1000 : dateTime
    // 如果服务器返回的是UTC时间戳，需要减去8小时（28800000毫秒）转换为本地时间
    // 这里假设服务器返回的是UTC时间戳，减去8小时
    timestamp = timestamp - 8 * 60 * 60 * 1000
    return dayjs(timestamp).format('YYYY-MM-DD HH:mm:ss')
  }
  // 如果是字符串，检查是否包含时区信息
  const dateStr = String(dateTime)
  // 如果字符串以Z结尾或包含时区信息（如 +08:00），dayjs会自动转换
  if (dateStr.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(dateStr)) {
    return dayjs(dateTime).format('YYYY-MM-DD HH:mm:ss')
  }
  // 如果字符串不包含时区信息，假设是UTC时间字符串，需要减去8小时
  // 先转换为时间戳，减去8小时，再格式化
  const timestamp = new Date(dateStr).getTime()
  const localTimestamp = timestamp - 8 * 60 * 60 * 1000
  return dayjs(localTimestamp).format('YYYY-MM-DD HH:mm:ss')
}

// 获取数据对象（兼容 data 字段和直接字段）
const getItemData = (item: any) => {
  return item?.data || item || {}
}

// 判断是否是需要显示状态标签的状态变更
// 1. 从待确认到预警阶段
// 2. 从预警阶段到响应中
// 返回变更后的状态名称，如果不需要显示则返回 null
const getStatusChangeLabel = (item: any): string | null => {
  const type = item?.type || item?.actionType
  if (type !== 'event_status_change') {
    return null
  }
  const data = getItemData(item)
  // 从待确认到预警阶段
  const isPendingToWarning = data?.fromStatus === 'pending' && data?.toStatus === 'warning'
  // 从预警阶段到响应中
  const isWarningToResponding = data?.fromStatus === 'warning' && data?.toStatus === 'responding'
  
  if (isPendingToWarning || isWarningToResponding) {
    // 返回变更后的状态名称
    return getEventStatusLabel(data?.toStatus)=='响应中'?'响应阶段':'预警阶段'
  }
  return null
}

// 格式化状态标签文字，使其能够换行显示
// 对于4个字的状态（如"预警阶段"），每行2个字
// 对于3个字的状态（如"响应中"），第一行2个字，第二行1个字
const formatStatusLabelForTag = (label: string | null): string => {
  if (!label) return ''
  
  // 如果已经是HTML格式（包含<br>），直接返回
  if (label.includes('<br>')) {
    return label
  }
  
  const length = label.length
  
  if (length === 4) {
    // 4个字：每行2个字
    return `${label.substring(0, 2)}<br>${label.substring(2)}`
  } else if (length === 3) {
    // 3个字：第一行2个字，第二行1个字
    return `${label.substring(0, 2)}<br>${label.substring(2)}`
  } else if (length === 2) {
    // 2个字：不换行
    return label
  } else {
    // 其他长度：尝试每2个字一行
    const parts: string[] = []
    for (let i = 0; i < length; i += 2) {
      parts.push(label.substring(i, i + 2))
    }
    return parts.join('<br>')
  }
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
    task_completed: 'ep:circle-check',
    task_start: 'ep:video-play',
    task_create: 'ep:plus',
    task_pending: 'ep:clock',
    task_terminate: 'ep:close',
    task_status_change: 'ep:refresh',
    response_start: 'ep:video-play',
    response_upgrade: 'ep:arrow-up',
    response_cancel: 'ep:close',
    event_created: 'ep:document-add',
    event_status_change: 'ep:refresh',
    event_assess: 'ep:document-checked',
    event_report_internal: 'ep:message',
    event_report_external: 'ep:message'
  }
  return map[type] || 'ep:document'
}

// 解析comment，判断是否为填报表单数据
const parseFormComment = (comment: string | undefined | null): any => {
  if (!comment) return null
  try {
    const parsed = JSON.parse(comment)
    if (parsed && parsed.isFormSubmission === true) {
      return parsed
    }
  } catch (e) {
    // 不是JSON或解析失败，返回null
  }
  return null
}

// 解析外部上报的content，判断是否包含表单数据
const parseExternalReportContent = (content: string | undefined | null): any => {
  if (!content) return null
  try {
    const parsed = JSON.parse(content)
    if (parsed && parsed.type === 'EXTERNAL' && parsed.formId) {
      return parsed
    }
  } catch (e) {
    // 不是JSON或解析失败，返回null
  }
  return null
}

// 解析 reason 字段，如果是 JSON 格式，提取 comment 和 timelyReport
const parseReasonJson = (reason: any): { comment: string | null; timelyReport: string | null } => {
  const defaultResult = { comment: null, timelyReport: null }
  
  if (!reason) return defaultResult
  
  // 如果已经是解析后的对象，直接返回
  if (typeof reason === 'object' && reason !== null) {
    return {
      comment: reason.comment || null,
      timelyReport: reason.timelyReport || null
    }
  }
  
  // 如果是字符串，检查是否是 JSON 格式
  if (typeof reason === 'string' && reason.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(reason)
      if (parsed && typeof parsed === 'object' && parsed !== null) {
        return {
          comment: parsed.comment || null,
          timelyReport: parsed.timelyReport || null
        }
      }
    } catch (e) {
      // 不是有效的 JSON，返回原值作为 comment
      return { comment: reason, timelyReport: null }
    }
  }
  
  // 如果 reason 是普通字符串，直接返回
  if (typeof reason === 'string') {
    return { comment: reason, timelyReport: null }
  }
  
  return defaultResult
}

// 判断是否为填报表单提交
const isFormSubmission = (data: any): boolean => {
  const formComment = parseFormComment(data?.comment || data?.reason)
  return !!formComment?.formName
}

// 判断是否为外部上报表单
const isExternalReportForm = (data: any): boolean => {
  const externalContent = parseExternalReportContent(data?.content)
  return !!externalContent?.formName
}

// 获取表单名称（填报表单）
const getFormName = (data: any): string => {
  const formComment = parseFormComment(data?.comment || data?.reason)
  return formComment?.formName || ''
}

// 获取外部上报表单名称
const getExternalReportFormName = (data: any): string => {
  const externalContent = parseExternalReportContent(data?.content)
  return externalContent?.formName || ''
}

// 打开查看表单详情弹窗（填报表单）
const handleViewFormDetail = async (data: any) => {
  const formComment = parseFormComment(data?.comment || data?.reason)
  if (!formComment?.formId) {
    ElMessage.error('缺少表单信息')
    return
  }

  formDetailDialogVisible.value = true
  formDetailLoading.value = true

  // 重置表单数据
  formDetailData.value = {
    formData: {},
    rule: [],
    option: {
      submitBtn: false,
      resetBtn: false,
      formData: {}
    }
  }

  try {
    // 加载表单配置
    const formConfig = await FormApi.getForm(formComment.formId)
    setConfAndFields2(formDetailData.value, formConfig.conf, formConfig.fields)
    
    // 设置表单为只读模式
    formDetailData.value.rule.forEach((item: any) => {
      if (item.props) {
        item.props = { ...item.props, disabled: true }
      } else {
        item.props = { disabled: true }
      }
    })

    // 填充表单数据
    if (formComment.formData) {
      formDetailData.value.formData = formComment.formData
    }
  } catch (error: any) {
    console.error('加载表单失败:', error)
    ElMessage.error(error?.msg || '加载表单失败，请稍后重试')
    formDetailDialogVisible.value = false
  } finally {
    formDetailLoading.value = false
  }
}

// 打开查看外部上报表单详情弹窗
const handleViewExternalReportFormDetail = async (data: any) => {
  const externalContent = parseExternalReportContent(data?.content)
  if (!externalContent?.formId) {
    ElMessage.error('缺少表单信息')
    return
  }

  formDetailDialogVisible.value = true
  formDetailLoading.value = true

  // 重置表单数据
  formDetailData.value = {
    formData: {},
    rule: [],
    option: {
      submitBtn: false,
      resetBtn: false,
      formData: {}
    }
  }

  try {
    // 加载表单配置
    const formConfig = await FormApi.getForm(externalContent.formId)
    setConfAndFields2(formDetailData.value, formConfig.conf, formConfig.fields)
    
    // 设置表单为只读模式
    formDetailData.value.rule.forEach((item: any) => {
      if (item.props) {
        item.props = { ...item.props, disabled: true }
      } else {
        item.props = { disabled: true }
      }
    })

    // 填充表单数据
    if (externalContent.formData) {
      formDetailData.value.formData = externalContent.formData
    }
  } catch (error: any) {
    console.error('加载表单失败:', error)
    ElMessage.error(error?.msg || '加载表单失败，请稍后重试')
    formDetailDialogVisible.value = false
  } finally {
    formDetailLoading.value = false
  }
}

// 获取记录标题
const getRecordTitle = (type: string, data: any) => {

  if (!type) return '操作记录'

  const fromStatus = data?.fromStatus
    const toStatus = data?.toStatus
    const taskName = data?.taskName
    
  // 判断是否终止任务
  if (type === 'task_terminate') {
    const isTerminateTask = toStatus === 'terminated'
    if (isTerminateTask) {
      return taskName ? `终止任务: ${taskName}` : '终止任务'
    }
    return '终止任务'
  }
  // 特殊处理：任务状态从"处理中"变更为"已完成"时，显示"开始任务：xxxx"
  if (type === 'task_status_change') {
   
    // 判断是否从"待处理"（pending）变更为"处理中"（in_progress）
    const isPendingToInProgress = fromStatus === 'pending' && toStatus === 'in_progress'
    
    if (isPendingToInProgress) {
      return taskName ? `开始任务: ${taskName}` : '开始任务'
    }
  
    // 判断是否从"处理中"（in_progress）变更为"已完成"（completed）
    const isProcessingToCompleted = fromStatus === 'in_progress' && toStatus === 'completed'
    
    if (isProcessingToCompleted) {
      // 尝试解析comment，判断是否为填报表单
      const formComment = parseFormComment(data?.comment || data?.reason)
      if (formComment?.formName) {
        return `填报表单: ${formComment.formName}`
      }
      return taskName ? `完成任务: ${taskName}` : '完成任务'
    }
    
    return taskName ? `任务状态变更: ${taskName}` : '任务状态变更'
  }
  
  // 特殊处理外部上报
  if (type === 'event_report_external') {
    const externalContent = parseExternalReportContent(data?.content)
    if (externalContent?.formName) {
      return `外部上报: ${externalContent.formName}`
    }
    return '外部上报'
  }
  
  const map: Record<string, string> = {
    start: '响应启动',
    complete: '响应完成',
    suspend: '响应暂停',
    resume: '响应恢复',
    upgrade: '响应升级',
    cancel: '响应取消',
    task: data?.taskName ? `任务: ${data.taskName}` : '任务操作',
    task_complete: data?.taskName ? `任务完成: ${data.taskName}` : '任务完成',
    task_completed: data?.taskName ? `任务完成: ${data.taskName}` : '任务完成',
    task_start: data?.taskName ? `任务开始: ${data.taskName}` : '任务开始',
    task_create: data?.taskName ? `创建任务: ${data.taskName}` : '创建任务',
    task_pending: data?.taskName ? `任务待处理: ${data.taskName}` : '任务待处理',
    task_in_progress: data?.taskName ? `任务处理中: ${data.taskName}` : '任务处理中',
    task_terminated: data?.taskName ? `终止任务: ${data.taskName}` : '终止任务',
    response_start: '应急响应启动',
    response_upgrade: '应急响应升级',
    response_cancel: '应急响应取消',
    event_created: data?.eventName ? `事件创建: ${data.eventName}` : '事件创建',
    event_status_change: data?.fromStatus && data?.toStatus 
      ? `事件状态变更: ${getEventStatusLabel(data.fromStatus)} → ${getEventStatusLabel(data.toStatus)}`
      : '事件状态变更',
    event_assess: '事件评估',
    event_report_internal: '内部上报'
  }
  console.log('type', type,map[type])
  return map[type] || '操作记录'
}

// 获取记录内容
const getRecordContent = (type: string, data: any) => {
  if (!data) return ''
  
  // 根据不同类型返回不同的内容
  switch (type) {
    case 'start':
    case 'response_start':
      return data.comment || parseReasonJson(data.reason).comment || '应急响应已启动'
    case 'complete':
      return data.result || data.comment || parseReasonJson(data.reason).comment || '响应已完成'
    case 'suspend':
      return data.comment || parseReasonJson(data.reason).comment || '响应已暂停'
    case 'resume':
      return data.comment || parseReasonJson(data.reason).comment || '响应已恢复'
    case 'upgrade':
    case 'response_upgrade':
      return data.comment || parseReasonJson(data.reason).comment || `响应级别升级至 ${data.newResponseLevel || data.responseLevel || ''}级`
    case 'cancel':
    case 'response_cancel':
      return data.comment || parseReasonJson(data.reason).comment || '响应已取消'
    case 'task':
    case 'task_complete':
    case 'task_completed':
    case 'task_start':
      return data.result || data.comment || parseReasonJson(data.reason).comment || data.content || data.description || '任务操作'
    case 'task_create':
      return data.comment || data.description || `任务 "${data.taskName || ''}" 已创建`
    case 'task_pending':
      return data.comment || `任务 "${data.taskName || ''}" 进入待处理状态`
    case 'task_status_change':
      // 判断是否为填报表单完成
      const formComment = parseFormComment(data.comment || data.reason)
      if (formComment?.formName) {
        return `已填写表单: ${formComment.formName}`
      }
      // 同时解析 reason 和 comment（接口可能把 JSON 放在 comment 里），只显示解析后的文本，不显示原始 JSON
      const parsedReason = parseReasonJson(data.reason)
      const parsedComment = parseReasonJson(data.comment)
      const commentText =
        parsedComment.comment ||
        parsedReason.comment ||
        (typeof data.comment === 'string' && !data.comment.trim().startsWith('{') ? data.comment : null)
      if (commentText) {
        return commentText
      }
      if (data.fromStatus && data.toStatus) {
        const fromLabel = getTaskStatusLabel(data.fromStatus)
        const toLabel = getTaskStatusLabel(data.toStatus)
        return `任务状态从 "${fromLabel}" 变更为 "${toLabel}"`
      }
      return '任务状态已变更'
    case 'event_created':
      return data.eventName ? `事件已创建，编号: ${data.eventCode || '-'}` : '事件已创建'
    case 'event_status_change':
      if (data.fromStatus && data.toStatus) {
        const fromLabel = getEventStatusLabel(data.fromStatus)
        const toLabel = getEventStatusLabel(data.toStatus)
        return data.reason || `事件状态从 "${fromLabel}" 变更为 "${toLabel}"`
      }
      return data.reason || '事件状态已变更'
    case 'event_assess':
      if (data.originalLevel && data.newLevel) {
        return data.reason || `事件等级从 "${data.originalLevel}级" 调整为 "${data.newLevel}级"`
      } else if (data.newLevel) {
        return data.reason || `事件等级设置为 "${data.newLevel}级"`
      }
      return data.reason || data.meetingRecord || '事件评估'
    case 'event_report_internal':
      return data.content || '内部上报'
    case 'event_report_external':
      // 判断是否为外部上报表单
      const externalContent = parseExternalReportContent(data.content)
      if (externalContent?.formName) {
        return `已填写表单: ${externalContent.formName}`
      }
      return data.content || '外部上报'
    default:
      return data.comment || data.content || data.description || data.reason || ''
  }
}

// 获取及时性报告
const getTimelyReport = (type: string, data: any): string | null => {
  if (!data) return null
  
  // 仅对任务状态变更类型显示及时性报告
  if (type !== 'task_status_change') return null
  
  // 尝试从 reason 字段解析
  const parsedReason = parseReasonJson(data.reason)
  if (parsedReason.timelyReport) {
    return parsedReason.timelyReport
  }
  
  // 尝试从 comment 字段解析
  if (data.comment && typeof data.comment === 'string' && data.comment.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(data.comment)
      if (parsed && parsed.timelyReport) {
        return parsed.timelyReport
      }
    } catch (e) {
      // 解析失败,忽略
    }
  }
  
  return null
}

// 获取操作人
const getRecordOperator = (data: any) => {
  if (!data) return ''
  return data.operator || data.operatorName || data.creator || data.creatorName || data.createdBy || '-'
}

// 事件状态展示口径已抽到：@/utils/emergency/eventStatus

// 获取任务状态标签
const getTaskStatusLabel = (status: string | undefined): string => {
  if (!status) return '-'
  const statusMap: Record<string, string> = {
    pending: '待处理',
    processing: '处理中',
    in_progress: '处理中',
    completed: '已完成',
    suspended: '已暂停',
    cancelled: '已取消',
    terminated: '已终止'
  }
  return statusMap[status] || status
}

// 任务状态 Tag 类型（当前 UI 区块已注释，避免产生未使用警告先不保留实现）

/** 加载时间轴数据 */
const loadTimeline = async (pageNo = 1, size = 30, append = false) => {
  // 预警阶段：使用eventId调用事件时间轴接口
  // 响应阶段：使用responseId调用响应时间轴接口（内部会包含预警+响应的数据）
  if (!props.eventId && !props.responseId) {
    timelineList.value = []
    return
  }
  
  // 如果是追加模式，使用loadingMore；否则使用loading
  if (append) {
    loadingMore.value = true
  } else {
    loading.value = true
  }
  
  try {
    let res: any
    
    if (props.responseId) {
      // 响应阶段：调用响应时间轴接口（后端会返回预警+响应的完整时间轴）
      res = await ResponseApi.getResponseTimeline(props.responseId, {
        pageNo,
        pageSize: size,
        orderBy: props.orderBy || 'desc'
      })
    } else if (props.eventId) {
      // 预警阶段：调用事件时间轴接口
      res = await EventApi.getEventTimeline(props.eventId, {
        pageNo,
        pageSize: size,
        orderBy: props.orderBy || 'desc'
      })
    } else {
      timelineList.value = []
      return
    }
    
    // 兼容不同的数据结构
    let newData: any[] = []
    if (Array.isArray(res)) {
      newData = res
    } else if (res?.list) {
      newData = res.list
    } else if (res?.records) {
      newData = res.records
    } else if (res?.data) {
      newData = Array.isArray(res.data) ? res.data : []
    }
    
    // 使用filteredTypes过滤数据
    if (filteredTypes.value.length > 0) {
      newData = newData.filter((item: any) => {
        const itemType = item.type || item.actionType
        // 如果type不在过滤列表中，则保留该项
        return !filteredTypes.value.includes(itemType)
      })
    }
    
    // 判断是否还有更多数据
    // 如果返回的数据量小于请求的pageSize，说明没有更多数据了
    // 或者如果有total字段，可以通过total判断
    if (res?.total !== undefined) {
      const total = res.total
      const loadedCount = append ? timelineList.value.length + newData.length : newData.length
      hasMore.value = loadedCount < total
    } else {
      // 如果没有total字段，通过返回的数据量判断
      hasMore.value = newData.length >= size
    }
    
    if (append) {
      // 追加模式：将新数据追加到现有列表
      timelineList.value = [...timelineList.value, ...newData]
    } else {
      // 非追加模式：替换现有列表
      timelineList.value = newData
    }
    
    // 后端已经根据 orderBy 参数排序，不需要前端再次排序
    
    // 数据加载完成后，确保滚动监听已绑定（用于 drawer 等动态容器）
    // 无论是首次加载还是追加加载，都需要重新绑定（因为滚动容器可能变化）
    nextTick(() => {
      setTimeout(() => {
        rebindScrollListener()
      }, 200)
    })
  } catch (error) {
    console.error('加载时间轴失败:', error)
    if (!append) {
      timelineList.value = []
    }
  } finally {
    if (append) {
      loadingMore.value = false
    } else {
      loading.value = false
    }
  }
}

/** 加载更多数据 */
const loadMore = async () => {
  if (loadingMore.value || !hasMore.value) {
    return
  }
  
  currentPage.value += 1
  await loadTimeline(currentPage.value, pageSize.value, true)
}

// 监听 responseId 和 eventId 变化
watch([() => props.responseId, () => props.eventId], ([newResponseId, newEventId], [oldResponseId, oldEventId]) => {
  if ((newResponseId && newResponseId !== oldResponseId) || (newEventId && newEventId !== oldEventId)) {
    // 重置分页状态
    currentPage.value = 1
    hasMore.value = true
    loadTimeline(1, pageSize.value, false)
  } else if (!newResponseId && !newEventId) {
    timelineList.value = []
    currentPage.value = 1
    hasMore.value = true
  }
}, { immediate: true })

// 监听 timelineList 变化，确保在数据更新后重新绑定滚动监听
watch(
  () => timelineList.value.length,
  () => {
    // 数据变化后，延迟重新绑定滚动监听（用于 drawer 等动态容器）
    // 数据变化可能导致滚动容器的高度变化，需要重新查找滚动容器
    nextTick(() => {
      setTimeout(() => {
        rebindScrollListener()
      }, 150)
    })
  }
)

// 滚动容器引用
const scrollContainerRef = ref<HTMLElement | null>(null)

// 实际滚动容器（可能是组件内部的，也可能是外部的如 drawer body）
let actualScrollContainer: HTMLElement | null = null

// 滚动监听是否已绑定
let isScrollListenerBound = false

// 查找实际的滚动容器
const findActualScrollContainer = (): HTMLElement | null => {
  const container = scrollContainerRef.value
  if (!container) return null
  
  // 检查组件内部的滚动容器是否有滚动
  if (container.scrollHeight > container.clientHeight) {
    return container
  }
  
  // 如果没有滚动，向上查找父元素，看是否有可滚动的容器（如 drawer body）
  let parent = container.parentElement
  while (parent) {
    // 检查是否是 drawer body
    if (parent.classList.contains('el-drawer__body')) {
      if (parent.scrollHeight > parent.clientHeight) {
        return parent
      }
    }
    // 检查是否有 overflow-y: auto 或 scroll
    const style = window.getComputedStyle(parent)
    if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
      if (parent.scrollHeight > parent.clientHeight) {
        return parent
      }
    }
    parent = parent.parentElement
  }
  
  // 如果找不到，返回组件内部的容器
  return container
}

// 滚动监听（添加防抖）
let scrollTimer: NodeJS.Timeout | null = null
const handleScroll = () => {
  // 清除之前的定时器
  if (scrollTimer) {
    clearTimeout(scrollTimer)
  }
  
  // 防抖处理，100ms后执行
  scrollTimer = setTimeout(() => {
    // 重新查找滚动容器（可能动态变化）
    const container = findActualScrollContainer()
    if (!container || loadingMore.value || !hasMore.value) {
      return
    }
    
    // 计算滚动位置
    const scrollTop = container.scrollTop
    const scrollHeight = container.scrollHeight
    const clientHeight = container.clientHeight
    
    // 如果容器高度为0或内容高度小于容器高度，说明不需要滚动，直接返回
    if (clientHeight === 0 || scrollHeight <= clientHeight) {
      return
    }
    
    // 计算距离底部的距离
    const distanceToBottom = scrollHeight - scrollTop - clientHeight
    
    // 当滚动到距离底部100px时，触发加载更多
    // 使用 <= 100 而不是 < 100，确保在刚好到达100px时也能触发
    // 同时添加容错，如果距离底部很近（比如 <= 150px）也触发，避免因为计算误差导致无法触发
    if (distanceToBottom <= 150) {
      loadMore()
    }
  }, 100)
}

// 绑定滚动监听
const bindScrollListener = () => {
  nextTick(() => {
    // 先移除旧的监听
    if (actualScrollContainer && isScrollListenerBound) {
      actualScrollContainer.removeEventListener('scroll', handleScroll)
      isScrollListenerBound = false
    }
    
    // 查找实际的滚动容器
    actualScrollContainer = findActualScrollContainer()
    
    if (actualScrollContainer) {
      // 添加新的监听
      actualScrollContainer.addEventListener('scroll', handleScroll)
      isScrollListenerBound = true
    }
  })
}

// 强制重新绑定滚动监听（用于 drawer 等动态容器）
const rebindScrollListener = () => {
  isScrollListenerBound = false
  actualScrollContainer = null
  bindScrollListener()
}

// 组件挂载后添加滚动监听
onMounted(() => {
  // 延迟绑定，确保在 drawer 等动态容器中也能正确绑定
  setTimeout(() => {
    bindScrollListener()
  }, 200)
})

// 组件更新后也尝试绑定滚动监听（用于 drawer 等动态容器）
onUpdated(() => {
  // 延迟绑定，避免频繁触发
  setTimeout(() => {
    if (!isScrollListenerBound) {
      bindScrollListener()
    }
  }, 100)
})

// 组件卸载前移除滚动监听
onUnmounted(() => {
  if (scrollTimer) {
    clearTimeout(scrollTimer)
  }
  if (actualScrollContainer && isScrollListenerBound) {
    actualScrollContainer.removeEventListener('scroll', handleScroll)
    isScrollListenerBound = false
    actualScrollContainer = null
  }
})

// 检查是否有附件
const hasAttachments = (data: any): boolean => {
  if (!data) return false
  const attachments = data.attachments
  return Array.isArray(attachments) && attachments.length > 0
}

// 获取附件数量
const getAttachmentsCount = (data: any): number => {
  if (!data) return 0
  const attachments = data.attachments
  return Array.isArray(attachments) ? attachments.length : 0
}

// 打开附件预览弹窗
const handleViewAttachments = (data: any) => {
  const attachments = data.attachments
  if (Array.isArray(attachments) && attachments.length > 0) {
    attachmentList.value = attachments
    attachmentDialogVisible.value = true
  }
}

// 获取附件名称
const getAttachmentName = (url: string): string => {
  if (!url) return '未知文件'
  try {
    const urlObj = new URL(url)
    const pathname = urlObj.pathname
    const fileName = pathname.split('/').pop() || '未知文件'
    // 解码 URL 编码的文件名
    return decodeURIComponent(fileName)
  } catch (e) {
    // 如果不是有效的 URL，尝试从路径中提取文件名
    const parts = url.split('/')
    return parts[parts.length - 1] || '未知文件'
  }
}

// 获取附件图标
const getAttachmentIcon = (url: string): string => {
  const name = getAttachmentName(url).toLowerCase()
  if (name.match(/\.(jpg|jpeg|png|gif|bmp|webp|svg)$/i)) {
    return 'ep:picture'
  } else if (name.match(/\.(doc|docx)$/i)) {
    return 'ep:document'
  } else if (name.match(/\.(xls|xlsx)$/i)) {
    return 'ep:document'
  } else if (name.match(/\.(ppt|pptx)$/i)) {
    return 'ep:document'
  } else if (name.match(/\.pdf$/i)) {
    return 'ep:document'
  } else if (name.match(/\.(txt|md)$/i)) {
    return 'ep:document'
  } else if (name.match(/\.(mp4|avi|mov|wmv|flv)$/i)) {
    return 'ep:video-play'
  } else {
    return 'ep:document'
  }
}

// 判断是否为图片
const isImage = (url: string): boolean => {
  const name = getAttachmentName(url).toLowerCase()
  return !!name.match(/\.(jpg|jpeg|png|gif|bmp|webp|svg)$/i)
}

// 判断是否为文档
const isDocument = (url: string): boolean => {
  const name = getAttachmentName(url).toLowerCase()
  return !!name.match(/\.(doc|docx|xls|xlsx|ppt|pptx|pdf|txt|md)$/i)
}

// 预览附件
const handlePreviewAttachment = (url: string) => {
  if (isImage(url)) {
    // 图片已经在弹窗中显示，不需要额外操作
    return
  } else if (isDocument(url)) {
    // 文档类型，在新窗口打开预览
    window.open(url, '_blank')
  } else {
    // 其他类型，直接下载
    handleDownloadAttachment(url)
  }
}

// 下载附件
const handleDownloadAttachment = (url: string) => {
  const link = document.createElement('a')
  link.href = url
  link.download = getAttachmentName(url)
  link.target = '_blank'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

// 图片加载错误处理
const handleImageError = (event: Event) => {
  const img = event.target as HTMLImageElement
  img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2Y1ZjVmNSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiM5OTk5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj7lm77niYfliqDovb3lpLHotKU8L3RleHQ+PC9zdmc+'
}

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
      color: #293056;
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
    padding-left: 12px;
  }

  .load-more-tip {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    color: #909399;
    font-size: 14px;
    gap: 8px;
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
          color: var(--primary-color);
          font-size: 14px;
          margin-bottom: 8px;
        }

        // 第一条时间轴项的 dot 节点样式
        &:first-child {
          .el-timeline-item__node {
            display: flex;
            align-items: center;
            justify-content: center;
          }
        }
      }
    }

    .latest-tag {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      // min-width: 36px;
      font-weight: 500;
      transform: translateX(-40%);
    }

    .status-tag {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: 500;
      transform: translateX(-40%);
      width: 37px;
      min-height: 37px;
      padding: 5px 5px !important;
      text-align: center;
      line-height: 1.2;
      
      span {
        display: block;
        line-height: 1.2;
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

      .form-link {
        color: #409eff;
        text-decoration: underline;
        cursor: pointer;
        &:hover {
          color: #66b1ff;
        }
      }

      .attachment-section {
        margin-top: 8px;
        padding-top: 8px;
        border-top: 1px solid #f0f0f0;
      }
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
      padding-bottom: 8px;
      border-top: 1px solid #f0f0f0;
      flex-wrap: wrap;
      align-items: center;
    }

    .record-event-assess {
      display: flex;
      gap: 8px;
      margin-top: 8px;
      padding-top: 8px;
      padding-bottom: 8px;
      border-top: 1px solid #f0f0f0;
      flex-wrap: wrap;
      align-items: center;
    }

    .record-event-report {
      display: flex;
      gap: 8px;
      margin-top: 8px;
      padding-top: 8px;
      padding-bottom: 8px;
      border-top: 1px solid #f0f0f0;
      flex-wrap: wrap;
      align-items: center;
      font-size: 12px;
      color: #909399;
    }

    .record-timely-report {
      display: flex;
      gap: 8px;
      margin-top: 8px;
      padding-top: 8px;
      padding-bottom: 8px;
      border-top: 1px solid #f0f0f0;
      flex-wrap: wrap;
      align-items: center;

      .mr-5px {
        margin-right: 5px;
      }
    }
  }
}

.attachment-list {
  max-height: 600px;
  overflow-y: auto;

  .attachment-item {
    margin-bottom: 20px;
    padding: 16px;
    border: 1px solid #e4e7ed;
    border-radius: 4px;
    background: #fafafa;

    &:last-child {
      margin-bottom: 0;
    }

    .attachment-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 12px;

      .attachment-icon {
        font-size: 20px;
        color: #409eff;
      }

      .attachment-name {
        flex: 1;
        color: #303133;
        font-weight: 500;
        word-break: break-all;
      }
    }

    .attachment-preview {
      margin-top: 12px;
      text-align: center;
      padding: 12px;
      background: #fff;
      border-radius: 4px;
      border: 1px solid #e4e7ed;
    }
  }
}
</style>


