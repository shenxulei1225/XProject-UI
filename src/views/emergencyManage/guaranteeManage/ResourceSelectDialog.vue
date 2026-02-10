<template>
  <el-dialog
    v-model="visible"
    title="选择资源"
    width="900px"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <div class="filter-bar">
      <el-form :inline="true" :model="query">
        <el-form-item label="资源名称">
          <el-input
            v-model="query.name"
            placeholder="请输入资源名称"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="资源类型">
          <el-select
            v-model="query.type"
            placeholder="请选择资源类型"
            clearable
            style="width: 160px"
          >
            <el-option
              v-for="item in resourceTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table
      v-loading="loading"
      :data="list"
      style="width: 100%"
      height="400px"
      @selection-change="handleSelectionChange"
    >
      <el-table-column type="selection" width="50" />
      <el-table-column prop="name" label="资源名称" min-width="160" />
      <el-table-column prop="type" label="资源类型" width="120">
        <template #default="{ row }">
          {{ getTypeLabel(row.type) }}
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="110">
        <template #default="{ row }">
          <el-tag :type="getStatusTagType(row.status)">
            {{ getStatusLabel(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="capacity" label="数量" width="110">
        <template #default="{ row }">
          {{ row.capacity }} {{ row.unit || '' }}
        </template>
      </el-table-column>
      <el-table-column prop="_quantity" label="本方案数量" width="140">
        <template #default="{ row }">
          <el-input-number
            v-model="row._quantity"
            :min="1"
            :step="1"
            size="small"
            style="width: 120px"
          />
        </template>
      </el-table-column>
      <el-table-column prop="location" label="位置" min-width="200" show-overflow-tooltip>
        <template #default="{ row }">
          {{ formatLocation(row.location) }}
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-bar">
      <el-pagination
        background
        layout="prev, pager, next, jumper, ->, total"
        :page-size="query.pageSize"
        :current-page="query.pageNo"
        :total="total"
        @current-change="handlePageChange"
        @size-change="handlePageSizeChange"
      />
    </div>

    <template #footer>
      <span class="dialog-footer">
        <el-button @click="visible = false">取 消</el-button>
        <el-button type="primary" :disabled="selectedRows.length === 0" @click="handleConfirm">
          确 定
        </el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import * as ResourceApi from '@/api/emergency/resources'

interface ResourceItem {
  id: number
  name: string
  type: string
  status?: string
  location?: string
  capacity?: number
  unit?: string
  _quantity?: number
}

const emit = defineEmits<{
  (e: 'confirm', rows: ResourceItem[]): void
}>()

const visible = ref(false)
const loading = ref(false)
const list = ref<ResourceItem[]>([])
const total = ref(0)
const selectedRows = ref<ResourceItem[]>([])

const query = reactive({
  pageNo: 1,
  pageSize: 10,
  name: '',
  type: '' as string | undefined
})

const resourceTypeOptions = [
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

const fetchList = async () => {
  loading.value = true
  try {
    const params: any = {
      pageNo: query.pageNo,
      pageSize: query.pageSize
    }
    if (query.name) {
      params.name = query.name
    }
    if (query.type) {
      params.type = query.type
    }
    const data: any = await ResourceApi.getResourcePage(params)
    const rawList: any[] = data?.list || []
    list.value = rawList.map((item) => ({
      ...item,
      _quantity: item._quantity || 1
    }))
    total.value = data?.total || 0
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  query.pageNo = 1
  fetchList()
}

const handleReset = () => {
  query.pageNo = 1
  query.name = ''
  query.type = ''
  fetchList()
}

const handlePageChange = (pageNo: number) => {
  query.pageNo = pageNo
  fetchList()
}

const handlePageSizeChange = (pageSize: number) => {
  query.pageSize = pageSize
  query.pageNo = 1
  fetchList()
}

const handleSelectionChange = (rows: ResourceItem[]) => {
  selectedRows.value = rows
}

const handleConfirm = () => {
  const rows = selectedRows.value.map((row) => ({
    ...row,
    _quantity: row._quantity && row._quantity > 0 ? row._quantity : 1
  }))
  emit('confirm', rows)
  visible.value = false
}

const open = () => {
  visible.value = true
  selectedRows.value = []
  fetchList()
}

defineExpose({
  open
})
</script>

<style scoped>
.filter-bar {
  margin-bottom: 8px;
}

.pagination-bar {
  margin-top: 10px;
  text-align: right;
}
</style>

