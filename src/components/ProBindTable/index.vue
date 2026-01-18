<template>
  <section class="pro-table">
    <!-- 搜索卡片 -->
    <el-card v-if="searchFields.length" shadow="never" class="mb-16">
      <el-form
        ref="searchFormRef"
        :inline="true"
        :model="searchModel"
        class="search-form"
      >
        <el-form-item
          v-for="field in searchFields"
          :key="field.prop"
          :label="field.label"
          :prop="field.prop"
          :style="{ width: getFieldWidth(field) }"
        >
          <!-- 输入型搜索 -->
          <el-input
            v-if="field.searchType === 'input'"
            v-model="searchModel[field.prop]"
            :placeholder="field.placeholder || `请输入${field.label}`"
            clearable
            @keyup.enter="handleSearch"
          />
          <!-- 选择型搜索 -->
          <el-select
            v-else-if="field.searchType === 'select'"
            v-model="searchModel[field.prop]"
            :placeholder="field.placeholder || `请选择${field.label}`"
            clearable
          >
            <el-option
              v-for="opt in field.options || []"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
          <!-- 默认以输入框渲染 -->
          <el-input
            v-else
            v-model="searchModel[field.prop]"
            :placeholder="field.placeholder || `请输入${field.label}`"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 表格区 -->
    <el-card shadow="never" class="table-card">
      <div class="table-toolbar">
        <div class="toolbar-left">
          <el-button
            v-if="hasLeftPanel"
            @click="toggleSidebar"
          >
            <el-icon class="mr-4px">
              <component :is="sidebarCollapsed ? Expand : Fold" />
            </el-icon>
            {{ sidebarCollapsed ? '展开侧栏' : '收起侧栏' }}
          </el-button>
          <el-button type="primary" @click="handleAdd">新增</el-button>
          <slot name="toolbar-left"></slot>
        </div>
        <div class="toolbar-right">
          <div class="toolbar-actions">
            <el-popover placement="bottom" trigger="click" width="220">
              <template #reference>
                <el-button text  class="column-display-btn">
                  <el-icon><Setting /></el-icon>
                </el-button>
              </template>
              <el-checkbox-group v-model="visibleColumns">
                <div v-for="col in columns" :key="col.prop" class="column-checkbox">
                  <el-checkbox :label="col.prop" :disabled="col.disableToggle">
                    {{ col.label }}
                  </el-checkbox>
                </div>
              </el-checkbox-group>
            </el-popover>
            
            <span class="divider"></span>
            <el-button text class="refresh-btn" @click="handleRefresh">
              <el-icon><RefreshRight /></el-icon>
            </el-button>
          </div>
        </div>
      </div>

      <div class="table-main">
        <div
          v-if="hasLeftPanel"
          class="table-sidebar-wrap"
          :class="{ 'is-collapsed': sidebarCollapsed }"
          :style="{ width: sidebarCollapsed ? '0px' : sidebarWidth }"
        >
          <aside class="table-sidebar">
            <div class="table-sidebar-content">
              <el-tree
                :data="treeData"
                :props="treeNodeProps"
                :default-expand-all="treeDefaultExpandAll"
                :highlight-current="treeHighlightCurrent"
                :node-key="treeNodeKey"
                @node-click="handleTreeNodeClick"
              >
                <template #default="{ node, data }">
                  <span
                    class="tree-node-content"
                    :class="{ 
                      'drag-over': dragOverNodeId === getNodeId(data),
                      'drag-over-before': dragOverNodeId === getNodeId(data) && dragOverPosition === 'before',
                      'drag-over-after': dragOverNodeId === getNodeId(data) && dragOverPosition === 'after',
                      'drag-over-inside': dragOverNodeId === getNodeId(data) && dragOverPosition === 'inside',
                      'dragging': draggedTreeNodeData && getNodeId(draggedTreeNodeData) === getNodeId(data)
                    }"
                    draggable="true"
                    @dragstart="handleTreeNodeDragStart($event, data, node)"
                    @dragend="handleTreeNodeDragEnd($event)"
                    @dragover.prevent="handleTreeDragOver($event, data, node)"
                    @dragleave="handleTreeDragLeave($event)"
                    @drop.prevent="handleTreeDrop($event, data, node)"
                  >
                    <template v-if="$slots['tree-node']">
                      <slot name="tree-node" :node="node" :data="data"></slot>
                    </template>
                    <template v-else>
                      <span>{{ node.label }}</span>
                    </template>
                  </span>
                </template>
              </el-tree>
            </div>
          </aside>
        </div>

        <div
          class="table-content"
          :class="{ 'with-sidebar-gap': hasLeftPanel && !sidebarCollapsed }"
        >
          <el-table
            v-loading="loading"
            :data="data"
            :row-key="rowKey || 'id'"
            :tree-props="treeProps"
            :default-expand-all="defaultExpandAll"
            border
            height="100%"
            style="width: 100%;flex: 1;"
            row-class-name="draggable-table-row"
          >
            <el-table-column
              v-for="col in displayColumns"
              :key="col.prop"
              :prop="col.prop"
              :label="col.label"
              :width="col.width"
              :min-width="col.minWidth"
              :align="col.align || 'left'"
              :fixed="col.fixed"
              :show-overflow-tooltip="col.showOverflowTooltip ?? true"
            >
              <template v-if="$slots[col.prop]" #default="scope">
                <slot :name="col.prop" v-bind="scope">
                  {{ scope.row[col.prop] }}
                </slot>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>
      <div v-if="showPagination" class="pagination-wrap">
        <el-pagination
          background
          :layout="paginationLayout"
          :total="paginationTotal"
          :page-size="paginationPageSize"
          :page-sizes="paginationPageSizes"
          :current-page="paginationPageNo"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>
  </section>
