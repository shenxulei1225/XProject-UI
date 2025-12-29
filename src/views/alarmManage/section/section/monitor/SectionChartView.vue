<template>
  <div class="section-chart-container">
    <div ref="chartRef" class="chart"></div>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts/core'
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent
} from 'echarts/components'
import { BarChart, LineChart } from 'echarts/charts'
import { CanvasRenderer } from 'echarts/renderers'
import type { Section } from '@/api/infra/tunnel/types'

// 注册必要的组件
echarts.use([
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  BarChart,
  LineChart,
  CanvasRenderer
])

const props = defineProps<{
  sections: Section[]
  selectedSectionId?: string | number
}>()

const emit = defineEmits<{
  (e: 'update:selectedSectionId', id: number | string | undefined): void
  (e: 'section-click', section: Section): void
}>()

const chartRef = ref<HTMLElement>()
let chart: echarts.ECharts | null = null

// 根据温度获取颜色
const getTemperatureColor = (temp: number) => {
  // 温度范围假设为 0-40°C
  const t = Math.min(Math.max(temp || 0, 0), 40)
  // 从蓝色 (0°C) 到红色 (40°C)
  const h = ((1 - t / 40) * 240).toString(10)
  return `hsl(${h}, 100%, 50%)`
}

// 初始化图表
const initChart = () => {
  if (!chartRef.value) return
  
  chart = echarts.init(chartRef.value)
  updateChart()
  
  // 添加点击事件
  chart.on('click', (params: any) => {
    if (params.componentType === 'series' && params.seriesType === 'bar') {
      const section = props.sections[params.dataIndex]
      if (section) {
        emit('update:selectedSectionId', section.id)
        emit('section-click', section)
      }
    }
  })
  
  // 窗口大小变化时调整图表大小
  const resizeObserver = new ResizeObserver(() => {
    chart?.resize()
  })
  resizeObserver.observe(chartRef.value)
  
  onUnmounted(() => {
    resizeObserver.disconnect()
    chart?.dispose()
  })
}

