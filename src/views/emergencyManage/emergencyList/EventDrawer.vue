<template>
  <el-drawer v-model="visible" :title="drawerTitle" direction="rtl" size="50%" :close-on-click-modal="false" class="eventForm-drawer">
    <el-form ref="formRef" v-loading="formLoading" :model="formData" :rules="formRules" label-width="120px"
      style="padding: 20px">
      <el-form-item label="事件编号" prop="eventCode">
        <el-input v-model="formData.eventCode" placeholder="系统按时间自动生成" disabled />
      </el-form-item>

      <el-form-item label="事件类型" prop="eventType">
        <el-tree-select
          v-model="formData.eventType"
          :data="eventTypeTreeOptions"
          :props="{ label: 'name', value: 'id', children: 'children' }"
          placeholder="请选择事件类型"
          style="width: 100%"
          clearable
          default-expand-all
          check-strictly
        />
      </el-form-item>

      <!-- 细分类型暂不使用，先隐藏
      <el-form-item label="细分类型" prop="eventSubType">
        <el-input v-model="formData.eventSubType" placeholder="可配置的细分类型" />
      </el-form-item>
      -->

      <!-- <el-form-item label="事件级别" prop="eventLevel" required>
        <el-select v-model="formData.eventLevel" placeholder="请选择事件级别" style="width: 100%">
          <el-option v-for="item in props.eventLevelOptions" :key="item.value" :label="item.label"
            :value="item.value" />
        </el-select>
      </el-form-item> -->

      <el-form-item label="发现时间" prop="occurredAt" required>
        <el-date-picker v-model="formData.occurredAt" type="datetime" value-format="YYYY-MM-DD HH:mm:ss"
          placeholder="请选择发现时间" style="width: 100%" />
      </el-form-item>

      <!-- <el-form-item label="发现时间" prop="discoveredAt">
        <el-date-picker v-model="formData.discoveredAt" type="datetime" value-format="YYYY-MM-DD HH:mm:ss"
          placeholder="请选择发现时间" style="width: 100%" />
      </el-form-item> -->

      <el-form-item label="地址位置" prop="location.address" required>
        <el-input v-model="formData.location.address" placeholder="请输入详细地址" />
      </el-form-item>

      <el-form-item label="事件描述" prop="description" required>
        <el-input v-model="formData.description" type="textarea" :rows="3" placeholder="请描述事件经过、当前状况等" />
      </el-form-item>

<el-form-item label="联系人" prop="contactPerson">
  <el-input v-model="formData.contactPerson" placeholder="请输入联系人" />
</el-form-item>

<el-form-item label="联系方式" prop="contactPhone">
  <el-input v-model="formData.contactPhone" placeholder="请输入联系方式" />
