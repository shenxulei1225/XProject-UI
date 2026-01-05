<template>
  <div class="history-alarm-container">
    <!-- 查询条件卡片 -->
    <el-card shadow="never" class="search-card">
      <el-form :model="queryParams" ref="queryFormRef" :inline="true" label-width="80px">
        <el-row :gutter="20">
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
                style="width: 100%"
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
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="告警级别" prop="alarmLevels">
              <el-select v-model="queryParams.alarmLevels" multiple placeholder="请选择告警级别" clearable style="width: 100%">
                <el-option label="紧急" value="EMERGENCY" />
                <el-option label="严重" value="CRITICAL" />
                <el-option label="警告" value="WARNING" />
                <el-option label="信息" value="INFO" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="告警状态" prop="alarmStatuses">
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
        <el-row :gutter="20">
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

    <!-- 查询结果卡片 -->
    <el-card shadow="never" class="result-card">
      <template #header>
        <div class="card-header">
          <span>查询结果：共 {{ total }} 条</span>
          <div class="header-actions">
            <el-button link type="primary" @click="handleRefresh">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
          </div>
        </div>
      </template>

      <!-- 告警列表表格 -->
      <el-table
        v-loading="loading"
        :data="alarmList"
        :row-class-name="getRowClassName"
        border
        style="width: 100%"
      >
        <el-table-column label="告警编码" prop="alarmCode" width="160" show-overflow-tooltip />
        <el-table-column label="告警级别" width="100" align="center">
          <template #default="{ row }">
            <AlarmLevelTag :level="row.alarmLevel" />
          </template>
        </el-table-column>
        <el-table-column label="告警状态" width="100" align="center">
          <template #default="{ row }">
            <AlarmStatusTag :status="row.alarmStatus" />
          </template>
        </el-table-column>
        <el-table-column label="告警类型" prop="alarmTypePath" min-width="150" show-overflow-tooltip />
        <el-table-column label="告警内容" prop="alarmContent" min-width="200" show-overflow-tooltip />
        <el-table-column label="关联设备" prop="deviceName" width="150" show-overflow-tooltip />
        <el-table-column label="位置" prop="locationName" width="150" show-overflow-tooltip />
        <el-table-column label="触发值" width="100" align="center">
          <template #default="{ row }">
            <span v-if="row.triggerValue">{{ row.triggerValue }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="告警来源" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.alarmSource === 'SYSTEM' ? 'primary' : 'success'" size="small">
              {{ row.alarmSource === 'SYSTEM' ? '系统自动' : '人工上报' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="触发时间" width="160" align="center">
          <template #default="{ row }">
            <span>{{ formatDateTime(row.createTime) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="关闭时间" width="160" align="center">
          <template #default="{ row }">
            <span v-if="row.closeTime">{{ formatDateTime(row.closeTime) }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleViewDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="queryParams.pageNo"
          v-model:page-size="queryParams.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleQuery"
          @current-change="handleQuery"
        />
      </div>
    </el-card>

    <!-- 告警详情抽屉 -->
    <AlarmDetailDrawer ref="detailDrawerRef" />

    <!-- 导出对话框 -->
    <ExportDialog ref="exportDialogRef" @export="doExport" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { Search, Refresh, Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import * as AlarmApi from '@/api/alarm'
import type { AlarmRespVO } from '@/api/alarm/types'
import { AlarmLevelEnum } from '@/api/alarm/types'
import AlarmLevelTag from '../components/AlarmLevelTag.vue'
import AlarmStatusTag from '../components/AlarmStatusTag.vue'
import AlarmDetailDrawer from '../components/AlarmDetailDrawer.vue'
import ExportDialog from '../components/ExportDialog.vue'

defineOptions({ name: 'HistoryAlarm' })

// ======================= 状态定义 =======================

const loading = ref(false)
const alarmList = ref<AlarmRespVO[]>([])
const total = ref(0)
const alarmTypeTree = ref<any[]>([])
const queryFormRef = ref()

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

/** 刷新 */
const handleRefresh = () => {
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

/** 获取行样式类名 */
const getRowClassName = ({ row }: { row: AlarmRespVO }) => {
  const classes: string[] = []
  
  // 根据告警级别添加样式
  if (row.alarmLevel === AlarmLevelEnum.EMERGENCY) {
    classes.push('alarm-row-emergency')
  } else if (row.alarmLevel === AlarmLevelEnum.CRITICAL) {
    classes.push('alarm-row-critical')
  } else if (row.alarmLevel === AlarmLevelEnum.WARNING) {
    classes.push('alarm-row-warning')
  }
  
  return classes.join(' ')
}

/** 格式化日期时间 */
const formatDateTime = (dateStr?: string) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

// ======================= 生命周期 =======================

onMounted(() => {
  // 默认查询最近7天的数据
  const end = new Date()
  const start = new Date()
  start.setTime(start.getTime() - 3600 * 1000 * 24 * 7)
  queryParams.timeRange = [
    start.toISOString().split('T')[0],
    end.toISOString().split('T')[0]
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
  }
}

// 结果卡片
.result-card {
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    
    .header-actions {
      display: flex;
      gap: 8px;
    }
  }
  
  :deep(.el-table) {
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

// 分页
.pagination-container {
  display: flex;
  justify-content: flex-end;
  padding: 16px 0 0;
}
</style>
