<template>
  <div class="continuous-flow-view">
    <div class="view-controls">
      <el-radio-group v-model="direction" size="small">
        <el-radio-button label="horizontal">水平布局</el-radio-button>
        <el-radio-button label="vertical">垂直布局</el-radio-button>
      </el-radio-group>
      <div class="zoom-controls">
        <el-button-group size="small">
          <el-tooltip content="放大" placement="top">
            <el-button @click="zoomIn" :disabled="internalZoomLevel >= 2">
              <el-icon><component :is="icons.ZoomIn" /></el-icon>
            </el-button>
          </el-tooltip>
          <el-tooltip content="缩小" placement="top">
            <el-button @click="zoomOut" :disabled="internalZoomLevel <= 0.5">
              <el-icon><component :is="icons.ZoomOut" /></el-icon>
            </el-button>
          </el-tooltip>
          <el-tooltip content="重置缩放" placement="top">
            <el-button @click="resetZoom">
              <el-icon><component :is="icons.RefreshRight" /></el-icon>
            </el-button>
          </el-tooltip>
        </el-button-group>
      </div>
    </div>
    
    <div 
      class="flow-container" 
      :class="direction"
      :style="{
        '--zoom-level': zoomLevel,
        '--scroll-pos': scrollPosition
      }"
      @scroll="handleScroll"
      ref="container"
    >
      <div class="flow-track">
        <div 
          v-for="(section, index) in sections" 
          :key="section.id"
          class="flow-section"
          :style="getSectionStyle(section, index)"
          @mouseenter="handleSectionHover(section)"
          @mouseleave="handleSectionLeave"
          @dblclick="handleSectionClick(section)"
        >
          <div class="section-content" :style="getTemperatureBackground(section.temperature)">
            <div class="section-name">{{ section.name }}</div>
            <div class="section-details">
              <div class="metrics-container">
                <!-- Temperature Display -->
                <div class="temperature-display">
                  <div class="temperature-value">
                    {{ section.temperature ? Math.round(section.temperature) : '--' }}°C
                  </div>
                </div>
                
                <!-- Gas Levels Bar Chart -->
                <div class="gas-bars">
                  <div class="gas-bar-container">
                    <div class="gas-bar-label">O₂</div>
                    <div class="gas-bar">
                      <div 
                        class="gas-bar-fill o2-fill" 
                        :style="{ height: getGasLevel(section.o2Level, 0, 25) + '%' }"
                      ></div>
                      <div class="gas-bar-value">{{ section.o2Level || '--' }}%</div>
                    </div>
                  </div>
                  
                  <div class="gas-bar-container">
                    <div class="gas-bar-label">CO₂</div>
                    <div class="gas-bar">
                      <div 
                        class="gas-bar-fill co2-fill" 
                        :style="{ height: getGasLevel(section.co2Level, 0, 5) + '%' }"
                      ></div>
                      <div class="gas-bar-value">{{ section.co2Level || '--' }}%</div>
                    </div>
                  </div>
                </div>
                
                <!-- Humidity -->
                <div class="humidity-display">
                  <div class="humidity-label">湿度</div>
                  <div class="humidity-bar">
                    <div 
                      class="humidity-fill" 
                      :style="{ width: (section.humidity || 0) + '%' }"
                    ></div>
                    <div class="humidity-value">{{ section.humidity || '--' }}%</div>
                  </div>
                </div>
              </div>
              
              <div class="section-length">
                {{ section.length }}m
              </div>
            </div>
          </div>
          
          <!-- Connection line between sections -->
          <div class="section-connector" v-if="index < sections.length - 1">
            <div class="connector-line"></div>
            <div class="connector-arrow">→</div>
          </div>
          
          <!-- Section tooltip -->
          <div class="section-tooltip" v-if="hoveredSection === section.id">
            <div class="tooltip-title">{{ section.name }}</div>
            <div class="tooltip-row">
              <span>温度:</span>
              <span>{{ section.temperature || '--' }}°C</span>
            </div>
            <div class="tooltip-row">
              <span>湿度:</span>
              <span>{{ section.humidity || '--' }}%</span>
            </div>
            <div class="tooltip-row">
              <span>O₂浓度:</span>
              <span>{{ section.o2Level || '--' }}%</span>
            </div>
            <div class="tooltip-row">
              <span>CO₂浓度:</span>
              <span>{{ section.co2Level || '--' }}%</span>
            </div>
            <div class="tooltip-row">
              <span>长度:</span>
              <span>{{ section.length }}m</span>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Legend -->
    <div class="flow-legend">
      <div class="legend-item">
        <div class="legend-color temperature"></div>
        <span>温度 (°C)</span>
      </div>
      <div class="legend-item">
        <div class="legend-color o2"></div>
        <span>O₂浓度</span>
      </div>
      <div class="legend-item">
        <div class="legend-color co2"></div>
        <span>CO₂浓度</span>
      </div>
      <div class="legend-item">
        <div class="legend-color humidity"></div>
        <span>湿度</span>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { ZoomIn, ZoomOut, RefreshRight, WindPower, Cloudy } from '@element-plus/icons-vue'
