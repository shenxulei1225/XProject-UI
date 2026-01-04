<template>
  <div class="section-monitor">
    <!-- 工具栏 -->
    <div class="monitor-toolbar">
      <div class="toolbar-left">
        <el-button-group>
          <el-button :icon="ZoomIn" @click="zoomIn" :title="t('common.zoomIn')" />
          <el-button :icon="ZoomOut" @click="zoomOut" :title="t('common.zoomOut')" />
          <el-button :icon="Refresh" @click="resetZoom" :title="t('common.resetZoom')" />
        </el-button-group>
        <el-button :icon="Refresh" @click="refreshData">
          {{ t('common.refresh') }}
        </el-button>
        
        <!-- 视图切换 -->
        <el-radio-group v-model="viewMode" size="default" style="margin-left: 16px;">
          <el-radio-button value="grid">
            <el-icon><Grid /></el-icon>
            <span style="margin-left: 4px;">{{ t('tunnel.section.viewMode.grid') }}</span>
          </el-radio-button>
          <el-radio-button value="continuous">
            <el-icon><Connection /></el-icon>
            <span style="margin-left: 4px;">{{ t('tunnel.section.viewMode.continuous') }}</span>
          </el-radio-button>
          <el-radio-button value="flow">
            <el-icon><Sort /></el-icon>
            <span style="margin-left: 4px;">连续流视图 (旧版)</span>
          </el-radio-button>
          <el-radio-button value="enhancedFlow">
            <el-icon><Sort /></el-icon>
            <span style="margin-left: 4px;">连续流视图</span>
          </el-radio-button>
          <el-radio-button value="chart">
            <el-icon><DataAnalysis /></el-icon>
            <span style="margin-left: 4px;">图表视图</span>
          </el-radio-button>
        </el-radio-group>
      </div>
      <div class="toolbar-right">
        <el-input
          v-model="searchText"
          :placeholder="t('tunnel.section.searchPlaceholder')"
          clearable
          style="width: 200px; margin-right: 10px;"
          @input="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-select
          v-model="filterStatus"
          :placeholder="t('tunnel.section.status')"
          clearable
          style="width: 120px;"
          @change="handleFilterChange"
        >
          <el-option
            v-for="item in statusOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </div>
    </div>

    <!-- 监控内容区域 -->
    <div class="monitor-content">
      <!-- 网格视图 -->
      <div 
        v-if="viewMode === 'grid'"
        ref="containerRef"
        class="sections-container"
        :style="{
          transform: `scale(${zoomLevel})`,
          transformOrigin: 'center center',
          width: '100%',
          height: '100%',
          overflow: 'auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '20px 0'
        }"
      >
        <!-- 分区卡片列表 -->
        <div class="sections-list">
          <SectionCard
            v-for="section in filteredSections"
            :key="section.id"
            :section="section"
            :is-selected="selectedSectionId === section.id"
            :width="cardWidth"
            :height="cardHeight"
            @select="handleSelectSection"
            @dblclick="handleSectionDblClick"
            @mouseenter="handleSectionMouseEnter"
            @mouseleave="handleSectionMouseLeave"
          />
        </div>
      </div>
      
      <!-- 连续视图 -->
      <template v-else-if="viewMode === 'continuous'">
        <div class="continuous-view-container">
          <ContinuousView
            ref="continuousViewRef"
            :sections="filteredSections"
            :selected-section-id="selectedSectionId"
            :zoom-level="zoomLevel"
            :use-mock-data="true"
            @select="handleSelectSection"
            @dblclick="handleSectionDblClick"
            @zoom-in="handleZoomIn"
            @zoom-out="handleZoomOut"
            @zoom-reset="handleZoomReset"
            class="continuous-view-container"
          />
        </div>
      </template>
      
      <!-- 连续流视图 -->
      <template v-else-if="viewMode === 'flow'">
        <div class="flow-view-container">
          <ContinuousFlowView
            ref="flowViewRef"
            :sections="filteredSections"
            :selected-section-id="selectedSectionId"
            @section-click="handleSelectSection"
            @section-hover="handleSectionMouseEnter"
            @section-leave="handleSectionMouseLeave"
          />
        </div>
      </template>
      
      <!-- 增强版连续流视图 -->
      <template v-else-if="viewMode === 'enhancedFlow'">
        <div class="enhanced-flow-container">
          <EnhancedFlowView
            ref="enhancedFlowViewRef"
            :sections="filteredSections"
            :selected-section-id="selectedSectionId"
            @section-click="handleSelectSection"
            @section-hover="handleSectionMouseEnter"
            @section-leave="handleSectionMouseLeave"
          />
        </div>
      </template>
      
      <!-- 图表视图 -->
      <template v-else-if="viewMode === 'chart'">
        <div class="chart-view-container">
          <SectionChartView
            :sections="filteredSections"
            :selected-section-id="selectedSectionId"
            @update:selected-section-id="handleSelectSection"
            @section-click="handleSectionDblClick"
            class="chart-view"
          />
        </div>
      </template>
    </div>

    <!-- 详情抽屉 -->
    <el-drawer
      v-model="drawerVisible"
      :title="currentSection ? currentSection.name : ''"
      direction="rtl"
      size="30%"
      destroy-on-close
    >
      <template v-if="currentSection">
        <el-descriptions :column="1" border>
          <el-descriptions-item :label="t('tunnel.section.code')">
            {{ currentSection.code }}
          </el-descriptions-item>
          <el-descriptions-item :label="t('tunnel.section.name')">
            {{ currentSection.name }}
          </el-descriptions-item>
          <el-descriptions-item :label="t('tunnel.section.compartment')">
            {{ currentSection.compartmentName || '--' }}
          </el-descriptions-item>
          <el-descriptions-item :label="t('tunnel.section.startPoint')">
            {{ currentSection.startPoint }}
          </el-descriptions-item>
          <el-descriptions-item :label="t('tunnel.section.endPoint')">
            {{ currentSection.endPoint }}
          </el-descriptions-item>
          <el-descriptions-item :label="t('tunnel.section.length')">
            {{ currentSection.length }} m
          </el-descriptions-item>
          <el-descriptions-item :label="t('tunnel.section.status')">
            <el-tag :type="getStatusTagType(currentSection.status)">
              {{ getStatusText(currentSection.status) }}
            </el-tag>
          </el-descriptions-item>
        </el-descriptions>

        <el-divider content-position="left">
          {{ t('tunnel.section.environmentInfo') }}
        </el-divider>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-statistic
              :title="t('tunnel.section.temperature')"
              :value="currentSection.temperature || 0"
              suffix="°C"
            />
          </el-col>
          <el-col :span="12">
            <el-statistic
              :title="t('tunnel.section.humidity')"
              :value="currentSection.humidity || 0"
              suffix="%"
            />
          </el-col>
          <el-col :span="12">
            <el-statistic
              :title="t('tunnel.section.o2Level')"
              :value="currentSection.o2Level ? currentSection.o2Level.toFixed(1) : 0"
              suffix="%"
            />
          </el-col>
          <el-col :span="12">
            <el-statistic
              :title="t('tunnel.section.co2Level')"
              :value="currentSection.co2Level ? currentSection.co2Level.toFixed(1) : 0"
              suffix="%"
            />
          </el-col>
        </el-row>
      </template>
    </el-drawer>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import { ZoomIn, ZoomOut, Refresh, Search, Grid, Connection, Sort, DataAnalysis } from '@element-plus/icons-vue'
