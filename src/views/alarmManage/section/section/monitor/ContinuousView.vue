<template>
  <div class="continuous-view">
    <!-- 新增的图表容器 -->
    <div class="chart-container" v-if="showChart">
      <div ref="chartRef" class="chart"></div>
    </div>
    <div class="view-actions">
      <el-radio-group v-model="viewMode" size="small">
        <el-radio-button label="detailed">详细模式</el-radio-button>
        <el-radio-button label="compact">紧凑模式</el-radio-button>
      </el-radio-group>
      <el-radio-group v-model="direction" size="small" class="ml-2">
        <el-radio-button label="horizontal">{{ t('tunnel.section.viewMode.horizontal') }}</el-radio-button>
        <el-radio-button label="vertical">{{ t('tunnel.section.viewMode.vertical') }}</el-radio-button>
      </el-radio-group>
      <div class="zoom-controls">
        <el-button-group size="small">
          <el-tooltip :content="t('common.zoomIn')" placement="top">
            <el-button :icon="ZoomIn" @click="handleZoomIn" :disabled="internalZoomLevel >= 2" />
          </el-tooltip>
          <el-tooltip :content="t('common.zoomOut')" placement="top">
            <el-button :icon="ZoomOut" @click="handleZoomOut" :disabled="internalZoomLevel <= 0.5" />
          </el-tooltip>
          <el-tooltip :content="t('common.resetZoom')" placement="top">
            <el-button :icon="RefreshRight" @click="handleResetZoom" />
          </el-tooltip>
        </el-button-group>
      </div>
    </div>
    
    <div class="view-container" ref="container" @wheel.prevent="handleWheel">
      <div class="sections-container" :style="containerStyle">
        <div
          v-for="(section, index) in sections" 
          :key="section.id"
          class="connected-section"
          :class="[
            `status-${section.status || 3}`,
            { 'is-selected': section.id === selectedSectionId },
            `zoom-${zoomLevel}`,
            viewMode
          ]"
          :style="getSectionStyle(section, index)"
          @click="handleSectionClick(section.id)"
        >
          <div class="section-content">
            <template v-if="viewMode === 'detailed'">
              <div class="section-info">
                <div class="section-name">{{ section.name }}</div>
                <div class="section-details">
                  <span>ID: {{ section.id }}</span>
                  <span>{{ section.length }}m</span>
                </div>
              </div>
              <div class="section-metrics">
                <div class="metric">
                  <el-icon><Sunny /></el-icon>
                  <span>{{ section.temperature || '--' }}°C</span>
                </div>
                <div class="metric">
                  <el-icon><Drizzling /></el-icon>
                  <span>{{ section.humidity || '--' }}%</span>
                </div>
                <div class="gas-metrics">
                  <div class="gas-metric o2-metric">
                    <el-icon><WindPower /></el-icon>
                    <div class="gas-bar">
                      <div 
                        class="gas-level o2-level" 
                        :style="{ width: getGasLevel(section.o2Level, 15, 25) + '%' }"
                      ></div>
                      <span>{{ section.o2Level !== undefined ? section.o2Level.toFixed(1) : '--' }}%</span>
                    </div>
                  </div>
                  <div class="gas-metric co2-metric">
                    <el-icon><WarningFilled /></el-icon>
                    <div class="gas-bar">
                      <div 
                        class="gas-level co2-level" 
                        :style="{ width: getGasLevel(section.co2Level, 0, 1) * 2 + '%' }"
                      ></div>
                      <span>{{ section.co2Level !== undefined ? section.co2Level.toFixed(2) : '--' }}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </template>
            <template v-else-if="viewMode === 'compact'">
              <div class="compact-section" :style="getTemperatureStyle(section.temperature)">
                <div class="section-name">{{ section.name }}</div>
                <div class="section-details">
                  <div class="temperature">{{ section.temperature ? Math.round(section.temperature) : '--' }}°C</div>
                  <div class="gas-levels">
                    <div class="gas-bar-container">
                      <span class="gas-label">O₂</span>
                      <div class="gas-bar">
                        <div 
                          class="gas-level o2-level" 
                          :style="{ width: getGasLevel(section.o2Level, 15, 25) + '%' }"
                        ></div>
                        <span class="gas-value">{{ section.o2Level !== undefined ? section.o2Level.toFixed(1) : '--' }}%</span>
                      </div>
                    </div>
                    <div class="gas-bar-container">
                      <span class="gas-label">CO₂</span>
                      <div class="gas-bar">
                        <div 
                          class="gas-level co2-level" 
                          :style="{ width: getGasLevel(section.co2Level, 0, 1) * 2 + '%' }"
                        ></div>
                        <span class="gas-value">{{ section.co2Level !== undefined ? section.co2Level.toFixed(2) : '--' }}%</span>
                      </div>
                    </div>
                  </div>
                  <div class="section-length">{{ section.length }}m</div>
                </div>
              </div>
            </template>

          </div>
          <div class="section-connector" v-if="index < sections.length - 1">
            <div class="connector-line"></div>
            <div class="connector-arrow">→</div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 图例 -->
    <div class="legend" v-if="viewMode === 'compact'">
      <div class="legend-item">
        <div class="legend-color" style="background: linear-gradient(to right, #1e90ff, #ff6b6b);"></div>
        <span>温度</span>
      </div>
      <div class="legend-item">
        <div class="legend-color o2-bar"></div>
        <span>氧气</span>
      </div>
      <div class="legend-item">
        <div class="legend-color co2-bar"></div>
        <span>二氧化碳</span>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch, onBeforeUnmount as onBeforeUnmountVue } from 'vue'