</template>

<script lang="ts" setup>
import { Expand, Fold, Setting, RefreshRight } from '@element-plus/icons-vue'
import { computed, nextTick, reactive, ref, watch } from 'vue'

type SearchType = 'input' | 'select'

export interface ProColumn {
  prop: string
  label: string
  width?: number | string
  minWidth?: number | string
  align?: 'left' | 'center' | 'right'
  fixed?: boolean | 'left' | 'right'
  showOverflowTooltip?: boolean
  disableToggle?: boolean
  // 搜索相关
  search?: boolean
  searchType?: SearchType
  placeholder?: string
  options?: { label: string; value: any }[]
  searchWidth?: number | string
}

const props = defineProps<{
  // 表格数据
  data: any[]
  // 表格列
  columns: ProColumn[]
  loading?: boolean
  // 行数据主键
  rowKey?: string
  // 搜索项宽度
  searchItemWidth?: number | string
  // 分页
  pagination?: boolean
  pageNo?: number
  pageSize?: number
  total?: number
  pageSizes?: number[]
  // 分页布局
  paginationLayout?: string
  // 左侧面板宽度
  leftPanelWidth?: number | string
  // 树形表格相关
  treeProps?: { children?: string; hasChildren?: string }
  defaultExpandAll?: boolean
  // 左侧树形数据
  treeData?: any[]
  // 树形节点配置
  treeNodeProps?: { children?: string; label?: string; disabled?: string }
  // 树形节点key
  treeNodeKey?: string
  // 树形默认展开所有节点
  treeDefaultExpandAll?: boolean
  // 树形高亮当前选中节点
  treeHighlightCurrent?: boolean
}>()

