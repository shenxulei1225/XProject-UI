<template>
  <!-- 分割线节点 -->
  <div v-if="data.isDivider" class="tree-divider">
    <el-divider>未分类模型</el-divider>
  </div>
  
  <!-- 普通节点 -->
  <div
    v-else
    class="tree-node-content"
    :class="nodeClasses"
    :draggable="data.isModel || isCategoryNode"
    @dragstart="handleDragStart"
    @dragend="handleDragEnd"
    @dragover.prevent="handleDragOver"
    @dragleave="handleDragLeave"
    @drop.prevent="handleDrop"
  >
    <span class="tree-node-main">
      <span class="node-label" :class="labelClasses">
        <!-- 模型节点 -->
        <el-tag v-if="data.isModel" type="primary" size="small" style="margin: 0;">
          <i class="iconfont" style="font-size: 12px; margin-right: 4px;">&#xe615;</i>
          {{ node.label }}
        </el-tag>
        <!-- 实体节点（关联业务中的实体） -->
        <template v-else-if="isEntityNode">
          <el-icon style="margin-right: 4px; color: #909399;"><Document /></el-icon>
          {{ node.label }}
        </template>
        <!-- 分类节点 -->
        <template v-else>
          {{ node.label }}
        </template>
      </span>
    </span>

    <!-- 模型节点的解除绑定操作（仅当前业务显示） -->
    <div 
      v-if="data.isModel && isSameBusiness" 
      class="tree-node-actions model-unbind-action" 
      @click.stop
    >
      <el-tooltip content="解除绑定" :disabled="isScrolling" :show-after="300" placement="top">
        <span class="unbind-text" @click.stop="handleUnbindModel">
          解除绑定
        </span>
      </el-tooltip>
    </div>

    <!-- 分类节点的操作按钮（仅当前业务显示） -->
    <div 
      v-if="isCategoryNode && isSameBusiness" 
      class="tree-node-actions" 
      @click.stop
    >
      <el-tooltip content="新增子分类" :disabled="isScrolling" :show-after="300" placement="top">
        <el-button type="primary" link size="small" @click="handleAddChild">
          <el-icon><Plus /></el-icon>
        </el-button>
      </el-tooltip>
      <el-tooltip content="编辑" :disabled="isScrolling" :show-after="300" placement="top">
        <el-button type="primary" link size="small" @click="handleEdit">
          <el-icon><Edit /></el-icon>
        </el-button>
      </el-tooltip>
      <el-tooltip content="删除" :disabled="isScrolling" :show-after="300" placement="top">
        <el-button type="danger" link size="small" @click="handleDelete">
          <el-icon><Delete /></el-icon>
        </el-button>
      </el-tooltip>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 树节点内容组件
 * 
 * 处理不同类型节点的渲染：
 * - 分割线节点
 * - 模型节点（可拖拽）
 * - 分类节点（可操作）
 * - 实体节点（关联业务中）
 */
import { computed, inject, Ref, ref } from 'vue'
import { Plus, Edit, Delete, Document } from '@element-plus/icons-vue'

const props = defineProps<{
  /** 树节点对象 */
  node: any
  /** 节点数据 */
  data: any
  /** 是否为相同业务类型 */
  isSameBusiness: boolean
  /** 拖拽悬停的分类ID */
  dragOverCategoryId?: number | string | null
}>()

// 从父组件注入滚动状态
const isScrolling = inject<Ref<boolean>>('isScrolling', ref(false))

const emit = defineEmits<{
  (e: 'add-child', data: any): void
  (e: 'edit', data: any): void
  (e: 'delete', data: any): void
  (e: 'unbind-model', data: any): void
  (e: 'dragstart', event: DragEvent, data: any): void
  (e: 'dragend', event: DragEvent, data: any): void
  (e: 'dragover', event: DragEvent, data: any): void
  (e: 'dragleave', event: DragEvent, data: any): void
  (e: 'drop', event: DragEvent, data: any, dropPosition: 'before' | 'after' | 'inner'): void
}>()

// 是否为叶子节点
const isLeafNode = computed(() => {
  return !props.data.children || props.data.children.length === 0
})

// 是否为实体节点（关联业务中的实体）
const isEntityNode = computed(() => {
  return !props.data.isModel && 
         props.data.modelId && 
         !props.data.id?.toString().startsWith('model_') && 
         !props.isSameBusiness
})

// 是否为分类节点
const isCategoryNode = computed(() => {
  return !props.data.isModel && !props.data.modelId
})

// 当前节点的拖拽落点提示（仅用于视觉反馈）
const hoverDropPosition = ref<'before' | 'after' | 'inner' | null>(null)

