<template>
  <div class="real-time-alarm-container">
    <!-- 统计卡片区域 -->
    <div class="statistics-cards">
      <el-row :gutter="16">
        <el-col :span="6">
          <el-card shadow="hover" class="stat-card stat-card-emergency" :class="{ 'has-alarm': statistics.emergencyCount > 0 }">
            <div class="stat-content">
              <div class="stat-icon">
                <el-icon :size="32"><WarningFilled /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ statistics.emergencyCount }}</div>
                <div class="stat-label">紧急告警</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card shadow="hover" class="stat-card stat-card-critical" :class="{ 'has-alarm': statistics.criticalCount > 0 }">
            <div class="stat-content">
              <div class="stat-icon">
                <el-icon :size="32"><Warning /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ statistics.criticalCount }}</div>
                <div class="stat-label">严重告警</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card shadow="hover" class="stat-card stat-card-warning" :class="{ 'has-alarm': statistics.warningCount > 0 }">
            <div class="stat-content">
              <div class="stat-icon">
                <el-icon :size="32"><Bell /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ statistics.warningCount }}</div>
                <div class="stat-label">警告告警</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card shadow="hover" class="stat-card stat-card-info">
            <div class="stat-content">
              <div class="stat-icon">
                <el-icon :size="32"><InfoFilled /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ statistics.infoCount }}</div>
                <div class="stat-label">信息告警</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 工具栏 -->
    <el-card shadow="never" class="toolbar-card">
      <div class="toolbar">
        <div class="toolbar-left">
          <!-- 筛选条件 -->
          <el-select v-model="queryParams.alarmLevel" placeholder="告警级别" clearable style="width: 120px" @change="handleQuery">
            <el-option label="紧急" value="EMERGENCY" />
            <el-option label="严重" value="CRITICAL" />
            <el-option label="警告" value="WARNING" />
            <el-option label="信息" value="INFO" />
          </el-select>
          <el-select v-model="queryParams.alarmStatus" placeholder="告警状态" clearable style="width: 120px" @change="handleQuery">
            <el-option label="待确认" value="PENDING" />
            <el-option label="已确认" value="ACKNOWLEDGED" />
            <el-option label="处理中" value="HANDLING" />
          </el-select>
          <el-cascader
            v-model="queryParams.alarmTypeIds"
            :options="alarmTypeTree"
            :props="{ value: 'id', label: 'name', children: 'children', checkStrictly: true }"
            placeholder="告警类型"
            clearable
            style="width: 200px"
            @change="handleQuery"
          />
          <el-input
            v-model="queryParams.keyword"
            placeholder="搜索告警内容/设备/位置"
            clearable
            style="width: 200px"
            @keyup.enter="handleQuery"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          <el-button type="primary" @click="handleQuery">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="handleReset">
            <el-icon><Refresh /></el-icon>
            重置
          </el-button>
        </div>
        <div class="toolbar-right">
          <!-- 声音控制 -->
          <el-tooltip :content="soundEnabled ? '关闭声音提示' : '开启声音提示'" placement="top">
            <el-button :type="soundEnabled ? 'primary' : 'default'" circle @click="toggleSound">
              <el-icon v-if="soundEnabled"><Bell /></el-icon>
              <el-icon v-else><MuteNotification /></el-icon>
            </el-button>
          </el-tooltip>
          <!-- 自动刷新 -->
          <el-tooltip :content="autoRefresh ? '关闭自动刷新' : '开启自动刷新'" placement="top">
            <el-button :type="autoRefresh ? 'primary' : 'default'" circle @click="toggleAutoRefresh">
              <el-icon><Timer /></el-icon>
            </el-button>
          </el-tooltip>
          <!-- 手动刷新 -->
          <el-button circle @click="handleRefresh">
            <el-icon><Refresh /></el-icon>
          </el-button>
          <!-- WebSocket 状态 -->
          <el-tooltip :content="wsConnected ? 'WebSocket 已连接' : 'WebSocket 未连接'" placement="top">
            <el-tag :type="wsConnected ? 'success' : 'danger'" size="small">
              {{ wsConnected ? '实时' : '离线' }}
            </el-tag>
          </el-tooltip>
        </div>
      </div>
    </el-card>

    <!-- 告警列表 -->
    <el-card shadow="never" class="alarm-list-card">
      <el-table
        v-loading="loading"
        :data="alarmList"
        :row-class-name="getRowClassName"
        border
        style="width: 100%"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="50" />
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
        <el-table-column label="持续时间" width="100" align="center">
          <template #default="{ row }">
            <span>{{ formatDuration(row.durationSeconds) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="触发时间" width="160" align="center">
          <template #default="{ row }">
            <span>{{ formatDateTime(row.createTime) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleViewDetail(row)">详情</el-button>
            <el-button 
              v-if="row.alarmStatus === 'PENDING'" 
              link 
              type="success" 
              @click="handleAcknowledge(row)"
            >
              确认
            </el-button>
            <el-button 
              v-if="row.alarmStatus === 'ACKNOWLEDGED'" 
              link 
              type="warning" 
              @click="handleHandle(row)"
            >
              处理
            </el-button>
            <el-button 
              v-if="row.alarmStatus === 'HANDLING'" 
              link 
              type="danger" 
              @click="handleClose(row)"
            >
              关闭
            </el-button>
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
    <AlarmDetailDrawer ref="detailDrawerRef" @refresh="handleQuery" />

    <!-- 告警确认对话框 -->
    <AlarmConfirmDialog ref="confirmDialogRef" @success="handleQuery" />

    <!-- 告警处理对话框 -->
    <AlarmHandleDialog ref="handleDialogRef" @success="handleQuery" />

    <!-- 告警关闭对话框 -->
    <AlarmCloseDialog ref="closeDialogRef" @success="handleQuery" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue'
import { 
  WarningFilled, Warning, Bell, InfoFilled, Search, Refresh, 
  Timer, MuteNotification 
} from '@element-plus/icons-vue'
import { useAlarmStore } from '@/store/modules/alarm'
import * as AlarmApi from '@/api/alarm'
import { AlarmLevelEnum, AlarmStatusEnum, type AlarmRespVO } from '@/api/alarm/types'
import AlarmLevelTag from '../components/AlarmLevelTag.vue'
import AlarmStatusTag from '../components/AlarmStatusTag.vue'
import AlarmDetailDrawer from '../components/AlarmDetailDrawer.vue'
import AlarmConfirmDialog from '../components/AlarmConfirmDialog.vue'
import AlarmHandleDialog from '../components/AlarmHandleDialog.vue'
import AlarmCloseDialog from '../components/AlarmCloseDialog.vue'

defineOptions({ name: 'RealTimeAlarm' })

const alarmStore = useAlarmStore()

// ======================= 状态定义 =======================

const loading = ref(false)
const alarmList = ref<AlarmRespVO[]>([])
const total = ref(0)
const selectedAlarms = ref<AlarmRespVO[]>([])
const alarmTypeTree = ref<any[]>([])
const autoRefresh = ref(true)
const refreshTimer = ref<ReturnType<typeof setInterval> | null>(null)

// 查询参数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 20,
  alarmLevel: undefined as string | undefined,
  alarmStatus: undefined as string | undefined,
  alarmTypeIds: [] as number[],
  keyword: ''
})

// 统计数据
const statistics = computed(() => ({
  emergencyCount: alarmStore.getEmergencyCount,
  criticalCount: alarmStore.getCriticalCount,
  warningCount: alarmStore.getWarningCount,
  infoCount: alarmStore.getInfoCount
}))

// WebSocket 连接状态
const wsConnected = computed(() => alarmStore.getWsConnected)

// 声音开关
const soundEnabled = computed(() => alarmStore.getSoundEnabled)

// 组件引用
const detailDrawerRef = ref()
const confirmDialogRef = ref()
const handleDialogRef = ref()
const closeDialogRef = ref()

// ======================= 方法定义 =======================

/** 获取告警列表 */
const getAlarmList = async () => {
  loading.value = true
  try {
    const params = {
      ...queryParams,
      alarmTypeIds: queryParams.alarmTypeIds?.length > 0 
        ? [queryParams.alarmTypeIds[queryParams.alarmTypeIds.length - 1]]
        : undefined,
      alarmLevels: queryParams.alarmLevel ? [queryParams.alarmLevel] : undefined,
      alarmStatuses: queryParams.alarmStatus ? [queryParams.alarmStatus] : undefined,
      alarmContentKeyword: queryParams.keyword || undefined
    }
    // 清理不需要的参数
    delete params.alarmLevel
    delete params.alarmStatus
    delete params.keyword
    const res = await AlarmApi.getRealTimeAlarmPage(params)
    alarmList.value = res.list || []
    total.value = res.total || 0
    
    // 同步到 store
    alarmStore.setRealTimeAlarms(alarmList.value)
  } catch (error) {
    console.error('获取告警列表失败:', error)
  } finally {
    loading.value = false
  }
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

/** 获取统计数据 */
const getStatistics = async () => {
  try {
    const res = await AlarmApi.getRealTimeStatistics()
    if (res) {
      alarmStore.setStatistics(res)
    }
  } catch (error) {
    console.error('获取统计数据失败:', error)
  }
}

/** 搜索 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getAlarmList()
}

/** 重置 */
const handleReset = () => {
  queryParams.alarmLevel = undefined
  queryParams.alarmStatus = undefined
  queryParams.alarmTypeIds = []
  queryParams.keyword = ''
  handleQuery()
}

/** 刷新 */
const handleRefresh = () => {
  getAlarmList()
  getStatistics()
}

/** 选择变化 */
const handleSelectionChange = (selection: AlarmRespVO[]) => {
  selectedAlarms.value = selection
}

/** 查看详情 */
const handleViewDetail = (row: AlarmRespVO) => {
  detailDrawerRef.value?.open(row)
}

/** 确认告警 */
const handleAcknowledge = (row: AlarmRespVO) => {
  confirmDialogRef.value?.open(row)
}

/** 处理告警 */
const handleHandle = (row: AlarmRespVO) => {
  handleDialogRef.value?.open(row)
}

/** 关闭告警 */
const handleClose = (row: AlarmRespVO) => {
  closeDialogRef.value?.open(row)
}

/** 切换声音 */
const toggleSound = () => {
  alarmStore.toggleSound()
}

/** 切换自动刷新 */
const toggleAutoRefresh = () => {
  autoRefresh.value = !autoRefresh.value
  if (autoRefresh.value) {
    startAutoRefresh()
  } else {
    stopAutoRefresh()
  }
}

/** 启动自动刷新 */
const startAutoRefresh = () => {
  if (refreshTimer.value) return
  refreshTimer.value = setInterval(() => {
    getAlarmList()
    getStatistics()
  }, 5000) // 5秒刷新一次
}

/** 停止自动刷新 */
const stopAutoRefresh = () => {
  if (refreshTimer.value) {
    clearInterval(refreshTimer.value)
    refreshTimer.value = null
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
  
  // 升级的告警添加闪烁效果
  if (row.escalationLevel && row.escalationLevel > 0) {
    classes.push('alarm-row-escalated')
  }
  
  return classes.join(' ')
}

/** 格式化持续时间 */
const formatDuration = (seconds?: number) => {
  if (!seconds) return '-'
  
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  
  if (hours > 0) {
    return `${hours}时${minutes}分${secs}秒`
  } else if (minutes > 0) {
    return `${minutes}分${secs}秒`
  } else {
    return `${secs}秒`
  }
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
  // 初始化 WebSocket 连接
  alarmStore.init()
  
  // 加载数据
  getAlarmList()
  getAlarmTypeTree()
  getStatistics()
  
  // 启动自动刷新
  if (autoRefresh.value) {
    startAutoRefresh()
  }
})

onUnmounted(() => {
  // 停止自动刷新
  stopAutoRefresh()
})

// 监听 store 中的告警列表变化
watch(
  () => alarmStore.getRealTimeAlarms,
  (newAlarms) => {
    if (newAlarms.length > 0) {
      // 如果 store 中有新告警，刷新列表
      // 这里可以根据需要决定是否直接使用 store 的数据
    }
  },
  { deep: true }
)
</script>

<style lang="scss" scoped>
.real-time-alarm-container {
  padding: 16px;
  background-color: #f5f7fa;
  min-height: 100%;
}

// 统计卡片
.statistics-cards {
  margin-bottom: 16px;
  
  .stat-card {
    border-radius: 8px;
    transition: all 0.3s;
    
    &:hover {
      transform: translateY(-2px);
    }
    
    .stat-content {
      display: flex;
      align-items: center;
      padding: 8px 0;
      
      .stat-icon {
        width: 60px;
        height: 60px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-right: 16px;
      }
      
      .stat-info {
        .stat-value {
          font-size: 28px;
          font-weight: bold;
          line-height: 1.2;
        }
        
        .stat-label {
          font-size: 14px;
          color: #909399;
          margin-top: 4px;
        }
      }
    }
    
    &.stat-card-emergency {
      border-left: 4px solid #f56c6c;
      
      .stat-icon {
        background-color: rgba(245, 108, 108, 0.1);
        color: #f56c6c;
      }
      
      .stat-value {
        color: #f56c6c;
      }
      
      &.has-alarm {
        animation: pulse-emergency 2s infinite;
      }
    }
    
    &.stat-card-critical {
      border-left: 4px solid #e6a23c;
      
      .stat-icon {
        background-color: rgba(230, 162, 60, 0.1);
        color: #e6a23c;
      }
      
      .stat-value {
        color: #e6a23c;
      }
      
      &.has-alarm {
        animation: pulse-critical 2s infinite;
      }
    }
    
    &.stat-card-warning {
      border-left: 4px solid #f2c037;
      
      .stat-icon {
        background-color: rgba(242, 192, 55, 0.1);
        color: #f2c037;
      }
      
      .stat-value {
        color: #f2c037;
      }
    }
    
    &.stat-card-info {
      border-left: 4px solid #409eff;
      
      .stat-icon {
        background-color: rgba(64, 158, 255, 0.1);
        color: #409eff;
      }
      
      .stat-value {
        color: #409eff;
      }
    }
  }
}

// 工具栏
.toolbar-card {
  margin-bottom: 16px;
  
  .toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    
    .toolbar-left {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    
    .toolbar-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }
  }
}

// 告警列表
.alarm-list-card {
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
    
    // 升级的告警行（闪烁效果）
    .alarm-row-escalated {
      animation: blink 1s infinite;
    }
  }
}

// 分页
.pagination-container {
  display: flex;
  justify-content: flex-end;
  padding: 16px 0 0;
}

// 动画
@keyframes pulse-emergency {
  0%, 100% {
    box-shadow: 0 0 0 0 rgba(245, 108, 108, 0.4);
  }
  50% {
    box-shadow: 0 0 0 8px rgba(245, 108, 108, 0);
  }
}

@keyframes pulse-critical {
  0%, 100% {
    box-shadow: 0 0 0 0 rgba(230, 162, 60, 0.4);
  }
  50% {
    box-shadow: 0 0 0 8px rgba(230, 162, 60, 0);
  }
}

@keyframes blink {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.6;
  }
}
</style>