</el-form-item>


      <el-form-item label="影响概述" style="margin-bottom: 0">
        <div style="width: 100%">
          <div >
            <div style=" font-size: 14px; color: #606266">人员影响</div>
            <el-input v-model="formData.impactSummary.personnel" type="textarea" :rows="2" placeholder="请输入" />
          </div>
          <div >
            <div style=" font-size: 14px; color: #606266">财产影响</div>
            <el-input v-model="formData.impactSummary.property" type="textarea" :rows="2" placeholder="请输入" />
          </div>
          <div >
            <div style=" font-size: 14px; color: #606266">环境影响</div>
            <el-input v-model="formData.impactSummary.environment" type="textarea" :rows="2" placeholder="请输入" />
          </div>
          <div style="margin-bottom: 16px">
            <div style=" font-size: 14px; color: #606266">秩序影响</div>
            <el-input v-model="formData.impactSummary.order" type="textarea" :rows="2" placeholder="请输入" />
          </div>
        </div>
      </el-form-item>

      <!-- <el-form-item label="经纬度" >
        <el-input
          v-model="formData.location.longitude"
          placeholder="经度，如 114.3"
          style="width: 48%; margin-right: 4%"
        />
        <el-input
          v-model="formData.location.latitude"
          placeholder="纬度，如 30.5"
          style="width: 48%"
        />
      </el-form-item> -->

      <el-form-item label="补充位置信息">
        <el-input v-model="formData.location.building" placeholder="建筑" style="margin-bottom: 8px" />
        <el-input v-model="formData.location.floor" placeholder="楼层" style="margin-bottom: 8px" />
        <el-input v-model="formData.location.room" placeholder="房间" />
      </el-form-item>

      <el-form-item label="上报单位" prop="reportedBy">
        <el-input v-model="formData.reportedBy" placeholder="请输入上报单位" />
      </el-form-item>

      <el-form-item label="指挥机构" prop="commandOrg">
        <el-input v-model="formData.commandOrg" placeholder="请输入指挥机构" />
      </el-form-item>
      <el-form-item label="附件信息" prop="attachments">
        <!-- 支持文件 / 照片 / 视频等多种类型的附件 -->
        <UploadFile
          ref="attachmentsUploadRef"
          v-model="formData.attachments"
          :file-type="['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'pdf', 'jpg', 'jpeg', 'png', 'gif', 'mp4', 'avi', 'mov']"
          :file-size="50"
          :limit="10"
        />
        <!-- <div style="font-size: 12px; color: #909399; margin-top: 4px">
          支持上传文件、照片或视频，最多 10 个。
        </div> -->
      </el-form-item>
    </el-form>

    <template #footer>
      <div style="padding: 5px">
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="visible = false">取 消</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'
import * as EventApi from '@/api/emergency/event'
import { UploadFile } from '@/components/UploadFile'

defineOptions({ name: 'EventDrawer' })

const props = defineProps<{
  eventTypeOptions: any[]
  eventLevelOptions: any[]
}>()

const visible = ref(false)
const drawerTitle = ref('')
const formType = ref<'create' | 'update'>('create')
const formLoading = ref(false)

interface AttachmentItem {
  name: string
  url: string
}

interface EventLocation {
  longitude: string | number | undefined
  latitude: string | number | undefined
  address: string
  building?: string
  floor?: string
  room?: string
}

interface ImpactSummary {
  personnel?: string
  property?: string
  environment?: string
  order?: string
}

interface EventFormData {
  id?: number
  eventCode?: string
  eventType: string | number
  eventSubType?: string
  eventLevel: string
  occurredAt: string
  discoveredAt?: string
  location: EventLocation
  description: string
  impactSummary: ImpactSummary
  reportedBy?: string
  commandOrg?: string
  contactPerson?: string
  contactPhone?: string
  // 附件信息：文件 / 照片 / 视频等，使用上传组件返回的对象数组，格式为 { name: string, url: string }[]
  attachments: AttachmentItem[]
}

const defaultLocation: EventLocation = {
  longitude: undefined,
  latitude: undefined,
  address: '',
  building: '',
  floor: '',
  room: ''
}

const formData = ref<EventFormData>({
  eventType: '',
  eventLevel: '',
  occurredAt: '',
  discoveredAt: '',
  eventSubType: '',
  eventCode: '',
  description: '',
  impactSummary: {
    personnel: '',
    property: '',
    environment: '',
    order: ''
  },
  reportedBy: '',
  commandOrg: '',
  contactPerson: '',
  contactPhone: '',
  location: { ...defaultLocation },
  attachments: []
})

const formRules = reactive<FormRules>({
  // eventType: [{ required: true, message: '事件类型不能为空', trigger: 'change' }],
  eventLevel: [{ required: true, message: '事件级别不能为空', trigger: 'change' }],
  occurredAt: [{ required: true, message: '发生时间不能为空', trigger: 'change' }],
  description: [{ required: true, message: '事件描述不能为空', trigger: 'blur' }],
  'location.address': [{ required: true, message: '地址位置不能为空', trigger: 'blur' }],
  // 'location.longitude': [
  //   { required: true, message: '经度不能为空', trigger: 'blur' }
  // ],
  // 'location.latitude': [
  //   { required: true, message: '纬度不能为空', trigger: 'blur' }
  // ]
})

const formRef = ref<FormInstance>()
const emit = defineEmits<{
  (e: 'success'): void
}>()

