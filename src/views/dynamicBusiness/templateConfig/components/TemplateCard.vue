<template>
  <div
    class="template-card"
    :class="{ 'is-selected': selected, 'is-hover': isHover }"
    @mouseenter="isHover = true"
    @mouseleave="isHover = false"
    @click="handleClick"
  >
    <!-- 模板图标 -->
    <div class="template-icon">
      <el-icon :size="48">
        <component :is="getIcon()" />
      </el-icon>
    </div>

    <!-- 模板名称 -->
    <div class="template-name">{{ template.templateName }}</div>

    <!-- 模板描述 -->
    <div class="template-description">{{ template.pageDescription }}</div>

    <!-- 模板标签 -->
    <div class="template-tags">
      <el-tag
        v-for="tag in template.tags"
        :key="tag"
        size="small"
        type="info"
        effect="plain"
      >
        {{ tag }}
      </el-tag>
    </div>

    <!-- 查看详情按钮 -->
    <div v-if="isHover || selected" class="template-actions">
      <el-button type="primary" size="small" @click.stop="handleViewDetail">
        查看详情
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import type { PageTemplate } from '@/api/system/pageTemplate'
import {
  Document,
  Grid,
  List,
  Monitor,
  TrendCharts,
  DataAnalysis,
  Location
} from '@element-plus/icons-vue'

/**
 * 组件属性
 */
interface Props {
  /** 模板数据 */
  template: PageTemplate
  /** 是否选中 */
  selected?: boolean
}

/**
 * 组件事件
 */
interface Emits {
  /** 选择模板 */
  (e: 'select', template: PageTemplate): void
  /** 查看详情 */
  (e: 'view-detail', template: PageTemplate): void
}

const props = withDefaults(defineProps<Props>(), {
  selected: false
})

const emit = defineEmits<Emits>()

// 悬停状态
const isHover = ref(false)

/**
 * 根据模板类型获取图标
 */
const getIcon = () => {
  const iconMap: Record<string, any> = {
    '多Tab数据管理页面': Grid,
    '单模式数据管理页面': Document,
    '简单列表页面': List,
    '监控大屏页面': Monitor,
    '统计报表页面': TrendCharts,
    '驾驶舱页面': DataAnalysis,
    '地图大屏页面': Location
  }
  return iconMap[props.template.templateName] || Document
}

/**
 * 处理点击事件
 */
const handleClick = () => {
  emit('select', props.template)
}

/**
 * 处理查看详情
 */
const handleViewDetail = () => {
  emit('view-detail', props.template)
}
</script>

<style scoped lang="scss">
.template-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px;
  border: 2px solid var(--el-border-color);
  border-radius: 8px;
  background-color: var(--el-bg-color);
  cursor: pointer;
  transition: all 0.3s ease;
  min-height: 280px;

  &:hover,
  &.is-hover {
    border-color: var(--el-color-primary);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    transform: translateY(-4px);
  }

  &.is-selected {
    border-color: var(--el-color-primary);
    background-color: var(--el-color-primary-light-9);
  }

  .template-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 80px;
    height: 80px;
    margin-bottom: 16px;
    border-radius: 50%;
    background-color: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
  }

  .template-name {
    font-size: 16px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    margin-bottom: 8px;
    text-align: center;
  }

  .template-description {
    font-size: 14px;
    color: var(--el-text-color-regular);
    text-align: center;
    margin-bottom: 12px;
    line-height: 1.5;
    flex: 1;
  }

  .template-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: center;
    margin-bottom: 12px;
  }

  .template-actions {
    position: absolute;
    bottom: 16px;
    left: 50%;
    transform: translateX(-50%);
    animation: fadeIn 0.3s ease;
  }
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}
</style>
