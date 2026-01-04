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
        <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="row.status" />
      </template>
      <template #createTime="{ row }">
        {{ formatCreateTime(row.createTime) }}
      </template>
      <template #action="{ row }">
        <div class="action-buttons">
          <el-button
            v-hasPermi="['system:dict:update']"
            link
            type="primary"
            @click="openForm('update', row.id)"
          >
            <Icon icon="ep:edit" class="mr-3px" />修改
          </el-button>
          <el-button link type="primary" @click="openDataDrawer(row.type, row.name)">
            <Icon icon="ep:document" class="mr-3px" />数据
          </el-button>
          <el-button
            v-hasPermi="['system:dict:delete']"
            link
            type="danger"
            @click="handleDelete(row.id)"
          >
            <Icon icon="ep:delete" class="mr-3px" />删除
          </el-button>
        </div>
      </template>
      <template #toolbar-left>
        <el-button
          v-hasPermi="['system:dict:export']"
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
        >
          <Icon icon="ep:download" />导出
        </el-button>
        <el-button
          v-hasPermi="['system:dict:delete']"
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
  <DictTypeForm ref="formRef" @success="getList" />

  <!-- 字典数据抽屉 -->
  <el-drawer
    v-model="dataDrawerVisible"
    :title="dataDrawerTitle"
    direction="rtl"
    size="70%"
    :close-on-click-modal="true"
    class="dict-data-drawer"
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
              v-hasPermi="['system:dict:update']"
              link
              type="primary"
              @click="openDataForm('update', row.id)"
            >
              <Icon icon="ep:edit" class="mr-3px" />修改
            </el-button>
            <el-button
              v-hasPermi="['system:dict:delete']"
              link
              type="danger"
              @click="handleDataDelete(row.id)"
            >
              <Icon icon="ep:delete" class="mr-3px" />删除
            </el-button>
          </div>
        </template>
        <template #toolbar-left>
          <el-button
            v-hasPermi="['system:dict:export']"
            type="success"
            plain
            @click="handleDataExport"
            :loading="dataExportLoading"
          >
            <Icon icon="ep:download" />导出
          </el-button>
          <el-button
            v-hasPermi="['system:dict:delete']"
            type="danger"
            plain
            :disabled="dataCheckedIds.length === 0"
            @click="handleDataDeleteBatch"
          >
            <Icon icon="ep:delete" />批量删除
          </el-button>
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
import * as DictTypeApi from '@/api/system/dict/dict.type'
import * as DictDataApi from '@/api/system/dict/dict.data'
import DictTypeForm from './DictTypeForm.vue'
import DictDataForm from './data/DictDataForm.vue'
import download from '@/utils/download'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'

defineOptions({ name: 'SystemDictType' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(false) // 列表的加载中
const total = ref(0) // 列表的总页数
const list = ref<DictTypeApi.DictTypeVO[]>([]) // 字典表格数据
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: '',
  type: '',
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
  // {
  //   prop: 'id',
  //   label: '字典编号',
  //   width: 100,
  //   align: 'center'
  // },
  {
    prop: 'name',
    label: '字典名称',
    minWidth: 120,
    search: true,
    searchType: 'input',
    placeholder: '请输入字典名称',
    showOverflowTooltip: true
  },
  {
    prop: 'type',
    label: '字典类型',
    minWidth: 150,
    search: true,
    searchType: 'input',
    placeholder: '请输入字典类型',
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
    prop: 'remark',
    label: '备注',
    minWidth: 150,
    showOverflowTooltip: true
  },
  // {
  //   prop: 'createTime',
  //   label: '创建时间',
  //   width: 180,
  //   align: 'center'
  // },
  {
    prop: 'action',
    label: '操作',
    width: 220,
    align: 'center',
    fixed: 'right',
    disableToggle: true
  }
])

const exportLoading = ref(false) // 导出的加载中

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