import SectionCard from './SectionCard.vue'
import ContinuousView from './ContinuousView.vue'
import ContinuousFlowView from './ContinuousFlowView.vue'
import EnhancedFlowView from './EnhancedFlowView.vue'
import SectionChartView from './SectionChartView.vue'
import type { Section, StatusOption } from '../components/types'

const components = {
  SectionCard,
  ContinuousView,
  ContinuousFlowView,
  EnhancedFlowView
}

const { t } = useI18n()

// 状态选项
const statusOptions: StatusOption[] = [
  { value: 0, label: t('tunnel.section.status.normal'), type: 'success' },
  { value: 1, label: t('tunnel.section.status.warning'), type: 'warning' },
  { value: 2, label: t('tunnel.section.status.danger'), type: 'danger' },
  { value: 3, label: t('tunnel.section.status.disabled'), type: 'info' }
]

// 容器引用
const containerRef = ref<HTMLElement | null>(null)
// 视图引用
const continuousViewRef = ref<InstanceType<typeof ContinuousView> | null>(null)
const enhancedFlowViewRef = ref<InstanceType<typeof EnhancedFlowView> | null>(null)

// 分区列表
const sections = ref<Section[]>([])

// 搜索文本
const searchText = ref('')

// 视图模式: 'grid' | 'continuous'
const viewMode = ref<'grid' | 'continuous'>('grid')

// 过滤状态
const filterStatus = ref<number | null>(null)

// 选中的分区ID
const selectedSectionId = ref<string | null>(null)

