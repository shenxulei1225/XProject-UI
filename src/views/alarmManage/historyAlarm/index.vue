<template>
  <div class="history-alarm-container">
    <!-- 查询条件卡片 -->
    <el-card shadow="never" class="search-card">
      <el-form :model="queryParams" ref="queryFormRef" :inline="true" label-width="80px">
        <el-row :gutter="20" style="margin-bottom: 10px;"  >
          <el-col :span="8">
            <el-form-item label="时间范围" prop="timeRange">
              <el-date-picker
                v-model="queryParams.timeRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
                :shortcuts="dateShortcuts"
                class="w-full"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="告警类型" prop="alarmTypeIds">
              <el-cascader
                v-model="queryParams.alarmTypeIds"
                :options="alarmTypeTree"
                :props="{ value: 'id', label: 'name', children: 'children', checkStrictly: true }"
                placeholder="请选择告警类型"
                clearable
                class="w-full"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="告警级别" prop="alarmLevels" class="alarm-level-form-item">
              <el-select v-model="queryParams.alarmLevels" multiple placeholder="请选择告警级别" clearable style="width: 100%">
                <el-option label="紧急" value="EMERGENCY" />
                <el-option label="严重" value="CRITICAL" />
                <el-option label="警告" value="WARNING" />
                <el-option label="信息" value="INFO" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20" style="margin-bottom: 10px;">
          <el-col :span="8">
            <el-form-item label="告警状态" prop="alarmStatuses" class="alarm-status-form-item">
              <el-select v-model="queryParams.alarmStatuses" multiple placeholder="请选择告警状态" clearable style="width: 100%">
                <el-option label="待确认" value="PENDING" />
                <el-option label="已确认" value="ACKNOWLEDGED" />
                <el-option label="处理中" value="HANDLING" />
                <el-option label="已关闭" value="CLOSED" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="关联设备" prop="deviceName">
              <el-input v-model="queryParams.deviceName" placeholder="请输入设备名称" clearable />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="位置信息" prop="locationName">
              <el-input v-model="queryParams.locationName" placeholder="请输入位置信息" clearable />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20" style="margin-bottom: 10px;">
          <el-col :span="16">
            <el-form-item label="关键字" prop="keyword">
              <el-input 
                v-model="queryParams.keyword" 
                placeholder="请输入告警内容关键字" 
                clearable 
                @keyup.enter="handleQuery"
              >
                <template #prefix>
                  <el-icon><Search /></el-icon>
                </template>
              </el-input>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item>
              <el-button type="primary" @click="handleQuery">
                <el-icon><Search /></el-icon>
                查询
              </el-button>
              <el-button @click="handleReset">
                <el-icon><Refresh /></el-icon>
                重置
              </el-button>
              <el-button type="success" @click="handleExport">
                <el-icon><Download /></el-icon>
                导出
              </el-button>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>

    <!-- ProTable 表格 -->
    <ProTable
      ref="proTableRef"
      :data="alarmList"
      :columns="columns"
      :loading="loading"
      :pagination="true"
      :pageNo="queryParams.pageNo"
      :pageSize="queryParams.pageSize"
      :total="total"
      rowKey="id"
      @page-change="handlePageChange"
      @page-size-change="handlePageSizeChange"
    >
      <template #toolbar-left>
        <span class="result-count">查询结果：共 {{ total }} 条</span>
      </template>
      <template #alarmLevel="{ row }">
        <AlarmLevelTag :level="row.alarmLevel" />
      </template>
      <template #alarmStatus="{ row }">
        <AlarmStatusTag :status="row.alarmStatus" />
      </template>
      <template #triggerValue="{ row }">
        <span v-if="row.triggerValue">{{ row.triggerValue }}</span>
        <span v-else>-</span>
      </template>
      <template #alarmSource="{ row }">
        <el-tag :type="row.alarmSource === 'SYSTEM' ? 'primary' : 'success'" size="small">
          {{ row.alarmSource === 'SYSTEM' ? '系统自动' : '人工上报' }}
        </el-tag>
      </template>
      <template #createTime="{ row }">
        <span>{{ formatDateTime(row.createTime) }}</span>
      </template>
      <template #closeTime="{ row }">
        <span v-if="row.closeTime">{{ formatDateTime(row.closeTime) }}</span>
        <span v-else>-</span>
      </template>
      <template #action="{ row }">
        <el-button link type="primary" @click="handleViewDetail(row)">详情</el-button>
      </template>
    </ProTable>

    <!-- 告警详情抽屉 -->
    <AlarmDetailDrawer ref="detailDrawerRef" />

    <!-- 导出对话框 -->
    <ExportDialog ref="exportDialogRef" @export="doExport" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, nextTick, watch } from 'vue'