import { useI18n } from 'vue-i18n'
import * as echarts from 'echarts/core'
import { LineChart, BarChart } from 'echarts/charts'
import {
  TooltipComponent,
  GridComponent,
  LegendComponent,
  DataZoomComponent
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

// 注册必要的组件
echarts.use([
  LineChart,
  BarChart,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  DataZoomComponent,
  CanvasRenderer
])

let chart: echarts.ECharts | null = null
import { ZoomIn, ZoomOut, RefreshRight, Sunny, Drizzling, WindPower, WarningFilled } from '@element-plus/icons-vue'
import type { Section } from '../components/types'

// 生成模拟的区间数据
const generateMockSections = (count = 10): Section[] => {
  const sections: Section[] = []
  const baseNames = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']
  const statuses: (0 | 1 | 2 | 3)[] = [0, 0, 0, 0, 1, 1, 2, 0, 0, 3] // 状态分布
  
  for (let i = 0; i < count; i++) {
    // 基础值
    const temp = Math.round((Math.random() * 25 + 10) * 10) / 10  // 10-35°C
    const o2 = Math.round((Math.random() * 5 + 18) * 10) / 10     // 18-23%
    const co2 = Math.round((Math.random() * 0.5 + 0.02) * 100) / 100 // 0.02-0.52%
    
    // 随机生成一些异常点
    const isAbnormal = Math.random() > 0.8
    let finalO2 = o2
    let finalCO2 = co2
    
    if (isAbnormal) {
      if (Math.random() > 0.5) {
        finalO2 = Math.round((Math.random() * 3 + 15) * 10) / 10  // 低氧 15-18%
      } else {
        finalCO2 = Math.round((Math.random() * 0.5 + 0.5) * 100) / 100 // 高二氧化碳 0.5-1%
      }
    }
    
    // 设置状态
    let status: 0 | 1 | 2 | 3 = statuses[i % statuses.length]
    if (temp > 35 || finalO2 < 19.5 || finalCO2 > 0.5) {
      status = 2  // 危险
    } else if (temp > 30 || finalO2 < 20 || finalCO2 > 0.3) {
      status = 1  // 警告
    }
    
    sections.push({
      id: `section-${i + 1}`,
      name: `区间${baseNames[i % baseNames.length]}-${Math.floor(i / baseNames.length) + 1}`,
      code: `SEC-${String(i + 1).padStart(3, '0')}`,
      temperature: temp,
      humidity: Math.round((Math.random() * 40 + 40) * 10) / 10, // 40-80%
      o2Level: finalO2,
      co2Level: finalCO2,
      status,
      length: Math.round(Math.random() * 500 + 100), // 100-600m
      updateTime: new Date().toISOString(),
      createTime: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString()
    } as Section)
  }
  
  return sections
}

// 更新单个区间的数据
const updateSectionData = (section: Section): Section => {
  const tempChange = (Math.random() - 0.5) * 2 // -1 到 1 的变化
  const o2Change = (Math.random() - 0.5) * 0.5 // -0.25 到 0.25 的变化
  const co2Change = (Math.random() - 0.5) * 0.05 // -0.025 到 0.025 的变化
  
  let newTemp = section.temperature + tempChange
  let newO2 = (section.o2Level || 20) + o2Change
  let newCO2 = (section.co2Level || 0.04) + co2Change
  
  // 确保值在合理范围内
  newTemp = Math.max(10, Math.min(40, newTemp))
  newO2 = Math.max(15, Math.min(25, newO2))
  newCO2 = Math.max(0.02, Math.min(1, newCO2))
  
  // 随机生成一些异常点 (5% 的概率)
  if (Math.random() > 0.95) {
    if (Math.random() > 0.5) {
      newO2 = Math.random() * 3 + 15 // 15-18%
    } else {
      newCO2 = Math.random() * 0.5 + 0.5 // 0.5-1%
    }
  }
  
  // 更新状态
  let status = section.status
  if (newTemp > 35 || newO2 < 19.5 || newCO2 > 0.5) {
    status = 2  // 危险
  } else if (newTemp > 30 || newO2 < 20 || newCO2 > 0.3) {
    status = 1  // 警告
  } else {
    status = 0  // 正常
  }
  
  return {
    ...section,
    temperature: parseFloat(newTemp.toFixed(1)),
    o2Level: parseFloat(newO2.toFixed(1)),
    co2Level: parseFloat(newCO2.toFixed(3)),
    status,
    updateTime: new Date().toISOString()
  }
}

const props = withDefaults(defineProps<{
  sections?: Section[]
  selectedSectionId?: string
  zoomLevel?: number
  useMockData?: boolean
}>(), {
  zoomLevel: 1,
  useMockData: false
})

// 视图模式：compact(紧凑模式) 或 detailed(详细模式)
const viewMode = ref<'compact' | 'detailed'>('compact')

const emit = defineEmits<{
  (e: 'select', section: Section): void
  (e: 'dblclick', section: Section): void
  (e: 'zoom-in'): void
  (e: 'zoom-out'): void
  (e: 'zoom-reset'): void
}>()

const { t } = useI18n()

// 使用模拟数据或props中的数据
const localSections = ref<Section[]>([])
const chartRef = ref<HTMLElement | null>(null)
const showChart = ref(true)

// 初始化数据
const initData = () => {
  if (props.useMockData) {
    localSections.value = generateMockSections(12)
  } else if (props.sections) {
    localSections.value = [...props.sections]
  }
  
  // 初始化图表
  nextTick(() => {
    initChart()
  })
}

// 初始化图表
const initChart = () => {
  if (!chartRef.value) return
  
  // 销毁现有图表
  if (chart) {
    chart.dispose()
  }
  
  // 初始化新图表
  chart = echarts.init(chartRef.value)
  updateChart()
  
  // 监听窗口大小变化
  window.addEventListener('resize', handleResize)
}

// 更新图表数据
const updateChart = () => {
  if (!chart || !localSections.value.length) return
  
  const xData = localSections.value.map(section => section.name)
  const tempData = localSections.value.map(section => section.temperature || 0)
  const o2Data = localSections.value.map(section => (section.o2Level || 0) * 4) // 缩放氧气数据
  const co2Data = localSections.value.map(section => (section.co2Level || 0) * 100) // 缩放二氧化碳数据
  
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
        label: {
          backgroundColor: '#6a7985'
        }
      },
      formatter: function(params: any[]) {
        let result = `${params[0].name}<br/>`
        params.forEach((item) => {
          let value = item.value
          if (item.seriesName.includes('氧气')) {
            value = (value / 4).toFixed(1) + '%'
          } else if (item.seriesName.includes('二氧化碳')) {
            value = (value / 100).toFixed(2) + '%'
          } else {
            value = value + '°C'
          }
          result += `${item.marker} ${item.seriesName}: ${value}<br/>`
        })
        return result
      }
    },
    legend: {
      data: ['温度', '氧气浓度', '二氧化碳浓度']
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: xData
    },
    yAxis: [
      {
        type: 'value',
        name: '温度 (°C)',
        position: 'left',
        axisLine: {
          show: true
        },
        axisLabel: {
          formatter: '{value}°C'
        }
      },
      {
        type: 'value',
        name: '气体浓度',
        position: 'right',
        axisLine: {
          show: true
        },
        axisLabel: {
          formatter: function(value: number) {
            if (value <= 100) {
              return (value / 4).toFixed(0) + '%' // 氧气
            } else {
              return (value / 100).toFixed(2) + '%' // 二氧化碳
            }
          }
        },
        splitLine: {
          show: false
        }
      }
    ],
    series: [
      {
        name: '温度',
        type: 'line',
        smooth: true,
        data: tempData,
        itemStyle: {
          color: '#ff9f43'
        },
        lineStyle: {
          width: 3
        }
      },
      {
        name: '氧气浓度',
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        data: o2Data,
        itemStyle: {
          color: '#36a3f7'
        },
        lineStyle: {
          width: 3
        }
      },
      {
        name: '二氧化碳浓度',
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        data: co2Data,
        itemStyle: {
          color: '#f56c6c'
        },
        lineStyle: {
          width: 3,
          type: 'dashed'
        }
      }
    ],
    dataZoom: [
      {
        type: 'inside',
        start: 0,
        end: 100
      },
      {
        start: 0,
        end: 100
      }
    ]
  }
  
  chart.setOption(option, true)
}

