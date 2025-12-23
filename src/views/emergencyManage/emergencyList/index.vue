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
    >
      <template #alertTime="{ row }">
        {{ row.alertTime ? formatDate(new Date(row.alertTime)) : '' }}
      </template>
      <template #auditStatus="{ row }">
        <el-tag v-if="row.auditStatus === 'pending'" type="warning">待审核</el-tag>
        <el-tag v-else-if="row.auditStatus === 'approved'" type="success">已通过</el-tag>
        <el-tag v-else-if="row.auditStatus === 'rejected'" type="danger">已驳回</el-tag>
      </template>
      <template #responseLevel="{ row }">
        <span v-if="row.responseLevel">{{ getResponseLevelText(row.responseLevel) }}</span>
        <span v-else style="color: #999">-</span>
      </template>
      <template #action="{ row }">
        <el-button
          v-if="row.auditStatus === 'pending'"
          link
          type="primary"
          @click="handleAudit(row)"
          size="small"
          :icon="Stamp"
        >
          审核
        </el-button>
        <el-button
          v-else-if="row.auditStatus === 'approved'"
          link
          type="success"
          @click="handleProcess(row)"
          size="small"
          :icon="Finished"
        >
          处理
        </el-button>
        <span v-else style="color: #999">-</span>
      </template>
    </ProTable>
  </div>

  <!-- 审核弹窗 -->
  <Dialog title="审核" v-model="auditDialogVisible" width="500px">
    <el-form
      ref="auditFormRef"
      :model="auditFormData"
      :rules="auditFormRules"
      label-width="100px"
      v-loading="auditFormLoading"
    >
      <el-form-item label="审核结果" prop="auditResult">
        <el-radio-group v-model="auditFormData.auditResult">
          <el-radio label="approved">通过</el-radio>
          <el-radio label="rejected">驳回</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item
        v-if="auditFormData.auditResult === 'approved'"
        label="响应级别"
        prop="responseLevel"
      >
        <el-select
          v-model="auditFormData.responseLevel"
          placeholder="请选择响应级别"
          style="width: 100%"
        >
          <el-option label="一级响应" value="1" />
          <el-option label="二级响应" value="2" />
          <el-option label="三级响应" value="3" />
          <el-option label="四级响应" value="4" />
        </el-select>
      </el-form-item>
      <el-form-item
        v-if="auditFormData.auditResult === 'rejected'"
        label="驳回原因"
        prop="rejectReason"
      >
        <el-input
          v-model="auditFormData.rejectReason"
          type="textarea"
          :rows="4"
          placeholder="请输入驳回原因"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="auditDialogVisible = false">取 消</el-button>
      <el-button type="primary" @click="submitAudit" :disabled="auditFormLoading">确 定</el-button>
    </template>
  </Dialog>
  <!-- 抽屉组件编写处理逻辑 -->
  <processDrawer ref="processDrawerRef" />
</template>

<script lang="ts" setup>
import { formatDate } from '@/utils/formatTime'
import processDrawer from './processDrawer.vue'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import { Stamp, Finished } from '@element-plus/icons-vue'

defineOptions({ name: 'EmergencyManage' })

const message = useMessage() // 消息弹窗

// 定义应急事件数据类型
interface EmergencyItem {
  id: number
  eventName: string
  emergencyType: string
  alertContent: string
  alertPerson: string
  alertTime: string
  auditStatus: 'pending' | 'approved' | 'rejected'
  responseLevel?: string
}

const loading = ref(true) // 列表的加载中
const list = ref<EmergencyItem[]>([]) // 列表的数据
const total = ref(0) // 列表的总条数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  eventName: undefined,
  emergencyType: undefined,
  alertPerson: undefined
})

// 应急类型选项
const emergencyTypeOptions = [
  { label: '自然灾害', value: '自然灾害' },
  { label: '违章事故', value: '违章事故' },
  { label: '安全隐患', value: '安全隐患' },
  { label: '其他', value: '其他' }
]