import { Search, Refresh, Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import * as AlarmApi from '@/api/alarm'
import type { AlarmRespVO } from '@/api/alarm/types'
import { AlarmLevelEnum } from '@/api/alarm/types'
import AlarmLevelTag from '../components/AlarmLevelTag.vue'
import AlarmStatusTag from '../components/AlarmStatusTag.vue'
import AlarmDetailDrawer from '../components/AlarmDetailDrawer.vue'
import ExportDialog from '../components/ExportDialog.vue'
import { formatToDate, formatToDateTime } from '@/utils/dateUtil'

defineOptions({ name: 'HistoryAlarm' })

// ======================= 状态定义 =======================

const loading = ref(false)
const alarmList = ref<AlarmRespVO[]>([])
const total = ref(0)
const alarmTypeTree = ref<any[]>([])
const queryFormRef = ref()
const proTableRef = ref()

// ProTable 列配置
const columns = ref<ProColumn[]>([
  {
    prop: 'alarmCode',
    label: '告警编码',
    width: 160,
    showOverflowTooltip: true
  },
  {
    prop: 'alarmLevel',
    label: '告警级别',
    width: 100,
    align: 'center'
  },
  {
    prop: 'alarmStatus',
    label: '告警状态',
    width: 100,
    align: 'center'
  },
  {
    prop: 'alarmTypePath',
    label: '告警类型',
    minWidth: 150,
    showOverflowTooltip: true
  },
  {
    prop: 'alarmContent',
    label: '告警内容',
    minWidth: 200,
    showOverflowTooltip: true
  },
  {
    prop: 'deviceName',
    label: '关联设备',
    width: 150,
    showOverflowTooltip: true
  },
  {
    prop: 'locationName',
    label: '位置',
    width: 150,
    showOverflowTooltip: true
  },
  {
    prop: 'triggerValue',
    label: '触发值',
    width: 100,
    align: 'center'
  },
  {
    prop: 'alarmSource',
    label: '告警来源',
    width: 100,
    align: 'center'
  },
  {
    prop: 'createTime',
    label: '触发时间',
    width: 160,
    align: 'center'
  },
  {
    prop: 'closeTime',
    label: '关闭时间',
    width: 160,
    align: 'center'
  },
  {
    prop: 'action',
    label: '操作',
    width: 100,
    fixed: 'right',
    align: 'center',
    disableToggle: true
  }
])

// 查询参数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 20,
  timeRange: [] as string[],
  alarmTypeIds: [] as number[],
  alarmLevels: [] as string[],
  alarmStatuses: [] as string[],
  deviceName: '',
  locationName: '',
  keyword: ''
})

// 日期快捷选项
const dateShortcuts = [
  {
    text: '最近一周',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 7)
      return [start, end]
    }
  },
  {
    text: '最近一个月',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 30)
      return [start, end]
    }
  },
  {
    text: '最近三个月',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 90)
      return [start, end]
    }
  },
  {
    text: '最近半年',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 180)
      return [start, end]
    }
  },
  {
    text: '最近一年',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 365)
      return [start, end]
    }
  }
]