// 处理窗口大小变化
const handleResize = () => {
  if (chart) {
    chart.resize()
  }
}

// 更新数据
const updateData = () => {
  if (!props.useMockData) return
  
  localSections.value = localSections.value.map(section => 
    Math.random() > 0.7 ? updateSectionData(section) : section
  )
  
  // 更新图表
  updateChart()
}

// 启动定时更新
let updateTimer: number | null = null
const startAutoUpdate = () => {
  if (updateTimer) clearInterval(updateTimer)
  if (props.useMockData) {
    updateTimer = window.setInterval(updateData, 5000)
  }
}

// 内部缩放级别
const internalZoomLevel = ref(props.zoomLevel)

// 监听外部 zoomLevel 变化
watch(() => props.zoomLevel, (newVal, oldVal) => {
  if (newVal !== oldVal) {
    internalZoomLevel.value = newVal
    // 保存当前滚动位置
    saveScrollPosition()
    // 恢复滚动位置
    nextTick(() => {
      restoreScrollPosition()
    })
  }
})

const container = ref<HTMLElement | null>(null)
const direction = ref<'horizontal' | 'vertical'>('horizontal')
const scrollPosition = ref({ left: 0, top: 0 })

// 容器样式
const containerStyle = computed(() => {
  const itemWidth = viewMode.value === 'compact' ? 180 : 240
  const itemHeight = viewMode.value === 'compact' ? 100 : 150
  
  return {
    transform: `scale(${internalZoomLevel.value})`,
    transformOrigin: '0 0',
    width: direction.value === 'horizontal' 
      ? `${props.sections.length * itemWidth}px` 
      : '100%',
    height: direction.value === 'vertical' 
      ? `${props.sections.length * itemHeight}px` 
      : '100%',
    display: direction.value === 'horizontal' ? 'flex' : 'block',
    flexDirection: direction.value === 'horizontal' ? 'row' : 'column',
    gap: '16px',
    padding: '16px'
  }
})

