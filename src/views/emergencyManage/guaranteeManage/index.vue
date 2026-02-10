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
      addButtonText="新增保障方案"
      @search="handleSearch"
      @reset="handleReset"
      @page-change="handlePageChange"
      @page-size-change="handlePageSizeChange"
      @add="handleAdd"
    >
      <template #guaranteeType="{ row }">
        <el-tag>{{ getGuaranteeTypeLabel(row.guaranteeType) }}</el-tag>
      </template>

      <template #status="{ row }">
        <el-tag :type="getStatusTagType(row.status)">
          {{ getStatusLabel(row.status) }}
        </el-tag>
      </template>

      <template #isEnabled="{ row }">
        <el-tag :type="row.isEnabled ? 'success' : 'info'">
          {{ row.isEnabled ? '启用' : '停用' }}
        </el-tag>
      </template>

      <template #createTime="{ row }">
        {{ row.createTime ? formatDate(new Date(row.createTime)) : '' }}
      </template>

      <template #action="{ row }">
        <el-button
          link
          type="primary"
          size="small"
          @click="openForm('update', row.id)"
        >
          编辑
        </el-button>
        <el-button
          link
          type="primary"
          size="small"
          @click="openResourceDialog(row)"
        >
          关联资源
        </el-button>
        <el-button
          link
          type="danger"
          size="small"
          @click="handleDelete(row)"
        >
          删除
        </el-button>
      </template>
    </ProTable>

    <GuaranteeForm ref="formRef" @success="getList" />

    <!-- 资源选择对话框 -->
    <ResourceSelectDialog ref="resourceDialogRef" @confirm="handleResourceConfirm" />

    <!-- 操作指引按钮 -->
    <GuideButton page-key="guaranteeManage" :auto-start="false" />
  </div>
</template>

<script lang="ts" setup>
import { reactive, ref, computed, onMounted } from 'vue'
import { formatDate } from '@/utils/formatTime'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import GuideButton from '../components/GuideButton.vue'
import * as GuaranteeApi from '@/api/emergency/guarantee'
import { ElMessage, ElMessageBox } from 'element-plus'
import GuaranteeForm from './GuaranteeForm.vue'
import ResourceSelectDialog from './ResourceSelectDialog.vue'

defineOptions({ name: 'EmergencyGuaranteeManage' })

interface GuaranteeItem {
  id: number
  guaranteeCode: string
  guaranteeName: string
  guaranteeType: string
  description?: string
  status?: string
  contactPerson?: string
  contactPhone?: string
  location?: string
  capacity?: string
  isEnabled?: boolean
  createTime?: string
}

const loading = ref(true)
const list = ref<GuaranteeItem[]>([])
const total = ref(0)

const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  guaranteeName: '',
  guaranteeType: '' as string | undefined,
  status: '' as string | undefined,
  isEnabled: undefined as boolean | undefined
})

const guaranteeTypeOptions = [
  { label: '物资保障', value: 'material' },
  { label: '医疗保障', value: 'medical' },
  { label: '运输保障', value: 'transportation' },
  { label: '通信保障', value: 'communication' },
  { label: '技术保障', value: 'technology' },
  { label: '人员保障', value: 'personnel' }
]

const statusOptions = [
  { label: '可用', value: 'available' },
  { label: '使用中', value: 'in_use' },
  { label: '维护中', value: 'maintenance' },
  { label: '已停用', value: 'disabled' }
]

const enabledOptions = [
  { label: '启用', value: true },
  { label: '停用', value: false }
]

const columns = computed<ProColumn[]>(() => [
  {
    prop: 'guaranteeCode',
    label: '保障编号',
    width: 140
  },
  {
    prop: 'guaranteeName',
    label: '保障名称',
    minWidth: 160,
    search: true,
    searchType: 'input',
    placeholder: '请输入保障名称'
  },
  {
    prop: 'guaranteeType',
    label: '保障类型',
    width: 130,
    search: true,
    searchType: 'select',
    placeholder: '请选择保障类型',
    options: guaranteeTypeOptions
  },
  // {
  //   prop: 'status',
  //   label: '状态',
  //   width: 110,
  //   align: 'center',
  //   search: true,
  //   searchType: 'select',
  //   placeholder: '请选择状态',
  //   options: statusOptions
  // },
  // {
  //   prop: 'isEnabled',
  //   label: '是否启用',
  //   width: 110,
  //   align: 'center',
  //   // search: true,
  //   // searchType: 'select',
  //   // placeholder: '请选择',
  //   // options: enabledOptions
  // },
  {
    prop: 'location',
    label: '保障位置',
    minWidth: 200,
    showOverflowTooltip: true
  },
  {
    prop: 'capacity',
    label: '保障能力',
    minWidth: 220,
    showOverflowTooltip: true
  },
  {
    prop: 'contactPerson',
    label: '联系人',
    width: 120
  },
  {
    prop: 'contactPhone',
    label: '联系电话',
    width: 140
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
    width: 180,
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
    const data: any = await GuaranteeApi.getGuaranteePage(buildQueryParams())
    list.value = data?.list || []
    total.value = data?.total || 0
  } finally {
    loading.value = false
  }
}

const handleSearch = (searchParams: Record<string, any>) => {
  queryParams.pageNo = 1
  Object.assign(queryParams, searchParams)
  getList()
}

const handleReset = () => {
  queryParams.pageNo = 1
  queryParams.guaranteeName = ''
  queryParams.guaranteeType = ''
  queryParams.status = ''
  queryParams.isEnabled = undefined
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

const formRef = ref<InstanceType<typeof GuaranteeForm>>()
const resourceDialogRef = ref<InstanceType<typeof ResourceSelectDialog>>()
const currentGuarantee = ref<GuaranteeItem | null>(null)

const handleAdd = () => {
  formRef.value?.open('create')
}

const openForm = (type: 'create' | 'update', id?: number) => {
  formRef.value?.open(type, id)
}

const handleDelete = async (row: GuaranteeItem) => {
  await ElMessageBox.confirm(`确认删除保障方案「${row.guaranteeName}」吗？`, '提示', {
    type: 'warning'
  })
  await GuaranteeApi.deleteGuarantee(row.id)
  ElMessage.success('删除成功')
  getList()
}

const openResourceDialog = (row: GuaranteeItem) => {
  currentGuarantee.value = row
  resourceDialogRef.value?.open()
}

const handleResourceConfirm = async (rows: any[]) => {
  if (!currentGuarantee.value || !rows || rows.length === 0) {
    return
  }
  const guaranteeId = currentGuarantee.value.id
  await Promise.all(
    rows.map((row) =>
      GuaranteeApi.addGuaranteeResource({
        guaranteeId,
        resourceId: row.id,
        resourceType: row.type,
        quantity: row._quantity || 1
      })
    )
  )
  ElMessage.success('资源关联成功')
}

const getGuaranteeTypeLabel = (type?: string) => {
  const item = guaranteeTypeOptions.find((it) => it.value === type)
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

onMounted(() => {
  getList()
})
</script>

