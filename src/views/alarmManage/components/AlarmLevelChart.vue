<template>
  <div v-loading="loading" class="alarm-level-chart">
    <div ref="chartRef" class="chart-container"></div>
    <div v-if="!loading && (!data || data.length === 0)" class="empty-state">
      <el-empty description="暂无级别数据" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'

defineOptions({ name: 'AlarmLevelChart' })

// ======================= Props 定义 =======================

interface LevelDataItem {
  name: string
  value: number
  level?: string
}

const props = withDefaults(defineProps<{
  data: LevelDataItem[]
  loading?: boolean
}>(), {
  data: () => [],
  loading: false
})

// ======================= 状态定义 =======================

const chartRef = ref<HTMLElement>()
let chartInstance: echarts.ECharts | null = null

// 告警级别颜色映射
const levelColorMap: Record<string, string> = {
  'EMERGENCY': '#f56c6c',
  'CRITICAL': '#e6a23c',
  'WARNING': '#f2c037',
  'INFO': '#409eff',
  '紧急': '#f56c6c',
  '严重': '#e6a23c',
  '警告': '#f2c037',
  '信息': '#409eff'
}

// ======================= 方法定义 =======================

/** 获取级别颜色 */
const getLevelColor = (name: string, level?: string): string => {
  if (level && levelColorMap[level]) {
    return levelColorMap[level]
  }
  if (levelColorMap[name]) {
    return levelColorMap[name]
  }
  return '#909399'
}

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
  
  const xAxisData = props.data.map(item => item.name)
  const seriesData = props.data.map(item => ({
    value: item.value,
    itemStyle: {
      color: getLevelColor(item.name, item.level),
      borderRadius: [4, 4, 0, 0]
    }
  }))
  
  const option: echarts.EChartsOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      },
      formatter: (params: any) => {
        const data = params[0]
        return `${data.name}<br/>数量: ${data.value}`
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '10%',
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: xAxisData,
      axisTick: {
        alignWithLabel: true
      },
      axisLabel: {
        interval: 0,
        rotate: 0
      }
    },
    yAxis: {
      type: 'value',
      minInterval: 1
    },
    series: [
      {
        name: '告警数量',
        type: 'bar',
        barWidth: '50%',
        data: seriesData,
        label: {
          show: true,
          position: 'top',
          formatter: '{c}'
        }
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
.alarm-level-chart {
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
