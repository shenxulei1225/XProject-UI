<template>
  <div class="alarm-statistics-container">
    <!-- 统计概览卡片 -->
    <div class="overview-section">
      <el-row :gutter="16">
        <!-- 总告警数 -->
        <el-col :span="6">
          <el-card shadow="hover" class="stat-card stat-card-total">
            <div class="stat-content">
              <div class="stat-icon">
                <el-icon :size="36"><DataAnalysis /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ statistics.totalCount }}</div>
                <div class="stat-label">总告警数</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <!-- 今日新增 -->
        <el-col :span="6">
          <el-card shadow="hover" class="stat-card stat-card-new">
            <div class="stat-content">
              <div class="stat-icon">
                <el-icon :size="36"><Plus /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ statistics.todayNewCount }}</div>
                <div class="stat-label">今日新增</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <!-- 今日处理 -->
        <el-col :span="6">
          <el-card shadow="hover" class="stat-card stat-card-handled">
            <div class="stat-content">
              <div class="stat-icon">
                <el-icon :size="36"><Check /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ statistics.todayHandledCount }}</div>
                <div class="stat-label">今日处理</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <!-- 待处理 -->
        <el-col :span="6">
          <el-card shadow="hover" class="stat-card stat-card-pending">
            <div class="stat-content">
              <div class="stat-icon">
                <el-icon :size="36"><Clock /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ pendingTotal }}</div>
                <div class="stat-label">待处理</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 告警级别统计卡片 -->
    <div class="level-section">
      <el-row :gutter="16">
        <el-col :span="6">
          <el-card shadow="hover" class="level-card level-card-emergency">
            <div class="level-content">
              <div class="level-icon">
                <el-icon :size="28"><WarningFilled /></el-icon>
              </div>
              <div class="level-info">
                <div class="level-value">{{ statistics.emergencyCount }}</div>
                <div class="level-label">紧急告警</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card shadow="hover" class="level-card level-card-critical">
            <div class="level-content">
              <div class="level-icon">
                <el-icon :size="28"><Warning /></el-icon>
              </div>
              <div class="level-info">
                <div class="level-value">{{ statistics.criticalCount }}</div>
                <div class="level-label">严重告警</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card shadow="hover" class="level-card level-card-warning">
            <div class="level-content">
              <div class="level-icon">
                <el-icon :size="28"><Bell /></el-icon>
              </div>
              <div class="level-info">
                <div class="level-value">{{ statistics.warningCount }}</div>
                <div class="level-label">警告告警</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card shadow="hover" class="level-card level-card-info">
            <div class="level-content">
              <div class="level-icon">
                <el-icon :size="28"><InfoFilled /></el-icon>
              </div>
              <div class="level-info">
                <div class="level-value">{{ statistics.infoCount }}</div>
                <div class="level-label">信息告警</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 图表区域 -->
    <div class="charts-section">
      <el-row :gutter="16">
        <!-- 告警趋势图 -->
        <el-col :span="16">
          <el-card shadow="hover" class="chart-card">
            <template #header>
              <div class="chart-header">
                <span class="chart-title">告警趋势</span>
                <div class="chart-actions">
                  <el-radio-group v-model="trendTimeRange" size="small" @change="getTrendData">
                    <el-radio-button label="7d">近7天</el-radio-button>
                    <el-radio-button label="30d">近30天</el-radio-button>
                    <el-radio-button label="90d">近90天</el-radio-button>
                  </el-radio-group>
                </div>
              </div>
            </template>
            <AlarmTrendChart :data="trendData" :loading="trendLoading" />
          </el-card>
        </el-col>
        <!-- 告警类型分布图 -->
        <el-col :span="8">
          <el-card shadow="hover" class="chart-card">
            <template #header>
              <div class="chart-header">
                <span class="chart-title">告警类型分布</span>
              </div>
            </template>
            <AlarmTypeChart :data="typeDistributionData" :loading="typeLoading" />
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 第二行图表 -->
    <div class="charts-section">
      <el-row :gutter="16">
        <!-- 告警级别统计图 -->
        <el-col :span="8">
          <el-card shadow="hover" class="chart-card">
            <template #header>
              <div class="chart-header">
                <span class="chart-title">告警级别统计</span>
              </div>
            </template>
            <AlarmLevelChart :data="levelDistributionData" :loading="levelLoading" />
          </el-card>
        </el-col>
        <!-- 处理效率指标 -->
        <el-col :span="16">
          <el-card shadow="hover" class="chart-card efficiency-card">
            <template #header>
              <div class="chart-header">
                <span class="chart-title">处理效率指标</span>
                <div class="chart-actions">
                  <el-radio-group v-model="efficiencyTimeRange" size="small" @change="getEfficiencyData">
                    <el-radio-button label="7d">近7天</el-radio-button>
                    <el-radio-button label="30d">近30天</el-radio-button>
                  </el-radio-group>
                </div>
              </div>
            </template>
            <div v-loading="efficiencyLoading" class="efficiency-content">
              <el-row :gutter="24">
                <el-col :span="6">
                  <div class="efficiency-item">
                    <div class="efficiency-value">{{ formatDuration(efficiency.avgResponseTime) }}</div>
                    <div class="efficiency-label">平均响应时间</div>
                    <div class="efficiency-desc">从告警触发到确认</div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="efficiency-item">
                    <div class="efficiency-value">{{ formatDuration(efficiency.avgHandleTime) }}</div>
                    <div class="efficiency-label">平均处理时间</div>
                    <div class="efficiency-desc">从确认到处理完成</div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="efficiency-item">
                    <div class="efficiency-value">{{ formatDuration(efficiency.avgCloseTime) }}</div>
                    <div class="efficiency-label">平均关闭时间</div>
                    <div class="efficiency-desc">从触发到关闭</div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="efficiency-item">
                    <div class="efficiency-value">{{ formatPercent(efficiency.handleRate) }}</div>
                    <div class="efficiency-label">处理率</div>
                    <div class="efficiency-desc">已处理/总告警</div>
                  </div>
                </el-col>
              </el-row>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
  </div>