const emit = defineEmits<{
  (e: 'search', payload: Record<string, any>): void
  (e: 'reset'): void
  (e: 'update:columns', columns: ProColumn[]): void
  // 分页相关
  (e: 'update:pageNo', pageNo: number): void
  (e: 'update:pageSize', pageSize: number): void
  (e: 'page-change', pageNo: number): void
  (e: 'page-size-change', pageSize: number): void
  // 操作
  (e: 'add'): void
  // 树形节点点击
  (e: 'tree-node-click', data: any, node: any): void
  // 拖拽到树节点
  (e: 'row-drop-to-tree', rowData: any, treeNodeData: any, treeNode: any): void
  // 树节点之间排序，position: 'before' | 'after' | 'inside' 表示拖动到目标节点之前、之后或作为子节点
  (e: 'tree-node-reorder', draggedNodeData: any, draggedNode: any, targetNodeData: any, targetNode: any, position: 'before' | 'after' | 'inside'): void
}>()

const searchFormRef = ref()
const searchModel = reactive<Record<string, any>>({})
const visibleColumns = ref<string[]>([])
const sidebarCollapsed = ref(false)
const dragOverNodeId = ref<string | number | null>(null)
const dragOverPosition = ref<'before' | 'after' | 'inside' | null>(null) // 拖拽位置：之前、之后、内部
const draggedRowData = ref<any>(null)
const draggedTreeNodeData = ref<any>(null)
const draggedTreeNode = ref<any>(null)
const dragType = ref<'row' | 'tree' | null>(null) // 区分拖拽类型
const hasLeftPanel = computed(() => !!props.treeData && props.treeData.length > 0)
const sidebarWidth = computed(() => {
  const w = props.leftPanelWidth ?? 260
  return typeof w === 'number' ? `${w}px` : w
})


const searchFields = computed(() => props.columns?.filter((c) => c.search) || [])

const initState = () => {
  // 初始化搜索模型
  searchFields.value.forEach((field) => {
    if (!(field.prop in searchModel)) {
      searchModel[field.prop] = ''
    }
  })
  // 初始化显示列
  visibleColumns.value = props.columns?.map((c) => c.prop) || []
}

watch(
  () => props.columns,
  () => {
    initState()
  },
  { immediate: true, deep: true }
)

const displayColumns = computed(() =>
  (props.columns || []).filter((c) => visibleColumns.value.includes(c.prop))
)

const handleSearch = () => {
  emit('search', { ...searchModel })
}

const handleReset = () => {
  searchFields.value.forEach((field) => {
    searchModel[field.prop] = ''
  })
  searchFormRef.value?.resetFields?.()
  emit('reset')
}

const toggleSidebar = () => {
  sidebarCollapsed.value = !sidebarCollapsed.value
}

const handleAdd = () => {
  emit('add')
}

const handleRefresh = () => {
  emit('search', { ...searchModel })
}

const getFieldWidth = (field: ProColumn) => {
  const width = field.searchWidth ?? props.searchItemWidth ?? 260
  return typeof width === 'number' ? `${width}px` : width
}

// 分页
const showPagination = computed(() => props.pagination !== false)
const paginationPageNo = computed(() => props.pageNo ?? 1)
const paginationPageSize = computed(() => props.pageSize ?? 10)
const paginationTotal = computed(() => props.total ?? 0)
const paginationPageSizes = computed(() => props.pageSizes ?? [10, 20, 50, 100])
const paginationLayout = computed(
  () => props.paginationLayout || 'total, sizes, prev, pager, next, jumper'
)

const handleSizeChange = (size: number) => {
  emit('update:pageSize', size)
  emit('page-size-change', size)
}

const handleCurrentChange = (page: number) => {
  emit('update:pageNo', page)
  emit('page-change', page)
}

const handleTreeNodeClick = (data: any, node: any) => {
  emit('tree-node-click', data, node)
}

// 获取节点的唯一标识
const getNodeId = (data: any): string | number => {
  if (props.treeNodeKey && data[props.treeNodeKey] !== undefined) {
    return data[props.treeNodeKey]
  }
  return JSON.stringify(data)
}

