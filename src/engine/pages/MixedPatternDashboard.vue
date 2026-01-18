<!--
  混合模式页面（大屏/驾驶舱）
  
  实现混合模式页面布局，区域网格布局，SectionRenderer组件
  
  @see .kiro/specs/动态业务管理/页面模板引擎/design.md
-->

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import type { ParsedPageConfig } from '../types'
import { useSectionLoader } from '../hooks/useSectionLoader'
import SectionRenderer from '../components/SectionRenderer.vue'

interface Props {
  config: ParsedPageConfig
}

const props = defineProps<Props>()

// 使用区域数据加载器
const {
  sectionDataMap,
  loadingMap,
  errorMap,
  loadAllSections,
  reloadSection
} = useSectionLoader(computed(() => props.config.sections))

// 计算网格布局样式
const gridStyle = computed(() => {
  // 计算最大行数和列数
  let maxRow = 0
  let maxCol = 0
  
  props.config.sections.forEach(section => {
    const endRow = section.position.row + section.position.rowSpan
    const endCol = section.position.col + section.position.colSpan
    maxRow = Math.max(maxRow, endRow)
    maxCol = Math.max(maxCol, endCol)
  })
  
  return {
    display: 'grid',
    gridTemplateRows: `repeat(${maxRow}, 1fr)`,
    gridTemplateColumns: `repeat(${maxCol}, 1fr)`,
    gap: '16px',
    padding: '16px',
    height: '100%'
  }
})

// 获取区域样式
const getSectionStyle = (section: any) => {
  return {
    gridRow: `${section.position.row + 1} / ${section.position.row + section.position.rowSpan + 1}`,
    gridColumn: `${section.position.col + 1} / ${section.position.col + section.position.colSpan + 1}`
  }
}

// 初始化加载
onMounted(async () => {
  try {
    await loadAllSections()
  } catch (error) {
    console.error('初始化加载失败:', error)
    ElMessage.error('页面加载失败，请刷新重试')
  }
})
</script>

<template>
  <div class="mixed-pattern-dashboard">
    <div class="dashboard-header">
      <h2>{{ config.pageName }}</h2>
    </div>
    
    <div class="dashboard-content" :style="gridStyle">
      <div
        v-for="section in config.sections"
        :key="section.id"
        class="section-container"
        :style="getSectionStyle(section)"
      >
        <SectionRenderer
          :section="section"
          :data="sectionDataMap[section.id]"
          :loading="loadingMap[section.id]"
          :error="errorMap[section.id]"
          @reload="() => reloadSection(section.id)"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.mixed-pattern-dashboard {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;

  .dashboard-header {
    padding: 16px 24px;
    background: #fff;
    border-bottom: 1px solid #e4e7ed;

    h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 500;
      color: #303133;
    }
  }

  .dashboard-content {
    flex: 1;
    overflow: auto;
  }

  .section-container {
    min-height: 0;
    overflow: hidden;
  }
}
</style>
