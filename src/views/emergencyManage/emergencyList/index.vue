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
      @filter="handleFilter"
      @add="handleAdd"
    >
      <template #eventType="{ row }">
        {{ getEventTypeName(row.eventType) }}
      </template>
      <template #eventLevel="{ row }">
        {{ getEventLevelLabel(row.eventLevel) }}
      </template>
      <template #occurredAt="{ row }">
        {{ row.occurredAt ? formatDate(new Date(row.occurredAt)) : '' }}
      </template>
      <template #location="{ row }">
        {{ row.location?.address || '-' }}
      </template>
      <template #description="{ row }">
        {{ row.description || '-' }}
      </template>
      <template #action="{ row }">
        <el-button
          link
          type="primary"
          size="small"
          @click="openDetailDrawer(row)"
        >
          详情
        </el-button>
        <el-button
          link
          type="primary"
          size="small"
          @click="openDetailDrawer(row, 'supplement')"
        >
          补充
        </el-button>
        <el-button
          link
          type="primary"
          size="small"
          @click="openDetailDrawer(row, 'judge')"
        >
          研判
        </el-button>
      </template>
    </ProTable>
  </div>


  <!-- 应急新增 / 补充 抽屉 -->
  <EventDrawer
    ref="eventDrawerRef"
    :event-type-options="eventTypeOptionsRaw"
    :event-level-options="eventLevelOptionsRaw"
    @success="getList"
  />

  <!-- 应急详情 / 补充 / 研判 抽屉组件 -->
  <EventProcessDrawer
    v-model="detailDrawerVisible"
    :event="currentEvent"
    :default-tab="detailDefaultTab"
    :get-event-type-name="getEventTypeName"
    :get-event-level-label="getEventLevelLabel"
    @success="getList"
  />
</template>

<script lang="ts" setup>
import { formatDate } from '@/utils/formatTime'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import * as CategoryApi from '@/api/system/category'

// import { Stamp, Finished } from '@element-plus/icons-vue' // 与审核/处理按钮相关的图标按需求注释
import * as EventApi from '@/api/emergency/event'
import EventDrawer from './EventDrawer.vue'
import EventProcessDrawer from './EventProcessDrawer.vue'
import { DICT_TYPE, getStrDictOptions, getDictLabel } from '@/utils/dict'

defineOptions({ name: 'EmergencyManage' })



// 定义应急应急数据类型
interface EmergencyItem {
  id: number
  eventCode?: string
  eventType: string | number
  eventLevel: string
  occurredAt: string
  discoveredAt?: string
  location?: {
    address?: string
    building?: string
    floor?: string
    room?: string
  }
  description?: string
  impactSummary?: string
  reportedBy?: string
  commandOrg?: string
}

const loading = ref(true) // 列表的加载中
const list = ref<EmergencyItem[]>([]) // 列表的数据
const total = ref(0) // 列表的总条数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10
})

// 应急类型选项（原始数据）
const eventTypeOptionsRaw = ref<Array<{ id: number | string; name: string }>>([])

// 应急级别选项（原始数据）
const eventLevelOptionsRaw = ref(getStrDictOptions(DICT_TYPE.EVENT_LEVELS))

// 应急类型选项（用于表格搜索）
const eventTypeOptions = computed(() => {
  return eventTypeOptionsRaw.value.map(item => ({
    label: item.name,
    value: item.id
  }))
})

// 应急级别选项（用于表格搜索）
const eventLevelOptions = computed(() => {
  return eventLevelOptionsRaw.value.map(item => ({
    label: item.label,
    value: item.value
  }))
})

const getEventLevelOptions = async () => {
  try {
    const data = await CategoryApi.getCategoryTree({ businessTypeCode: 'plan_type' })
    // console.log('获取分类树数据成功:', data)
    eventTypeOptionsRaw.value = data || []
   } catch (error) {
    console.error('获取分类树数据失败:', error)
    eventTypeOptionsRaw.value = []
  }
}


