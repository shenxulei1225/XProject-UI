<template>
  <div class="enhanced-flow-view">
    <!-- 控制栏 -->
    <div class="view-controls">
      <el-radio-group v-model="direction" size="small">
        <el-radio-button label="horizontal">水平布局</el-radio-button>
        <el-radio-button label="vertical">垂直布局</el-radio-button>
      </el-radio-group>
      
      <div class="zoom-controls">
        <el-button-group size="small">
          <el-tooltip content="放大" placement="top">
            <el-button @click="zoomIn" :disabled="props.zoomLevel >= 2">
              <el-icon><ZoomIn /></el-icon>
            </el-button>
          </el-tooltip>
          <el-tooltip content="缩小" placement="top">
            <el-button @click="zoomOut" :disabled="props.zoomLevel <= 0.5">
              <el-icon><ZoomOut /></el-icon>
            </el-button>
          </el-tooltip>
          <el-tooltip content="重置缩放" placement="top">
            <el-button @click="resetZoom">
              <el-icon><RefreshRight /></el-icon>
            </el-button>
          </el-tooltip>
        </el-button-group>
        <span class="zoom-level">{{ Math.floor(props.zoomLevel * 100) }}%</span>
      </div>
    </div>
    
    <!-- 主要内容区 -->
    <div 
      ref="container"
      class="flow-container"
      :class="[direction, { 'has-selection': selectedSectionId }]"
      @scroll="handleScroll"
    >
      <div class="flow-track">
        <template v-for="(section, index) in visibleSections" :key="section.id">
          <!-- 分区内容 -->
          <div
            class="flow-section"
            :class="{
              selected: selectedSectionId === section.id,
              hovered: hoveredSection === section.id,
              warning: isSectionWarning(section)
            }"
            :style="getSectionStyle(section, index)"
            @mouseenter="handleSectionHover(section)"
            @mouseleave="handleSectionLeave"
            @click="handleSectionClick(section)"
          >
            <div class="section-content">
              <!-- 分区名称 -->
              <div class="section-header">
                <div class="section-name">
                  <el-tag 
                    size="small" 
                    :type="getStatusType(section)"
                    effect="dark"
                  >
                    {{ section.name }}
                  </el-tag>
                </div>
                <div class="section-status">
                  <el-tag 
                    v-if="isSectionWarning(section)" 
                    type="danger" 
                    size="small"
                    effect="plain"
                  >
                    异常
                  </el-tag>
                </div>
              </div>
              
              <!-- 指标展示 -->
              <div class="metrics-container">
                <!-- 温度 -->
                <div class="metric-item temperature">
                  <div class="metric-label">
                    <el-icon><Sunny /></el-icon>
                    <span>温度</span>
                  </div>
                  <div 
                    class="metric-value"
                    :style="{ color: getTemperatureColor(section.temperature) }"
                  >
                    {{ formatValue(section.temperature, '°C') }}
                  </div>
                </div>
                
                <!-- 湿度 -->
                <div class="metric-item humidity">
                  <div class="metric-label">
                    <el-icon><Water /></el-icon>
                    <span>湿度</span>
                  </div>
                  <div class="metric-value">
                    {{ formatValue(section.humidity, '%') }}
                  </div>
                </div>
                
                <!-- 气体浓度 -->
                <div class="gas-levels">
                  <div class="gas-bar">
                    <div class="gas-label">O₂</div>
                    <div class="gas-meter">
                      <div 
                        class="gas-fill o2-fill"
                        :style="{ height: getGasLevel(section.o2Level, 0, 25) + '%' }"
                      ></div>
                      <div class="gas-value">{{ formatValue(section.o2Level, '%') }}</div>
                    </div>
                  </div>
                  
                  <div class="gas-bar">
                    <div class="gas-label">CO₂</div>
                    <div class="gas-meter">
                      <div 
                        class="gas-fill co2-fill"
                        :style="{ height: getGasLevel(section.co2Level, 0, 5) + '%' }"
                      ></div>
                      <div class="gas-value">{{ formatValue(section.co2Level, '%') }}</div>
                    </div>
                  </div>
                </div>
              </div>
              
              <!-- 分区长度 -->
              <div class="section-footer">
                <div class="section-length">
                  <el-tag size="small" effect="plain">
                    {{ section.length }}m
                  </el-tag>
                </div>
                <div class="section-actions">
                  <el-button 
                    v-if="selectedSectionId === section.id"
                    type="primary" 
                    size="small" 
                    circle
                    @click.stop="focusSection(section)"
                  >
                    <el-icon><Position /></el-icon>
                  </el-button>
                </div>
              </div>
            </div>
            
            <!-- 状态指示器 -->
            <div 
              class="status-indicator"
              :class="getStatusClass(section)"
            ></div>
          </div>
        </template>
      </div>
    </div>
    
    <!-- 图例 -->
    <div class="flow-legend">
      <div class="legend-item" v-for="item in legendItems" :key="item.label">
        <div class="legend-color" :class="item.class"></div>
        <span>{{ item.label }}</span>
      </div>
    </div>
    
    <!-- 详情面板 -->
    <el-drawer
      v-model="showDetail"
      :title="selectedSection ? selectedSection.name : ''"
      direction="rtl"
      size="400px"
      destroy-on-close
    >
      <template v-if="selectedSection">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="温度">
            {{ formatValue(selectedSection.temperature, '°C') }}
          </el-descriptions-item>
          <el-descriptions-item label="湿度">
            {{ formatValue(selectedSection.humidity, '%') }}
          </el-descriptions-item>
          <el-descriptions-item label="O₂浓度">
            {{ formatValue(selectedSection.o2Level, '%') }}
          </el-descriptions-item>
          <el-descriptions-item label="CO₂浓度">
            {{ formatValue(selectedSection.co2Level, '%') }}
          </el-descriptions-item>
          <el-descriptions-item label="长度">
            {{ selectedSection.length }}m
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="getStatusType(selectedSection)">
              {{ isSectionWarning(selectedSection) ? '异常' : '正常' }}
            </el-tag>
          </el-descriptions-item>
        </el-descriptions>
        
        <div class="detail-charts">
          <!-- 这里可以添加图表组件 -->
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
// 导入 Element Plus 图标
import { 
  Sunny, 
  Position, 
  ZoomIn, 
  ZoomOut, 
  RefreshRight,
  Connection
} from '@element-plus/icons-vue'
// 使用 Sunny 图标作为水分的占位符
const Water = Sunny
import type { Section } from '@/api/infra/tunnel/types'

