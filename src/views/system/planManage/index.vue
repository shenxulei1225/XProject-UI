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
      <template #status="{ row }">
        <el-tag :type="row.status === '0' || row.status === '启用' ? 'success' : 'info'">
          {{ statusOptions.find((item) => item.value == row.status)?.label }}
        </el-tag>
      </template>
      <template #createTime="{ row }">
        {{ formatCreateTime(row.createTime) }}
      </template>
      <!-- <template #planTypeName="{ row }">
        {{ planTypeOptions.find((item) => item.value == row.planType)?.label }}
      </template> -->
      <template #action="{ row }">
        <el-button
          link
          type="primary"
          @click="openForm('update', row.id)"
          v-hasPermi="['system:dept:update']"
        >
          修改
        </el-button>
        <el-button
          link
          type="danger"
          @click="handleDelete(row.id)"
          v-hasPermi="['system:dept:delete']"
        >
          删除
        </el-button>
      </template>
    </ProTable>
  </div>

  <!-- 表单弹窗：添加/修改 -->
  <PlanForm ref="formRef" @success="getList" />
</template>
<script lang="ts" setup>
import { formatDate } from '@/utils/formatTime'
import * as PlanApi from '@/api/emergency/plan'
import PlanForm from './PlanForm.vue'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'


const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(true) // 列表的加载中
const list = ref<any[]>([]) // 列表的数据
const total = ref(0) // 总条数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  planNo: undefined,
  planName: undefined,
  planType: undefined,
  planLevel: undefined,
  status: undefined
})

const planTypeOptions = ref([
  { label: '自然灾害', value: 1 },
  { label: '违章事故', value: 2 },
  { label: '安全隐患', value: 3 },
  { label: '偷窃', value: 4 }
])

const statusOptions = ref(getIntDictOptions(DICT_TYPE.START_STOP_STATUS))  

// ProTable 列配置
const columns = ref<ProColumn[]>([
  {
    prop: 'planNo',
    label: '预案编号',
    minWidth: 120,
    // search: true,
    searchType: 'input',
    placeholder: '请输入预案编号'
  },
  {
    prop: 'planName',
    label: '预案名称',
    minWidth: 150,
    search: true,
    searchType: 'input',
    placeholder: '请输入预案名称'
  },
  {
    prop: 'planTypeName',
    label: '预案类型',
    minWidth: 120,
    // search: false,
    // searchType: 'select',
    // placeholder: '请选择预案类型',
    // options: planTypeOptions.value
  },
  // {
  //   prop: 'planType',
  //   label: '预案类型',
  //   minWidth: 120,
  //   search: true,
  //   searchType: 'select',
  //   placeholder: '请选择预案类型',
  //   options: planTypeOptions.value
  // },
  // {
  //   prop: 'planLevel',
  //   label: '预案级别',
  //   minWidth: 100,
  //   search: true,
  //   searchType: 'select',
  //   placeholder: '请选择预案级别'
  // },
  {
    prop: 'status',
    label: '状态',
    width: 100,
    align: 'center',
    // search: true,
    searchType: 'select',
    placeholder: '请选择状态',
    options: statusOptions.value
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

/** 查询预案列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await PlanApi.getPlanPage(queryParams)
    list.value = data.list || []
    total.value = data.total || 0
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
  queryParams.planNo = undefined
  queryParams.planName = undefined
  queryParams.planType = undefined
  queryParams.planLevel = undefined
  queryParams.status = undefined
  getList()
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

/** 新增操作 */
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
    await PlanApi.deletePlan(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}


/** 格式化创建时间 */
const formatCreateTime = (createTime: any) => {
  if (!createTime) return ''
  try {
    // 如果是对象，尝试提取时间戳或日期字符串
    if (typeof createTime === 'object') {
      // 如果对象有 timestamp 属性
      if (createTime.timestamp) {
        return formatDate(new Date(createTime.timestamp))
      }
      // 如果对象有 date 属性
      if (createTime.date) {
        return formatDate(new Date(createTime.date))
      }
      // 尝试直接转换对象
      return formatDate(new Date(createTime as any))
    }
    // 如果是字符串或数字，直接转换
    return formatDate(new Date(createTime))
  } catch (error) {
    console.error('时间格式化错误:', error, createTime)
    return String(createTime)
  }
}

/** 初始化 **/
onMounted(async () => {
  await getList()
})
</script>
