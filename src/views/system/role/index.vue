<template>
  <!-- <doc-alert title="功能权限" url="https://doc.iocoder.cn/resource-permission" />
  <doc-alert title="数据权限" url="https://doc.iocoder.cn/data-permission" /> -->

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
      @search="handleSearch"
      @reset="handleReset"
      @page-change="handlePageChange"
      @page-size-change="handlePageSizeChange"
      @add="handleAdd"
      @filter="handleFilter"
      @filter-reset="handleFilterReset"
      @selection-change="handleRowCheckboxChange"
    >
      <template #type="{ row }">
        <dict-tag :type="DICT_TYPE.SYSTEM_ROLE_TYPE" :value="row.type" />
      </template>
      <template #status="{ row }">
        <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="row.status" />
      </template>
      <template #createTime="{ row }">
        {{ formatCreateTime(row.createTime) }}
      </template>
      <template #action="{ row }">
        <div class="action-buttons">
          <el-button
            v-hasPermi="['system:role:update']"
            link
            type="primary"
            @click="openForm('update', row.id)"
          >
            编辑
          </el-button>
          <el-button
            v-hasPermi="['system:permission:assign-role-menu']"
            link
            preIcon="ep:basketball"
            title="菜单权限"
            type="primary"
            @click="openAssignMenuForm(row)"
          >
            菜单权限
          </el-button>
          <el-button
            v-hasPermi="['system:permission:assign-role-data-scope']"
            link
            preIcon="ep:coin"
            title="数据权限"
            type="primary"
            @click="openDataPermissionForm(row)"
          >
            数据权限
          </el-button>
          <el-button
            v-hasPermi="['system:role:delete']"
            link
            type="danger"
            @click="handleDelete(row.id)"
          >
            删除
          </el-button>
        </div>
      </template>
      <template #toolbar-left>
        <el-button
          v-hasPermi="['system:role:export']"
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
        >
          <Icon icon="ep:download" />导出
        </el-button>
        <el-button
          v-hasPermi="['system:role:delete']"
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
        >
          <Icon icon="ep:delete" />批量删除
        </el-button>
      </template>
    </ProTable>
  </div>

  <!-- 表单弹窗：添加/修改 -->
  <RoleForm ref="formRef" @success="getList" />
  <!-- 表单弹窗：菜单权限 -->
  <RoleAssignMenuForm ref="assignMenuFormRef" @success="getList" />
  <!-- 表单弹窗：数据权限 -->
  <RoleDataPermissionForm ref="dataPermissionFormRef" @success="getList" />
</template>
<script lang="ts" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import download from '@/utils/download'
import * as RoleApi from '@/api/system/role'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import RoleForm from './RoleForm.vue'
import RoleAssignMenuForm from './RoleAssignMenuForm.vue'
import RoleDataPermissionForm from './RoleDataPermissionForm.vue'

defineOptions({ name: 'SystemRole' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(false) // 列表的加载中
const total = ref(0) // 列表的总页数
const list = ref<RoleApi.RoleVO[]>([]) // 列表的数据
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  code: '',
  name: '',
  status: undefined as number | undefined,
  createTime: [] as string[]
})

const statusOptions = ref(getIntDictOptions(DICT_TYPE.COMMON_STATUS))