/** 查询字典类型列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await DictTypeApi.getDictTypePage(buildQueryParams())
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
  queryParams.name = ''
  queryParams.type = ''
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

/** 删除按钮操作 */
const handleDelete = async (id: number) => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起删除
    await DictTypeApi.deleteDictType(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 批量删除按钮操作 */
const checkedIds = ref<number[]>([])
const handleRowCheckboxChange = (rows: DictTypeApi.DictTypeVO[]) => {
  checkedIds.value = rows.map((row) => row.id)
}

const handleDeleteBatch = async () => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起批量删除
    await DictTypeApi.deleteDictTypeList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 导出按钮操作 */
const handleExport = async () => {
  try {
    // 导出的二次确认
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await DictTypeApi.exportDictType(buildQueryParams())
    download.excel(data, '字典类型.xls')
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

/** 字典数据抽屉相关 */
const dataDrawerVisible = ref(false) // 字典数据抽屉显示状态
const dataDrawerTitle = ref('字典数据') // 字典数据抽屉标题
const currentDictType = ref('') // 当前查看的字典类型
const dataLoading = ref(false) // 字典数据列表的加载中
const dataTotal = ref(0) // 字典数据列表的总页数
const dataList = ref<DictDataApi.DictDataVO[]>([]) // 字典数据列表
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
  // {
  //   prop: 'id',
  //   label: '字典编码',
  //   width: 100,
  //   align: 'center'
  // },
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
  // {
  //   prop: 'createTime',
  //   label: '创建时间',
  //   width: 180,
  //   align: 'center'
  // },
  {
    prop: 'action',
    label: '操作',
    width: 160,
    align: 'center',
    fixed: 'right',
    disableToggle: true
  }
])

const dataExportLoading = ref(false) // 字典数据导出的加载中
const dataCheckedIds = ref<number[]>([]) // 字典数据选中的ID列表
const dataFormRef = ref() // 字典数据表单 Ref

/** 打开字典数据抽屉 */
const openDataDrawer = (dictType: string, dictName: string) => {
  currentDictType.value = dictType
  dataDrawerTitle.value = `字典数据 - ${dictName}`
  dataQueryParams.dictType = dictType
  dataDrawerVisible.value = true
  // 重置查询参数
  dataQueryParams.pageNo = 1
  dataQueryParams.label = ''
  dataQueryParams.status = undefined
  dataCheckedIds.value = []
  // 加载数据
  getDataList()
}

/** 组装字典数据查询参数：去掉空值字段 */
const buildDataQueryParams = () => {
  const { pageNo, pageSize, dictType, ...rest } = dataQueryParams
  const filters: Record<string, any> = { dictType }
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
  dataQueryParams.dictType = currentDictType.value
  getDataList()
}

/** 字典数据重置 */
const handleDataReset = () => {
  dataQueryParams.pageNo = 1
  dataQueryParams.label = ''
  dataQueryParams.status = undefined
  dataQueryParams.dictType = currentDictType.value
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
  dataFormRef.value.open(type, id, currentDictType.value)
}

/** 字典数据删除按钮操作 */
const handleDataDelete = async (id: number) => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起删除
    await DictDataApi.deleteDictData(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getDataList()
  } catch {}
}

/** 字典数据批量删除按钮操作 */
const handleDataRowCheckboxChange = (rows: DictDataApi.DictDataVO[]) => {
  dataCheckedIds.value = rows.map((row) => row.id)
}

const handleDataDeleteBatch = async () => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起批量删除
    await DictDataApi.deleteDictDataList(dataCheckedIds.value)
    dataCheckedIds.value = []
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getDataList()
  } catch {}
}

/** 字典数据导出按钮操作 */
const handleDataExport = async () => {
  try {
    // 导出的二次确认
    await message.exportConfirm()
    // 发起导出
    dataExportLoading.value = true
    const data = await DictDataApi.exportDictData(buildDataQueryParams())
    download.excel(data, '字典数据.xls')
  } catch {
  } finally {
    dataExportLoading.value = false
  }
}

/** 初始化 **/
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
<style>
  .dict-data-drawer .el-drawer__header {
    margin-bottom: 10px !important; /* 默认是 20px 或更大 */
  }
  </style>