import type { Section } from '@/api/infra/tunnel/types'

// 导出图标组件，以便在模板中使用
const icons = {
  WindPower,
  Cloudy,
  ZoomIn,
  ZoomOut,
  RefreshRight
}

const props = defineProps<{
  sections: Section[]
  selectedSectionId?: number | string
}>()

const emit = defineEmits(['section-click', 'section-hover', 'section-leave'])

const direction = ref<'horizontal' | 'vertical'>('horizontal')
const zoomLevel = ref(1)
const scrollPosition = ref(0)
const hoveredSection = ref<number | string | null>(null)
const container = ref<HTMLElement | null>(null)

// 获取温度颜色
const getTemperatureColor = (temp: number | undefined): string => {
  if (temp === undefined || temp === null) return '#909399' // Default gray
  if (temp < 15) return '#409EFF' // Blue for cold
  if (temp < 25) return '#67C23A' // Green for normal
  if (temp < 30) return '#E6A23C' // Yellow for warm
  return '#F56C6C' // Red for hot
}

// 获取温度背景色
const getTemperatureBackground = (temp: number | undefined) => {
  const color = getTemperatureColor(temp)
  return { 
    backgroundColor: color + '1a', // Add 10% opacity
    borderLeft: `3px solid ${color}`
  }
}

// 获取气体浓度百分比
const getGasLevel = (value: number | undefined, min: number, max: number) => {
  if (value === undefined || value === null) return 0
  // 确保值在最小和最大范围内
  const clampedValue = Math.min(Math.max(value, min), max)
  // 计算相对于最大值的百分比
  return (clampedValue / max) * 100
}

// 获取温度文本颜色
const getTemperatureTextColor = (temp: number | undefined) => {
  if (temp === undefined || temp === null) return '#333'
  
  // 根据温度返回不同的文本颜色
  if (temp < 15) return '#409EFF' // 蓝色
  if (temp < 25) return '#67C23A' // 绿色
  if (temp < 30) return '#E6A23C' // 黄色
  return '#F56C6C' // 红色
}

// 获取温度样式
const getTemperatureStyle = (temp?: number) => {
  const tempColor = getTemperatureColor(temp)
  const textColor = getTemperatureTextColor(temp)
  return {
    '--temperature-color': tempColor,
    '--temperature-text-color': textColor,
    '--temperature-bg-color': `${tempColor}20`
  }
}

// 获取分区样式
const getSectionStyle = (section: Section, index: number) => {
  const tempColor = getTemperatureColor(section.temperature)
  const textColor = getTemperatureTextColor(section.temperature)
  
  const baseStyle = {
    '--section-length': `${section.length}px`,
    '--zoom-level': zoomLevel.value,
    '--temperature-color': tempColor,
    '--temperature-text-color': textColor
  }

  if (direction.value === 'vertical') {
    return {
      ...baseStyle,
      height: `calc(${section.length}px * ${zoomLevel.value})`,
      width: '100%',
      margin: '10px 0'
    }
  }

  return {
    ...baseStyle,
    width: `calc(${section.length}px * ${zoomLevel.value})`,
    height: '100%',
    margin: '0 10px'
  }
}