// 更新图表数据
const updateChart = () => {
  if (!chart) return
  
  const xAxisData = props.sections.map(s => s.name || `分区 ${s.id}`)
  const temperatureData = props.sections.map(s => s.temperature || 0)
  const oxygenData = props.sections.map(s => s.o2Level || 0)
  // 将CO2百分比直接转换为ppm (0.04% = 400ppm)
  const co2Data = props.sections.map(s => (s.co2Level || 0) * 10000)
  
  // 标记超出正常范围的数据点
  const markAreas = []
  let inWarningZone = false
  co2Data.forEach((value, index) => {
    if (value > 1000 && !inWarningZone) {
      markAreas.push([
        { xAxis: index - 0.5, itemStyle: { color: 'rgba(255, 0, 0, 0.1)' } },
        { xAxis: index + 0.5 }
      ])
      inWarningZone = true
    } else if (value <= 1000 && inWarningZone) {
      markAreas[markAreas.length - 1][1] = { xAxis: index - 0.5 }
      inWarningZone = false
    }
  })
  
  // 如果最后一个点仍在警告区域，确保区域正确闭合
  if (inWarningZone) {
    markAreas[markAreas.length - 1][1] = { xAxis: co2Data.length - 0.5 }
  }
  
  // 生成温度颜色
  const colors = temperatureData.map(temp => getTemperatureColor(temp))
  
  const option: echarts.EChartsOption = {
    grid: {
      left: '3%',
      right: '15%',
      top: '10%',
      bottom: '10%',
      containLabel: true
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow',
        label: {
          show: true
        }
      },
      formatter: (params: any) => {
        const section = props.sections[params[0].dataIndex]
        if (!section) return ''
        
        return [
          `分区: ${section.name || section.id}`,
          `温度: ${section.temperature || 0}°C`,
          `氧气: ${section.o2Level || 0}%`,
          `二氧化碳: ${((section.co2Level || 0) * 10000).toFixed(0)} ppm`,
          section.co2Level > 0.1 ? '⚠️ 二氧化碳浓度过高' : ''
        ].filter(Boolean).join('<br/>')
      }
    },
    legend: {
      data: ['温度', '氧气浓度', '二氧化碳浓度'],
      bottom: 0,
      left: 'center',
      itemWidth: 12,
      itemHeight: 8,
      textStyle: {
        fontSize: 12
      },
      padding: [8, 20],
      itemGap: 16
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '12%', // 增加底部间距，为图例和滑块留出空间
      top: '10%',   // 增加顶部间距
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: xAxisData,
      axisLabel: {
        interval: 0,
        rotate: 45
      },
      axisPointer: {
        type: 'shadow'
      }
    },
    yAxis: [
      {
        type: 'value',
        name: '温度 (°C)',
        position: 'left',
        min: 0,
        max: 200,
        interval: 40,
        axisLine: {
          show: true,
          lineStyle: {
            color: '#ff9f43',
            width: 1
          }
        },
        axisLabel: {
          formatter: (value: number) => value % 40 === 0 ? `${value}°C` : '',
          color: '#ff9f43',
          fontSize: 12
        },
        // 添加次刻度线
        minorTick: {
          show: true,
          splitNumber: 4
        },
        minorSplitLine: {
          show: true,
          lineStyle: {
            type: 'dotted',
            color: '#f0f0f0',
            opacity: 0.5
          }
        },
        splitLine: {
          show: true,
          lineStyle: {
            type: 'dashed',
            color: '#e8e8e8',
            opacity: 0.5
          }
        }
      },
      {
        type: 'value',
        name: '氧气浓度',
        nameTextStyle: {
          color: '#1890FF',
          padding: [0, 0, 0, 40] // 增加右侧内边距
        },
        position: 'right',
        min: 15,
        max: 25,
        offset: 0,
        axisLine: {
          show: true,
          lineStyle: {
            color: '#1890FF',
            width: 1
          }
        },
        axisLabel: {
          formatter: '{value}%',
          color: '#1890FF',
          fontSize: 11,
          margin: 2 // 减小标签间距
        },
        splitLine: {
          show: false
        }
      },
      {
        type: 'value',
        name: '二氧化碳浓度 (ppm)',
        nameTextStyle: {
          color: '#722ED1',
          padding: [0, 0, 0, 60]
        },
        position: 'right',
        min: 0,
        max: 2000, // 扩大范围到2000ppm
        offset: 60,
        axisLine: {
          show: true,
          lineStyle: {
            color: '#722ED1',
            width: 1
          }
        },
        axisLabel: {
          formatter: (value: number) => `${value} ppm`, // 直接显示实际ppm值
          color: '#722ED1',
          fontSize: 11,
          margin: 2 // 减小标签间距
        },
        splitLine: {
          show: false
        },
        // 添加参考线
        splitLine: {
          show: true,
          lineStyle: {
            type: 'dashed',
            color: '#722ED1',
            opacity: 0.3
          },
          // 添加1000ppm的参考线
          markLine: {
            silent: true,
            data: [{
              yAxis: 1000, // 1000ppm 安全限值
              lineStyle: {
                type: 'dashed',
                color: '#722ED1',
                width: 1.5
              },
              label: {
                show: true,
                position: 'end',
                formatter: '安全限值: 1000 ppm',
                color: '#722ED1',
                fontSize: 11,
                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                borderColor: '#d3adf7',
                borderWidth: 1,
                borderRadius: 4,
                padding: [2, 4]
              }
            }]
          }
        }
      }
    ],
    dataZoom: [
      {
        type: 'inside',
        xAxisIndex: 0,
        filterMode: 'filter'
      },
      {
        type: 'slider',
        xAxisIndex: 0,
        filterMode: 'filter',
        bottom: '5%',
        height: 20
      }
    ],
    series: [
      {
        name: '温度',
        type: 'bar',
        barWidth: '40%',
        barGap: '10%',
        barCategoryGap: '20%',
        yAxisIndex: 0,
        data: temperatureData.map((value, index) => ({
          value,
          itemStyle: {
            color: colors[index],
            borderColor: '#fff',
            borderWidth: 1,
            shadowColor: 'rgba(0, 0, 0, 0.1)',
            shadowBlur: 4,
            shadowOffsetX: 0,
            shadowOffsetY: 2
          }
        })),
        label: {
          show: true,
          position: 'top',
          distance: 5,
          formatter: (params: any) => {
            return `${params.value}°C`;
          },
          color: '#333',
          fontSize: 11,
          fontWeight: 'bold',
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          borderColor: '#ddd',
          borderWidth: 1,
          borderRadius: 4,
          padding: [2, 4]
        },
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color: (params: any) => {
            const colorStops = [
              { offset: 0, color: colors[params.dataIndex] },
              { offset: 0.7, color: colors[params.dataIndex] },
              { offset: 1, color: '#fff' }
            ];
            return new echarts.graphic.LinearGradient(0, 0, 0, 1, colorStops);
          }
        },
        emphasis: {
          itemStyle: {
            shadowColor: 'rgba(0, 0, 0, 0.3)',
            shadowBlur: 8,
            shadowOffsetX: 0,
            shadowOffsetY: 3
          }
        }
      },
      // 参考线 - 正常氧气浓度
      {
        name: '正常氧气浓度',
        type: 'line',
        yAxisIndex: 1,
        symbol: 'none',
        lineStyle: {
          type: 'dashed',
          width: 1.5,
          color: '#52c41a',
          opacity: 0.7
        },
        markLine: {
          silent: true,
          data: [{
            yAxis: 21, // 正常氧气浓度21%
            lineStyle: {
              type: 'dashed',
              color: '#52c41a',
              width: 1.5
            },
            label: {
              show: true,
              position: 'end',
              formatter: '正常: 21%',
              color: '#52c41a',
              fontSize: 11,
              backgroundColor: 'rgba(255, 255, 255, 0.9)',
              borderColor: '#d9f7be',
              borderWidth: 1,
              borderRadius: 4,
              padding: [2, 4]
            }
          }]
        }
      },
      // 氧气浓度曲线
      {
        name: '氧气浓度',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        yAxisIndex: 1,
        label: {
          show: true,
          position: 'top',
          distance: 5,
          color: '#13C2C2',
          fontSize: 11,
          backgroundColor: 'transparent',
          borderColor: 'transparent',
          borderWidth: 0,
          shadowColor: 'transparent',
          padding: 0,
          formatter: (params: any) => {
            const data = oxygenData;
            const isExtreme = params.dataIndex === 0 || 
                          params.dataIndex === data.length - 1 ||
                          (params.dataIndex > 0 && 
                           params.dataIndex < data.length - 1 &&
                           (data[params.dataIndex] >= Math.max(...data) || 
                            data[params.dataIndex] <= Math.min(...data)));
            return isExtreme ? `${data[params.dataIndex].toFixed(1)}%` : '';
          }
        },
        lineStyle: {
          width: 2.5,
          color: '#13C2C2',
          type: 'solid',
          shadowColor: 'rgba(19, 194, 194, 0.3)',
          shadowBlur: 8,
          shadowOffsetY: 3,
          opacity: 0.8
        },
        itemStyle: {
          color: '#13C2C2',
          borderWidth: 1,
          borderColor: '#fff',
          shadowBlur: 5,
          shadowColor: '#13C2C2',
          shadowOffsetY: 2,
          opacity: 0.8
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(19, 194, 194, 0.2)' },
            { offset: 1, color: 'rgba(19, 194, 194, 0.05)' }
          ])
        },
        data: oxygenData
      },
      // 二氧化碳浓度曲线（显示为ppm）
      {
        name: '二氧化碳浓度',
        type: 'line',
        smooth: true,
        symbol: 'diamond',
        symbolSize: 8,
        yAxisIndex: 2,
        lineStyle: (params: any) => ({
          width: 2.5,
          color: co2Data[params.dataIndex] > 1000 ? '#ff4d4f' : '#722ED1',
          type: co2Data[params.dataIndex] > 1000 ? 'solid' : 'dashed',
          shadowColor: co2Data[params.dataIndex] > 1000 ? 'rgba(255, 77, 79, 0.3)' : 'rgba(114, 46, 209, 0.3)',
          shadowBlur: 8,
          shadowOffsetY: 3
        }),
        itemStyle: (params: any) => ({
          color: co2Data[params.dataIndex] > 1000 ? '#ff4d4f' : '#722ED1',
          borderWidth: 2,
          borderColor: '#fff'
        }),
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(114, 46, 209, 0.3)' },
            { offset: 1, color: 'rgba(114, 46, 209, 0.1)' }
          ])
        },
        emphasis: {
          lineStyle: {
            width: 4,
            shadowBlur: 10
          },
          itemStyle: {
            borderWidth: 3,
            shadowBlur: 5
          }
        },
        data: co2Data,
        // 添加数据标签
        label: {
          show: true,
          position: 'bottom',
          distance: 5,
          formatter: (params: any) => {
            // 只显示极值点和超过1000ppm的点
            const data = co2Data;
            const value = parseFloat(params.value);
            const isExtreme = params.dataIndex === 0 || 
                           params.dataIndex === data.length - 1 ||
                           value > 1000 ||
                           (params.dataIndex > 0 && 
                            params.dataIndex < data.length - 1 &&
                            (parseFloat(data[params.dataIndex]) >= Math.max(...data.map(Number)) || 
                             parseFloat(data[params.dataIndex]) <= Math.min(...data.map(Number))));
            return isExtreme ? `${value} ppm` : '';
          },
          color: '#722ED1',
          fontWeight: 'bold',
          fontSize: 11,
          offset: [0, 12],
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          borderColor: '#d3adf7',
          borderWidth: 1,
          borderRadius: 4,
          padding: [2, 4],
          textBorderColor: 'transparent',
          textBorderWidth: 0
        }
      }
    ]
  }
  
  chart.setOption(option, true)
}

// 监听数据变化
watch(() => props.sections, () => {
  updateChart()
}, { deep: true })

onMounted(() => {
  nextTick(() => {
    initChart()
  })
})

// 导出方法，供父组件调用
const resize = () => {
  chart?.resize()
}

defineExpose({
  resize
})
</script>

<style scoped>


/* 响应式调整 */
@media (width <= 768px) {
  .chart {
    height: 400px;
  }
}

.section-chart-container {
  width: 100%;
  height: 100%;
  padding: 16px;
  box-sizing: border-box;
}

.chart {
  width: 100%;
  height: 500px;
  min-height: 300px;
}
</style>