// ProTable 列配置
const columns = computed<ProColumn[]>(() => [
  {
    prop: 'eventCode',
    label: '应急编号',
    width: 200,
    // search: true,
    // searchType: 'input',
    // placeholder: '请输入应急编号'
  },
  {
    prop: 'eventType',
    label: '应急类型',
    width: 150,
    search: true,
    searchType: 'select',
    placeholder: '请选择应急类型',
    options: eventTypeOptions.value
  },
  // {
  //   prop: 'eventLevel',
  //   label: '应急级别',
  //   width: 120,
  //   search: true,
  //   searchType: 'select',
  //   placeholder: '请选择应急级别',
  //   options: eventLevelOptions.value
  // },
  {
    prop: 'occurredAt',
    label: '发生时间',
    width: 180,
    align: 'center'
  },
  {
    prop: 'location',
    label: '地址位置',
    minWidth: 200,
    showOverflowTooltip: true
  },
  {
    prop: 'description',
    label: '应急描述',
    minWidth: 250,
    showOverflowTooltip: true
  },
  {
    prop: 'action',
    label: '操作',
    width: 200,
    align: 'center',
    fixed: 'right',
    disableToggle: true
  }
])

/** 组装查询参数：去掉空值字段，兼容后端分页结构 */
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

/** 查询应急管理列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await EventApi.getEventPage(buildQueryParams())
    if (Array.isArray(data)) {
      list.value = data as EmergencyItem[]
      total.value = data.length
    } else if ((data as any)?.list) {
      list.value = (data as any).list || []
      total.value = (data as any).total || 0
    } else {
      list.value = (data as any)?.records || []
      total.value = (data as any)?.total || 0
    }
  } finally {
    loading.value = false
  }
}

/** 搜索操作 */
const handleSearch = (searchParams: Record<string, any>) => {
  queryParams.pageNo = 1
  Object.assign(queryParams, searchParams)
  getList()
}

/** 重置操作 */
const handleReset = () => {
  queryParams.pageNo = 1
  getList()
}

/** 获取应急类型名称 */
const getEventTypeName = (eventTypeId: string | number | undefined): string => {
  // console.log(eventTypeOptionsRaw.value,eventTypeId)
  if (!eventTypeId) return '-'
  const option = eventTypeOptionsRaw.value.find(
    (item) => item.id == eventTypeId 
  )
  return option?.name || eventTypeId || '-'
}

/** 获取应急级别标签 */
const getEventLevelLabel = (eventLevel: string | undefined) => {
  if (!eventLevel) return '-'
  return getDictLabel(DICT_TYPE.EVENT_LEVELS, eventLevel) || eventLevel || '-'
}

/** 分页变化 */
const handlePageChange = (pageNo: number) => {
  queryParams.pageNo = pageNo
  getList()
}

/** 每页条数变化 */
const handlePageSizeChange = (pageSize: number) => {
  queryParams.pageSize = pageSize
  queryParams.pageNo = 1
  getList()
}

/** 表头筛选操作 */
const handleFilter = (filterParams: Record<string, any>) => {
  queryParams.pageNo = 1
  console.log(filterParams)
  // 处理筛选参数，支持数组类型（多选场景）
  Object.keys(filterParams).forEach((key) => {
    const value = filterParams[key]
    if (Array.isArray(value) && value.length > 0) {
      // 多选时，可以根据业务需求处理，这里示例使用数组
      ;(queryParams as any)[key] = value
    } else {
      ;(queryParams as any)[key] = value
    }
  })
  getList()
}

/** 新增应急 */
const eventDrawerRef = ref()
const handleAdd = () => {
  eventDrawerRef.value?.open('create')
}

/** 编辑应急 */
const handleEdit = (row: EmergencyItem) => {
  eventDrawerRef.value?.open('update', row.id)
}

/** 应急详情 / 补充 / 研判 抽屉控制 */
const detailDrawerVisible = ref(false)
const currentEvent = ref<EmergencyItem | null>(null)
const detailDefaultTab = ref<'detail' | 'supplement' | 'judge'>('detail')

/** 打开详情 / 补充 / 研判抽屉 */
const openDetailDrawer = async (row: EmergencyItem, tab: 'detail' | 'supplement' | 'judge' = 'detail') => {
  currentEvent.value = row
  detailDefaultTab.value = tab
  detailDrawerVisible.value = true
}

/** 初始化 **/
onMounted(async () => {
  await getEventLevelOptions()
  await getList()
})
</script>