// 附件上传组件 ref，用于在提交前判断是否仍有文件在上传中
const attachmentsUploadRef = ref<{ hasUploading: () => boolean } | null>(null)

/** 过滤树，只允许选择叶子节点（父节点禁用） */
const filterLeafNodesOnly = (nodes: any[]): any[] => {
  if (!nodes || nodes.length === 0) return []
  return nodes.map((node) => {
    const hasChildren = node.children && node.children.length > 0
    return {
      ...node,
      children: hasChildren ? filterLeafNodesOnly(node.children) : (node.children || []),
      disabled: hasChildren // 有子节点的节点禁用，保证只能选叶子
    }
  })
}

// 事件类型树选项（处理为只允许选择叶子节点）
const eventTypeTreeOptions = computed(() => {
  console.log('props.eventTypeOptions', props.eventTypeOptions)
  return filterLeafNodesOnly(props.eventTypeOptions || [])
})

/** 生成基于时间的唯一事件编号 */
const generateEventCode = () => {
  const now = new Date()
  const pad = (n: number, len = 2) => String(n).padStart(len, '0')
  const yyyy = now.getFullYear()
  const MM = pad(now.getMonth() + 1)
  const dd = pad(now.getDate())
  const hh = pad(now.getHours())
  const mm = pad(now.getMinutes())
  const ss = pad(now.getSeconds())
  const ms = pad(now.getMilliseconds(), 3)
  // 例如：EVT20251224153015999
  return `EVT${yyyy}${MM}${dd}${hh}${mm}${ss}${ms}`
}

/** 打开抽屉 */
const open = async (type: 'create' | 'update', id?: number) => {
  visible.value = true
  drawerTitle.value = type === 'create' ? '新增事件' : '编辑事件'
  formType.value = type
  resetForm()

  if (type === 'update' && id) {
    formLoading.value = true
    try {
      const data: any = await EventApi.getEventById({id})
      const detail = data?.data || data
      if (detail) {
        // 处理附件数据，确保格式为对象数组
        let attachments: AttachmentItem[] = []
        if (detail.attachments && Array.isArray(detail.attachments)) {
          attachments = detail.attachments.map((item: any) => {
            // 如果已经是对象格式，直接使用
            if (typeof item === 'object' && item !== null && 'name' in item && 'url' in item) {
              return { name: item.name, url: item.url }
            }
            // 如果是字符串，转换为对象格式
            const url = item as string
            return { name: url.substring(url.lastIndexOf('/') + 1), url }
          })
        } else if (typeof detail.attachments === 'string') {
          // 兼容字符串格式（逗号分隔）
          attachments = detail.attachments
            .split(',')
            .filter(Boolean)
            .map((url: string) => ({ name: url.substring(url.lastIndexOf('/') + 1), url }))
        }
        
        // 处理影响概述数据：如果是对象则直接使用，如果是字符串则尝试解析或设为空对象
        let impactSummary: ImpactSummary = {
          personnel: '',
          property: '',
          environment: '',
          order: ''
        }
        if (detail.impactSummary) {
          if (typeof detail.impactSummary === 'object' && detail.impactSummary !== null) {
            impactSummary = {
              personnel: detail.impactSummary.personnel || '',
              property: detail.impactSummary.property || '',
              environment: detail.impactSummary.environment || '',
              order: detail.impactSummary.order || ''
            }
          } else if (typeof detail.impactSummary === 'string') {
            // 兼容旧数据：如果是字符串，可以留空或尝试解析
            impactSummary = {
              personnel: '',
              property: '',
              environment: '',
              order: ''
            }
          }
        }
        
        formData.value = {
          id: detail.id,
          eventCode: detail.eventCode,
          eventType: Number(detail.eventType),
          eventSubType: detail.eventSubType,
          eventLevel: detail.eventLevel,
          occurredAt: detail.occurredAt,
          discoveredAt: detail.discoveredAt,
          description: detail.description,
          impactSummary,
          reportedBy: detail.reportedBy,
          commandOrg: detail.commandOrg,
          contactPerson: detail.contactPerson || '',
          contactPhone: detail.contactPhone || '',
          location: {
            longitude: detail.location?.longitude ?? detail.longitude,
            latitude: detail.location?.latitude ?? detail.latitude,
            address: detail.location?.address ?? detail.locationAddress ?? '',
            building: detail.location?.building,
            floor: detail.location?.floor,
            room: detail.location?.room
          },
          attachments
        }
      }
    } finally {
      formLoading.value = false
    }
  }
}

