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
    >
      <template #action="{ row }">
        <el-button
          link
          type="primary"
          size="small"
          @click="handleEdit(row)"
        >
          编辑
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
  </div>

  <!-- 场景联动规则抽屉 -->
  <SceneLinkageDrawer ref="drawerRef" @success="getList" />
</template>

<script lang="ts" setup>
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import SceneLinkageDrawer from './SceneLinkageDrawer.vue'

defineOptions({ name: 'SceneLinkage' })

const loading = ref(false) // 列表的加载中
const list = ref<any[]>([]) // 列表的数据
const total = ref(0) // 列表的总条数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined
})

// ProTable 列配置
const columns = ref<ProColumn[]>([
  {
    prop: 'name',
    label: '规则名称',
    minWidth: 200,
    search: true,
    searchType: 'input',
    placeholder: '请输入规则名称'
  },
  {
    prop: 'scene',
    label: '关联场景',
    minWidth: 150
  },
  {
    prop: 'triggerCondition',
    label: '触发条件',
    minWidth: 200
  },
  {
    prop: 'action',
    label: '执行动作',
    minWidth: 200
  },
  {
    prop: 'status',
    label: '状态',
    width: 100,
    align: 'center',
    search: true,
    searchType: 'select',
    placeholder: '请选择状态',
    options: [
      { label: '启用', value: 1 },
      { label: '禁用', value: 0 }
    ]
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
    width: 150,
    align: 'center',
    fixed: 'right',
    disableToggle: true
  }
])

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    // TODO: 调用接口获取数据
    // const data = await SceneLinkageApi.getSceneLinkageList(queryParams)
    // list.value = data.list || []
    // total.value = data.total || 0
    
    // 暂时使用假数据
    list.value = [
      {
        id: 1,
        name: '温度超限告警规则',
        scene: '-',
        triggerCondition: '当温度大于65',
        action: '发送告警通知',
        status: 1,
        createTime: '2024-01-15 10:30:00'
      }
    ]
    total.value = 1
  } finally {
    loading.value = false
  }
}

/** 搜索操作 */
const handleSearch = (searchParams: Record<string, any>) => {
  Object.assign(queryParams, searchParams)
  queryParams.pageNo = 1
  getList()
}

/** 重置操作 */
const handleReset = () => {
  queryParams.name = undefined
  queryParams.status = undefined
  queryParams.pageNo = 1
  getList()
}

/** 分页变化 */
const handlePageChange = (page: number) => {
  queryParams.pageNo = page
  getList()
}

/** 每页数量变化 */
const handlePageSizeChange = (size: number) => {
  queryParams.pageSize = size
  queryParams.pageNo = 1
  getList()
}

const drawerRef = ref<InstanceType<typeof SceneLinkageDrawer>>()

/** 新增操作 */
const handleAdd = () => {
  drawerRef.value?.open('create')
}

/** 编辑操作 */
const handleEdit = (row: any) => {
  drawerRef.value?.open('update', row.id)
}

/** 删除操作 */
const handleDelete = async (row: any) => {
  // TODO: 删除确认和接口调用
  console.log('删除场景联动规则', row)
}

/** 筛选操作 */
const handleFilter = (filterParams: Record<string, any>) => {
  Object.assign(queryParams, filterParams)
  getList()
}

/** 筛选重置操作 */
const handleFilterReset = () => {
  getList()
}

/** 初始化 */
onMounted(() => {
  getList()
})
</script>

