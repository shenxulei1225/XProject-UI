<template>
  <div style="height: calc(100vh - 130px)">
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
    >
      <template #createTime="{ row }">
        {{ formatCreateTime(row.createTime) }}
      </template>
      <template #category="{ row }">
          {{ categoryOptions.find(item => item.value === row.category)?.label }}
      </template>
      <template #stage="{ row }">
        {{ stageOptions.find(item => item.value === row.stage)?.label }}
      </template>
      <template #priority="{ row }">
        <el-tag :type="getColorType(row.priority)">{{ priorityOptions.find(item => item.value === row.priority)?.label }}</el-tag>
      </template>

      <template #action="{ row }">
        <el-button link type="primary" @click="openForm('update', row.id)">编辑</el-button>
        <el-button link type="danger" @click="handleDelete(row.id)">删除</el-button>
      </template>
    </ProTable>
  </div>

  <!-- 抽屉表单：新增 / 编辑 -->
  <CommandDrawer ref="drawerRef" @success="getList" />
</template>

<script lang="ts" setup>
import { formatDate } from '@/utils/formatTime'
import * as CommandApi from '@/api/emergency/command'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import { DICT_TYPE, getStrDictOptions } from '@/utils/dict'
import CommandDrawer from './CommandDrawer.vue'
import { getType } from 'vue-types/dist/utils'

interface CommandTemplateVO {
  id?: number
  // 业务字段
  name: string
  category: string
  titleTemplate: string
  contentTemplate: string
  applicableScenarios: string[]
  stage: string
  priority: string
  // 公共字段
  createTime?: string | number | Date
}

const message = useMessage()
const { t } = useI18n()

const loading = ref(false)
const list = ref<CommandTemplateVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: '',
  category: '',
  stage: '',
  priority: ''
})

const stageOptions = ref(getStrDictOptions(DICT_TYPE.PHASE_CATEGORY))
const priorityOptions = ref(getStrDictOptions(DICT_TYPE.PRIORITY))
const categoryOptions = ref(getStrDictOptions(DICT_TYPE.COMMAND_CATEGORY))


const getColorType  = computed(() =>(value: string)=> {
 return getStrDictOptions(DICT_TYPE.PRIORITY).find(item => item.value == value)?.colorType
})

const columns = ref<ProColumn[]>([
  {
    prop: 'name',
    label: '指令名称',
    minWidth: 160,
    search: true,
    searchType: 'input',
    placeholder: '请输入指令名称'
  },
  {
    prop: 'category',
    label: '分类',
    minWidth: 140,
    search: true,
    searchType: 'select',
    placeholder: '请选择分类',
    options: categoryOptions.value
  },
  
  {
    prop: 'stage',
    label: '阶段',
    width: 120,
    align: 'center',
    search: true,
    searchType: 'select',
    placeholder: '请选择阶段',
    options: stageOptions.value
  },
  {
    prop: 'priority',
    label: '优先级',
    width: 120,
    align: 'center',
    search: true,
    searchType: 'select',
    placeholder: '请选择优先级',
    options: priorityOptions.value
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

/** 查询指令模板列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await CommandApi.getCommandTemplatePage(buildQueryParams())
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
  getList()
}

/** 重置 */
const handleReset = () => {
  queryParams.pageNo = 1
  queryParams.name = ''
  queryParams.category = ''
  queryParams.stage = ''
  queryParams.priority = ''
  getList()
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

/** 打开表单 */
const drawerRef = ref()
const openForm = (type: 'create' | 'update', id?: number) => {
  drawerRef.value?.open(type, id)
}

/** 删除 */
const handleDelete = async (id?: number) => {
  if (!id) return
  try {
    await message.delConfirm()
    await CommandApi.deleteCommandTemplate(id)
    message.success(t('common.delSuccess'))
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

onMounted(async () => {
  await getList()
})
</script>