// 定义组件属性
const props = withDefaults(defineProps<{
  sections: Section[]
  selectedSectionId?: string
  zoomLevel?: number
}>(), {
  zoomLevel: 1
})

// 导出组件中使用的图标，确保它们在模板中可用
const icons = {
  Sunny,
  Water,
  Position,
  ZoomIn,
  ZoomOut,
  RefreshRight,
  Connection
}

const emit = defineEmits<{
  (e: 'update:selectedSectionId', id: number | string | undefined): void
  (e: 'section-click', section: Section): void
  (e: 'section-hover', section: Section | null): void
}>()

// 状态管理
const direction = ref<'horizontal' | 'vertical'>('horizontal')
const hoveredSection = ref<number | string | null>(null)
const container = ref<HTMLElement | null>(null)
const showDetail = ref(false)

// 计算属性
const visibleSections = computed(() => {
  // 这里可以添加分页或虚拟滚动的逻辑
  return props.sections || []
})

// 计算属性
const selectedSection = computed(() => {
  return props.sections.find(s => s.id === props.selectedSectionId)
})

const legendItems = computed(() => [
  { label: '正常', class: 'normal' },
  { label: '警告', class: 'warning' },
  { label: '危险', class: 'danger' },
  { label: '离线', class: 'offline' }
])

// 工具函数
const formatValue = (value: number | undefined, unit: string): string => {
  return value !== undefined && value !== null ? `${value}${unit}` : '--'
}

const getTemperatureColor = (temp: number | undefined): string => {
  if (temp === undefined || temp === null) return '#909399' // 灰色 - 无数据
  if (temp < 10) return '#36A3F7' // 蓝色 - 低温
  if (temp < 25) return '#67C23A' // 绿色 - 正常
  if (temp < 30) return '#E6A23C' // 黄色 - 警告
  return '#F56C6C' // 红色 - 高温
}

const getGasLevel = (value: number | undefined, min: number, max: number): number => {
  if (value === undefined || value === null) return 0
  const clampedValue = Math.min(Math.max(value, min), max)
  return (clampedValue / max) * 100
}

const isSectionWarning = (section: Section): boolean => {
  return (
    (section.temperature !== undefined && (section.temperature < 10 || section.temperature > 30)) ||
    (section.o2Level !== undefined && section.o2Level < 19.5) ||
    (section.co2Level !== undefined && section.co2Level > 5)
  )
}

const getStatusType = (section: Section): string => {
  if (isSectionWarning(section)) return 'danger'
  return 'success'
}

const getStatusClass = (section: Section): string => {
  if (isSectionWarning(section)) return 'status-warning'
  return 'status-normal'
}