// 获取温度对应的颜色
const getTemperatureColor = (temp?: number) => {
  if (temp === undefined || temp === null) return '#909399'
  
  // 温度范围：0-40°C，蓝色到红色渐变
  const t = Math.max(0, Math.min(40, temp))
  const r = Math.round(255 * (t / 40))
  const b = Math.round(255 * (1 - t / 40))
  return `rgb(${r}, 100, ${b})`
}

// 获取温度样式
const getTemperatureStyle = (temp?: number) => {
  const color = getTemperatureColor(temp)
  return {
    background: `linear-gradient(to right, ${color}, ${color}80)`
  }
}

// 获取气体水平百分比
const getGasLevel = (value?: number, min: number = 0, max: number = 100) => {
  if (value === undefined || value === null) return 0
  // 确保返回值在0-100之间
  const level = ((value - min) / (max - min)) * 100
  return Math.min(100, Math.max(0, level))
}

// 获取分区样式
const getSectionStyle = (section: Section, index: number) => {
  const baseStyle = {
    backgroundColor: getStatusColor(section.status, 0.1),
    borderColor: getStatusColor(section.status, 0.7),
    flex: direction.value === 'horizontal' ? '1' : '0 0 auto',
    margin: direction.value === 'horizontal' 
      ? '0 5px 0 0' 
      : '0 0 5px 0',
    height: direction.value === 'horizontal' ? '100%' : '120px',
    width: direction.value === 'horizontal' ? '200px' : '100%'
  }
  
  return baseStyle
}