// 当前选中的分区
const currentSection = ref<Section | null>(null)

// 抽屉可见性
const drawerVisible = ref(false)


// 卡片尺寸
const cardWidth = 250
const cardHeight = 180

// 缩放相关
const zoomLevel = ref(1)
const zoomStep = 0.1
const minZoom = 0.5
const maxZoom = 2

// 过滤后的分区列表
const filteredSections = computed(() => {
  return sections.value.filter(section => {
    const matchesSearch = !searchText.value ||
      section.name.includes(searchText.value) ||
      section.code.includes(searchText.value) ||
      section.startPoint.includes(searchText.value) ||
      section.endPoint.includes(searchText.value)
    
    const matchesStatus = filterStatus.value === null || section.status === filterStatus.value
    
    return matchesSearch && matchesStatus
  })
})

// 获取状态标签类型
const getStatusTagType = (status: number) => {
  const option = statusOptions.find(item => item.value === status)
  return option?.type || 'info'
}

// 获取状态文本
const getStatusText = (status: number) => {
  const option = statusOptions.find(item => item.value === status)
  return option?.label || '--'
}

// 加载分区数据
const loadSections = async () => {
  try {
    // TODO: 替换为实际的API调用
    // const res = await getSectionList({ pageNo: 1, pageSize: 1000 })
    // sections.value = res.data.list || []
    
    // 模拟数据
    sections.value = Array.from({ length: 50 }, (_, i) => ({
      id: `section-${i + 1}`,
      code: `FQ-${String(i + 1).padStart(3, '0')}`,
      name: `分区-${i + 1}`,
      compartmentName: i % 3 === 0 ? '电力舱' : i % 3 === 1 ? '水工舱' : '综合舱',
      startPoint: `K${i * 100}`,
      endPoint: `K${(i + 1) * 100}`,
      length: 100,
      temperature: 20 + Math.floor(Math.random() * 15),
      humidity: 50 + Math.floor(Math.random() * 30),
      o2Level: 18 + Math.floor(Math.random() * 5),
      // CO2浓度范围：0.03% - 0.1% (300-1000ppm)
      co2Level: 0.03 + Math.random() * 0.07,
      status: Math.floor(Math.random() * 4) as 0 | 1 | 2 | 3
    }))
  } catch (error) {
    console.error('加载分区数据失败:', error)
  }
}

// 刷新数据
const refreshData = () => {
  loadSections()
}

// 处理搜索
const handleSearch = () => {
  // 搜索逻辑在计算属性中处理
}

// 处理过滤条件变化
const handleFilterChange = () => {
  // 过滤逻辑在计算属性中处理
}

// 处理选择分区
const handleSelectSection = (section: Section) => {
  selectedSectionId.value = section.id
  currentSection.value = section
  emit('select', section)
}

// 处理分区双击
const handleSectionDblClick = (section: Section) => {
  currentSection.value = section
  drawerVisible.value = true
}

// 处理鼠标移入分区
const handleSectionMouseEnter = (section: Section) => {
  // 可以添加悬停效果
}

// 处理鼠标移出分区
const handleSectionMouseLeave = (section: Section) => {
  // 可以移除悬停效果
}

// 放大
const zoomIn = () => {
  if (zoomLevel.value < maxZoom) {
    const newZoom = Math.min(zoomLevel.value + zoomStep, maxZoom)
    zoomLevel.value = parseFloat(newZoom.toFixed(2))
  }
}

// 缩小
const zoomOut = () => {
  if (zoomLevel.value > minZoom) {
    const newZoom = Math.max(zoomLevel.value - zoomStep, minZoom)
    zoomLevel.value = parseFloat(newZoom.toFixed(2))
  }
}

// 重置缩放
const resetZoom = () => {
  zoomLevel.value = 1
}

// 处理连续视图的缩放事件
const handleZoomIn = () => {
  zoomIn()
}

const handleZoomOut = () => {
  zoomOut()
}

const handleZoomReset = () => {
  resetZoom()
}

// 处理键盘事件
const handleKeyDown = (e: KeyboardEvent) => {
  // 放大: Ctrl + +
  if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '=')) {
    e.preventDefault()
    zoomIn()
  }
  // 缩小: Ctrl + -
  else if ((e.ctrlKey || e.metaKey) && e.key === '-') {
    e.preventDefault()
    zoomOut()
  }
  // 重置: Ctrl + 0
  else if ((e.ctrlKey || e.metaKey) && e.key === '0') {
    e.preventDefault()
    resetZoom()
  }
}

