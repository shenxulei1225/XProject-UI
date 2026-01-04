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
      @search="handleSearch"
      @reset="handleReset"
      @page-change="handlePageChange"
      @page-size-change="handlePageSizeChange"
      @add="handleAdd"
      @filter="handleFilter"
      @filter-reset="handleFilterReset"
      @selection-change="handleRowCheckboxChange"
    >
      <template #status="{ row }">
        <el-switch
          v-model="row.status"
          :active-value="0"
          :inactive-value="1"
          @change="handleStatusChange(row)"
          :disabled="!checkPermi(['system:user:update'])"
        />
      </template>
      <template #createTime="{ row }">
        {{ formatCreateTime(row.createTime) }}
      </template>
      <template #action="{ row }">
        <div class="action-buttons">
          <el-button
            link
            type="primary"
            :icon="Edit"
            @click="openForm('update', row.id)"
            v-hasPermi="['system:user:update']"
          >
            编辑
          </el-button>
          <el-dropdown
            @command="(command) => handleCommand(command, row)"
            v-hasPermi="[
              'system:user:delete',
              'system:user:update-password',
              'system:permission:assign-user-role'
            ]"
          >
            <el-button link type="primary">更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  command="handleDelete"
                  v-if="checkPermi(['system:user:delete'])"
                >
                  删除
                </el-dropdown-item>
                <el-dropdown-item
                  command="handleResetPwd"
                  v-if="checkPermi(['system:user:update-password'])"
                >
                  重置密码
                </el-dropdown-item>
                <el-dropdown-item
                  command="handleRole"
                  v-if="checkPermi(['system:permission:assign-user-role'])"
                >
                  分配角色
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </template>
      <template #left-panel>
        <div class="dept-tree-wrapper">
          <DeptTree @node-click="handleDeptNodeClick" />
        </div>
      </template>
      <template #toolbar-left>
        <el-button
          type="warning"
          plain
          @click="handleImport"
          v-hasPermi="['system:user:import']"
        >
          <Icon icon="ep:upload" /> 导入
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['system:user:export']"
        >
          <Icon icon="ep:download" />导出
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['system:user:delete']"
        >
          <Icon icon="ep:delete" />批量删除
        </el-button>
      </template>
    </ProTable>
  </div>

  <!-- 添加或修改用户对话框 -->
  <UserForm ref="formRef" @success="getList" />
  <!-- 用户导入对话框 -->
  <UserImportForm ref="importFormRef" @success="getList" />
  <!-- 分配角色 -->
  <UserAssignRoleForm ref="assignRoleFormRef" @success="getList" />
</template>
<script lang="ts" setup>
import { formatDate } from '@/utils/formatTime'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'
import download from '@/utils/download'
import { CommonStatusEnum } from '@/utils/constants'
import * as UserApi from '@/api/system/user'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import UserForm from './UserForm.vue'
import UserImportForm from './UserImportForm.vue'
import UserAssignRoleForm from './UserAssignRoleForm.vue'
import DeptTree from './DeptTree.vue'
import { Edit } from '@element-plus/icons-vue'

defineOptions({ name: 'SystemUser' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(false) // 列表的加载中
const total = ref(0) // 列表的总页数
const list = ref<UserApi.UserVO[]>([]) // 列表的数据
const isInitializing = ref(true) // 是否正在初始化，用于防止初始化时触发状态变更
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  username: '',
  mobile: '',
  status: undefined as number | undefined,
  deptId: undefined as number | undefined,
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
    label: '用户编号',
    width: 100,
    align: 'center'
  },
  {
    prop: 'username',
    label: '用户名称',
    minWidth: 120,
    search: true,
    searchType: 'input',
    placeholder: '请输入用户名称',
    showOverflowTooltip: true
  },
  {
    prop: 'nickname',
    label: '用户昵称',
    minWidth: 120,
    showOverflowTooltip: true
  },
  {
    prop: 'deptName',
    label: '部门',
    minWidth: 120,
    showOverflowTooltip: true
  },
  {
    prop: 'mobile',
    label: '手机号码',
    width: 120,
    align: 'center',
    search: true,
    searchType: 'input',
    placeholder: '请输入手机号码'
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
    width: 160,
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

/** 查询列表 */
const getList = async () => {
  loading.value = true
  isInitializing.value = true // 开始加载数据时，设置为初始化状态
  try {
    const data = await UserApi.getUserPage(buildQueryParams())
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
    // 数据加载完成后，延迟一点时间再允许状态变更，避免初始化时触发
    nextTick(() => {
      setTimeout(() => {
        isInitializing.value = false
      }, 100)
    })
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
  queryParams.username = ''
  queryParams.mobile = ''
  queryParams.status = undefined
  queryParams.deptId = undefined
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

/** 处理部门被点击 */
const handleDeptNodeClick = async (row: any) => {
  queryParams.pageNo = 1
  if (row === undefined) {
    queryParams.deptId = undefined
  } else {
    queryParams.deptId = row.id
  }
  await getList()
}

/** 新增 */
const handleAdd = () => {
  openForm('create')
}

/** 打开表单 */
const formRef = ref()
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id)
}

/** 用户导入 */
const importFormRef = ref()
const handleImport = () => {
  importFormRef.value.open()
}

/** 修改用户状态 */
const handleStatusChange = async (row: UserApi.UserVO) => {
  // 如果是初始化阶段，不处理状态变更
  if (isInitializing.value) {
    return
  }
  try {
    // 修改状态的二次确认
    const text = row.status === CommonStatusEnum.ENABLE ? '启用' : '停用'
    await message.confirm('确认要"' + text + '""' + row.username + '"用户吗?')
    // 发起修改状态
    await UserApi.updateUserStatus(row.id, row.status)
    // 刷新列表
    await getList()
  } catch {
    // 取消后，进行恢复按钮
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
  }
}

/** 导出按钮操作 */
const exportLoading = ref(false)
const handleExport = async () => {
  try {
    // 导出的二次确认
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await UserApi.exportUser(buildQueryParams())
    download.excel(data, '用户数据.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 操作分发 */
const handleCommand = (command: string, row: UserApi.UserVO) => {
  switch (command) {
    case 'handleDelete':
      handleDelete(row.id)
      break
    case 'handleResetPwd':
      handleResetPwd(row)
      break
    case 'handleRole':
      handleRole(row)
      break
    default:
      break
  }
}

/** 删除按钮操作 */
const handleDelete = async (id: number) => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起删除
    await UserApi.deleteUser(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 批量删除按钮操作 */
const checkedIds = ref<number[]>([])
const handleRowCheckboxChange = (rows: UserApi.UserVO[]) => {
  checkedIds.value = rows.map((row) => row.id)
}

const handleDeleteBatch = async () => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起批量删除
    await UserApi.deleteUserList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 重置密码 */
const handleResetPwd = async (row: UserApi.UserVO) => {
  try {
    // 重置的二次确认
    const result = await message.prompt(
      '请输入"' + row.username + '"的新密码',
      t('common.reminder')
    )
    const password = result.value
    // 发起重置
    await UserApi.resetUserPassword(row.id, password)
    message.success('修改成功，新密码是：' + password)
  } catch {}
}

/** 分配角色 */
const assignRoleFormRef = ref()
const handleRole = (row: UserApi.UserVO) => {
  assignRoleFormRef.value.open(row)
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
.dept-tree-wrapper {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 12px;
}

.action-buttons {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
</style>