// 根据状态获取颜色
const getStatusColor = (status: number, opacity: number = 1) => {
  const colors = [
    `rgba(103, 194, 58, ${opacity})`,  // 正常 - 绿色
    `rgba(230, 162, 60, ${opacity})`,  // 警告 - 橙色
    `rgba(245, 108, 108, ${opacity})`, // 危险 - 红色
    `rgba(144, 147, 153, ${opacity})`  // 禁用 - 灰色
  ]
  return colors[status] || `rgba(144, 147, 153, ${opacity})`
}

// 选择分区
const selectSection = (section: Section) => {
  emit('select', section)
  scrollToSection(section.id)
}

// 处理双击
const handleDoubleClick = (section: Section) => {
  emit('dblclick', section)
}

// 滚动到指定分区
const scrollToSection = (sectionId: string) => {
  if (!container.value) return
  
  const index = props.sections.findIndex(s => s.id === sectionId)
  if (index === -1) return
  
  const containerRect = container.value.getBoundingClientRect()
  const sectionElement = container.value.children[index] as HTMLElement
  
  if (!sectionElement) return
  
  const sectionRect = sectionElement.getBoundingClientRect()
  
  if (direction.value === 'horizontal') {
    const scrollLeft = sectionRect.left - containerRect.left + container.value.scrollLeft - (containerRect.width / 2) + (sectionRect.width / 2)
    container.value.scrollTo({
      left: scrollLeft,
      behavior: 'smooth'
    })
  } else {
    const scrollTop = sectionRect.top - containerRect.top + container.value.scrollTop - (containerRect.height / 2) + (sectionRect.height / 2)
    container.value.scrollTo({
      top: scrollTop,
      behavior: 'smooth'
    })
  }
}

// 放大
const handleZoomIn = () => {
  if (internalZoomLevel.value >= 2) return
  internalZoomLevel.value = Math.min(internalZoomLevel.value + 0.1, 2)
  emit('zoom-in')
}