// 处理树节点拖拽开始
const handleTreeNodeDragStart = (event: DragEvent, data: any, node: any) => {
  // 阻止事件冒泡，避免触发表格行的拖拽
  event.stopPropagation()
  
  draggedTreeNodeData.value = data
  draggedTreeNode.value = node
  dragType.value = 'tree'
  
  event.dataTransfer!.effectAllowed = 'move'
  event.dataTransfer!.setData('text/plain', JSON.stringify(data))
  
  // 添加拖拽样式
  const target = event.target as HTMLElement
  const nodeEl = target.closest('.tree-node-content') as HTMLElement
  if (nodeEl) {
    nodeEl.classList.add('tree-dragging')
  }
}

// 处理树节点拖拽结束
const handleTreeNodeDragEnd = (event: DragEvent) => {
  const target = event.target as HTMLElement
  const nodeEl = target.closest('.tree-node-content') as HTMLElement
  if (nodeEl) {
    nodeEl.classList.remove('tree-dragging')
  }
  
  // 延迟清除，确保 drop 事件能获取到数据
  setTimeout(() => {
    if (dragOverNodeId.value === null) {
      draggedTreeNodeData.value = null
      draggedTreeNode.value = null
      dragType.value = null
    }
  }, 100)
}

// 处理树节点拖拽悬停
const handleTreeDragOver = (event: DragEvent, data: any, node: any) => {
  event.preventDefault()
  
  // 如果是树节点拖拽，且不是拖拽到自己，才允许放置
  if (dragType.value === 'tree') {
    const draggedId = getNodeId(draggedTreeNodeData.value)
    const targetId = getNodeId(data)
    
    // 不能拖拽到自己或自己的子节点
    if (draggedId === targetId) {
      event.dataTransfer!.dropEffect = 'none'
      dragOverNodeId.value = null
      dragOverPosition.value = null
      return
    }
    
    // 检查是否是拖拽到自己的子节点（需要递归检查）
    if (isDescendant(draggedTreeNodeData.value, data)) {
      event.dataTransfer!.dropEffect = 'none'
      dragOverNodeId.value = null
      dragOverPosition.value = null
      return
    }
    
    // 根据鼠标位置判断放置位置
    const target = event.currentTarget as HTMLElement
    if (target) {
      const rect = target.getBoundingClientRect()
      const mouseY = event.clientY
      const nodeHeight = rect.height
      const relativeY = mouseY - rect.top
      
      // 计算放置位置：上1/3为before，下1/3为after，中间1/3为inside
      const threshold = nodeHeight / 3
      
      if (relativeY < threshold) {
        // 拖动到目标节点之前（同级前面）
        dragOverPosition.value = 'before'
      } else if (relativeY > nodeHeight - threshold) {
        // 拖动到目标节点之后（同级后面）
        dragOverPosition.value = 'after'
      } else {
        // 拖动到目标节点下级（作为子节点）
        dragOverPosition.value = 'inside'
      }
    }
  }
  
  event.dataTransfer!.dropEffect = 'move'
  dragOverNodeId.value = getNodeId(data)
}

// 检查 target 是否是 dragged 的子节点
const isDescendant = (dragged: any, target: any): boolean => {
  const childrenKey = props.treeNodeProps?.children || 'children'
  const children = dragged[childrenKey] || []
  
  for (const child of children) {
    if (getNodeId(child) === getNodeId(target)) {
      return true
    }
    if (isDescendant(child, target)) {
      return true
    }
  }
  return false
}

// 处理树节点拖拽离开
const handleTreeDragLeave = (event: DragEvent) => {
  // 检查是否真的离开了节点区域
  const relatedTarget = event.relatedTarget as HTMLElement
  const currentTarget = event.currentTarget as HTMLElement
  if (!relatedTarget || !currentTarget?.contains(relatedTarget)) {
    dragOverNodeId.value = null
    dragOverPosition.value = null
  }
}

