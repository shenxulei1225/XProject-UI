<template>
  <div v-loading="loading" class="alarm-trend-chart">
    <div ref="chartRef" class="chart-container"></div>
    <div v-if="!loading && (!data || data.length === 0)" class="empty-state">
      <el-empty description="暂无趋势数据" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'

defineOptions({ name: 'AlarmTrendChart' })

// ======================= Props 定义 =======================

interface TrendDataItem {
  time: string
  totalCount: number
  emergencyCount?: number
  criticalCount?: number
  warningCount?: number
  infoCount?: number
}

const props = withDefaults(defineProps<{
  data: TrendDataItem[]
  loading?: boolean
}>(), {
  data: () => [],
  loading: false
})

// ======================= 状态定义 =======================

const chartRef = ref<HTMLElement>()
let chartInstance: echarts.ECharts | null = null

// ======================= 方法定义 =======================

/** 初始化图表 */
const initChart = () => {
  if (!chartRef.value) return
  
  chartInstance = echarts.init(chartRef.value)
  updateChart()
  
  // 监听窗口大小变化
  window.addEventListener('resize', handleResize)
}

/** 更新图表 */
const updateChart = () => {
  if (!chartInstance) return
  
  if (!props.data || props.data.length === 0) {
    chartInstance.clear()
    return
  }
  
  const xAxisData = props.data.map(item => item.time)
  const totalData = props.data.map(item => item.totalCount || 0)
  const emergencyData = props.data.map(item => item.emergencyCount || 0)
  const criticalData = props.data.map(item => item.criticalCount || 0)
  const warningData = props.data.map(item => item.warningCount || 0)
  const infoData = props.data.map(item => item.infoCount || 0)
  
  const option: echarts.EChartsOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
        label: {
          backgroundColor: '#6a7985'
        }
      }
    },
    legend: {
      data: ['总告警', '紧急', '严重', '警告', '信息'],
      bottom: 0
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: xAxisData,
      axisLabel: {
        formatter: (value: string) => {
          // 格式化时间显示
          if (value.includes(' ')) {
            // 包含时间的格式
            return value.split(' ')[1]?.substring(0, 5) || value
          }
          // 只有日期的格式
          return value.substring(5) // 去掉年份
        }
      }
    },
    yAxis: {
      type: 'value',
      minInterval: 1
    },
    series: [
      {
        name: '总告警',
        type: 'line',
        smooth: true,
        lineStyle: {
          width: 2,
          color: '#409eff'
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(64, 158, 255, 0.3)' },
            { offset: 1, color: 'rgba(64, 158, 255, 0.05)' }
          ])
        },
        itemStyle: {
          color: '#409eff'
        },
        data: totalData
      },
      {
        name: '紧急',
        type: 'line',
        smooth: true,
        lineStyle: {
          width: 2,
          color: '#f56c6c'
        },
        itemStyle: {
          color: '#f56c6c'
        },
        data: emergencyData
      },
      {
        name: '严重',
        type: 'line',
        smooth: true,
        lineStyle: {
          width: 2,
          color: '#e6a23c'
        },
        itemStyle: {
          color: '#e6a23c'
        },
        data: criticalData
      },
      {
        name: '警告',
        type: 'line',
        smooth: true,
        lineStyle: {
          width: 2,
          color: '#f2c037'
        },
        itemStyle: {
          color: '#f2c037'
        },
        data: warningData
      },
      {
        name: '信息',
        type: 'line',
        smooth: true,
        lineStyle: {
          width: 2,
          color: '#909399'
        },
        itemStyle: {
          color: '#909399'
        },
        data: infoData
      }
    ]
  }
  
  chartInstance.setOption(option)
}

/** 处理窗口大小变化 */
const handleResize = () => {
  chartInstance?.resize()
}

/** 销毁图表 */
const destroyChart = () => {
  if (chartInstance) {
    chartInstance.dispose()
    chartInstance = null
  }
  window.removeEventListener('resize', handleResize)
}

// ======================= 监听数据变化 =======================

watch(
  () => props.data,
  () => {
    nextTick(() => {
      updateChart()
    })
  },
  { deep: true }
)

// ======================= 生命周期 =======================

onMounted(() => {
  nextTick(() => {
    initChart()
  })
})

onUnmounted(() => {
  destroyChart()
})
</script>

<style lang="scss" scoped>
.alarm-trend-chart {
  width: 100%;
  height: 320px;
  position: relative;
  
  .chart-container {
    width: 100%;
    height: 100%;
  }
  
  .empty-state {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
  }
}
</style>