// 样式计算
const getSectionStyle = (section: Section, index: number) => {
  const baseStyle = {
    '--section-length': `${section.length}px`,
    '--zoom-level': props.zoomLevel,
    '--temperature-color': getTemperatureColor(section.temperature),
    'flex-basis': `${section.length * props.zoomLevel}px`,
    'min-width': '120px' // 设置最小宽度，避免太短的section显示异常
  }

  if (direction.value === 'vertical') {
    return {
      ...baseStyle,
      height: `${section.length * props.zoomLevel}px`,
      width: '100%',
      'min-height': '60px',
      'flex-basis': 'auto'
    }
  }

  return {
    ...baseStyle,
    width: `${section.length * props.zoomLevel}px`,
    height: '100%',
    'min-width': '120px',
    'flex-shrink': 0
  }
}

// 交互处理
const handleSectionClick = (section: Section) => {
  emit('update:selectedSectionId', section.id)
  emit('section-click', section)
  showDetail.value = true
}

const handleSectionHover = (section: Section) => {
  hoveredSection.value = section.id
  emit('section-hover', section)
}

const handleSectionLeave = () => {
  hoveredSection.value = null
  emit('section-hover', null)
}

const handleScroll = (event: Event) => {
  // 可以添加滚动处理逻辑
}

// 缩放控制
const zoomIn = () => {
  if (props.zoomLevel >= 2) return
  emit('update:zoomLevel', Math.min(props.zoomLevel + 0.1, 2))
}

const zoomOut = () => {
  if (props.zoomLevel <= 0.5) return
  emit('update:zoomLevel', Math.max(props.zoomLevel - 0.1, 0.5))
}

const resetZoom = () => {
  emit('update:zoomLevel', 1)
}

// 聚焦到选中的分区
const focusSection = (section: Section) => {
  if (!container.value) return
  
  const sectionEl = container.value.querySelector(`[data-section-id="${section.id}"]`)
  if (sectionEl) {
    sectionEl.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center'
    })
  }
}

// 监听选中变化
watch(() => props.selectedSectionId, (newVal) => {
  if (newVal) {
    nextTick(() => {
      const section = props.sections.find(s => s.id === newVal)
      if (section) focusSection(section)
    })
  }
})

// 初始化
onMounted(() => {
  // 可以添加初始化逻辑
})
</script>

<style lang="scss" scoped>


// 响应式调整
@media (width <= 768px) {
  .flow-section {
    min-width: 160px;
    
    .section-content {
      padding: 8px;
    }
    
    .gas-levels {
      gap: 8px;
      
      .gas-meter {
        width: 20px;
        height: 60px;
      }
    }
  }
}

.enhanced-flow-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  background-color: #f5f7fa;
  border-radius: 4px;
  box-shadow: 0 1px 4px rgb(0 0 0 / 10%);
}

.view-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  background-color: #fff;
  border-bottom: 1px solid #ebeef5;
  
  .zoom-controls {
    display: flex;
    align-items: center;
    gap: 8px;
    
    .zoom-level {
      min-width: 40px;
      font-size: 12px;
      color: #606266;
      text-align: center;
    }
  }
}

.flow-container {
  padding: 16px;
  overflow: auto;
  flex: 1;
  
  &.horizontal {
    .flow-track {
      display: flex;
      width: 100%;
      min-height: 200px;
      overflow: hidden;
      background: #f8f9fa;
      border: 1px solid #e4e7ed;
      border-radius: 4px;
      align-items: stretch;
    }
  }
  
  &.vertical {
    .flow-track {
      display: flex;
      width: 100%;
      min-height: 500px;
      overflow: hidden;
      background: #f8f9fa;
      border: 1px solid #e4e7ed;
      border-radius: 4px;
      flex-direction: column;
      align-items: stretch;
    }
  }
  
  &.has-selection {
    .flow-section:not(.selected) {
      opacity: 0.7;
      transition: opacity 0.3s;
      
      &:hover {
        opacity: 1;
      }
    }
  }
}

