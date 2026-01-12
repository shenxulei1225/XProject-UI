<template>
  <!-- 列表视图 -->
  <div v-if="!responseDetailVisible" class="proTableContentHeight">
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
        <div style="font-size: 14px; font-weight: bold;color: #999;">{{ row.eventCode }}</div>
        <div v-if="row.eventType">{{ getEventTypeName(row.eventType) }}</div>
      </template>
      <template #eventLevel="{ row }">
        {{ getEventLevelLabel(row.eventLevel) }}
      </template>
      <template #status="{ row }">
        <el-tag :type="getEventStatusTagType(row.status)">
          {{ getEventStatusLabel(row.status) }}
        </el-tag>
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
          v-if="canConfirm(row)"
          link
          type="primary"
          size="small"
          @click="handleConfirmEvent(row)"
        >
          确认事件
        </el-button>
        <el-button
          v-if="row.status === 'warning'"
          link
          type="warning"
          size="small"
          @click="openResponseDetail(row)"
        >
          预警指挥
        </el-button>
        <el-button
          v-if="canStartResponse(row)"
          link
          type="success"
          size="small"
          @click="handleStartResponse(row)"
        >
          启动响应
        </el-button>
        <el-button
          v-if="hasResponse(row)"
          link
          type="warning"
          size="small"
          @click="openResponseDetail(row)"
        >
          应急指挥
        </el-button>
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
          :disabled="!canJudge(row)"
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
    :event-type-options="eventTypeTreeData"
    :event-level-options="eventLevelOptionsRaw"
    @success="getList"
  />

  <!-- 应急详情 / 补充 / 研判 抽屉组件 -->
  <EventProcessDrawer
    v-model="detailDrawerVisible"
    :event="currentEvent"
    :default-tab="detailDefaultTab"
    :auto-open-confirm="autoOpenConfirm"
    :auto-open-start-response="autoOpenStartResponse"
    :get-event-type-name="getEventTypeName"
    :get-event-level-label="getEventLevelLabel"
    @success="handleDrawerSuccess"
    @open-response-detail="handleOpenResponseDetailFromDrawer"
  />

  <!-- 应急指挥视图 -->
  <ResponseDetailView
    v-if="responseDetailVisible"
    :event="currentResponseEvent"
    :get-event-type-name="getEventTypeName"
    :get-event-level-label="getEventLevelLabel"
    @back="handleBackToList"
    @success="handleResponseDetailSuccess"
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
import ResponseDetailView from './ResponseDetailView.vue'
import { DICT_TYPE, getStrDictOptions, getDictLabel } from '@/utils/dict'

defineOptions({ name: 'EmergencyManage' })



// 定义应急应急数据类型
interface EmergencyItem {
  id: number
  eventCode?: string
  eventType: string | number
  eventLevel: string
  status?: string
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
  response?: {
    id?: number
    responseNo?: string
    responseLevel?: string
    planId?: number
    status?: string
  }
}

const loading = ref(true) // 列表的加载中
const list = ref<EmergencyItem[]>([]) // 列表的数据
const total = ref(0) // 列表的总条数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10
})

// 应急类型选项（树形数据，用于 EventDrawer）
const eventTypeTreeData = ref<Array<{ id: number | string; name: string; children?: any[] }>>([])
// 应急类型选项（扁平化数据，用于表格搜索）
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

/** 扁平化树形数据 */
const flattenTreeData = (tree: Array<{ id: number | string; name: string; children?: any[] }>): Array<{ id: number | string; name: string }> => {
  const result: Array<{ id: number | string; name: string }> = []
  const flatten = (nodes: any[]) => {
    nodes.forEach(node => {
      result.push({ id: node.id, name: node.name })
      if (node.children && Array.isArray(node.children) && node.children.length > 0) {
        flatten(node.children)
      }
    })
  }
  flatten(tree)
  return result
}

const getEventLevelOptions = async () => {
  try {
    const data = await CategoryApi.getCategoryTree({ businessTypeCode: 'emergency_event' })
    // console.log('获取分类树数据成功:', data)
    const treeData = Array.isArray(data) ? data : (data?.list || data?.records || data?.data || [])
    // 保留树形数据用于 EventDrawer
    eventTypeTreeData.value = treeData
    // 将树形数据扁平化，以便在列表中查找
    eventTypeOptionsRaw.value = flattenTreeData(treeData)
   } catch (error) {
    console.error('获取分类树数据失败:', error)
    eventTypeTreeData.value = []
    eventTypeOptionsRaw.value = []
  }
}


