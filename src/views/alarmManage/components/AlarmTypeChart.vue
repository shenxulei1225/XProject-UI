<template>
  <div v-loading="loading" class="alarm-type-chart">
    <div ref="chartRef" class="chart-container"></div>
    <div v-if="!loading && (!data || data.length === 0)" class="empty-state">
      <el-empty description="暂无分布数据" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'

defineOptions({ name: 'AlarmTypeChart' })

// ======================= Props 定义 =======================

interface DistributionDataItem {
  name: string
  value: number
  percentage?: number
}

const props = withDefaults(defineProps<{
  data: DistributionDataItem[]
  loading?: boolean
}>(), {
  data: () => [],
  loading: false
})

// ======================= 状态定义 =======================

const chartRef = ref<HTMLElement>()
let chartInstance: echarts.ECharts | null = null

// 颜色配置
const colorPalette = [
  '#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#909399',
  '#00d4ff', '#ff6b6b', '#feca57', '#48dbfb', '#ff9ff3'
]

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
  
  const chartData = props.data.map((item, index) => ({
    name: item.name,
    value: item.value,
    itemStyle: {
      color: colorPalette[index % colorPalette.length]
    }
  }))
  
  const option: echarts.EChartsOption = {
    tooltip: {
      trigger: 'item',
      formatter: (params: any) => {
        const { name, value, percent } = params
        return `${name}<br/>数量: ${value}<br/>占比: ${percent}%`
      }
    },
    legend: {
      type: 'scroll',
      orient: 'vertical',
      right: 10,
      top: 20,
      bottom: 20,
      formatter: (name: string) => {
        const item = props.data.find(d => d.name === name)
        if (item) {
          return `${name} (${item.value})`
        }
        return name
      }
    },
    series: [
      {
        name: '告警类型',
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 4,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: false,
          position: 'center'
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 16,
            fontWeight: 'bold',
            formatter: (params: any) => {
              return `${params.name}\n${params.value}`
            }
          }
        },
        labelLine: {
          show: false
        },
        data: chartData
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
.alarm-type-chart {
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