// 处理分区悬停
const handleSectionHover = (section: Section) => {
  hoveredSection.value = section.id
  emit('section-hover', section)
}

// 处理分区离开
const handleSectionLeave = () => {
  hoveredSection.value = null
  emit('section-leave')
}

// 处理分区点击
const handleSectionClick = (section: Section) => {
  emit('section-click', section)
}

// 处理滚动
const handleScroll = (event: Event) => {
  if (!event.target) return
  const target = event.target as HTMLElement
  scrollPosition.value = direction.value === 'horizontal' 
    ? target.scrollLeft 
    : target.scrollTop
}

// 放大
const zoomIn = () => {
  zoomLevel.value = Math.min(2, zoomLevel.value + 0.1)
  updateScrollPosition()
}

// 缩小
const zoomOut = () => {
  zoomLevel.value = Math.max(0.3, zoomLevel.value - 0.1)
  updateScrollPosition()
}

// 重置缩放
const resetZoom = () => {
  zoomLevel.value = 1
  updateScrollPosition()
}

// 更新滚动位置以保持当前视图
const updateScrollPosition = () => {
  nextTick(() => {
    if (!container.value) return
    
    if (direction.value === 'horizontal') {
      container.value.scrollLeft = scrollPosition.value * zoomLevel.value
    } else {
      container.value.scrollTop = scrollPosition.value * zoomLevel.value
    }
  })
}

// 监听方向变化
watch(direction, () => {
  nextTick(() => {
    scrollPosition.value = 0
    if (container.value) {
      container.value.scrollTo(0, 0)
    }
  })
})

// 监听选中分区变化
watch(() => props.selectedSectionId, (newVal) => {
  if (newVal && container.value) {
    nextTick(() => {
      const sectionEl = container.value?.querySelector(`[data-section-id="${newVal}"]`)
      if (sectionEl) {
        sectionEl.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'center'
        })
      }
    })
  }
})

onMounted(() => {
  // 初始化滚动位置
  if (props.selectedSectionId && container.value) {
    nextTick(() => {
      const sectionEl = container.value?.querySelector(`[data-section-id="${props.selectedSectionId}"]`)
      if (sectionEl) {
        sectionEl.scrollIntoView({
          behavior: 'auto',
          block: 'nearest',
          inline: 'center'
        })
      }
    })
  }
})
</script>

<style scoped>


/* Responsive adjustments */
@media (width <= 768px) {
  .flow-container {
    padding: 10px;
  }
  
  .flow-container.horizontal .flow-section {
    min-height: 100px;
    margin-right: 30px;
  }
  
  .section-name {
    font-size: 12px;
  }
  
  .temperature {
    font-size: 14px;
  }
  
  .o2-level, .co2-level {
    font-size: 10px;
  }
}

.continuous-flow-view {
  position: relative;
  display: flex;
  height: 100%;
  overflow: hidden;
  background-color: #f5f7fa;
  border-radius: 4px;
  flex-direction: column;
}

.view-controls {
  z-index: 1;
  display: flex;
  padding: 8px 16px;
  background-color: #fff;
  border-bottom: 1px solid #e4e7ed;
  justify-content: space-between;
  align-items: center;
}

.zoom-controls {
  display: flex;
  gap: 8px;
}