.flow-section {
  position: relative;
  display: flex;
  min-width: 120px;
  min-height: 80px;
  margin: 0 !important;
  background: #fff;
  border-right: 1px solid #e4e7ed;
  border-left: 3px solid var(--el-color-primary);
  border-radius: 0;
  box-shadow: 1px 0 0 0 #e4e7ed;
  transition: all 0.2s ease;
  flex-shrink: 0;
  flex-direction: column;
  
  &:first-child {
    border-left: none;
  }
  
  &.selected {
    position: relative;
    z-index: 2;
    box-shadow: inset 0 0 0 2px var(--el-color-primary);
  }
  
  &.hovered {
    z-index: 1;
    background-color: #f5f7fa;
  }
  
  &.warning {
    border-left-color: var(--el-color-warning);
  }
  
  &.danger {
    border-left-color: var(--el-color-danger);
  }
  
  .vertical & {
    width: 100% !important;
    min-width: 100%;
    border-top: 3px solid var(--el-color-primary);
    border-right: none;
    border-bottom: 1px solid #e4e7ed;
    border-left: none;
    
    &:first-child {
      border-top: none;
    }
    
    &:last-child {
      border-bottom: none;
    }
    
    &.selected {
      box-shadow: inset 0 0 0 2px var(--el-color-primary);
    }
    
    &.warning {
      border-left: none;
      border-top-color: var(--el-color-warning);
    }
    
    &.danger {
      border-left: none;
      border-top-color: var(--el-color-danger);
    }
  }
  
  .section-content {
    display: flex;
    min-width: 180px;
    padding: 12px;
    overflow: hidden; /* 防止内容溢出 */
    flex-direction: column;
    flex: 1;
  }
  
  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 8px;
    
    .section-name {
      margin-right: 8px;
      font-weight: 500;
    }
  }
  
  .metrics-container {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 8px 0;
    
    .metric-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      line-height: 1.4;
      
      .metric-label {
        display: flex;
        align-items: center;
        color: #606266;
        white-space: nowrap;
        
        .el-icon {
          margin-right: 6px;
          font-size: 16px;
        }
      }
      
      .metric-value {
        min-width: 50px;
        padding-left: 8px;
        font-weight: 600;
        text-align: right;
      }
      
      &.temperature .el-icon {
        color: #f56c6c; /* 温度图标颜色 */
      }
      
      &.humidity .el-icon {
        color: #409eff; /* 湿度图标颜色 */
      }
    }
  }
  
  .gas-levels {
    display: flex;
    gap: 16px;
    margin: 12px 0;
    
    .gas-bar {
      display: flex;
      flex-direction: column;
      align-items: center;
      
      .gas-label {
        margin-bottom: 4px;
        font-size: 12px;
        color: #606266;
      }
      
      .gas-meter {
        position: relative;
        width: 24px;
        height: 80px;
        overflow: hidden;
        background-color: #f0f2f5;
        border-radius: 4px;
        
        .gas-fill {
          position: absolute;
          right: 0;
          bottom: 0;
          left: 0;
          transition: height 0.3s ease;
          
          &.o2-fill {
            background: linear-gradient(to top, #67c23a, #95de64);
          }
          
          &.co2-fill {
            background: linear-gradient(to top, #e6a23c, #f6c659);
          }
        }
        
        .gas-value {
          position: absolute;
          right: 0;
          bottom: -20px;
          left: 0;
          font-size: 11px;
          color: #909399;
          text-align: center;
        }
      }
    }
  }
  
  .section-footer {
    display: flex;
    padding-top: 8px;
    margin-top: auto;
    border-top: 1px dashed #ebeef5;
    justify-content: space-between;
    align-items: center;
  }
  
  .status-indicator {
    position: absolute;
    top: 8px;
    right: 8px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    
    &.status-normal {
      background-color: #67c23a;
    }
    
    &.status-warning {
      background-color: #e6a23c;
    }
    
    &.status-danger {
      background-color: #f56c6c;
    }
  }
}

.section-connector {
  position: relative;
  background-color: #dcdfe6;
  flex-shrink: 0;
  
  &::after {
    position: absolute;
    background-color: #909399;
    border-radius: 50%;
    content: '';
  }
  
  .flow-container.horizontal & {
    &::after {
      top: 50%;
      left: 50%;
      width: 4px;
      height: 4px;
      transform: translate(-50%, -50%);
    }
  }
  
  .flow-container.vertical & {
    &::after {
      top: 50%;
      left: 50%;
      width: 4px;
      height: 4px;
      transform: translate(-50%, -50%);
    }
  }
}

.flow-legend {
  display: flex;
  justify-content: center;
  gap: 24px;
  padding: 12px;
  background-color: #fff;
  border-top: 1px solid #ebeef5;
  
  .legend-item {
    display: flex;
    align-items: center;
    font-size: 12px;
    color: #606266;
    
    .legend-color {
      width: 12px;
      height: 12px;
      margin-right: 6px;
      border-radius: 2px;
      
      &.normal {
        background-color: #67c23a;
      }
      
      &.warning {
        background-color: #e6a23c;
      }
      
      &.danger {
        background-color: #f56c6c;
      }
      
      &.offline {
        background-color: #909399;
      }
    }
  }
}

.detail-charts {
  padding: 16px;
  margin-top: 16px;
  background-color: #f5f7fa;
  border-radius: 4px;
}
</style>