</template>


<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { 
  DataAnalysis, Plus, Check, Clock, 
  WarningFilled, Warning, Bell, InfoFilled 
} from '@element-plus/icons-vue'
import * as AlarmApi from '@/api/alarm'
import type { AlarmStatisticsRespVO } from '@/api/alarm/types'
import AlarmTrendChart from '../components/AlarmTrendChart.vue'
import AlarmTypeChart from '../components/AlarmTypeChart.vue'
import AlarmLevelChart from '../components/AlarmLevelChart.vue'

defineOptions({ name: 'AlarmStatistics' })

// ======================= 状态定义 =======================

// 统计数据
const statistics = reactive<AlarmStatisticsRespVO>({
  totalCount: 0,
  pendingCount: 0,
  acknowledgedCount: 0,
  handlingCount: 0,
  closedCount: 0,
  infoCount: 0,
  warningCount: 0,
  criticalCount: 0,
  emergencyCount: 0,
  todayNewCount: 0,
  todayHandledCount: 0
})

// 待处理总数
const pendingTotal = computed(() => {
  return statistics.pendingCount + statistics.acknowledgedCount + statistics.handlingCount
})

// 趋势数据
const trendTimeRange = ref('7d')
const trendData = ref<any[]>([])
const trendLoading = ref(false)

// 类型分布数据
const typeDistributionData = ref<any[]>([])
const typeLoading = ref(false)

// 级别分布数据
const levelDistributionData = ref<any[]>([])
const levelLoading = ref(false)

// 处理效率数据
const efficiencyTimeRange = ref('7d')
const efficiency = reactive({
  avgResponseTime: 0,
  avgHandleTime: 0,
  avgCloseTime: 0,
  handleRate: 0
})
const efficiencyLoading = ref(false)

// ======================= 方法定义 =======================

/** 格式化日期 */
const formatDate = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** 格式化持续时间（秒转为可读格式） */
const formatDuration = (seconds?: number): string => {
  if (!seconds || seconds === 0) return '-'
  
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  
  if (hours > 0) {
    return `${hours}时${minutes}分`
  } else if (minutes > 0) {
    return `${minutes}分${secs}秒`
  } else {
    return `${secs}秒`
  }
}

/** 格式化百分比 */
const formatPercent = (value?: number): string => {
  if (value === undefined || value === null) return '-'
  return `${(value * 100).toFixed(1)}%`
}

/** 获取统计数据 */
const getStatistics = async () => {
  try {
    const res = await AlarmApi.getRealTimeStatistics()
    if (res) {
      Object.assign(statistics, res)
    }
  } catch (error) {
    console.error('获取统计数据失败:', error)
  }
}

/** 获取趋势数据 */
const getTrendData = async () => {
  trendLoading.value = true
  try {
    const days = trendTimeRange.value === '7d' ? 7 : trendTimeRange.value === '30d' ? 30 : 90
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)
    
    const res = await AlarmApi.getAlarmTrend({
      startDate: formatDate(startDate),
      endDate: formatDate(endDate),
      granularity: days <= 7 ? 'HOUR' : 'DAY'
    })
    trendData.value = res || []
  } catch (error) {
    console.error('获取趋势数据失败:', error)
    trendData.value = []
  } finally {
    trendLoading.value = false
  }
}

/** 获取类型分布数据 */
const getTypeDistribution = async () => {
  typeLoading.value = true
  try {
    const res = await AlarmApi.getAlarmDistribution({
      distributionType: 'TYPE'
    })
    typeDistributionData.value = res || []
  } catch (error) {
    console.error('获取类型分布数据失败:', error)
    typeDistributionData.value = []
  } finally {
    typeLoading.value = false
  }
}

/** 获取级别分布数据 */
const getLevelDistribution = async () => {
  levelLoading.value = true
  try {
    const res = await AlarmApi.getAlarmDistribution({
      distributionType: 'LEVEL'
    })
    levelDistributionData.value = res || []
  } catch (error) {
    console.error('获取级别分布数据失败:', error)
    levelDistributionData.value = []
  } finally {
    levelLoading.value = false
  }
}

