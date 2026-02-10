<template>
  <div class="proTableContentHeight">
    <ProTable
      :data="list"
      :columns="columns"
      :loading="loading"
      :pagination="true"
      :pageNo="queryParams.pageNo"
      :pageSize="queryParams.pageSize"
      :total="total"
      rowKey="id"
      addButtonText="新增物资"
      @search="handleSearch"
      @reset="handleReset"
      @page-change="handlePageChange"
      @page-size-change="handlePageSizeChange"
      @add="handleAdd"
    >
      <template #type="{ row }">
        <el-tag>{{ getTypeLabel(row.type) }}</el-tag>
      </template>

      <template #status="{ row }">
        <el-tag :type="getStatusTagType(row.status)">
          {{ getStatusLabel(row.status) }}
        </el-tag>
      </template>

      <template #capacity="{ row }">
        <span>{{ row.capacity }} {{ row.unit || '' }}</span>
      </template>

      <template #location="{ row }">
        {{ formatLocation(row.location) }}
      </template>

      <template #contactInfo="{ row }">
        {{ formatContactInfo(row.contactInfo) }}
      </template>

      <template #createTime="{ row }">
        {{ row.createTime ? formatDate(new Date(row.createTime)) : '' }}
      </template>

      <template #action="{ row }">
        <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
        <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
        <el-button type="primary" link @click="openStatusDialog(row)">状态切换</el-button>
      </template>

      <template #left-panel>
        <div class="resource-type-panel">
          <div class="panel-title">资源类型</div>
          <el-radio-group v-model="typeFilter" @change="handleTypeFilterChange" size="small">
            <el-radio-button
              v-for="item in resourceTypeOptions"
              :key="item.value"
              :label="item.value"
            >
              {{ item.label }}
            </el-radio-button>
          </el-radio-group>
        </div>

        <div class="stats-panel" v-if="statsLoaded">
          <div class="panel-title">物资概览</div>
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-label">物资总数</div>
              <div class="stat-value">{{ stats.total }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">可用</div>
              <div class="stat-value available">{{ stats.available }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">使用中</div>
              <div class="stat-value in-use">{{ stats.inUse }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">维护中</div>
              <div class="stat-value maintenance">{{ stats.maintenance }}</div>
            </div>
          </div>
        </div>
      </template>
    </ProTable>

    <MaterialForm ref="formRef" @success="getList" />

    <!-- 状态切换弹窗 -->
    <el-dialog
      v-model="statusDialogVisible"
      title="状态切换"
      width="400px"
      :close-on-click-modal="false"
      @close="resetStatusDialog"
    >
      <div class="status-dialog-body">
        <div class="current-info" v-if="statusDialogRow">
          当前资源：<strong>{{ statusDialogRow.name }}</strong>
          <span class="current-status">当前状态：{{ getStatusLabel(statusDialogRow.status) }}</span>
        </div>
        <el-form label-position="top">
          <el-form-item label="选择状态">
            <el-radio-group v-model="statusDialogSelected" class="status-radio-group">
              <el-radio
                v-for="item in statusOptions"
                :key="item.value"
                :label="item.value"
              >
                {{ item.label }}
              </el-radio>
            </el-radio-group>
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="statusDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="statusDialogLoading" @click="confirmStatusSwitch">
          确定
        </el-button>
      </template>
    </el-dialog>

    <!-- 操作指引按钮 -->
    <GuideButton page-key="materialManage" :auto-start="false" />
  </div>
</template>

<script lang="ts" setup>
import { reactive, ref, computed, onMounted } from 'vue'
import { formatDate } from '@/utils/formatTime'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import GuideButton from '../components/GuideButton.vue'
import * as ResourceApi from '@/api/emergency/resources'
import { ElMessage, ElMessageBox } from 'element-plus'
import MaterialForm from './MaterialForm.vue'

defineOptions({ name: 'EmergencyMaterialManage' })

interface ResourceItem {
  id: number
  name: string
  type: string
  description?: string
  status?: string
  location?: string
  contactInfo?: string
  capacity?: number
  unit?: string
  organizationId?: number
  createTime?: string
}

const loading = ref(true)
const list = ref<ResourceItem[]>([])
const total = ref(0)

const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: '',
  type: 'material' as string | undefined,
  status: '' as string | undefined,
  organizationId: undefined as number | undefined
})

const resourceTypeOptions = [
  { label: '全部', value: '' },
  { label: '物资', value: 'material' },
  { label: '设备', value: 'equipment' },
  { label: '车辆', value: 'vehicle' },
  { label: '人员', value: 'personnel' }
]

const statusOptions = [
  { label: '可用', value: 'available' },
  { label: '使用中', value: 'in_use' },
  { label: '维护中', value: 'maintenance' },
  { label: '已停用', value: 'disabled' }
]

const typeFilter = ref<string | ''>('material')

const stats = reactive({
  total: 0,
  available: 0,
  inUse: 0,
  maintenance: 0
})
const statsLoaded = ref(false)

// 状态切换弹窗
const statusDialogVisible = ref(false)
const statusDialogRow = ref<ResourceItem | null>(null)
const statusDialogSelected = ref<string>('')
const statusDialogLoading = ref(false)

const openStatusDialog = (row: ResourceItem) => {
  statusDialogRow.value = row
  statusDialogSelected.value = row.status || 'available'
  statusDialogVisible.value = true
}

const resetStatusDialog = () => {
  statusDialogRow.value = null
  statusDialogSelected.value = ''
}

const confirmStatusSwitch = async () => {
  const row = statusDialogRow.value
  if (!row) return
  if (statusDialogSelected.value === row.status) {
    ElMessage.info('未变更状态')
    return
  }
  statusDialogLoading.value = true
  try {
    await updateStatus(row, statusDialogSelected.value)
    statusDialogVisible.value = false
  } finally {
    statusDialogLoading.value = false
  }
}

const columns = computed<ProColumn[]>(() => [
  {
    prop: 'name',
    label: '资源名称',
    minWidth: 160,
    search: true,
    searchType: 'input',
    placeholder: '请输入资源名称'
  },
  {
    prop: 'type',
    label: '资源类型',
    width: 120,
    search: true,
    searchType: 'select',
    placeholder: '请选择资源类型',
    options: resourceTypeOptions.filter((item) => item.value !== '')
  },
  {
    prop: 'status',
    label: '状态',
    width: 120,
    align: 'center',
    // search: true,
    // searchType: 'select',
    // placeholder: '请选择状态',
    // options: statusOptions
  },
  {
    prop: 'capacity',
    label: '数量',
    width: 120,
    align: 'center'
  },
  {
    prop: 'location',
    label: '位置信息',
    minWidth: 200,
    showOverflowTooltip: true
  },
  {
    prop: 'contactInfo',
    label: '联系信息',
    minWidth: 200,
    showOverflowTooltip: true
  },
  {
    prop: 'organizationId',
    label: '所属组织ID',
    width: 120
  },
  {
    prop: 'createTime',
    label: '创建时间',
    width: 180,
    align: 'center'
  },
  {
    prop: 'action',
    label: '操作',
    width: 220,
    align: 'center',
    fixed: 'right',
    disableToggle: true
  }
])

const buildQueryParams = () => {
  const { pageNo, pageSize, ...rest } = queryParams
  const filters: Record<string, any> = {}
  Object.keys(rest).forEach((key) => {
    const value = (rest as any)[key]
    if (
      value !== '' &&
      value !== undefined &&
      value !== null &&
      !(Array.isArray(value) && value.length === 0)
    ) {
      filters[key] = value
    }
  })
  return {
    pageNo,
    pageSize,
    ...filters
  }
}

const getList = async () => {
  loading.value = true
  try {
    const data: any = await ResourceApi.getResourcePage(buildQueryParams())
    list.value = data?.list || []
    total.value = data?.total || 0
  } finally {
    loading.value = false
  }
}

const refreshStats = async () => {
  statsLoaded.value = false
  try {
    const [totalRes, availableRes, inUseRes, maintenanceRes] = await Promise.all([
      ResourceApi.countResources({ type: 'material' }),
      ResourceApi.countResources({ type: 'material', status: 'available' }),
      ResourceApi.countResources({ type: 'material', status: 'in_use' }),
      ResourceApi.countResources({ type: 'material', status: 'maintenance' })
    ])
    stats.total = totalRes ?? 0
    stats.available = availableRes ?? 0
    stats.inUse = inUseRes ?? 0
    stats.maintenance = maintenanceRes ?? 0
    statsLoaded.value = true
  } catch {
    statsLoaded.value = false
  }
}

const handleSearch = (searchParams: Record<string, any>) => {
  queryParams.pageNo = 1
  Object.assign(queryParams, searchParams)
  getList()
}

const handleReset = () => {
  queryParams.pageNo = 1
  queryParams.name = ''
  queryParams.type = 'material'
  queryParams.status = ''
  queryParams.organizationId = undefined
  typeFilter.value = 'material'
  getList()
}

const handlePageChange = (pageNo: number) => {
  queryParams.pageNo = pageNo
  getList()
}

const handlePageSizeChange = (pageSize: number) => {
  queryParams.pageSize = pageSize
  queryParams.pageNo = 1
  getList()
}

const formRef = ref<InstanceType<typeof MaterialForm>>()

const handleAdd = () => {
  formRef.value?.open('create')
}

const handleEdit = (row: ResourceItem) => {
  formRef.value?.open('update', row.id)
}

const handleDelete = async (row: ResourceItem) => {
  await ElMessageBox.confirm(`确认删除资源「${row.name}」吗？`, '提示', {
    type: 'warning'
  })
  await ResourceApi.deleteResource(row.id)
  ElMessage.success('删除成功')
  getList()
  refreshStats()
}

const updateStatus = async (row: ResourceItem, status: string) => {
  await ResourceApi.updateResourceStatus(row.id, status)
  ElMessage.success('状态更新成功')
  getList()
  refreshStats()
}

const getTypeLabel = (type?: string) => {
  const item = resourceTypeOptions.find((it) => it.value === type)
  return item?.label || type || '-'
}

const getStatusLabel = (status?: string) => {
  const item = statusOptions.find((it) => it.value === status)
  return item?.label || status || '-'
}

const getStatusTagType = (status?: string) => {
  switch (status) {
    case 'available':
      return 'success'
    case 'in_use':
      return 'warning'
    case 'maintenance':
      return 'info'
    case 'disabled':
      return 'danger'
    default:
      return ''
  }
}

const safeParseJSON = (value?: string) => {
  if (!value) return {}
  try {
    const obj = JSON.parse(value)
    return typeof obj === 'object' && obj !== null ? obj : {}
  } catch {
    return {}
  }
}

const formatLocation = (location?: string) => {
  const loc: any = safeParseJSON(location)
  if (loc.address) return loc.address
  if (loc.longitude && loc.latitude) {
    return `${loc.longitude}, ${loc.latitude}`
  }
  return '-'
}

const formatContactInfo = (contactInfo?: string) => {
  const info: any = safeParseJSON(contactInfo)
  const parts: string[] = []
  if (info.name) parts.push(info.name)
  if (info.phone) parts.push(info.phone)
  if (info.email) parts.push(info.email)
  return parts.join(' / ') || '-'
}

const handleTypeFilterChange = (val: string) => {
  queryParams.type = val || undefined
  queryParams.pageNo = 1
  getList()
}

onMounted(() => {
  // 默认显示物资
  queryParams.type = 'material'
  typeFilter.value = 'material'
  getList()
  refreshStats()
})
</script>

<style scoped>
.resource-type-panel {
  padding: 12px 12px 16px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.panel-title {
  font-size: 13px;
  color: #929eae;
  margin-bottom: 8px;
}

.stats-panel {
  padding: 12px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.stat-card {
  padding: 8px 10px;
  border-radius: 6px;
  background-color: var(--el-fill-color-lighter);
}

.stat-label {
  font-size: 12px;
  color: #929eae;
  margin-bottom: 4px;
}

.stat-value {
  font-size: 18px;
  font-weight: 600;
}

.stat-value.available {
  color: var(--el-color-success);
}

.stat-value.in-use {
  color: var(--el-color-warning);
}

.stat-value.maintenance {
  color: var(--el-color-info);
}

.status-dialog-body .current-info {
  margin-bottom: 16px;
  padding: 10px 12px;
  background: var(--el-fill-color-lighter);
  border-radius: 6px;
  font-size: 13px;
}
.status-dialog-body .current-info .current-status {
  display: block;
  margin-top: 4px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
/* 状态弹窗：标签在上，单选项纵向且左对齐 */
.status-dialog-body .el-form-item__content {
  margin-left: 0 !important;
}
.status-dialog-body .status-radio-group {
width: 100%;
  display: grid;
  grid-template-columns: 50% 50%;
  gap: 8px 0;
  padding-left: 10%;
}
.status-dialog-body .status-radio-group .el-radio {
  margin-right: 0;
  display: flex;
  /* align-items: center; */
  /* justify-content: center; */
}
</style>