// 告警人选项
const alertPersonOptions = [
  { label: '张三', value: '张三' },
  { label: '李四', value: '李四' },
  { label: '王五', value: '王五' }
]

// ProTable 列配置
const columns = ref<ProColumn[]>([
  {
    prop: 'eventName',
    label: '事件名称',
    minWidth: 150,
    search: true,
    searchType: 'input',
    placeholder: '请输入事件名称'
  },
  {
    prop: 'emergencyType',
    label: '应急类型',
    width: 120,
    search: true,
    searchType: 'select',
    placeholder: '请选择应急类型',
    options: emergencyTypeOptions,
    // 表头筛选配置
    filterable: true,
    filterType: 'radio',
    filterOptions: emergencyTypeOptions,
    filterPlaceholder: '请选择应急类型'
  },
  {
    prop: 'alertContent',
    label: '告警内容',
    minWidth: 200,
    showOverflowTooltip: true
  },
  {
    prop: 'alertPerson',
    label: '告警人',
    width: 120,
    // 表头筛选配置
    filterable: true,
    filterType: 'radio',
    filterOptions: alertPersonOptions,
    filterPlaceholder: '请选择告警人'
  },
  {
    prop: 'alertTime',
    label: '告警时间',
    width: 180,
    align: 'center'
  },
  {
    prop: 'auditStatus',
    label: '审核状态',
    width: 120,
    align: 'center'
  },
  {
    prop: 'responseLevel',
    label: '响应级别',
    width: 120,
    align: 'center'
  },
  {
    prop: 'action',
    label: '操作',
    width: 120,
    align: 'center',
    fixed: 'right',
    disableToggle: true
  }
])

// 审核相关
const auditDialogVisible = ref(false) // 审核弹窗显示状态
const auditFormLoading = ref(false) // 审核表单加载状态
const auditFormRef = ref() // 审核表单引用
const currentAuditRow = ref<EmergencyItem | null>(null) // 当前审核的行数据
const auditFormData = ref<{
  id?: number
  auditResult: 'approved' | 'rejected'
  responseLevel?: string
  rejectReason?: string
}>({
  id: undefined,
  auditResult: 'approved', // approved: 通过, rejected: 驳回
  responseLevel: undefined,
  rejectReason: undefined
})

// 审核表单验证规则
const auditFormRules = reactive({
  auditResult: [{ required: true, message: '请选择审核结果', trigger: 'change' }],
  responseLevel: [
    {
      required: true,
      message: '请选择响应级别',
      trigger: 'change',
      validator: (_rule, value, callback) => {
        if (auditFormData.value.auditResult === 'approved' && !value) {
          callback(new Error('审核通过时必须选择响应级别'))
        } else {
          callback()
        }
      }
    }
  ],
  rejectReason: [
    {
      required: true,
      message: '请输入驳回原因',
      trigger: 'blur',
      validator: (_rule, value, callback) => {
        if (auditFormData.value.auditResult === 'rejected' && !value) {
          callback(new Error('驳回时必须填写驳回原因'))
        } else {
          callback()
        }
      }
    }
  ]
})

// 响应级别文本映射
const getResponseLevelText = (level: string) => {
  const levelMap = {
    '1': '一级响应',
    '2': '二级响应',
    '3': '三级响应',
    '4': '四级响应'
  }
  return levelMap[level] || level
}