// 缩小
const handleZoomOut = () => {
  if (internalZoomLevel.value <= 0.5) return
  internalZoomLevel.value = Math.max(internalZoomLevel.value - 0.1, 0.5)
  emit('zoom-out')
}

// 重置缩放
const handleResetZoom = () => {
  internalZoomLevel.value = 1
  emit('zoom-reset')
}

// 处理鼠标滚轮事件
const handleWheel = (e: WheelEvent) => {
  if (!e.ctrlKey) return
  
  e.preventDefault()
  
  if (e.deltaY < 0) {
    zoomIn()
  } else {
    zoomOut()
  }
}

// 保存滚动位置
const saveScrollPosition = () => {
  if (!container.value) return
  scrollPosition.value = {
    left: container.value.scrollLeft,
    top: container.value.scrollTop
  }
}

// 恢复滚动位置
const restoreScrollPosition = () => {
  if (!container.value) return
  nextTick(() => {
    container.value!.scrollLeft = scrollPosition.value.left * (internalZoomLevel.value / props.zoomLevel)
    container.value!.scrollTop = scrollPosition.value.top * (internalZoomLevel.value / props.zoomLevel)
  })
}

// 监听缩放变化
watch(internalZoomLevel, () => {
  saveScrollPosition()
  nextTick(() => {
    restoreScrollPosition()
  })
})

// 监听方向变化
watch(direction, () => {
  nextTick(() => {
    if (props.selectedSectionId) {
      scrollToSection(props.selectedSectionId)
    }
  })
})

// 监听 sections 变化
const sections = computed(() => props.useMockData ? localSections.value : (props.sections || []))
watch(sections, () => {
  nextTick(() => {
    if (props.selectedSectionId) {
      scrollToSection(props.selectedSectionId)
    }
  })
}, { deep: true })

onMounted(() => {
  // 初始滚动到选中的分区
  if (props.selectedSectionId) {
    nextTick(() => {
      scrollToSection(props.selectedSectionId)
    })
  }
  
  // 添加键盘事件监听
  window.addEventListener('keydown', handleKeyDown)
})

// 处理键盘事件
const handleKeyDown = (e: KeyboardEvent) => {
  if (!props.selectedSectionId || !container.value) return
  
  const currentIndex = props.sections.findIndex(s => s.id === props.selectedSectionId)
  if (currentIndex === -1) return
  
  // 左右箭头键切换分区
  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
    e.preventDefault()
    const prevIndex = Math.max(0, currentIndex - 1)
    if (prevIndex !== currentIndex) {
      const prevSection = props.sections[prevIndex]
      emit('select', prevSection)
      scrollToSection(prevSection.id)
    }
  } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
    e.preventDefault()
    const nextIndex = Math.min(props.sections.length - 1, currentIndex + 1)
    if (nextIndex !== currentIndex) {
      const nextSection = props.sections[nextIndex]
      emit('select', nextSection)
      scrollToSection(nextSection.id)
    }
  }
}

// 初始化数据
onMounted(() => {
  initData()
  startAutoUpdate()
})

// 组件卸载前清理
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('resize', handleResize)
  if (updateTimer) clearInterval(updateTimer)
  if (chart) {
    chart.dispose()
    chart = null
  }
})
</script>

<style scoped>


