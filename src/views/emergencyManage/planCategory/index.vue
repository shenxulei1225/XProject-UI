<template>
  <div style="height: calc(100vh - 130px)">
    <ProTable
      :data="list"
      :columns="columns"
      :loading="loading"
      :pagination="false"
      rowKey="id"
      :tree-props="{ children: 'children' }"
      :default-expand-all="true"
      @search="handleSearch"
      @reset="handleReset"
      @add="handleAdd"
    >
      <template #status="{ row }">
        <el-tag :type="row.status === 0 ? 'success' : 'info'">
          {{ statusOptions.find((item) => item.value == row.status)?.label }}
        </el-tag>
      </template>
      <template #action="{ row }">
        <el-button
          link
          type="primary"
          @click="openForm('create', undefined, row.id)"
        >
          新增
        </el-button>
        <el-button
          link
          type="primary"
          @click="openForm('update', row.id)"
        >
          修改
        </el-button>
        <el-button
          link
          type="danger"
          @click="handleDelete(row.id)"
        >
          删除
        </el-button>
      </template>
    </ProTable>
  </div>

  <!-- 表单抽屉：添加/修改 -->
  <PlanCategoryDrawer ref="drawerRef" @success="getList" />
</template>
<script lang="ts" setup>
import * as PlanGroupApi from '@/api/emergency/planGroup'
import PlanCategoryDrawer from './PlanCategoryDrawer.vue'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { handleTree } from '@/utils/tree'

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(true) // 列表的加载中
const list = ref<any[]>([]) // 列表的数据
const queryParams = reactive({
  name: undefined,
  code: undefined,
  status: undefined
})

const statusOptions = ref(getIntDictOptions(DICT_TYPE.START_STOP_STATUS))

// ProTable 列配置
const columns = ref<ProColumn[]>([
  {
    prop: 'name',
    label: '分组名称',
    minWidth: 200,
    search: true,
    searchType: 'input',
    placeholder: '请输入分组名称'
  },
  {
    prop: 'code',
    label: '分组编码',
    minWidth: 100,
    search: true,
    searchType: 'input',
    placeholder: '请输入分组编码'
  },
  {
    prop: 'sort',
    label: '排序',
    width: 80,
    align: 'center'
  },
  {
    prop: 'status',
    label: '状态',
    width: 100,
    align: 'center',
    // search: true,
    // searchType: 'select',
    // placeholder: '请选择状态',
    options: statusOptions.value
  },
  {
    prop: 'description',
    label: '描述',
    minWidth: 200
  },
  {
    prop: 'action',
    label: '操作',
    minWidth: 150,
    align: 'center',
    fixed: 'right',
    disableToggle: true
  }
])

/** 查询预案分类列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await PlanGroupApi.getPlanGroupTree(queryParams)
    // 如果返回的是树形数据，直接使用；否则使用 handleTree 转换
    if (Array.isArray(data) && data.length > 0 && data[0].children) {
      list.value = data
    } else {
      list.value = handleTree(data || [], 'id', 'parentId', 'children')
    }
  } finally {
    loading.value = false
  }
}

/** 搜索操作 */
const handleSearch = (searchParams: Record<string, any>) => {
  Object.assign(queryParams, searchParams)
  getList()
}

/** 重置操作 */
const handleReset = () => {
  queryParams.name = undefined
  queryParams.code = undefined
  queryParams.status = undefined
  getList()
}

/** 新增操作 */
const handleAdd = () => {
  openForm('create')
}

/** 添加/修改操作 */
const drawerRef = ref()
const openForm = (type: string, id?: number, parentId?: number) => {
  drawerRef.value.open(type, id, parentId)
}

/** 删除按钮操作 */
const handleDelete = async (id: number) => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起删除
    await PlanGroupApi.deletePlanGroup(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 初始化 **/
onMounted(async () => {
  await getList()
})
</script>