// 处理树节点放置
const handleTreeDrop = (event: DragEvent, data: any, node: any) => {
  event.preventDefault()
  event.stopPropagation()
  
  const position = dragOverPosition.value || 'inside' // 默认作为子节点
  dragOverNodeId.value = null
  dragOverPosition.value = null
  
  // 区分拖拽类型
  if (dragType.value === 'tree' && draggedTreeNodeData.value) {
    // 树节点之间的拖拽排序
    const draggedId = getNodeId(draggedTreeNodeData.value)
    const targetId = getNodeId(data)
    
    // 不能拖拽到自己
    if (draggedId === targetId) {
      draggedTreeNodeData.value = null
      draggedTreeNode.value = null
      dragType.value = null
      return
    }
    
    // 检查是否是拖拽到自己的子节点
    if (isDescendant(draggedTreeNodeData.value, data)) {
      draggedTreeNodeData.value = null
      draggedTreeNode.value = null
      dragType.value = null
      return
    }
    
    // 触发树节点排序事件，传递位置信息
    emit('tree-node-reorder', draggedTreeNodeData.value, draggedTreeNode.value, data, node, position)
    
    draggedTreeNodeData.value = null
    draggedTreeNode.value = null
    dragType.value = null
  } else if (dragType.value === 'row' && draggedRowData.value) {
    // 表格行拖拽到树节点
    emit('row-drop-to-tree', draggedRowData.value, data, node)
    draggedRowData.value = null
    dragType.value = null
  }
}

// 初始化表格行的拖拽功能
const initTableRowDrag = () => {
  if (!hasLeftPanel.value || !props.data || props.data.length === 0) {
    return
  }
  
  nextTick(() => {
    const tableEl = document.querySelector('.table-content .el-table__body-wrapper')
    if (!tableEl) return
    
    // 移除旧的监听器（如果存在）
    const oldRows = tableEl.querySelectorAll('.el-table__row')
    oldRows.forEach((row) => {
      const rowEl = row as HTMLElement
      rowEl.draggable = false
      rowEl.removeEventListener('dragstart', handleRowDragStart as EventListener)
      rowEl.removeEventListener('dragend', handleRowDragEnd as EventListener)
    })
    
    // 添加新的监听器
    const rows = tableEl.querySelectorAll('.el-table__row')
    rows.forEach((row) => {
      const rowEl = row as HTMLElement
      rowEl.draggable = true
      rowEl.addEventListener('dragstart', handleRowDragStart as EventListener)
      rowEl.addEventListener('dragend', handleRowDragEnd as EventListener)
    })
  })
}

// 处理行拖拽开始
const handleRowDragStart = (event: DragEvent) => {
  const target = event.target as HTMLElement
  const rowEl = target.closest('.el-table__row') as HTMLElement
  
  if (rowEl) {
    // 获取行索引
    const tbody = rowEl.closest('tbody')
    if (!tbody) return
    
    const rowIndex = Array.from(tbody.querySelectorAll('.el-table__row')).indexOf(rowEl)
    const rowData = props.data[rowIndex]
    
    if (rowData) {
      draggedRowData.value = rowData
      dragType.value = 'row'
      event.dataTransfer!.effectAllowed = 'move'
      event.dataTransfer!.setData('text/plain', JSON.stringify(rowData))
      
      // 添加拖拽样式
      rowEl.classList.add('dragging')
    }
  }
}

// 处理行拖拽结束
const handleRowDragEnd = (event: DragEvent) => {
  const target = event.target as HTMLElement
  const rowEl = target.closest('.el-table__row') as HTMLElement
  
  if (rowEl) {
    rowEl.classList.remove('dragging')
  }
  
  // 延迟清除，确保 drop 事件能获取到数据
  setTimeout(() => {
    if (dragOverNodeId.value === null) {
      draggedRowData.value = null
      dragType.value = null
    }
  }, 100)
}

watch(
  () => visibleColumns.value,
  () => {
    emit('update:columns', displayColumns.value)
  }
)

// 监听数据变化，重新初始化拖拽
watch(
  () => [props.data, hasLeftPanel.value],
  () => {
    if (hasLeftPanel.value && props.data.length > 0) {
      initTableRowDrag()
    }
  },
  { immediate: true }
)
</script>