const columns = ref<ProColumn[]>([
  {
    type: 'selection',
    prop: 'selection',
    label: '',
    width: 55,
    disableToggle: true
  },
  {
    prop: 'id',
    label: '角色编号',
    width: 100,
    align: 'center'
  },
  {
    prop: 'name',
    label: '角色名称',
    minWidth: 120,
    search: true,
    searchType: 'input',
    placeholder: '请输入角色名称',
    showOverflowTooltip: true
  },
  {
    prop: 'type',
    label: '角色类型',
    width: 120,
    align: 'center'
  },
  {
    prop: 'code',
    label: '角色标识',
    minWidth: 120,
    search: true,
    searchType: 'input',
    placeholder: '请输入角色标识',
    showOverflowTooltip: true
  },
  {
    prop: 'sort',
    label: '显示顺序',
    width: 100,
    align: 'center'
  },
  {
    prop: 'remark',
    label: '备注',
    minWidth: 150,
    showOverflowTooltip: true
  },
  {
    prop: 'status',
    label: '状态',
    width: 100,
    align: 'center',
    filterable: true,
    filterType: 'radio',
    filterOptions: statusOptions.value,
    filterPlaceholder: '请选择状态'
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
    width: 300,
    align: 'center',
    fixed: 'right',
    disableToggle: true
  }
])

/** 组装查询参数：去掉空值字段 */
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

/** 查询角色列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await RoleApi.getRolePage(buildQueryParams())
    if (Array.isArray(data)) {
      list.value = data
      total.value = data.length
    } else if (data?.list) {
      list.value = data.list || []
      total.value = data.total || 0
    } else {
      list.value = data?.records || []
      total.value = data?.total || 0
    }
  } finally {
    loading.value = false
  }
}

/** 搜索 */
const handleSearch = (params: Record<string, any>) => {
  queryParams.pageNo = 1
  Object.assign(queryParams, params)
  // 处理创建时间范围
  if (params.createTime && Array.isArray(params.createTime) && params.createTime.length === 2) {
    queryParams.createTime = params.createTime
  } else if (!params.createTime) {
    queryParams.createTime = []
  }
  getList()
}

/** 重置 */
const handleReset = () => {
  queryParams.pageNo = 1
  queryParams.code = ''
  queryParams.name = ''
  queryParams.status = undefined
  queryParams.createTime = []
  getList()
}

/** 表头筛选 */
const handleFilter = (filterParams: Record<string, any>) => {
  queryParams.pageNo = 1
  if (filterParams.status !== undefined) {
    queryParams.status = filterParams.status || undefined
  }
  getList()
}

/** 表头筛选重置 */
const handleFilterReset = (prop: string) => {
  if (prop === 'status') {
    queryParams.status = undefined
  }
}

/** 分页变更 */
const handlePageChange = (page: number) => {
  queryParams.pageNo = page
  getList()
}

const handlePageSizeChange = (size: number) => {
  queryParams.pageNo = 1
  queryParams.pageSize = size
  getList()
}

/** 新增 */
const handleAdd = () => {
  openForm('create')
}

/** 添加/修改操作 */
const formRef = ref()
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id)
}

/** 数据权限操作 */
const dataPermissionFormRef = ref()
const openDataPermissionForm = async (row: RoleApi.RoleVO) => {
  dataPermissionFormRef.value.open(row)
}

/** 菜单权限操作 */
const assignMenuFormRef = ref()
const openAssignMenuForm = async (row: RoleApi.RoleVO) => {
  assignMenuFormRef.value.open(row)
}

/** 删除按钮操作 */
const handleDelete = async (id: number) => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起删除
    await RoleApi.deleteRole(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 批量删除按钮操作 */
const checkedIds = ref<number[]>([])
const handleRowCheckboxChange = (rows: RoleApi.RoleVO[]) => {
  checkedIds.value = rows.map((row) => row.id)
}

const handleDeleteBatch = async () => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起批量删除
    await RoleApi.deleteRoleList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 导出按钮操作 */
const exportLoading = ref(false)
const handleExport = async () => {
  try {
    // 导出的二次确认
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await RoleApi.exportRole(buildQueryParams())
    download.excel(data, '角色数据.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 时间格式化 */
const formatCreateTime = (val: any) => {
  if (!val) return ''
  try {
    return formatDate(new Date(val))
  } catch {
    return String(val)
  }
}

/** 初始化 */
onMounted(() => {
  getList()
})
</script>

<style lang="scss" scoped>
.action-buttons {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
</style>