/* 响应式调整 */
@media (width <= 768px) {
  .view-actions {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .zoom-controls {
    margin-top: 8px;
    margin-left: 0;
  }
  
  .compact-view {
    min-width: 140px;
    min-height: 90px;
    
    .compact-body {
      padding: 6px;
      
      .temperature-indicator {
        font-size: 12px;
      }
      
      .gas-chart {
        width: 20px;
        height: 36px;
        
        .gas-bar {
          width: 8px;
        }
      }
    }
    
    .compact-footer {
      font-size: 10px;
    }
  }
}

.continuous-view {
  position: relative;
  display: flex;
  height: 100%;
  flex-direction: column;
}

.view-actions {
  display: flex;
  padding: 8px 0;
  margin-bottom: 12px;
  border-bottom: 1px solid var(--el-border-color-light);
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.zoom-controls {
  margin-left: auto;
}

.view-container {
  position: relative;
  overflow: auto;
  background-color: var(--el-fill-color-lighter);
  border-radius: var(--el-border-radius-base);
  flex: 1;
}

.sections-container {
  min-width: 100%;
  min-height: 100%;
  transition: transform 0.2s ease;
}

/* 详细模式样式 */
.detailed-view {
  position: relative;
  display: flex;
  min-width: 240px;
  min-height: 150px;
  overflow: hidden;
  background-color: var(--el-bg-color);
  border-radius: var(--el-border-radius-base);
  box-shadow: var(--el-box-shadow-light);
  transition: all 0.3s;
  flex-direction: column;

  &:hover {
    box-shadow: var(--el-box-shadow);
  }

  &.is-selected {
    border-color: var(--el-color-primary);
    box-shadow: 0 0 0 2px var(--el-color-primary-light-7);
  }
}

/* 紧凑模式样式 */
.compact-view {
  position: relative;
  display: flex;
  min-width: 160px;
  min-height: 100px;
  overflow: hidden;
  background-color: var(--el-bg-color);
  border-radius: var(--el-border-radius-base);
  box-shadow: var(--el-box-shadow-light);
  transition: all 0.3s;
  flex-direction: column;
}

/* 超紧凑模式样式 */
.ultra-compact-view {
  position: relative;
  display: flex;
  min-width: 60px;
  min-height: 60px;
  padding: 4px;
  overflow: hidden;
  cursor: pointer;
  background-color: var(--el-bg-color);
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
  transition: all 0.2s;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  
  &:hover {
    z-index: 2;
    box-shadow: 0 2px 12px 0 rgb(0 0 0 / 10%);
    
    .section-tooltip {
      opacity: 1;
      visibility: visible;
      transform: translateY(0);
    }
  }
  
  .section-content {
    display: flex;
    width: 100%;
    height: 100%;
    flex-direction: column;
    justify-content: space-between;
    align-items: center;
  }
  
  .section-name {
    max-width: 100%;
    margin-bottom: 2px;
    overflow: hidden;
    font-size: 10px;
    font-weight: 500;
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  .length-scale {
    height: 4px;
    margin: 2px 0;
    background-color: var(--el-color-primary);
    border-radius: 2px;
    transition: width 0.3s ease;
  }
  
  .gas-indicator {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 4px;
    margin-top: 2px;
    
    .gas-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      
      &.o2-dot {
        background-color: var(--el-color-success);
      }
      
      &.co2-dot {
        background-color: var(--el-color-danger);
      }
    }
  }
  
  .section-tooltip {
    position: absolute;
    top: 100%;
    left: 50%;
    z-index: 9999;
    padding: 8px 12px;
    font-size: 12px;
    line-height: 1.5;
    white-space: nowrap;
    pointer-events: none;
    background-color: var(--el-bg-color-overlay);
    border: 1px solid var(--el-border-color-light);
    border-radius: 4px;
    opacity: 0;
    visibility: hidden;
    transform: translateX(-50%) translateY(-10px);
    box-shadow: var(--el-box-shadow-light);
    transition: all 0.2s ease;
    
    &::before {
      position: absolute;
      top: -4px;
      left: 50%;
      width: 8px;
      height: 8px;
      background-color: var(--el-bg-color-overlay);
      border-top: 1px solid var(--el-border-color-light);
      border-left: 1px solid var(--el-border-color-light);
      content: '';
      transform: translateX(-50%) rotate(45deg);
    }
    
    div {
      margin: 2px 0;
    }
  }
}

.compact-section {
  position: relative;
  display: flex;
  height: 100%;
  padding: 8px;
  overflow: hidden;
  background-color: #fff;
  border-radius: 4px;
  box-shadow: 0 1px 4px rgb(0 0 0 / 10%);
  box-sizing: border-box;
  flex-direction: column;
  
  .section-name {
    margin-bottom: 8px;
    font-size: 14px;
    font-weight: 500;
    color: var(--el-text-color-primary);
  }
  
  .section-details {
    display: flex;
    flex-direction: column;
    gap: 4px;
    
    .temperature {
      font-size: 16px;
      font-weight: bold;
      color: var(--el-text-color-regular);
    }
    
    .gas-levels {
      display: flex;
      margin: 4px 0;
      font-size: 12px;
      color: var(--el-text-color-secondary);
      justify-content: space-between;
      
      .o2-level { color: var(--el-color-success); }

      .co2-level { color: var(--el-color-danger); }
    }
    
    .section-length {
      margin-top: auto;
      font-size: 12px;
      color: var(--el-text-color-secondary);
      text-align: right;
    }
  }
  
  &::before {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: currentcolor;
    content: '';
    opacity: 0.1;
  }
}

/* 连接线样式 */
.section-connector {
  position: absolute;
  top: 50%;
  right: -8px;
  z-index: 1;
  display: flex;
  transform: translateY(-50%);
  align-items: center;
  
  .connector-line {
    width: 8px;
    height: 1px;
    background-color: var(--el-border-color);
  }
  
  .connector-arrow {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    transform: scale(0.8);
  }
}

/* 垂直布局 */
.vertical {
  .section-connector {
    inset: auto 50% -8px auto;
    transform: translateX(50%) rotate(90deg);
  }
}

/* 图例 */
.legend {
  display: flex;
  padding: 8px;
  margin-top: 12px;
  background-color: var(--el-fill-color-lighter);
  border-radius: var(--el-border-radius-base);
  gap: 16px;
  
  .legend-item {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    
    .legend-color {
      width: 16px;
      height: 16px;
      border-radius: 2px;
      
      &.o2-bar {
        background: linear-gradient(90deg, #36a3f7, #1a7be0);
      }
      
      &.co2-bar {
        background: linear-gradient(90deg, #f56c6c, #e64a4a);
      }
    }
  }
}

/* 图表容器 */
.chart-container {
  width: 100%;
  height: 400px;
  padding: 20px;
  margin-bottom: 20px;
  background-color: var(--el-bg-color);
  border-radius: var(--el-border-radius-base);
  box-shadow: var(--el-box-shadow-light);
  box-sizing: border-box;
  
  .chart {
    width: 100%;
    height: 100%;
  }
}

.connector-arrow {
  font-size: 12px;
  line-height: 1;
  color: #c0c4cc;
}

.horizontal .connector-arrow {
  position: absolute;
  top: 50%;
  right: -4px;
  transform: translateY(-50%);
}

.vertical .connector-arrow {
  position: absolute;
  bottom: -4px;
  left: 50%;
  transform: translateX(-50%) rotate(90deg);
}

/* 状态颜色 */
.connected-section.status-0 {
  background-color: rgb(103 194 58 / 10%);
  border-color: #67c23a;
}

.connected-section.status-1 {
  background-color: rgb(230 162 60 / 10%);
  border-color: #e6a23c;
}

.connected-section.status-2 {
  background-color: rgb(245 108 108 / 10%);
  border-color: #f56c6c;
}

.connected-section.status-3 {
  background-color: rgb(144 147 153 / 10%);
  border-color: #909399;
}

/* 滚动条样式 */
.continuous-container::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.continuous-container::-webkit-scrollbar-thumb {
  background-color: #c1c1c1;
  border-radius: 4px;
}

.continuous-container::-webkit-scrollbar-track {
  background-color: #f1f1f1;
  border-radius: 4px;
}
</style>