defineExpose({ open })

/** 过滤对象中的空参数（空字符串 / null / undefined / 空对象），支持一层嵌套 */
const cleanObject = (obj: Record<string, any>) => {
  const result: Record<string, any> = {}
  Object.keys(obj).forEach((key) => {
    const value = obj[key]
    // 跳过空字符串、undefined、null
    if (value === '' || value === undefined || value === null) return

    // 普通对象递归处理（不处理数组）
    if (typeof value === 'object' && !Array.isArray(value)) {
      const cleaned = cleanObject(value)
      if (Object.keys(cleaned).length > 0) {
        result[key] = cleaned
      }
      return
    }

    result[key] = value
  })
  return result
}

/** 提交 */
const submitForm = async () => {
  // 如果附件仍在上传中，则不给提交
  if (attachmentsUploadRef.value?.hasUploading?.() && attachmentsUploadRef.value.hasUploading()) {
    ElMessage.error('附件正在上传中，请稍候再提交')
    return
  }

  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return

  formLoading.value = true
  try {
    // 如果发现时间为空，默认使用发生时间
    const discoveredAt = formData.value.discoveredAt || formData.value.occurredAt
    
    const rawPayload: any = {
      eventCode: formData.value.eventCode,
      eventType: formData.value.eventType,
      eventSubType: formData.value.eventSubType,
      eventLevel: formData.value.eventLevel,
      occurredAt: formData.value.occurredAt,
      discoveredAt: discoveredAt,
      description: formData.value.description,
      impactSummary: formData.value.impactSummary,
      reportedBy: formData.value.reportedBy,
      commandOrg: formData.value.commandOrg,
      contactPerson: formData.value.contactPerson,
      contactPhone: formData.value.contactPhone,
      location: {
        ...formData.value.location
      },
      attachments: formData.value.attachments
    }

    // 提交前去掉所有空参数（但保留 discoveredAt，因为后端要求必填）
    const payload = cleanObject(rawPayload)
    // 确保 discoveredAt 始终存在（即使为空字符串，也要使用 occurredAt 作为默认值）
    if (!payload.discoveredAt) {
      payload.discoveredAt = discoveredAt
    }

    if (formType.value === 'update' && formData.value.id) {
      // 没有专门的更新接口，这里按"追加事件报告"处理
      // 注意：appendEventReportById 接口需要 reportCategory 和 content 字段
      const reportPayload = {
        reportCategory: 'INTERNAL', // 内部上报
        content: formData.value.description || '事件信息更新', // 使用事件描述作为上报内容
        attachments: formData.value.attachments || []
      }
      await EventApi.appendEventReportById(formData.value.id, reportPayload)
    } else {
      await EventApi.createEvent(payload)
    }

    visible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
const resetForm = () => {
  formData.value = {
    eventCode: generateEventCode(),
    eventType: '',
    eventLevel: '',
    occurredAt: '',
    discoveredAt: '',
    eventSubType: '',
    description: '',
    impactSummary: {
      personnel: '',
      property: '',
      environment: '',
      order: ''
    },
    reportedBy: '',
    commandOrg: '',
    contactPerson: '',
    contactPhone: '',
    location: { ...defaultLocation },
    attachments: []
  }
  formRef.value?.clearValidate()
}
</script>

<style lang="scss">
.eventForm-drawer {
  .el-drawer__header {
    margin-bottom: 10px !important; /* 默认是 20px 或更大 */
    padding-bottom: 0 !important;
  }
  .el-drawer__body {
    padding-top: 0 !important;
  }
}
</style>