// 组件引用
const detailDrawerRef = ref()
const exportDialogRef = ref()

// ======================= 方法定义 =======================

/** 获取告警列表 */
const getAlarmList = async () => {
  loading.value = true
  try {
    const params = buildQueryParams()
    const res = await AlarmApi.getHistoricalAlarmPage(params)
    alarmList.value = res.list || []
    total.value = res.total || 0
    // 应用行样式
    await applyRowStyles()
  } catch (error) {
    console.error('获取历史告警列表失败:', error)
    ElMessage.error('获取历史告警列表失败')
  } finally {
    loading.value = false
  }
}

/** 构建查询参数 */
const buildQueryParams = () => {
  const params: any = {
    pageNo: queryParams.pageNo,
    pageSize: queryParams.pageSize
  }
  
  // 时间范围
  if (queryParams.timeRange && queryParams.timeRange.length === 2) {
    params.createTimeStart = queryParams.timeRange[0] + ' 00:00:00'
    params.createTimeEnd = queryParams.timeRange[1] + ' 23:59:59'
  }
  
  // 告警类型
  if (queryParams.alarmTypeIds && queryParams.alarmTypeIds.length > 0) {
    params.alarmTypeIds = [queryParams.alarmTypeIds[queryParams.alarmTypeIds.length - 1]]
  }
  
  // 告警级别（多选）
  if (queryParams.alarmLevels && queryParams.alarmLevels.length > 0) {
    params.alarmLevels = queryParams.alarmLevels
  }
  
  // 告警状态（多选）
  if (queryParams.alarmStatuses && queryParams.alarmStatuses.length > 0) {
    params.alarmStatuses = queryParams.alarmStatuses
  }
  
  // 设备名称 - 使用关键字搜索
  if (queryParams.deviceName) {
    params.alarmContentKeyword = queryParams.deviceName
  }
  
  // 位置信息 - 使用关键字搜索
  if (queryParams.locationName) {
    if (params.alarmContentKeyword) {
      params.alarmContentKeyword += ' ' + queryParams.locationName
    } else {
      params.alarmContentKeyword = queryParams.locationName
    }
  }
  
  // 关键字
  if (queryParams.keyword) {
    if (params.alarmContentKeyword) {
      params.alarmContentKeyword += ' ' + queryParams.keyword
    } else {
      params.alarmContentKeyword = queryParams.keyword
    }
  }
  
  return params
}

/** 获取告警类型树 */
const getAlarmTypeTree = async () => {
  try {
    const res = await AlarmApi.getAlarmTypeTree()
    alarmTypeTree.value = res || []
  } catch (error) {
    console.error('获取告警类型树失败:', error)
  }
}

/** 搜索 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getAlarmList()
}

/** 重置 */
const handleReset = () => {
  queryFormRef.value?.resetFields()
  queryParams.timeRange = []
  queryParams.alarmTypeIds = []
  queryParams.alarmLevels = []
  queryParams.alarmStatuses = []
  queryParams.deviceName = ''
  queryParams.locationName = ''
  queryParams.keyword = ''
  handleQuery()
}

/** 分页变化 */
const handlePageChange = (page: number) => {
  queryParams.pageNo = page
  getAlarmList()
}

/** 每页数量变化 */
const handlePageSizeChange = (size: number) => {
  queryParams.pageSize = size
  queryParams.pageNo = 1
  getAlarmList()
}

/** 查看详情 */
const handleViewDetail = (row: AlarmRespVO) => {
  detailDrawerRef.value?.open(row)
}

/** 导出 */
const handleExport = () => {
  exportDialogRef.value?.open()
}

/** 执行导出 */
const doExport = async (format: string) => {
  try {
    const params = buildQueryParams()
    params.exportFormat = format
    
    ElMessage.info('正在导出，请稍候...')
    await AlarmApi.exportAlarmExcel(params)
    ElMessage.success('导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败')
  }
}