/** 查询应急管理列表 */
const getList = async () => {
  loading.value = true
  try {
    // TODO: 调用后端API获取数据
    // const data = await EmergencyApi.getEmergencyList(queryParams)
    // list.value = data.list
    // total.value = data.total
    
    // 模拟数据
    const mockData: EmergencyItem[] = [
      {
        id: 1,
        eventName: '仓库火灾事件',
        emergencyType: '安全隐患',
        alertContent: '3号仓库发生火灾，火势较大，需要立即处理',
        alertPerson: '张三',
        alertTime: '2024-01-15 14:30:00',
        auditStatus: 'pending' as const,
        responseLevel: undefined
      },
      {
        id: 2,
        eventName: '暴雨预警',
        emergencyType: '自然灾害',
        alertContent: '预计未来24小时将有暴雨，请做好防范措施',
        alertPerson: '李四',
        alertTime: '2024-01-15 10:20:00',
        auditStatus: 'approved' as const,
        responseLevel: '2'
      },
      {
        id: 3,
        eventName: '设备故障',
        emergencyType: '违章事故',
        alertContent: '生产线设备出现故障，影响正常生产',
        alertPerson: '王五',
        alertTime: '2024-01-14 16:45:00',
        auditStatus: 'rejected' as const,
        responseLevel: undefined
      }
    ]
    
    // 模拟筛选
    let filteredData = mockData.filter((item) => {
      // 事件名称筛选
      if (queryParams.eventName && !item.eventName.includes(queryParams.eventName)) {
        return false
      }
      // 应急类型筛选
      if (queryParams.emergencyType && item.emergencyType !== queryParams.emergencyType) {
        return false
      }
      // 告警人筛选
      if (queryParams.alertPerson && item.alertPerson !== queryParams.alertPerson) {
        return false
      }
      return true
    })
    
    // 模拟分页
    total.value = filteredData.length
    const start = (queryParams.pageNo - 1) * queryParams.pageSize
    const end = start + queryParams.pageSize
    list.value = filteredData.slice(start, end)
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
  queryParams.eventName = undefined
  queryParams.emergencyType = undefined
  queryParams.alertPerson = undefined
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

/** 表头筛选操作 */
const handleFilter = (filterParams: Record<string, any>) => {
  queryParams.pageNo = 1
  console.log(filterParams)
  // 处理筛选参数，支持数组类型（多选场景）
  Object.keys(filterParams).forEach((key) => {
    const value = filterParams[key]
    if (Array.isArray(value) && value.length > 0) {
      // 多选时，可以根据业务需求处理，这里示例使用数组
      queryParams[key] = value
    } else {
      queryParams[key] = value
    }
  })
  getList()
}

/** 审核操作 */
const handleAudit = (row: EmergencyItem) => {
  currentAuditRow.value = row
  auditFormData.value = {
    id: row.id,
    auditResult: 'approved',
    responseLevel: undefined,
    rejectReason: undefined
  }
  auditDialogVisible.value = true
  // 重置表单验证状态
  nextTick(() => {
    auditFormRef.value?.clearValidate()
  })
}

/** 处理操作 */
const processDrawerRef = ref()
const handleProcess = (row: EmergencyItem) => {
  console.log(row)
  processDrawerRef.value.openDrawer(row)
}

/** 提交审核 */
const submitAudit = async () => {
  // 校验表单
  if (!auditFormRef.value) return
  const valid = await auditFormRef.value.validate()
  if (!valid) return

  auditFormLoading.value = true
  try {
    // TODO: 调用后端API提交审核
    // await EmergencyApi.auditEmergency(auditFormData.value)
    
    // 更新列表数据
    if (currentAuditRow.value) {
      const row = list.value.find((item) => item.id === currentAuditRow.value!.id)
      if (row) {
        row.auditStatus = auditFormData.value.auditResult as 'pending' | 'approved' | 'rejected'
        if (auditFormData.value.auditResult === 'approved') {
          row.responseLevel = auditFormData.value.responseLevel
        }
      }
    }
    
    message.success(auditFormData.value.auditResult === 'approved' ? '审核通过' : '已驳回')
    auditDialogVisible.value = false
  } catch (error) {
    console.error('审核失败:', error)
  } finally {
    auditFormLoading.value = false
  }
}

/** 初始化 **/
onMounted(async () => {
  await getList()
})
</script>
