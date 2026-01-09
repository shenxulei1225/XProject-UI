<template>
  <div class="proTableContentHeight">
    <!-- 关联关系配置抽屉 -->
    <BusinessRelationDrawer ref="relationDrawerRef" />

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
          @click="handleRelationConfig(row)"
        >
          关联关系配置
        </el-button>
        <!-- <el-button
          link
          type="primary"
          size="small"
          @click="handleEdit(row)"
        >
          编辑
        </el-button> -->
        <!-- <el-button
          link
          type="danger"
          size="small"
          @click="handleDelete(row)"
        >
          删除
        </el-button> -->
      </template>
      <template #status="{ row }">
        <dict-tag :type=" DICT_TYPE.COMMON_STATUS" :value="row.status" />
      </template>
    </ProTable>
  </div>
</template>

<script lang="ts" setup>
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import { BusinessTypeApi } from '@/api/system/businessType'
import type { BusinessTypeRespVO } from '@/api/system/businessType'
import { DICT_TYPE } from '@/utils/dict'
import BusinessRelationDrawer from './BusinessRelationDrawer.vue'

defineOptions({ name: 'DynamicBusinessConfig' })

const message = useMessage() // 消息弹窗

const loading = ref(false) // 列表的加载中
const list = ref<BusinessTypeRespVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总条数
const allList = ref<BusinessTypeRespVO[]>([]) // 所有数据（用于前端分页）
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  value: undefined, // 业务类型编码
  label: undefined, // 业务类型名称
  status: undefined
})

// ProTable 列配置
const columns = ref<ProColumn[]>([
  // {
  //   prop: 'id',
  //   label: 'ID',
  //   width: 80,
  //   align: 'center'
  // },
  {
    prop: 'value',
    label: '业务类型编码',
    minWidth: 150,
    search: true,
    searchType: 'input',
    placeholder: '请输入业务类型编码'
  },
  {
    prop: 'label',
    label: '业务类型名称',
    minWidth: 150,
    search: true,
    searchType: 'input',
    placeholder: '请输入业务类型名称'
  },
  // {
  //   prop: 'sort',
  //   label: '排序',
  //   width: 100,
  //   align: 'center'
  // },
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
    prop: 'remark',
    label: '备注',
    minWidth: 200,
    showOverflowTooltip: true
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
    const data = await BusinessTypeApi.getList()
    
    // BusinessTypeApi.getList() 返回的是 BusinessTypeRespVO[] 数组
    const dataList: BusinessTypeRespVO[] = Array.isArray(data) ? data : []
    
    // 保存所有数据
    allList.value = dataList
    
    // 应用搜索过滤
    applyFilters()
  } catch (error) {
    console.error('获取业务类型列表失败:', error)
    message.error('获取列表失败')
    allList.value = []
    list.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

/** 应用搜索过滤 */
const applyFilters = () => {
  let filteredList = [...allList.value]
  
  // 业务类型编码过滤
  if (queryParams.value && String(queryParams.value).trim()) {
    const code = String(queryParams.value).toLowerCase().trim()
    filteredList = filteredList.filter(item => 
      String(item.value || '').toLowerCase().includes(code)
    )
  }
  
  // 业务类型名称过滤
  if (queryParams.label && String(queryParams.label).trim()) {
    const name = String(queryParams.label).trim()
    filteredList = filteredList.filter(item => 
      String(item.label || '').includes(name)
    )
  }
  
  // 状态过滤
  if (queryParams.status !== undefined && queryParams.status !== null && queryParams.status !== '') {
    filteredList = filteredList.filter(item => 
      item.status === queryParams.status
    )
  }
  
  // 计算总数
  total.value = filteredList.length
  
  // 前端分页
  const start = (queryParams.pageNo - 1) * queryParams.pageSize
  const end = start + queryParams.pageSize
  list.value = filteredList.slice(start, end)
}

/** 搜索操作 */
const handleSearch = (searchParams: Record<string, any>) => {
  // 处理搜索参数，将空字符串转换为 undefined
  const processedParams: Record<string, any> = {}
  Object.keys(searchParams).forEach(key => {
    const value = searchParams[key]
    // 将空字符串、null、undefined 统一处理为 undefined
    processedParams[key] = value === '' || value === null ? undefined : value
  })
  Object.assign(queryParams, processedParams)
  queryParams.pageNo = 1
  // 重新获取数据（刷新按钮也会触发此事件，所以需要重新请求接口）
  getList()
}

/** 重置操作 */
const handleReset = () => {
  queryParams.value = undefined
  queryParams.label = undefined
  queryParams.status = undefined
  queryParams.pageNo = 1
  applyFilters()
}

/** 分页变化 */
const handlePageChange = (page: number) => {
  queryParams.pageNo = page
  applyFilters()
}

/** 每页数量变化 */
const handlePageSizeChange = (size: number) => {
  queryParams.pageSize = size
  queryParams.pageNo = 1
  applyFilters()
}

/** 新增操作 */
const handleAdd = () => {
  // TODO: 打开新增对话框
  message.info('新增功能待实现')
}

/** 编辑操作 */
const handleEdit = (_row: any) => {
  // TODO: 打开编辑对话框
  message.info('编辑功能待实现')
}

/** 删除操作 */
const handleDelete = async (_row: any) => {
  // TODO: 删除确认和接口调用
  message.warning('删除功能待实现')
}

/** 筛选操作 */
const handleFilter = (filterParams: Record<string, any>) => {
  Object.assign(queryParams, filterParams)
  queryParams.pageNo = 1
  applyFilters()
}

/** 筛选重置操作 */
const handleFilterReset = () => {
  queryParams.pageNo = 1
  applyFilters()
}

/** 关联关系配置 */
const relationDrawerRef = ref()
const handleRelationConfig = (row: BusinessTypeRespVO) => {
  relationDrawerRef.value?.open(row)
}

/** 初始化 */
onMounted(() => {
  getList()
})
</script>