/** 应用行样式 */
const applyRowStyles = async () => {
  // 等待 DOM 更新和表格渲染完成
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, 100))
  
  const tableEl = proTableRef.value?.$el?.querySelector('.el-table__body-wrapper tbody')
  if (!tableEl) return
  
  const rows = tableEl.querySelectorAll('tr')
  rows.forEach((row: HTMLElement, index: number) => {
    const alarm = alarmList.value[index]
    if (!alarm) return
    
    // 移除所有告警级别样式类
    row.classList.remove('alarm-row-emergency', 'alarm-row-critical', 'alarm-row-warning')
    
    // 根据告警级别添加样式
    if (alarm.alarmLevel === AlarmLevelEnum.EMERGENCY) {
      row.classList.add('alarm-row-emergency')
    } else if (alarm.alarmLevel === AlarmLevelEnum.CRITICAL) {
      row.classList.add('alarm-row-critical')
    } else if (alarm.alarmLevel === AlarmLevelEnum.WARNING) {
      row.classList.add('alarm-row-warning')
    }
  })
}

/** 格式化日期时间 */
const formatDateTime = (dateStr?: string) => {
  if (!dateStr) return '-'
  return formatToDateTime(dateStr)
}

// ======================= 生命周期 =======================

// 监听数据变化，重新应用行样式
watch(() => alarmList.value, () => {
  applyRowStyles()
}, { deep: true })

onMounted(() => {
  // 默认查询最近7天的数据
  const end = dayjs()
  const start = dayjs().subtract(7, 'day')
  queryParams.timeRange = [
    formatToDate(start),
    formatToDate(end)
  ]
  
  // 加载数据
  getAlarmList()
  getAlarmTypeTree()
})
</script>

<style lang="scss" scoped>
.history-alarm-container {
  padding: 16px;
  background-color: #f5f7fa;
  min-height: 100%;
}

// 查询条件卡片
.search-card {
  margin-bottom: 16px;
  
  :deep(.el-form-item) {
    margin-bottom: 16px;
    
    &:last-child {
      margin-bottom: 0;
    }
    
    // 确保表单项内容区域宽度为100%
    .el-form-item__content {
      width: 100%;
      flex: 1;
    }
  }
  
  // 确保表单项内的输入框宽度为100%
  :deep(.el-date-editor),
  :deep(.el-cascader),
  :deep(.el-select),
  :deep(.el-input) {
    width: 100% !important;
  }
  
  // 确保选择器内部元素也正确显示
  :deep(.el-select .el-input__wrapper) {
    width: 100% !important;
  }
  
  // 针对告警级别和告警状态选择器的特殊处理
  :deep(.alarm-level-form-item),
  :deep(.alarm-status-form-item) {
    width: 100%;
    display: flex;
    
    .el-form-item__content {
      width: 100% !important;
      flex: 1 !important;
      min-width: 0;
      
      .el-select {
        width: 100% !important;
        max-width: 100% !important;
        
        .el-input__wrapper {
          width: 100% !important;
          max-width: 100% !important;
        }
      }
    }
  }
}

// 查询结果计数
.result-count {
  font-size: 14px;
  color: #606266;
}

// ProTable 表格行样式
:deep(.pro-table) {
  .el-table {
    // 紧急告警行
    .alarm-row-emergency {
      background-color: rgba(245, 108, 108, 0.1);
      
      &:hover > td {
        background-color: rgba(245, 108, 108, 0.15) !important;
      }
    }
    
    // 严重告警行
    .alarm-row-critical {
      background-color: rgba(230, 162, 60, 0.1);
      
      &:hover > td {
        background-color: rgba(230, 162, 60, 0.15) !important;
      }
    }
    
    // 警告告警行
    .alarm-row-warning {
      background-color: rgba(242, 192, 55, 0.05);
      
      &:hover > td {
        background-color: rgba(242, 192, 55, 0.1) !important;
      }
    }
  }
}
</style>