// 暴露方法给父组件
const scrollToSection = (sectionId: string) => {
  selectedSectionId.value = sectionId
  
  if (viewMode.value === 'grid') {
    const element = document.querySelector(`[data-section-id="${sectionId}"]`)
    if (element && containerRef.value) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  } else if (continuousViewRef.value) {
    continuousViewRef.value.scrollToSection(sectionId)
  }
}

// 定义事件
const emit = defineEmits<{
  (e: 'select', section: Section): void
}>()

// 定义暴露给父组件的方法
defineExpose({
  scrollToSection
})

// 生命周期钩子
onMounted(() => {
  // 加载数据
  loadSections()
  
  // 添加键盘事件监听
  window.addEventListener('keydown', handleKeyDown)
})

onBeforeUnmount(() => {
  // 移除键盘事件监听
  window.removeEventListener('keydown', handleKeyDown)
})
</script>

<style scoped>


/* 响应式调整 */
@media (width <= 768px) {
  .monitor-toolbar {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
  
  .toolbar-right {
    width: 100%;
  }
  
  .sections-list {
    justify-content: flex-start;
  }
}

.monitor-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  
  :deep(.continuous-view-container) {
    position: relative;
    padding: 16px;
    overflow: auto;
    background-color: var(--el-bg-color);
    border-radius: var(--el-border-radius-base);
    flex: 1;
    
    &::-webkit-scrollbar {
      width: 8px;
      height: 8px;
    }
    
    &::-webkit-scrollbar-thumb {
      background-color: var(--el-border-color-light);
      border-radius: 4px;
      
      &:hover {
        background-color: var(--el-border-color);
      }
    }
    
    &::-webkit-scrollbar-track {
      background-color: var(--el-fill-color-light);
      border-radius: 4px;
    }
  }
}

.section-monitor {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #f5f7fa;
}

.monitor-toolbar {
  z-index: 1;
  display: flex;
  padding: 10px 16px;
  background-color: #fff;
  border-bottom: 1px solid #e6e6e6;
  box-shadow: 0 1px 4px rgb(0 0 0 / 8%);
  justify-content: space-between;
  align-items: center;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.monitor-content {
  padding: 16px;
  overflow: auto;
  background-color: #f5f7fa;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgb(0 0 0 / 10%);
  flex: 1;
  
  .chart-view-container {
    height: 100%;
    min-height: 500px;
    padding: 16px;
    background-color: #fff;
    border-radius: 4px;
    box-shadow: 0 2px 8px rgb(0 0 0 / 10%);
    
    .chart-view {
      width: 100%;
      height: 100%;
    }
  }
}

.sections-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 16px;
  max-width: 1400px;
  margin: 0 auto;
}

/* 连续视图容器 */
.continuous-view-container,
.flow-view-container,
.enhanced-flow-container {
  width: 100%;
  height: 100%;
}

.enhanced-flow-container {
  min-height: 500px; /* 确保有足够的高度显示内容 */
  overflow: hidden;
  background-color: #f5f7fa;
  border-radius: 4px;
  box-shadow: 0 1px 4px rgb(0 0 0 / 10%);
}

.flow-view-container {
  padding: 16px;
  background-color: #f5f7fa;
}

.flow-view-container .continuous-flow-view {
  display: flex;
  height: 100%;
  background-color: #fff;
  border-radius: 4px;
  box-shadow: 0 1px 4px rgb(0 0 0 / 8%);
  flex-direction: column;
}

.flow-view-container .view-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #e4e7ed;
}

.flow-view-container .flow-container {
  flex: 1;
  padding: 16px;
  overflow: auto;
}

.flow-view-container .flow-legend {
  display: flex;
  padding: 12px 16px;
  border-top: 1px solid #e4e7ed;
  gap: 16px;
  flex-wrap: wrap;
}

.flow-view-container .legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #606266;
}

.flow-view-container .legend-color {
  width: 12px;
  height: 12px;
  border-radius: 2px;
}

.flow-view-container .legend-color.temperature {
  background-color: #67c23a;
}

.flow-view-container .legend-color.o2 {
  background-color: #67c23a;
}

.flow-view-container .legend-color.co2 {
  background-color: #f56c6c;
}

.flow-view-container .legend-color.humidity {
  background-color: #409eff;
}

/* 滚动条样式 */
:deep(.el-drawer__body) {
  padding: 20px;
  box-sizing: border-box;
}

:deep(.el-descriptions__label) {
  width: 100px;
  font-weight: bold;
}
</style>
