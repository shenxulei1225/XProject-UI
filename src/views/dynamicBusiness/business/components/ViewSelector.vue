<template>
  <div v-if="showTabs" class="view-selector">
    <el-tabs
      v-model="activeViewId"
      type="card"
      size="small"
      class="view-selector-tabs"
      :disabled="disabled"
      @tab-change="handleViewChange"
    >
      <el-tab-pane
        v-for="view in views"
        :key="view.id"
        :label="view.name"
        :name="view.id"
      />
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
/**
 * 视图选择器组件
 * 
 * 用于在数据管理页面左侧面板顶部显示视图 Tab，支持切换不同视图
 * - 使用 el-tabs 实现 Tab 切换
 * - 接收 views 数组和 activeView 属性
 * - 触发 view-change 事件（仅在用户主动切换时触发）
 * - 至少有一个视图时显示 Tab 栏（确保当前业务的分类tab始终显示）
 * 
 * @see .kiro/specs/multi-view-architecture/design.md
 * @see FR-003 多视图支持
 */
import { computed, ref, watch } from 'vue'
import type { ViewConfig } from '@/types/view-config'

const props = withDefaults(defineProps<{
  /** 视图配置列表 */
  views: ViewConfig[]
  /** 当前激活的视图ID */
  activeView?: string
  /** 是否禁用Tab切换 */
  disabled?: boolean
}>(), {
  views: () => [],
  activeView: '',
  disabled: false
})

const emit = defineEmits<{
  /** 视图切换事件（仅用户主动切换时触发） */
  (e: 'view-change', viewId: string): void
  /** v-model 更新事件 */
  (e: 'update:activeView', viewId: string): void
}>()

/** 当前激活的视图ID（内部状态） */
const activeViewId = ref(props.activeView || (props.views.length > 0 ? props.views[0].id : ''))

/** 是否显示 Tab 栏（至少有一个视图时显示，确保当前业务的分类 tab 始终显示） */
const showTabs = computed(() => props.views.length >= 1)

// 监听外部 activeView 变化，同步内部状态
watch(() => props.activeView, (newVal) => {
  if (newVal && newVal !== activeViewId.value) {
    activeViewId.value = newVal
  }
})

// 监听 views 变化，确保 activeViewId 有效
// 注意：这里只更新内部状态，不触发 view-change 事件
// view-change 事件只在用户主动切换时触发
watch(() => props.views, (newViews) => {
  console.log('newViews----->>> :', newViews)
  if (newViews.length > 0) {
    const viewExists = newViews.some(v => v.id === activeViewId.value)
    if (!viewExists) {
      activeViewId.value = newViews[0].id
      // 只更新 v-model，不触发 view-change
      emit('update:activeView', activeViewId.value)
    }
  }
}, { immediate: true })

/**
 * 处理视图切换（用户主动点击 Tab 时触发）
 * @param viewId 新的视图ID
 */
const handleViewChange = (viewId: string | number) => {
  // 如果禁用状态，不处理切换
  if (props.disabled) {
    return
  }
  
  const id = String(viewId)
  emit('update:activeView', id)
  emit('view-change', id)
}
</script>

<style scoped lang="scss">
.view-selector {
  margin-bottom: 12px;
  flex-shrink: 0; /* 防止被压缩 */

  .view-selector-tabs {
    :deep(.el-tabs__header) {
      margin-bottom: 0;
    }

    :deep(.el-tabs__item) {
      padding: 0 16px;
      height: 32px;
      line-height: 32px;
      font-size: 13px;
      color: var(--el-text-color-regular);
      transition: all 0.3s;
    }

    :deep(.el-tabs__item.is-active) {
      color: var(--el-color-primary) !important;
      font-weight: 500;
      position: relative;
      
      &::after {
        content: '';
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        height: 2px;
        background-color: var(--el-color-primary);
      }
    }

    :deep(.el-tabs__item:hover) {
      color: var(--el-color-primary);
    }

    :deep(.el-tabs__nav-wrap::after) {
      height: 1px;
      background-color: var(--el-border-color-light);
    }
  }
}
</style>