// 节点样式类
const nodeClasses = computed(() => ({
  'is-leaf': isLeafNode.value,
  'drag-over-category': props.dragOverCategoryId === props.data.id,
  'drop-before': props.dragOverCategoryId === props.data.id && hoverDropPosition.value === 'before',
  'drop-after': props.dragOverCategoryId === props.data.id && hoverDropPosition.value === 'after',
  'drop-inner': props.dragOverCategoryId === props.data.id && hoverDropPosition.value === 'inner',
  'is-model-node': props.data.isModel,
  'is-entity-node': isEntityNode.value
}))

// 标签样式类
const labelClasses = computed(() => ({
  'model-label': props.data.isModel,
  'entity-label': isEntityNode.value
}))

// 事件处理
const handleAddChild = (event?: Event) => {
  if (event) {
    event.stopPropagation()
  }
  emit('add-child', props.data)
}
const handleEdit = (event?: Event) => {
  if (event) {
    event.stopPropagation()
  }
  emit('edit', props.data)
}
const handleDelete = (event?: Event) => {
  if (event) {
    event.stopPropagation()
  }
  emit('delete', props.data)
}
const handleUnbindModel = () => emit('unbind-model', props.data)

const handleDragStart = (event: DragEvent) => emit('dragstart', event, props.data)
const handleDragEnd = (event: DragEvent) => emit('dragend', event, props.data)
const handleDragOver = (event: DragEvent) => {
  hoverDropPosition.value = computeDropPosition(event)
  emit('dragover', event, props.data)
}
const handleDragLeave = (event: DragEvent) => {
  hoverDropPosition.value = null
  emit('dragleave', event, props.data)
}

const computeDropPosition = (event: DragEvent): 'before' | 'after' | 'inner' => {
  const targetEl = event.currentTarget as HTMLElement | null
  if (!targetEl) return 'inner'

  // 采用三段式：上 25% -> before；下 25% -> after；中间 -> inner
  const rect = targetEl.getBoundingClientRect()
  const y = event.clientY - rect.top
  const height = rect.height || 1

  if (y <= height * 0.25) return 'before'
  if (y >= height * 0.75) return 'after'
  return 'inner'
}

const handleDrop = (event: DragEvent) => {
  const dropPosition = computeDropPosition(event)
  hoverDropPosition.value = null
  emit('drop', event, props.data, dropPosition)
}
</script>

<style scoped lang="scss">
.tree-divider {
  width: 100%;
  pointer-events: none;
  padding: 8px 0;
  
  :deep(.el-divider) {
    margin: 0;
  }
}

.tree-node-content {
  display: flex !important;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 4px 0;
  flex-wrap: nowrap !important; /* 强制不换行 */

  &.drag-over-category {
    background-color: #e6f7ff;
    border-radius: 4px;
  }

  // 拖拽落点指示器：同级 BEFORE/AFTER 用上下边线提示
  &.drop-before {
    position: relative;
  }

  &.drop-before::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    height: 2px;
    background-color: var(--el-color-primary);
    border-radius: 2px;
  }

  &.drop-after {
    position: relative;
  }

  &.drop-after::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 2px;
    background-color: var(--el-color-primary);
    border-radius: 2px;
  }

  // INNER：保持背景提示即可（由 drag-over-category 提供），这里加一点强调边框
  &.drop-inner {
    outline: 1px dashed var(--el-color-primary-light-3);
    outline-offset: -1px;
  }

  &.is-model-node {
    cursor: grab;
    
    &:active {
      cursor: grabbing;
    }
  }

  .tree-node-main {
    flex: 1;
    min-width: 0; /* 允许文本截断 */
    overflow: hidden;
    
    .node-label {
      display: inline-block;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      
      &.entity-label {
        color: #909399;
      }
    }
  }

  .tree-node-actions {
    display: none;
    align-items: center;
    gap: 4px;
    margin-left: 8px;
    flex-shrink: 0 !important; /* 强制不压缩 */
    white-space: nowrap !important; /* 强制不换行 */
    pointer-events: auto; /* 确保可以接收点击事件 */
    z-index: 10; /* 确保在节点内容之上 */

    &.model-unbind-action {
      .unbind-text {
        color: #f56c6c;
        font-size: 12px;
        cursor: pointer;
        white-space: nowrap;
        
        &:hover {
          text-decoration: underline;
        }
      }
    }
    
    // 确保按钮不换行
    .el-button {
      flex-shrink: 0;
      pointer-events: auto; /* 确保按钮可以点击 */
    }
  }

  &:hover {
    .tree-node-actions {
      display: flex;
      flex-wrap: nowrap;
    }
  }
}
</style>