/** 获取处理效率数据 */
const getEfficiencyData = async () => {
  efficiencyLoading.value = true
  try {
    const days = efficiencyTimeRange.value === '7d' ? 7 : 30
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)
    
    const res = await AlarmApi.getProcessingEfficiency({
      startDate: formatDate(startDate),
      endDate: formatDate(endDate)
    })
    if (res) {
      efficiency.avgResponseTime = res.avgResponseTime || 0
      efficiency.avgHandleTime = res.avgHandleTime || 0
      efficiency.avgCloseTime = res.avgCloseTime || 0
      efficiency.handleRate = res.handleRate || 0
    }
  } catch (error) {
    console.error('获取处理效率数据失败:', error)
  } finally {
    efficiencyLoading.value = false
  }
}

// ======================= 生命周期 =======================

onMounted(() => {
  getStatistics()
  getTrendData()
  getTypeDistribution()
  getLevelDistribution()
  getEfficiencyData()
})
</script>


<style lang="scss" scoped>
.alarm-statistics-container {
  padding: 16px;
  background-color: #f5f7fa;
  min-height: 100%;
}

// 概览统计卡片
.overview-section {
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
        width: 70px;
        height: 70px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-right: 16px;
      }
      
      .stat-info {
        .stat-value {
          font-size: 32px;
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
    
    &.stat-card-total {
      border-left: 4px solid #409eff;
      
      .stat-icon {
        background-color: rgba(64, 158, 255, 0.1);
        color: #409eff;
      }
      
      .stat-value {
        color: #409eff;
      }
    }
    
    &.stat-card-new {
      border-left: 4px solid #67c23a;
      
      .stat-icon {
        background-color: rgba(103, 194, 58, 0.1);
        color: #67c23a;
      }
      
      .stat-value {
        color: #67c23a;
      }
    }
    
    &.stat-card-handled {
      border-left: 4px solid #909399;
      
      .stat-icon {
        background-color: rgba(144, 147, 153, 0.1);
        color: #909399;
      }
      
      .stat-value {
        color: #909399;
      }
    }
    
    &.stat-card-pending {
      border-left: 4px solid #e6a23c;
      
      .stat-icon {
        background-color: rgba(230, 162, 60, 0.1);
        color: #e6a23c;
      }
      
      .stat-value {
        color: #e6a23c;
      }
    }
  }
}

// 告警级别卡片
.level-section {
  margin-bottom: 16px;
  
  .level-card {
    border-radius: 8px;
    transition: all 0.3s;
    
    &:hover {
      transform: translateY(-2px);
    }
    
    .level-content {
      display: flex;
      align-items: center;
      padding: 4px 0;
      
      .level-icon {
        width: 50px;
        height: 50px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-right: 12px;
      }
      
      .level-info {
        .level-value {
          font-size: 24px;
          font-weight: bold;
          line-height: 1.2;
        }
        
        .level-label {
          font-size: 13px;
          color: #909399;
          margin-top: 2px;
        }
      }
    }
    
    &.level-card-emergency {
      border-left: 4px solid #f56c6c;
      
      .level-icon {
        background-color: rgba(245, 108, 108, 0.1);
        color: #f56c6c;
      }
      
      .level-value {
        color: #f56c6c;
      }
    }
    
    &.level-card-critical {
      border-left: 4px solid #e6a23c;
      
      .level-icon {
        background-color: rgba(230, 162, 60, 0.1);
        color: #e6a23c;
      }
      
      .level-value {
        color: #e6a23c;
      }
    }
    
    &.level-card-warning {
      border-left: 4px solid #f2c037;
      
      .level-icon {
        background-color: rgba(242, 192, 55, 0.1);
        color: #f2c037;
      }
      
      .level-value {
        color: #f2c037;
      }
    }
    
    &.level-card-info {
      border-left: 4px solid #409eff;
      
      .level-icon {
        background-color: rgba(64, 158, 255, 0.1);
        color: #409eff;
      }
      
      .level-value {
        color: #409eff;
      }
    }
  }
}

// 图表区域
.charts-section {
  margin-bottom: 16px;
  
  .chart-card {
    border-radius: 8px;
    height: 400px;
    
    .chart-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      
      .chart-title {
        font-size: 16px;
        font-weight: 600;
        color: #303133;
      }
    }
    
    &.efficiency-card {
      height: auto;
      
      .efficiency-content {
        padding: 20px 0;
        min-height: 150px;
        
        .efficiency-item {
          text-align: center;
          padding: 16px;
          background-color: #f5f7fa;
          border-radius: 8px;
          
          .efficiency-value {
            font-size: 28px;
            font-weight: bold;
            color: #409eff;
            margin-bottom: 8px;
          }
          
          .efficiency-label {
            font-size: 14px;
            color: #303133;
            margin-bottom: 4px;
          }
          
          .efficiency-desc {
            font-size: 12px;
            color: #909399;
          }
        }
      }
    }
  }
}
</style>
