<template>
  <div class="rack-usage-chart">
    <div class="chart-header">
      <div class="title">托架利用率</div>
      <div class="total">{{ totalUsage }}%<span class="unit"></span></div>
    </div>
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
  { name: '电力电缆', value: 23 },
  { name: '信息管线', value: 13 },
  { name: '市政给水管', value: 14 },
  { name: '通信光缆', value: 18 },
  { name: '燃气管道', value: 12 },
  { name: '雨水管线', value: 9 },
  { name: '热力管道', value: 11 }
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
  { offset: 0, color: 'rgba(56, 203, 165, 0)' },
  { offset: 0.2, color: 'rgba(104, 243, 200, 0.18)' },
  { offset: 1, color: 'rgba(56, 203, 165, 1)' }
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
        borderRadius: [0, 10, 10, 0],
        color: barColor
      },
      // 这个系列只负责显示柱子本身，不再显示数值标签
      label: {
        show: false
      }
    },
    {
      // 透明柱子系列，只用于在最右侧统一显示百分比
      type: 'bar',
      data: usageData.value.map(() => 100),
      barWidth: 14,
      barGap: '-100%',
      itemStyle: {
        color: 'transparent'
      },
      label: {
        show: true,
        position: 'right',
        formatter: (params: any) => {
          const value = usageData.value[params.dataIndex]?.value ?? 0
          return `${value}%`
        },
        color: '#E5E7EB'
      },
      z: 10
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
      font-size: 26px;
      font-weight: 600;
      color: #6cf0c8;
      margin-left: 20px;

      .unit {
        font-size: 16px;
        font-weight: 400;
        margin-left: 4px;
        color: #6cf0c8;
      }
    }
  }

  .chart-body {
    flex: 1;
    min-height: 0;
  }
}
</style>