<style lang="scss" scoped>
.pro-table {
  display: flex;
  flex-direction: column;
  gap: 2px;
  height: 100%;
  min-height: 0;
}

.table-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.search-form {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: flex-start;

  :deep(.el-form-item) {
    margin-bottom: 0;
  }

  :deep(.el-input),
  :deep(.el-select) {
    width: 100%;
  }
}

.table-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 0;

  :deep(.el-card__body) {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }
}

.table-main {
  display: flex;
  flex: 1;
  min-height: 0;
}

.table-sidebar-wrap {
  overflow: hidden;
  flex-shrink: 0;
  transition: width 0.28s ease;
  min-width: 0;
  height: 100%;

  &:not(.is-collapsed) {
    min-width: 180px;
  }

  &.is-collapsed {
    width: 0 !important;

    .table-sidebar {
      opacity: 0;
      transform: translateX(-8px);
      pointer-events: none;
    }
  }
}

.table-sidebar {
  width: 100%;
  min-width: 0;
  border: 1px solid var(--el-border-color-light);
  border-radius: 4px;
  padding: 0;
  background: var(--el-fill-color-blank);
  overflow: hidden;
  transition: opacity 0.24s ease, transform 0.24s ease;
  height: 100%;
  display: flex;
  flex-direction: column;

  .table-sidebar-content {
    flex: 1;
    min-height: 0;
    padding: 12px;
    overflow-y: auto;
    overflow-x: hidden;
    
    /* 确保子元素也能正确滚动 */
    > * {
      max-height: 100%;
    }
  }

  :deep(.el-tree) {
    background: transparent;
  }

  :deep(.tree-node-content) {
    display: inline-block;
    width: 100%;
    padding: 2px 4px;
    border-radius: 4px;
    transition: background-color 0.2s ease;
    cursor: move;
    user-select: none;
    position: relative;

    &:hover {
      background-color: var(--el-fill-color-light);
    }

    &.drag-over {
      background-color: var(--el-color-primary-light-9);
    }

    // 拖动到之前：顶部边框高亮
    &.drag-over-before {
      border-top: 2px solid var(--el-color-primary);
      padding-top: 0px;
    }

    // 拖动到之后：底部边框高亮
    &.drag-over-after {
      border-bottom: 2px solid var(--el-color-primary);
      padding-bottom: 0px;
    }

    // 拖动到内部：整体边框高亮
    &.drag-over-inside {
      border: 2px dashed var(--el-color-primary);
      background-color: var(--el-color-primary-light-9);
      padding: 0px 2px;
    }

    &.tree-dragging {
      opacity: 0.5;
      cursor: grabbing;
    }

    &.dragging {
      opacity: 0.5;
    }
  }
}

.table-content {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  &.with-sidebar-gap {
    margin-left: 12px;
    transition: margin-left 0.2s ease;
  }

  :deep(.el-table) {
    flex: 1;
  }

  /* 让表格区域占满剩余高度，即使数据不满也能撑开 */
  :deep(.el-table__inner-wrapper) {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  :deep(.el-table__body-wrapper) {
    flex: 1;
    overflow: auto;
  }

  :deep(.draggable-table-row) {
    cursor: move;
    user-select: none;

    &:hover {
      background-color: var(--el-table-row-hover-bg-color);
    }

    &.dragging {
      opacity: 0.5;
      cursor: grabbing;
    }
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.column-checkbox + .column-checkbox {
  margin-top: 6px;
}

.mb-16 {
  margin-bottom: 16px;
}

.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}

.toolbar-right {
  display: flex;
  align-items: center;
}

.toolbar-actions {
  display: flex;
  align-items: center;
  gap: 4px;

  .divider {
    display: inline-block;
    width: 1px;
    height: 14px;
    background-color: var(--el-border-color);
    margin: 0 5px 0 8px;
    vertical-align: middle;
  }

  .el-button.text {
    padding: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
  }

  .refresh-btn {
    padding: 2px 8px;
  }
}

.column-display-btn {
  position: relative;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
}
</style>