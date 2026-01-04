<template>
  <div class="proTableContentHeight">
    <ProTable
      :data="list"
      :columns="columns"
      :loading="loading"
      :pagination="false"
      rowKey="id"
      :tree-props="{ children: 'children' }"
      :default-expand-all="isExpandAll"
      @search="handleSearch"
      @reset="handleReset"
      @add="handleAdd"
      @filter="handleFilter"
      @filter-reset="handleFilterReset"
      @selection-change="handleRowCheckboxChange"
    >
      <template #leader="{ row }">
        {{ userList.find((user) => user.id === row.leaderUserId)?.nickname || '-' }}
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
            v-hasPermi="['system:dept:update']"
            link
            type="primary"
            @click="openForm('update', row.id)"
          >
            <Icon icon="ep:edit" class="mr-3px" />修改
          </el-button>
          <el-button
            v-hasPermi="['system:dept:delete']"
            link
            type="danger"
            @click="handleDelete(row.id)"
          >
            <Icon icon="ep:delete" class="mr-3px" />删除
          </el-button>
        </div>
      </template>
      <template #toolbar-left>
        <el-button type="danger" plain @click="toggleExpandAll">
          <Icon icon="ep:sort" class="mr-5px" /> 展开/折叠
        </el-button>
        <el-button
          v-hasPermi="['system:dept:delete']"
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </el-button>
      </template>
    </ProTable>
  </div>

  <!-- 表单弹窗：添加/修改 -->
  <DeptForm ref="formRef" @success="getList" />
</template>
<script lang="ts" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import { handleTree } from '@/utils/tree'
import * as DeptApi from '@/api/system/dept'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import DeptForm from './DeptForm.vue'
import * as UserApi from '@/api/system/user'

defineOptions({ name: 'SystemDept' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(false) // 列表的加载中
const list = ref<DeptApi.DeptVO[]>([]) // 列表的数据
const queryParams = reactive({
  pageNo: 1,
  pageSize: 100,
  name: undefined as string | undefined,
  status: undefined as number | undefined
})

const isExpandAll = ref(true) // 是否展开，默认全部展开
const userList = ref<UserApi.UserVO[]>([]) // 用户列表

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
    prop: 'name',
    label: '部门名称',
    minWidth: 200,
    search: true,
    searchType: 'input',
    placeholder: '请输入部门名称',
    showOverflowTooltip: true
  },
  {
    prop: 'leader',
    label: '负责人',
    minWidth: 120,
    showOverflowTooltip: true
  },
  {
    prop: 'sort',
    label: '排序',
    width: 100,
    align: 'center'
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

/** 查询部门列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await DeptApi.getDeptList(buildQueryParams())
    list.value = handleTree(data)
  } finally {
    loading.value = false
  }
}

/** 展开/折叠操作 */
const toggleExpandAll = () => {
  isExpandAll.value = !isExpandAll.value
}

/** 搜索 */
const handleSearch = (params: Record<string, any>) => {
  Object.assign(queryParams, params)
  getList()
}

/** 重置 */
const handleReset = () => {
  queryParams.name = undefined
  queryParams.status = undefined
  getList()
}

/** 表头筛选 */
const handleFilter = (filterParams: Record<string, any>) => {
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

/** 新增 */
const handleAdd = () => {
  openForm('create')
}

/** 添加/修改操作 */
const formRef = ref()
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id)
}

/** 删除按钮操作 */
const handleDelete = async (id: number) => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起删除
    await DeptApi.deleteDept(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 批量删除按钮操作 */
const checkedIds = ref<number[]>([])
const handleRowCheckboxChange = (rows: DeptApi.DeptVO[]) => {
  checkedIds.value = rows.map((row) => row.id)
}

const handleDeleteBatch = async () => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起批量删除
    await DeptApi.deleteDeptList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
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

/** 初始化 **/
onMounted(async () => {
  await getList()
  // 获取用户列表
  userList.value = await UserApi.getSimpleUserList()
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