.flow-container {
  display: flex;
  padding: 20px;
  overflow: auto;
  transition: all 0.3s ease;
  flex: 1;
  
  &.horizontal {
    height: 100%;
    overflow: auto hidden;
    flex-direction: row;
    align-items: flex-start;
    gap: 20px;
    
    .flow-track {
      display: flex;
      flex-direction: row;
      align-items: flex-start;
      padding: 20px 0;
    }
    
    .flow-section {
      height: 280px;
      min-width: 180px;
      margin: 0 10px;
      flex-direction: column;
      justify-content: space-between;
      
      .section-details {
        flex: 1;
        display: flex;
        flex-direction: column;
      }
      
      .section-length {
        margin-top: auto;
      }
    }
    
    .section-connector {
      position: relative;
      align-self: center;
      width: 40px;
      height: 2px;
      background-color: #dcdfe6;
      
      &::after {
        position: absolute;
        top: -3px;
        right: 0;
        width: 0;
        height: 0;
        border-color: transparent transparent transparent #dcdfe6;
        border-style: solid;
        border-width: 4px 0 4px 6px;
        content: '';
      }
    }
  }
  
  &.vertical {
    width: 100%;
    overflow: hidden auto;
    flex-direction: column;
    align-items: center;
    gap: 20px;
    
    .flow-track {
      display: flex;
      flex-direction: column;
      align-items: center;
      width: 100%;
      padding: 20px 0;
    }
    
    .flow-section {
      width: 90%;
      height: auto;
      min-height: 120px;
      margin: 10px 0;
      flex-direction: row;
      
      .section-content {
        width: 100%;
        padding: 12px;
        flex-direction: row;
        align-items: center;
        gap: 20px;
        
        .metrics-container {
          flex-direction: row;
          align-items: center;
          flex: 1;
          gap: 20px;
        }
        
        .temperature-display {
          min-width: 80px;
          margin: 0;
        }
        
        .gas-bars {
          min-width: 120px;
          margin: 0;
          flex-direction: row;
        }
        
        .humidity-display {
          max-width: 200px;
          margin: 0;
          flex: 1;
        }
        
        .section-length {
          min-width: 60px;
          padding-top: 0;
          margin: 0;
          text-align: right;
          border-top: none;
        }
      }
    }
    
    .section-connector {
      position: relative;
      width: 2px;
      height: 20px;
      margin: 4px 0;
      background-color: #dcdfe6;
      
      &::after {
        position: absolute;
        bottom: 0;
        left: -3px;
        width: 0;
        height: 0;
        border-color: #dcdfe6 transparent transparent;
        border-style: solid;
        border-width: 6px 4px 0;
        content: '';
      }
    }
  }
}