// ProTable 列配置
const columns = computed<ProColumn[]>(() => [
  // {
  //   prop: 'eventCode',
  //   label: '应急编号',
  //   width: 200,
  //   // search: true,
  //   // searchType: 'input',
  //   // placeholder: '请输入应急编号'
  // },
  {
    prop: 'eventType',
    label: '应急类型',

    width: 200,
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
    prop: 'status',
    label: '当前状态',
    width: 120,
    align: 'center'
  },
  {
    prop: 'occurredAt',
    label: '发生时间',
    width: 160,
    align: 'center'
  },
  {
    prop: 'locationAddress',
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
    width: 320,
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
  if (!eventTypeId && eventTypeId !== 0) return '-'
  // 转换为字符串和数字两种格式进行匹配，提高匹配成功率
  const option = eventTypeOptionsRaw.value.find(
    (item) => item.id == eventTypeId || String(item.id) === String(eventTypeId) || Number(item.id) === Number(eventTypeId)
  )
  return option?.name || '-'
}

/** 获取应急级别标签 */
const getEventLevelLabel = (eventLevel: string | undefined) => {
  if (!eventLevel) return '-'
  return getDictLabel(DICT_TYPE.EVENT_LEVELS, eventLevel) || eventLevel || '-'
}

/** 获取事件状态标签 - 使用字典 */
const getEventStatusLabel = (status: string | undefined): string => {
  
  // 手动确定
  if (status === 'pending') {
    return '待确认'
  }
  if (status === 'warning') {
    return '预警阶段'
  }
  if (status === 'responding') {
    return '响应中'
  }
  if (status === 'processing') {
    return '处理中'
  }
  if (status === 'monitoring') {
    return '监控中'
  }
  if (status === 'closed') {
    return '事件终止'
  }
  if (status === 'cancelled') {
    return '事件终止'
  }

  if (!status) {
    return getDictLabel(DICT_TYPE.EVENT_STATUS, 'pending') || '待响应'
  }
  return getDictLabel(DICT_TYPE.EVENT_STATUS, status) || status
}

/** 获取事件状态标签类型 */
const getEventStatusTagType = (status: string | undefined): 'success' | 'info' | 'warning' | 'danger' => {
  if (!status) return 'info'
  // 根据状态值映射标签类型
  const map: Record<string, 'success' | 'info' | 'warning' | 'danger'> = {
    pending: 'info',
    warning: 'warning',
    responding: 'warning',
    processing: 'info',
    monitoring: 'success',
    closed: 'success',
    cancelled: 'danger'
  }
  return map[status] || 'info'
}

/** 是否可以确认事件（只有待响应状态才能确认） */
const canConfirm = (row: EmergencyItem) => {
  const status = row.status
  return status === 'pending' || status === undefined || status === null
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


/** 应急详情 / 补充 / 研判 抽屉控制 */
const detailDrawerVisible = ref(false)
const currentEvent = ref<EmergencyItem | null>(null)
const detailDefaultTab = ref<'detail' | 'supplement' | 'judge'>('detail')
const autoOpenConfirm = ref(false)
const autoOpenStartResponse = ref(false)

/** 确认事件 - 打开抽屉并自动打开确认对话框 */
const handleConfirmEvent = (row: EmergencyItem) => {
  currentEvent.value = row
  detailDefaultTab.value = 'detail'
  autoOpenConfirm.value = true
  detailDrawerVisible.value = true
}

/** 打开详情 / 补充 / 研判抽屉 */
const openDetailDrawer = async (row: EmergencyItem, tab: 'detail' | 'supplement' | 'judge' = 'detail') => {
  currentEvent.value = row
  detailDefaultTab.value = tab
  autoOpenConfirm.value = false
  detailDrawerVisible.value = true
}

/** 判断是否可以研判 - 只有确认后（状态不是pending）才能研判 */
const canJudge = (row: EmergencyItem) => {
  // 只有状态不是 pending 或 undefined 时才能研判（即已确认）
  return row.status && row.status !== 'pending'
}

/** 判断是否已有响应（用于显示应急指挥按钮） */
const hasResponse = (row: EmergencyItem) => {
  const status = row.status
  // 只在响应中状态时显示应急指挥按钮
  return status === 'responding'
}

/** 判断是否可以启动响应（事件已确认且未启动响应） */
const canStartResponse = (row: EmergencyItem) => {
  const status = row.status
  // 如果状态是这些值，表示已经有响应，不能再次启动
  // responding: 响应中, processing: 处理中, monitoring: 监控中, closed: 已关闭, cancelled: 已取消
  const hasResponseStatus = status && ['responding', 'processing', 'monitoring', 'closed', 'cancelled'].includes(status)
  // 只有确认后（状态不是pending）且没有响应状态时才能启动
  return status && status !== 'pending' && !hasResponseStatus
}

/** 启动响应 - 打开抽屉并自动打开启动响应对话框 */
const handleStartResponse = (row: EmergencyItem) => {
  currentEvent.value = row
  detailDefaultTab.value = 'detail'
  autoOpenStartResponse.value = true
  detailDrawerVisible.value = true
}

/** 监听抽屉关闭，重置自动打开对话框的标志 */
watch(detailDrawerVisible, (val) => {
  if (!val) {
    // 抽屉关闭时重置
    autoOpenConfirm.value = false
    autoOpenStartResponse.value = false
  }
})

/** 抽屉操作成功后的处理 */
const handleDrawerSuccess = () => {
  getList()
  // 成功后重置自动打开对话框的标志
  autoOpenConfirm.value = false
  autoOpenStartResponse.value = false
}

/** 应急指挥视图相关 */
const responseDetailVisible = ref(false)
const currentResponseEvent = ref<EmergencyItem | null>(null)

/** 打开应急指挥视图 */
const openResponseDetail = async (row: EmergencyItem) => {
  currentResponseEvent.value = row
  responseDetailVisible.value = true
}

/** 返回列表视图 */
const handleBackToList = () => {
  responseDetailVisible.value = false
  currentResponseEvent.value = null
}

/** 应急指挥操作成功后的处理 */
const handleResponseDetailSuccess = () => {
  getList()
}

/** 从抽屉中打开响应详情视图 */
const handleOpenResponseDetailFromDrawer = (event: EmergencyItem) => {
  currentResponseEvent.value = event
  responseDetailVisible.value = true
}

/** 初始化 **/
onMounted(async () => {
  await getEventLevelOptions()
  await getList()
})
</script>
