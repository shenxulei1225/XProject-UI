<template>
  <el-drawer
    v-model="visible"
    :title="drawerTitle"
    direction="rtl"
    size="60%"
    :close-on-click-modal="true"
  >
    <div class="proTableContentHeight" style="height: 100%;">
      <ProTable
        :data="dataList"
        :columns="dataColumns"
        :loading="dataLoading"
        :pagination="true"
        :pageNo="dataQueryParams.pageNo"
        :pageSize="dataQueryParams.pageSize"
        :total="dataTotal"
        rowKey="id"
        @search="handleDataSearch"
        @reset="handleDataReset"
        @page-change="handleDataPageChange"
        @page-size-change="handleDataPageSizeChange"
        @add="handleDataAdd"
        @filter="handleDataFilter"
        @filter-reset="handleDataFilterReset"
        @selection-change="handleDataRowCheckboxChange"
      >
        <template #status="{ row }">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="row.status" />
        </template>
        <template #createTime="{ row }">
          {{ formatCreateTime(row.createTime) }}
        </template>
        <template #action="{ row }">
          <div class="action-buttons">
            <el-button
              link
              type="primary"
              @click="openDataForm('update', row.id)"
            >
              <Icon icon="ep:edit" class="mr-3px" />修改
            </el-button>
            <el-button
              link
              type="danger"
              @click="handleDataDelete(row.id)"
            >
              <Icon icon="ep:delete" class="mr-3px" />删除
            </el-button>
          </div>
        </template>
      </ProTable>
    </div>

    <!-- 字典数据表单弹窗：添加/修改 -->
    <DictDataForm ref="dataFormRef" @success="getDataList" />
  </el-drawer>
</template>

<script lang="ts" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import * as DictDataApi from '@/api/system/dict/dict.data'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import DictDataForm from '@/views/system/dict/data/DictDataForm.vue'

const props = defineProps<{
  /** 要管理的字典类型，例如 command_category */
  dictType: string
  /** 弹窗标题前缀，例如 指令分类 */
  dictName?: string
}>()

const visible = ref(false)
const drawerTitle = ref('字典数据')

const message = useMessage()

const dataLoading = ref(false)
const dataTotal = ref(0)
const dataList = ref<DictDataApi.DictDataVO[]>([])
const dataQueryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  label: '',
  status: undefined as number | undefined,
  dictType: ''
})

const dataStatusOptions = ref(getIntDictOptions(DICT_TYPE.COMMON_STATUS))

const dataColumns = ref<ProColumn[]>([
  {
    type: 'selection',
    prop: 'selection',
    label: '',
    width: 55,
    disableToggle: true
  },
  {
    prop: 'label',
    label: '字典标签',
    minWidth: 120,
    search: true,
    searchType: 'input',
    placeholder: '请输入字典标签',
    showOverflowTooltip: true
  },
  {
    prop: 'value',
    label: '字典键值',
    minWidth: 120,
    showOverflowTooltip: true
  },
  {
    prop: 'sort',
    label: '字典排序',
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
    filterOptions: dataStatusOptions.value,
    filterPlaceholder: '请选择状态'
  },
  {
    prop: 'colorType',
    label: '颜色类型',
    width: 100,
    align: 'center'
  },
  {
    prop: 'cssClass',
    label: 'CSS Class',
    width: 120,
    align: 'center'
  },
  {
    prop: 'remark',
    label: '备注',
    minWidth: 150,
    showOverflowTooltip: true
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

const dataCheckedIds = ref<number[]>([])
const dataFormRef = ref()

/** 对外暴露：打开弹窗 */
const open = () => {
  visible.value = true
  drawerTitle.value = props.dictName
    ? `字典数据 - ${props.dictName}`
    : '字典数据'
  // 初始化查询条件
  dataQueryParams.pageNo = 1
  dataQueryParams.label = ''
  dataQueryParams.status = undefined
  dataQueryParams.dictType = props.dictType
  dataCheckedIds.value = []
  getDataList()
}
defineExpose({ open })

/** 组装字典数据查询参数：去掉空值字段 */
const buildDataQueryParams = () => {
  const { pageNo, pageSize, dictType, ...rest } = dataQueryParams
  const filters: Record<string, any> = { dictType: props.dictType || dictType }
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

/** 查询字典数据列表 */
const getDataList = async () => {
  dataLoading.value = true
  try {
    const data = await DictDataApi.getDictDataPage(buildDataQueryParams())
    if (Array.isArray(data)) {
      dataList.value = data
      dataTotal.value = data.length
    } else if (data?.list) {
      dataList.value = data.list || []
      dataTotal.value = data.total || 0
    } else {
      dataList.value = data?.records || []
      dataTotal.value = data?.total || 0
    }
  } finally {
    dataLoading.value = false
  }
}

/** 字典数据搜索 */
const handleDataSearch = (params: Record<string, any>) => {
  dataQueryParams.pageNo = 1
  Object.assign(dataQueryParams, params)
  dataQueryParams.dictType = props.dictType
  getDataList()
}

/** 字典数据重置 */
const handleDataReset = () => {
  dataQueryParams.pageNo = 1
  dataQueryParams.label = ''
  dataQueryParams.status = undefined
  dataQueryParams.dictType = props.dictType
  getDataList()
}

/** 字典数据表头筛选 */
const handleDataFilter = (filterParams: Record<string, any>) => {
  dataQueryParams.pageNo = 1
  if (filterParams.status !== undefined) {
    dataQueryParams.status = filterParams.status || undefined
  }
  getDataList()
}

/** 字典数据表头筛选重置 */
const handleDataFilterReset = (prop: string) => {
  if (prop === 'status') {
    dataQueryParams.status = undefined
  }
}

/** 字典数据分页变更 */
const handleDataPageChange = (page: number) => {
  dataQueryParams.pageNo = page
  getDataList()
}

const handleDataPageSizeChange = (size: number) => {
  dataQueryParams.pageNo = 1
  dataQueryParams.pageSize = size
  getDataList()
}

/** 字典数据新增 */
const handleDataAdd = () => {
  openDataForm('create')
}

/** 字典数据添加/修改操作 */
const openDataForm = (type: string, id?: number) => {
  dataFormRef.value.open(type, id, props.dictType)
}

/** 字典数据删除按钮操作 */
const handleDataDelete = async (id: number) => {
  try {
    await message.delConfirm()
    await DictDataApi.deleteDictData(id)
    message.success('删除成功')
    await getDataList()
  } catch {}
}

/** 字典数据批量删除按钮操作 */
const handleDataRowCheckboxChange = (rows: DictDataApi.DictDataVO[]) => {
  dataCheckedIds.value = rows.map((row) => row.id)
}

const formatCreateTime = (val: any) => {
  if (!val) return ''
  try {
    return formatDate(new Date(val))
  } catch {
    return String(val)
  }
}
</script>

<style scoped>
.action-buttons {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
</style>


