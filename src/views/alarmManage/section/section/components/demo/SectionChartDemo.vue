<template>
  <div class="section-chart-demo">
    <el-card class="mb-4">
      <template #header>
        <div class="flex justify-between items-center">
          <span>隧道区间环境监测数据</span>
          <div>
            <el-button type="primary" size="small" @click="refreshData">
              <el-icon><Refresh /></el-icon> 刷新数据
            </el-button>
            <el-button size="small" @click="toggleAutoRefresh" :type="autoRefresh ? 'danger' : 'success'" class="ml-2">
              <el-icon><VideoPlay v-if="!autoRefresh" /><VideoPause v-else /></el-icon>
              {{ autoRefresh ? '停止自动刷新' : '开始自动刷新' }}
            </el-button>
          </div>
        </div>
      </template>
      
      <SectionChartView 
        :sections="sections" 
        :selected-section-id="selectedSectionId"
        @update:selected-section-id="handleSelectSection"
        @section-click="handleSectionClick"
        ref="chartRef"
      />
      
      <el-divider />
      
      <el-descriptions title="选中区间详情" :column="2" border v-if="selectedSection">
        <el-descriptions-item label="区间名称">{{ selectedSection.name }}</el-descriptions-item>
        <el-descriptions-item label="区间编号">{{ selectedSection.code }}</el-descriptions-item>
        <el-descriptions-item label="温度">
          <el-tag :type="getStatusType(selectedSection.temperature, 30, 35)">
            {{ selectedSection.temperature }}°C
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="氧气浓度">
          <el-tag :type="getStatusType(selectedSection.o2Level, 20, 19.5, true)">
            {{ selectedSection.o2Level }}%
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="二氧化碳浓度">
          <el-tag :type="getStatusType(selectedSection.co2Level, 0.3, 0.5)">
            {{ selectedSection.co2Level }}%
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getStatusTagType(selectedSection.status)">
            {{ getStatusText(selectedSection.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="最后更新时间" :span="2">
          {{ formatTime(selectedSection.updateTime) }}
        </el-descriptions-item>
      </el-descriptions>
      <el-empty v-else description="请点击图表中的柱状图选择区间" />
    </el-card>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { Refresh, VideoPlay, VideoPause } from '@element-plus/icons-vue'
import SectionChartView from '../monitor/SectionChartView.vue'
import { generateMockSections, getRealtimeMockSection } from '@/utils/mock/tunnelData'
import type { Section } from '@/api/infra/tunnel/types'

// 生成模拟数据
const sections = ref<Section[]>([])
const selectedSectionId = ref<string>()
const selectedSection = ref<Section>()
const autoRefresh = ref(false)
let refreshTimer: number | null = null
const chartRef = ref<InstanceType<typeof SectionChartView>>()

// 初始化数据
const initData = () => {
  sections.value = generateMockSections(12)
  if (sections.value.length > 0) {
    selectedSectionId.value = sections.value[0].id
    selectedSection.value = sections.value[0]
  }
}

// 刷新数据
const refreshData = () => {
  if (selectedSectionId.value) {
    const index = sections.value.findIndex(s => s.id === selectedSectionId.value)
    if (index !== -1) {
      sections.value[index] = getRealtimeMockSection(sections.value[index])
      if (selectedSection.value?.id === sections.value[index].id) {
        selectedSection.value = { ...sections.value[index] }
      }
    }
  }
  
  // 触发图表更新
  chartRef.value?.resize()
}

// 开始/停止自动刷新
const toggleAutoRefresh = () => {
  autoRefresh.value = !autoRefresh.value
  
  if (autoRefresh.value) {
    refreshTimer = window.setInterval(refreshData, 3000)
  } else if (refreshTimer) {
    clearInterval(refreshTimer)
    refreshTimer = null
  }
}

// 选择区间
const handleSelectSection = (id: string) => {
  selectedSectionId.value = id
  selectedSection.value = sections.value.find(s => s.id === id)
}

// 点击区间
const handleSectionClick = (section: Section) => {
  console.log('Section clicked:', section)
}

// 获取状态标签类型
const getStatusTagType = (status?: number) => {
  switch (status) {
    case 0: return 'success' // 正常
    case 1: return 'warning'  // 警告
    case 2: return 'danger'   // 危险
    case 3: return 'info'     // 停用
    default: return ''
  }
}

// 获取状态文本
const getStatusText = (status?: number) => {
  switch (status) {
    case 0: return '正常'
    case 1: return '警告'
    case 2: return '危险'
    case 3: return '停用'
    default: return '未知'
  }
}

// 获取状态类型
const getStatusType = (value: number = 0, warnThreshold: number, dangerThreshold: number, reverse = false) => {
  if (reverse) {
    if (value < dangerThreshold) return 'danger'
    if (value < warnThreshold) return 'warning'
    return 'success'
  } else {
    if (value > dangerThreshold) return 'danger'
    if (value > warnThreshold) return 'warning'
    return 'success'
  }
}

// 格式化时间
const formatTime = (time?: string) => {
  if (!time) return '--'
  return new Date(time).toLocaleString()
}

// 初始化
onMounted(() => {
  initData()
  
  // 组件卸载时清除定时器
  onBeforeUnmount(() => {
    if (refreshTimer) {
      clearInterval(refreshTimer)
    }
  })
})
</script>

<style scoped>
.section-chart-demo {
  min-height: 100%;
  padding: 20px;
  background-color: #f5f7fa;
  box-sizing: border-box;
}

.mb-4 {
  margin-bottom: 1rem;
}

.ml-2 {
  margin-left: 0.5rem;
}

.flex {
  display: flex;
}

.justify-between {
  justify-content: space-between;
}

.items-center {
  align-items: center;
}
</style>