.flow-section {
  position: relative;
  display: flex;
  height: 280px;
  min-width: 180px;
  padding: 8px;
  overflow: hidden;
  background-color: #fff;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  box-shadow: 0 1px 3px rgb(0 0 0 / 10%);
  transition: all 0.3s ease;
  flex-direction: column;
  
  &::before {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    height: 4px;
    background-color: var(--el-color-primary);
    content: '';
  }
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px 0 rgb(0 0 0 / 12%);
  }
  
  &.selected {
    border-color: var(--el-color-primary);
    box-shadow: 0 0 0 2px var(--el-color-primary-light-5);
  }
  
  &.hovered:not(.selected) {
    border-color: var(--el-color-primary-light-5);
  }
  
  /* Vertical layout styles */
  .flow-container.vertical & {
    width: 90%;
    height: auto;
    min-width: auto;
    min-height: 120px;
    flex-direction: row;
    
    .section-content {
      width: 100%;
      padding: 12px;
      flex-direction: row;
      align-items: center;
      gap: 20px;
    }
    
    .metrics-container {
      flex-direction: row;
      align-items: center;
      flex: 1;
      gap: 20px;
    }
    
    .temperature-display {
      min-width: 80px;
      margin: 0;
    }
    
    .gas-bars {
      min-width: 120px;
      margin: 0;
      flex-direction: row;
    }
    
    .humidity-display {
      max-width: 200px;
      margin: 0;
      flex: 1;
    }
    
    .section-length {
      min-width: 60px;
      padding-top: 0;
      margin: 0;
      text-align: right;
      border-top: none;
    }
  }
  
  .section-content {
    position: relative;
    z-index: 1;
    display: flex;
    width: 100%;
    height: 100%;
    padding: 12px;
    background-color: #fff;
    border-radius: 4px;
    box-shadow: 0 1px 3px rgb(0 0 0 / 10%);
    box-sizing: border-box;
    flex-direction: column;
    
    /* Ensure content takes full height in horizontal mode */
    .flow-container.horizontal & {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    
    /* Adjust for vertical mode */
    .flow-container.vertical & {
      height: auto;
      padding: 12px;
      flex-direction: row;
      align-items: center;
    }
    
    .metrics-container {
      display: flex;
      flex-direction: column;
      gap: 12px;
      flex: 1;
    }
    
    .temperature-display {
      margin: 4px 0;
      text-align: center;
      
      .temperature-value {
        padding: 6px 0;
        font-size: 18px;
        font-weight: bold;
        color: var(--temperature-color, #333);
        background-color: var(--temperature-bg-color, #f5f7fa);
        border-radius: 4px;
      }
    }
    
    .gas-bars {
      display: flex;
      justify-content: space-around;
      gap: 8px;
      margin: 8px 0;
      
      .gas-bar-container {
        display: flex;
        flex-direction: column;
        align-items: center;
        flex: 1;
        
        .gas-bar-label {
          margin-bottom: 4px;
          font-size: 12px;
          color: #606266;
        }
        
        .gas-bar {
          position: relative;
          display: flex;
          width: 16px;
          height: 80px;
          overflow: hidden;
          background-color: #f0f2f5;
          border-radius: 8px;
          flex-direction: column;
          justify-content: flex-end;
          
          .gas-bar-fill {
            width: 100%;
            border-radius: 0 0 8px 8px;
            transition: height 0.3s ease;
            
            &.o2-fill {
              background: linear-gradient(to top, #67c23a, #95d475);
            }
            
            &.co2-fill {
              background: linear-gradient(to top, #f56c6c, #f89898);
            }
          }
          
          .gas-bar-value {
            position: absolute;
            right: 0;
            bottom: -20px;
            left: 0;
            font-size: 10px;
            color: #606266;
            text-align: center;
          }
        }
      }
    }
    
    .humidity-display {
      margin-top: 8px;
      
      .humidity-label {
        margin-bottom: 4px;
        font-size: 12px;
        color: #606266;
      }
      
      .humidity-bar {
        position: relative;
        height: 20px;
        overflow: hidden;
        background-color: #f0f2f5;
        border-radius: 10px;
        
        .humidity-fill {
          height: 100%;
          background: linear-gradient(to right, #409eff, #79bbff);
          transition: width 0.3s ease;
        }
        
        .humidity-value {
          position: absolute;
          top: 50%;
          left: 50%;
          font-size: 10px;
          color: #fff;
          text-shadow: 0 0 2px rgb(0 0 0 / 50%);
          transform: translate(-50%, -50%);
        }
      }
    }
    
    .section-length {
      margin-top: 8px;
      font-size: 12px;
      color: #909399;
      text-align: right;
    }
  }
}

.flow-container.vertical .flow-section {
  flex-direction: row;
  height: calc(var(--section-length) * var(--zoom-level));
  min-width: 200px;
  margin-bottom: 40px;
}

.section-name {
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 500;
  color: var(--el-text-color-primary);
}

.flow-container.vertical .section-name {
  margin: 0 8px 0 0;
  transform: rotate(180deg);
  writing-mode: vertical-rl;
  text-orientation: mixed;
}

.section-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.flow-container.vertical .section-details {
  flex-direction: row;
  align-items: center;
  gap: 16px;
}

.temperature {
  padding: 4px 8px;
  font-size: 16px;
  font-weight: bold;
  color: var(--el-text-color-regular);
  color: var(--temperature-color, #67c23a);
  text-align: center;
  background-color: var(--temperature-bg-color, #f0f9eb);
  border-radius: 4px;
}

.gas-levels {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.temperature-display {
  margin: 4px 0;
  text-align: center;
  
  .temperature-value {
    padding: 8px 0;
    font-size: 18px;
    font-weight: bold;
    color: var(--temperature-color, #333);
    background-color: var(--temperature-bg-color, #f5f7fa);
    border-radius: 4px;
  }
}

.gas-bars {
  display: flex;
  justify-content: space-around;
  gap: 12px;
  margin: 8px 0;
  
  .gas-bar-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    flex: 1;
    
    .gas-bar-label {
      margin-bottom: 4px;
      font-size: 12px;
      color: #606266;
    }
    
    .gas-bar {
      position: relative;
      display: flex;
      width: 16px;
      height: 80px;
      overflow: hidden;
      background-color: #f0f2f5;
      border-radius: 8px;
      flex-direction: column;
      justify-content: flex-end;
      
      .gas-bar-fill {
        width: 100%;
        border-radius: 0 0 8px 8px;
        transition: height 0.3s ease;
        
        &.o2-fill {
          background: linear-gradient(to top, #67c23a, #95d475);
        }
        
        &.co2-fill {
          background: linear-gradient(to top, #f56c6c, #f89898);
        }
      }
      
      .gas-bar-value {
        position: absolute;
        right: 0;
        bottom: -20px;
        left: 0;
        font-size: 10px;
        color: #606266;
        text-align: center;
      }
    }
  }
}

.humidity-display {
  margin-top: 8px;
  
  .humidity-label {
    margin-bottom: 4px;
    font-size: 12px;
    color: #606266;
  }
  
  .humidity-bar {
    position: relative;
    height: 20px;
    overflow: hidden;
    background-color: #f0f2f5;
    border-radius: 10px;
    
    .humidity-fill {
      position: relative;
      height: 100%;
      background: linear-gradient(to right, #409eff, #79bbff);
      transition: width 0.3s ease;
    }
    
    .humidity-value {
      position: absolute;
      top: 50%;
      left: 50%;
      z-index: 1;
      font-size: 10px;
      color: #fff;
      text-shadow: 0 0 2px rgb(0 0 0 / 50%);
      transform: translate(-50%, -50%);
    }
  }
}

.section-length {
  padding-top: 8px;
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
  text-align: right;
  border-top: 1px dashed #ebeef5;
}

.flow-container.vertical .section-length {
  position: absolute;
  right: 8px;
  bottom: 8px;
  margin: 0;
  text-align: right;
}

.section-connector {
  position: absolute;
  z-index: 0;
  display: flex;
  align-items: center;
}

.flow-container.horizontal .section-connector {
  top: 50%;
  left: 100%;
  height: 2px;
  margin-left: -1px;
  transform: translateY(-50%);
}

.flow-container.vertical .section-connector {
  top: 100%;
  left: 50%;
  width: 2px;
  margin-top: -1px;
  transform: translateX(-50%);
  flex-direction: column;
}

.connector-line {
  background-color: #c0c4cc;
}

.flow-container.horizontal .connector-line {
  width: 40px;
  height: 2px;
}

.flow-container.vertical .connector-line {
  width: 2px;
  height: 40px;
}

.connector-arrow {
  font-weight: bold;
  color: #c0c4cc;
}

.flow-container.horizontal .connector-arrow {
  margin-left: -4px;
}

.flow-container.vertical .connector-arrow {
  margin-top: -4px;
  transform: rotate(90deg);
}

.section-tooltip {
  position: absolute;
  z-index: 2000;
  padding: 8px 12px;
  font-size: 12px;
  color: #fff;
  white-space: nowrap;
  pointer-events: none;
  background-color: #303133;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgb(0 0 0 / 10%);
}

.flow-container.horizontal .section-tooltip {
  top: -50px;
  left: 50%;
  transform: translateX(-50%);
}

.flow-container.vertical .section-tooltip {
  top: 50%;
  left: calc(100% + 10px);
  transform: translateY(-50%);
}

.tooltip-title {
  margin-bottom: 4px;
  font-weight: bold;
  color: #fff;
}

.tooltip-row {
  display: flex;
  justify-content: space-between;
  margin-top: 2px;
}

.tooltip-row span:first-child {
  margin-right: 8px;
  color: #909399;
}

.flow-legend {
  display: flex;
  justify-content: center;
  gap: 20px;
  padding: 12px;
  background-color: #fff;
  border-top: 1px solid #e4e7ed;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--el-text-color-regular);
}

.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 2px;
}

.legend-color.temperature {
  background-color: var(--temperature-color, #67c23a);
}

.legend-color.o2 {
  background-color: var(--el-color-success);
}

.legend-color.co2 {
  background-color: var(--el-color-danger);
}

.legend-color.humidity {
  background-color: #409eff;
}

/* Hover effects */
.flow-section:hover {
  z-index: 10;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgb(0 0 0 / 15%);
}
</style>
