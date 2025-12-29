<template>
  <div class="rack-usage-chart">
    <!-- <div class="chart-header">
      <div class="title">托架利用率</div>
      <div class="total">{{ totalUsage }}<span class="unit">%</span></div>
    </div> -->
    <div class="chart-body">
      <Echart height="100%" :options="chartOptions" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import type { EChartsOption } from 'echarts'
import echarts from '@/plugins/echarts'
import Echart from '@/components/Echart/src/Echart.vue'

defineOptions({ name: 'HorizontalBarChart' })

const usageData = ref([
  { name: '照明系统', value: 4 },
  { name: '监控与警报', value: 8 },
  { name: '消防系统', value: 6 },
  { name: '通风系统', value: 2 },
  { name: '供电系统', value: 3 },
  { name: '给水排水', value: 4 },
])

// 总利用率（可按需改为计算值）
const totalUsage = computed(() => 35)

// 数据最大值用于动态设置横坐标最大值
const maxUsage = computed(() => {
  const values = usageData.value.map(item => item.value)
  return values.length ? Math.max(...values) : 0
})

const barColor = new echarts.graphic.LinearGradient(0, 0, 1, 0, [
  // 左侧半透明，右侧完全不透明
  { offset: 0, color: '#2F373F' },
  { offset: 1, color: '#4DA5F5' }
])

const chartOptions = computed<EChartsOption>(() => ({
  grid: {
    left: 10,
    right: 40,
    top: 10,
    bottom: 10,
    containLabel: true
  },
  xAxis: {
    type: 'value',
    max: maxUsage.value,
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: {
      show: false,
      lineStyle: { color: 'rgba(255,255,255,0.08)' }
    },
    axisLabel: {
      show: false,
      color: '#A8A7A6',
      formatter: '{value}%'
    }
  },
  yAxis: {
    type: 'category',
    inverse: true,
    data: usageData.value.map(item => item.name),
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: '#a8a7a6' }
  },
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    formatter: (params: any) => {
      const item = params[0]
      return `${item.name}: ${item.value}%`
    }
  },
  series: [
    {
      type: 'bar',
      data: usageData.value.map(item => item.value),
      barWidth: 14,
      itemStyle: {
        borderRadius: [10, 10, 10, 10],
        color: barColor
      },
      label: {
        show: true,
        position: 'right',
        formatter: '{c}',
        color: '#E5E7EB'
      }
    }
  ]
}))
</script>

<style lang="scss" scoped>
.rack-usage-chart {
  height: 320px;
  padding: 20px;
  background-color: rgba(0, 0, 0, 0.6); 
  backdrop-filter: blur(7px);
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;

  .chart-header {
    display: flex;
    align-items: baseline;
    // justify-content: space-between;
    // margin-bottom: 12px;

    .title {
      font-size: 16px;
      color: #e5e7eb;
      letter-spacing: 1px;
      color: #a8a7a6;
    }

    .total {
      font-size: 28px;
      font-weight: 700;
      color: #6cf0c8;
      margin-left: 20px;

      .unit {
        font-size: 16px;
        font-weight: 400;
        margin-left: 4px;
        color: #a8a7a6;
      }
    }
  }

  .chart-body {
    flex: 1;
    min-height: 0;
  }
}
</style>

