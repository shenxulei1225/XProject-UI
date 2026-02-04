<template>
  <section class="pro-table">
    <!-- 表格区 -->
    <el-card shadow="never" class="table-card border-radius-base">
      <!-- 顶部工具栏：仅在没有左侧面板或侧栏收起时显示 -->
      <div v-if="!hasLeftPanel || sidebarCollapsed" class="table-toolbar">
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
          <el-button v-if="!hideToolbarAddButton" type="primary" @click="handleAdd" class="btnAnimation">
            <img :src="add_light" class="button-icon mr-4px" />
            {{ addButtonText }}
          </el-button>
          <slot name="toolbar-left"></slot>
          <!-- 搜索区域 -->
          <div v-if="searchFields.length" class="toolbar-search">
            <el-form
              ref="searchFormRef"
              :inline="true"
              :model="searchModel"
              class="toolbar-search-form"
            >
              <el-form-item
                v-for="field in searchFields"
                :key="field.prop"
                :label="field.searchLabel !== undefined ? field.searchLabel : field.label"
                :prop="field.prop"
                class="toolbar-search-item"
              >
                <el-input
                  v-if="field.searchType === 'input' || !field.searchType"
                  v-model="searchModel[field.prop]"
                  :placeholder="field.placeholder || `请输入${field.label}`"
                  clearable
                  size="default"
                  style="width: 180px"
                  @keyup.enter="handleSearch"
                />
                <el-select
                  v-else-if="field.searchType === 'select'"
                  v-model="searchModel[field.prop]"
                  :placeholder="field.placeholder || `请选择${field.label}`"
                  clearable
                  size="default"
                  style="width: 180px"
                >
                  <el-option
                    v-for="opt in field.options || []"
                    :key="opt.value"
                    :label="opt.label"
                    :value="opt.value"
                  />
                </el-select>
              </el-form-item>
              <el-form-item class="toolbar-search-item">
                <el-button type="primary" @click="handleSearch">
                  <el-icon class="mr-4px"><Search /></el-icon>
                  搜索
                </el-button>
              </el-form-item>
            </el-form>
          </div>
          <!-- 搜索区域后的插槽 -->
          <slot name="toolbar-after-search"></slot>
          <!-- 筛选标签区域 -->
          <div v-if="activeFilterTags.length > 0" class="filter-tags-container">
            <span class="filter-tags-label">筛选内容：</span> 
            <el-tag
              v-for="tag in activeFilterTags"
              :key="tag.prop"
              closable
              type="primary"
              class="filter-tag"
              @close="handleFilterTagClose(tag.prop)"
            >
              {{ tag.label }}: {{ tag.displayValue }}
            </el-tag>
          </div>
        </div>
        <!-- 中间操作区域插槽 -->
        <div class="toolbar-center">
          <slot name="toolbar-center"></slot>
        </div>
        <div class="toolbar-right">
          <!-- 工具栏右侧插槽 -->
          <slot name="toolbar-right"></slot>
          <div class="toolbar-actions">
            <el-popover placement="bottom" trigger="click" width="220">
              <template #reference>
                <el-button text class="column-display-btn">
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
            <!-- <div class="table-sidebar-header">
              <el-button size="default" @click="toggleSidebar">
                <el-icon class="mr-4px">
                  <Fold />
                </el-icon>
                收起侧栏
              </el-button>
            </div> -->
            <!-- 左侧面板顶部自定义区域（例如业务类型字典切换） -->
            <slot name="left-panel-top"></slot>
            <!-- 左侧面板内容区域（可滚动） -->
            <div class="table-sidebar-content">
              <!-- 如果传入了 treeData，则渲染树形结构 -->
              <template v-if="treeData !== undefined">
                <el-tree
                  v-if="treeData && treeData.length > 0"
                  ref="treeRef"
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
              <!-- 树数据为空时显示空状态 -->
              <el-empty
                v-else
                description="暂无模板/模型数据"
                :image-size="80"
                style="padding: 20px 0;"
              />
            </template>
            <!-- 否则使用插槽（向后兼容） -->
            <slot v-else name="left-panel"></slot>
            </div>
          </aside>
        </div>

        <div
          class="table-content"
          :class="{ 'with-sidebar-gap': hasLeftPanel && !sidebarCollapsed }"
        >
          <!-- 右侧内容区工具栏：仅在有左侧面板且未收起时显示 -->
          <div v-if="hasLeftPanel && !sidebarCollapsed" class="table-toolbar content-toolbar">
            <div class="toolbar-left">
              <el-button size="default" @click="toggleSidebar">
                <el-icon class="mr-4px">
                  <Fold />
                </el-icon>
                收起侧栏
              </el-button>
              <el-button v-if="!hideToolbarAddButton" type="primary" @click="handleAdd" class="btnAnimation">
                <img :src="add_light" class="button-icon mr-4px" />
                {{ addButtonText }}
              </el-button>
              <slot name="toolbar-left"></slot>
              <!-- 搜索区域 -->
              <div v-if="searchFields.length" class="toolbar-search">
                <el-form
                  :inline="true"
                  :model="searchModel"
                  class="toolbar-search-form"
                >
                  <el-form-item
                    v-for="field in searchFields"
                    :key="field.prop"
                    :label="field.searchLabel !== undefined ? field.searchLabel : field.label"
                    :prop="field.prop"
                    class="toolbar-search-item"
                  >
                    <el-input
                      v-if="field.searchType === 'input' || !field.searchType"
                      v-model="searchModel[field.prop]"
                      :placeholder="field.placeholder || `请输入${field.label}`"
                      clearable
                      size="default"
                      style="width: 180px"
                      @keyup.enter="handleSearch"
                    />
                    <el-select
                      v-else-if="field.searchType === 'select'"
                      v-model="searchModel[field.prop]"
                      :placeholder="field.placeholder || `请选择${field.label}`"
                      clearable
                      size="default"
                      style="width: 180px"
                    >
                      <el-option
                        v-for="opt in field.options || []"
                        :key="opt.value"
                        :label="opt.label"
                        :value="opt.value"
                      />
                    </el-select>
                  </el-form-item>
                  <el-form-item class="toolbar-search-item">
                    <el-button type="primary" @click="handleSearch">
                      <el-icon class="mr-4px"><Search /></el-icon>
                      搜索
                    </el-button>
                  </el-form-item>
                </el-form>
              </div>
              <!-- 搜索区域后的插槽 -->
              <slot name="toolbar-after-search"></slot>
              <!-- 筛选标签区域 -->
              <div v-if="activeFilterTags.length > 0" class="filter-tags-container">
                <span class="filter-tags-label">筛选内容：</span> 
                <el-tag
                  v-for="tag in activeFilterTags"
                  :key="tag.prop"
                  closable
                  type="primary"
                  class="filter-tag"
                  @close="handleFilterTagClose(tag.prop)"
                >
                  {{ tag.label }}: {{ tag.displayValue }}
                </el-tag>
              </div>
            </div>
            <!-- 中间操作区域插槽 -->
            <div class="toolbar-center">
              <slot name="toolbar-center"></slot>
            </div>
            <div class="toolbar-right">
              <!-- 工具栏右侧插槽 -->
              <slot name="toolbar-right"></slot>
              <div class="toolbar-actions">
                <el-popover placement="bottom" trigger="click" width="220">
                  <template #reference>
                    <el-button text class="column-display-btn">
                      <el-icon><Setting /></el-icon>
                    </el-button>
                  </template>
                  <el-checkbox-group v-model="visibleColumns">
                    <div v-for="col in columns" :key="col.prop" class="column-checkbox">
                      <el-checkbox :label="col.prop" :disabled="col.disableToggle">
                        {{ col.label }}<el-icon class="edit-icon" style="margin-left: 4px;" size="12" @click.prevent="handleEdit(col)" v-if="isDynamicBusiness&&col.prop!=='name'&&col.prop!=='action'"><EditPen /></el-icon>
                      </el-checkbox>
                      <!-- 编辑图标 -->
                      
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
          <!-- 自定义内容区：customBodyMode 为 true 且存在 custom-body 插槽时替代表格 -->
          <div
            v-if="customBodyMode && $slots['custom-body']"
            v-loading="loading"
            class="table-content-custom-body"
          >
            <slot name="custom-body" :data="data" :loading="loading" :displayColumns="displayColumns" />
          </div>
          <el-table
            v-else
            v-loading="loading"
            :data="data"
            :row-key="rowKey || (treeData && treeData.length > 0 ? 'id' : undefined)"
            :tree-props="treeProps"
            :default-expand-all="defaultExpandAll"
            border
            height="100%"
            style="width: 100%;flex: 1;"
            :row-class-name="treeData && treeData.length > 0 ? 'draggable-table-row' : undefined"
            @selection-change="handleSelectionChange"
          >
            <el-table-column
              v-for="col in displayColumns"
              :key="col.prop"
              :type="col.type"
              :prop="col.type ? undefined : col.prop"
              :label="col.label"
              :width="col.width"
              :min-width="col.minWidth"
              :align="col.align || 'left'"
              :fixed="col.fixed"
              :show-overflow-tooltip="col.showOverflowTooltip ?? true"
            >
              <!-- 表头筛选 -->
              <template v-if="col.filterable" #header>
                <el-tooltip
                  placement="top"
                  effect="light"
                  :content="getColumnFilterTooltip(col)"
                  :disabled="!getColumnFilterTooltip(col)"
                  popper-class="table-filter-tooltip"
                >
                  <div class="table-header-filter">
                    <span class="header-label">{{ col.label }}</span>
                    <el-popover
                      :visible="filterVisible[col.prop]"
                      placement="bottom"
                      trigger="click"
                      :width="160"
                      popper-class="table-filter-popover"
                      @hide="handleFilterHide(col.prop)"
                    >
                      <template #reference>
                        <el-icon
                          class="filter-icon"
                          :class="{ 'is-active': hasFilterValue(col.prop) }"
                          @click.stop="handleFilterClick(col.prop)"
                        >
                          <Filter />
                        </el-icon>
                      </template>
                      <div class="filter-content">
                        <div v-if="col.filterType === 'checkbox'" class="filter-checkbox">
                          <el-checkbox-group
                            v-model="filterValues[col.prop]"
                            @change="handleFilterChange(col.prop)"
                          >
                            <div
                              v-for="opt in col.filterOptions || []"
                              :key="opt.value"
                              class="filter-option-item"
                            >
                              <el-checkbox :label="opt.value">
                                {{ opt.label }}
                              </el-checkbox>
                            </div>
                          </el-checkbox-group>
                        </div>
                        <div v-else-if="col.filterType === 'radio'" class="filter-radio">
                          <el-radio-group
                            v-model="filterValues[col.prop]"
                            @change="handleFilterChange(col.prop)"
                            style="display: flex; flex-direction: column;align-items: start; width: 100%;"
                            @click.stop
                          >
                            <div
                              v-for="opt in col.filterOptions || []"
                              :key="opt.value"
                              class="filter-option-item"
                              @click.stop
                            >
                              <el-radio :label="opt.value" @click.stop>
                                {{ opt.label }}
                              </el-radio>
                            </div>
                          </el-radio-group>
                        </div>
                        <el-divider style="margin: 3px 0 10px 0;"/>
                        <div class="filter-actions" style="width: 100%; display: flex; justify-content: flex-end; gap: 0px;">
                          <el-button size="small" type="primary" @click="handleFilterConfirm(col.prop)">
                            确定
                          </el-button>
                          <el-button size="small" @click="handleFilterReset(col.prop)" style="margin-left: 4px;">
                            重置
                          </el-button>
                        </div>
                      </div>
                    </el-popover>
                  </div>
                </el-tooltip>
              </template>
              <template #default="scope">
                <slot v-if="$slots[col.prop]" :name="col.prop" v-bind="scope">
                  {{ getCellDisplayValue(scope.row, col) }}
                </slot>
                <span v-else>{{ getCellDisplayValue(scope.row, col) }}</span>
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

    <!-- 修改列别名弹窗 -->
    <el-dialog
      v-model="editAliasVisible"
      title="修改列别名"
      width="400px"
      destroy-on-close
      @close="handleEditAliasClose"
    >
      <div class="edit-alias-form">
        <div class="edit-alias-row">
          <span class="edit-alias-label">原名称：</span>
          <span class="edit-alias-value">{{ editAliasForm.originalName }}</span>
        </div>
        <el-form-item label="别名" label-width="70px">
          <el-input
            v-model="editAliasForm.newAlias"
            placeholder="请输入别名"
            clearable
            @keyup.enter="handleEditAliasConfirm"
          />
        </el-form-item>
      </div>
      <template #footer>
        <el-button @click="editAliasVisible = false">取消</el-button>
        <el-button type="primary" @click="handleEditAliasConfirm">确定</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script lang="ts" setup>
import { Expand, Fold, Setting, RefreshRight, Filter, Search, EditPen } from '@element-plus/icons-vue'
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, useSlots, watch } from 'vue'
import add_light from '@/assets/svgs/add_light.svg'
import search_light from '@/assets/svgs/search_light.svg'

/**
 * 搜索类型
 */
type SearchType = 'input' | 'select'

/**
 * 筛选类型
 */
type FilterType = 'checkbox' | 'radio'

/**
 * 表格列配置接口
 */
export interface ProColumn {
  /** 列字段名 */
  prop: string
  /** 列标题 */
  label: string
  /** 列类型（如 selection, index 等） */
  type?: 'selection' | 'index' | 'expand'
  /** 列宽度 */
  width?: number | string
  /** 列最小宽度 */
  minWidth?: number | string
  /** 列对齐方式 */
  align?: 'left' | 'center' | 'right'
  /** 列是否固定 */
  fixed?: boolean | 'left' | 'right'
  /** 是否显示溢出提示 */
  showOverflowTooltip?: boolean
  /** 是否禁用列显示切换 */
  disableToggle?: boolean
  /** 默认是否显示（不影响 selection/index/expand 类型），不填则默认显示 */
  defaultVisible?: boolean
  /** 是否启用搜索 */
  search?: boolean
  /** 搜索类型 */
  searchType?: SearchType
  /** 搜索框占位符 */
  placeholder?: string
  /** 搜索选项（用于 select 类型） */
  options?: { label: string; value: any }[]
  /** 搜索项宽度 */
  searchWidth?: number | string
  /** 是否启用表头筛选 */
  filterable?: boolean
  /** 筛选类型 */
  filterType?: FilterType
  /** 筛选选项（用于 select 类型） */
  filterOptions?: { label: string; value: any }[]
  /** 筛选框占位符 */
  filterPlaceholder?: string
  /** 是否启用动态业务 */
  isDynamicBusiness?: boolean
  /**
   * 单元格格式化函数。
   * 用于从 row 中解析显示值，例如当值为 customFields 中时可用此从 row.customFields 取数。
   * @param row 行数据
   * @param column 列配置
   * @param value 当前 row[column.prop] 的值
   * @returns 显示用的值
   */
  formatter?: (row: any, column: ProColumn, value: any) => any
}

/**
 * 树节点属性配置
 */
export interface TreeNodeProps {
  /** 子节点字段名 */
  children?: string
  /** 节点标签字段名 */
  label?: string
  /** 节点禁用字段名 */
  disabled?: string
}

const props = withDefaults(defineProps<{
  /** 表格数据 */
  data: any[]
  /** 表格列配置 */
  columns: ProColumn[]
  /** 加载状态 */
  loading?: boolean
  /** 行数据主键 */
  rowKey?: string
  /** 搜索项宽度 */
  searchItemWidth?: number | string
  /** 是否显示分页 */
  pagination?: boolean
  /** 当前页码 */
  pageNo?: number
  /** 每页条数 */
  pageSize?: number
  /** 总条数 */
  total?: number
  /** 每页条数选项 */
  pageSizes?: number[]
  /** 分页布局 */
  paginationLayout?: string
  /** 左侧面板宽度 */
  leftPanelWidth?: number | string
  /** 树形表格相关配置 */
  treeProps?: { children?: string; hasChildren?: string }
  /** 树形表格默认展开所有节点 */
  defaultExpandAll?: boolean
  /** 左侧树形数据（传入此 prop 时，左侧面板将渲染为树形结构） */
  treeData?: any[]
  /** 树形节点配置 */
  treeNodeProps?: TreeNodeProps
  /** 树形节点唯一标识字段名 */
  treeNodeKey?: string
  /** 树形默认展开所有节点 */
  treeDefaultExpandAll?: boolean
  /** 树形高亮当前选中节点 */
  treeHighlightCurrent?: boolean
  /** 新增按钮文本 */
  addButtonText?: string
  /** 隐藏工具栏中的添加按钮（用于自定义添加按钮位置） */
  hideToolbarAddButton?: boolean  
  /** 是否启用动态业务 */
  isDynamicBusiness?: boolean
  /** 是否使用自定义内容区（卡片视图等），为 true 且存在 custom-body 插槽时替代表格 */
  customBodyMode?: boolean
}>(), {
  isDynamicBusiness: false,
  customBodyMode: false
})

const emit = defineEmits<{
  /** 搜索事件 */
  (e: 'search', payload: Record<string, any>): void
  /** 重置事件 */
  (e: 'reset'): void
  /** 列配置更新事件 */
  (e: 'update:columns', columns: ProColumn[]): void
  /** 页码更新事件 */
  (e: 'update:pageNo', pageNo: number): void
  /** 每页条数更新事件 */
  (e: 'update:pageSize', pageSize: number): void
  /** 页码改变事件 */
  (e: 'page-change', pageNo: number): void
  /** 每页条数改变事件 */
  (e: 'page-size-change', pageSize: number): void
  /** 新增事件 */
  (e: 'add'): void
  /** 树形节点点击事件 */
  (e: 'tree-node-click', data: any, node: any): void
  /** 表格行拖拽到树节点事件 */
  (e: 'row-drop-to-tree', rowData: any, treeNodeData: any, treeNode: any): void
  /** 树节点之间拖拽排序事件
   * @param draggedNodeData 被拖拽的节点数据
   * @param draggedNode 被拖拽的节点对象
   * @param targetNodeData 目标节点数据
   * @param targetNode 目标节点对象
   * @param position 放置位置：'before' | 'after' | 'inside' 表示拖动到目标节点之前、之后或作为子节点
   */
  (e: 'tree-node-reorder', draggedNodeData: any, draggedNode: any, targetNodeData: any, targetNode: any, position: 'before' | 'after' | 'inside'): void
  /** 表头筛选事件 */
  (e: 'filter', payload: Record<string, any>): void
  /** 表头筛选重置事件 */
  (e: 'filter-reset', prop: string): void
  /** 表格选择变化事件 */
  (e: 'selection-change', selection: any[]): void
  /** 列别名修改事件（动态业务下点击列标题编辑图标确定后触发） */
  (e: 'edit-alias', payload: { prop: string; originalName: string; newAlias: string }): void
}>()

const searchFormRef = ref()
const treeRef = ref()
const searchModel = reactive<Record<string, any>>({})
const visibleColumns = ref<string[]>([])
const sidebarCollapsed = ref(false)
const slots = useSlots()

// 表头筛选相关状态
const filterValues = reactive<Record<string, any>>({})
const filterVisible = reactive<Record<string, boolean>>({})
// 确认后的筛选值（用于显示标签）
const confirmedFilterValues = reactive<Record<string, any>>({})

// 修改列别名弹窗
const editAliasVisible = ref(false)
const editAliasForm = reactive<{ prop: string; originalName: string; newAlias: string }>({
  prop: '',
  originalName: '',
  newAlias: ''
})

// 拖拽相关状态
const dragOverNodeId = ref<string | number | null>(null)
const dragOverPosition = ref<'before' | 'after' | 'inside' | null>(null)
const draggedRowData = ref<any>(null)
const draggedTreeNodeData = ref<any>(null)
const draggedTreeNode = ref<any>(null)
const dragType = ref<'row' | 'tree' | null>(null)

/**
 * 判断是否有左侧面板
 * 支持两种方式：
 * 1. 通过 treeData prop 传入树形数据
 * 2. 通过 left-panel 插槽自定义内容（向后兼容）
 */
const hasLeftPanel = computed(() => {
  // 如果传入了 treeData prop（即使是空数组），也应该显示左侧面板
  return props.treeData !== undefined || !!slots['left-panel']
})

const sidebarWidth = computed(() => {
  const w = props.leftPanelWidth ?? 260
  return typeof w === 'number' ? `${w}px` : w
})

const searchFields = computed(() => props.columns?.filter((c) => c.search) || [])

const addButtonText = computed(() => props.addButtonText || '新增')
const hideToolbarAddButton = computed(() => props.hideToolbarAddButton || false)

const initState = () => {
  // 初始化搜索模型
  searchFields.value.forEach((field) => {
    if (!(field.prop in searchModel)) {
      searchModel[field.prop] = ''
    }
  })
  // 初始化显示列（排除 selection、index、expand 类型，且 defaultVisible !== false 才默认显示）
  const filteredColumns = props.columns?.filter(
    (c) =>
      (!c.type || (c.type !== 'selection' && c.type !== 'index' && c.type !== 'expand')) &&
      c.defaultVisible !== false
  ) || []
  
  visibleColumns.value = filteredColumns.map((c) => c.prop)
  
  // 初始化筛选值
  props.columns?.forEach((col) => {
    if (col.filterable) {
      if (!(col.prop in filterValues)) {
        filterValues[col.prop] = col.filterType === 'checkbox' ? [] : undefined
      }
      if (!(col.prop in filterVisible)) {
        filterVisible[col.prop] = false
      }
    }
  })
}

watch(
  () => props.columns,
  () => {
    initState()
  },
  { immediate: true, deep: true }
)

const displayColumns = computed(() =>
  (props.columns || []).filter((c) => {
    // selection、index、expand 类型的列始终显示
    if (c.type === 'selection' || c.type === 'index' || c.type === 'expand') {
      return true
    }
    return visibleColumns.value.includes(c.prop)
  })
)

const handleSearch = () => {
  emit('search', { ...searchModel })
}

const handleReset = () => {
  searchFields.value.forEach((field) => {
    searchModel[field.prop] = ''
  })
  searchFormRef.value?.resetFields?.()
  // 清空确认后的筛选值
  props.columns?.forEach((col) => {
    if (col.filterable && confirmedFilterValues[col.prop] !== undefined) {
      delete confirmedFilterValues[col.prop]
    }
  })
  // 清空筛选值
  props.columns?.forEach((col) => {
    if (col.filterable) {
      filterValues[col.prop] = col.filterType === 'checkbox' ? [] : undefined
    }
  })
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

/** 取单元格显示值：若列配置了 formatter 则用 formatter，否则用 row[prop] */
const getCellDisplayValue = (row: any, col: ProColumn): any => {
  const raw = row[col.prop]
  if (col.formatter) {
    return col.formatter(row, col, raw)
  }
  return raw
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

const handleSelectionChange = (selection: any[]) => {
  emit('selection-change', selection)
}

/** 打开修改列别名弹窗 */
const handleEdit = (col: ProColumn) => {
  editAliasForm.prop = col.prop
  editAliasForm.originalName = col.label
  editAliasForm.newAlias = col.label
  editAliasVisible.value = true
}

/** 确定修改列别名 */
const handleEditAliasConfirm = () => {
  const newAlias = (editAliasForm.newAlias || '').trim()
  if (!newAlias) return
  emit('edit-alias', {
    prop: editAliasForm.prop,
    originalName: editAliasForm.originalName,
    newAlias
  })
  editAliasVisible.value = false
}

/** 关闭修改列别名弹窗 */
const handleEditAliasClose = () => {
  editAliasForm.prop = ''
  editAliasForm.originalName = ''
  editAliasForm.newAlias = ''
}

watch(
  () => visibleColumns.value,
  () => {
    emit('update:columns', displayColumns.value)
  }
)

/**
 * 树节点点击处理
 */
const handleTreeNodeClick = (data: any, node: any) => {
  emit('tree-node-click', data, node)
}

/**
 * 获取节点的唯一标识
 */
const getNodeId = (data: any): string | number => {
  if (props.treeNodeKey && data[props.treeNodeKey] !== undefined) {
    return data[props.treeNodeKey]
  }
  return JSON.stringify(data)
}

/**
 * 处理树节点拖拽开始
 */
const handleTreeNodeDragStart = (event: DragEvent, data: any, node: any) => {
  event.stopPropagation()
  
  draggedTreeNodeData.value = data
  draggedTreeNode.value = node
  dragType.value = 'tree'
  
  event.dataTransfer!.effectAllowed = 'move'
  event.dataTransfer!.setData('text/plain', JSON.stringify(data))
  
  const target = event.target as HTMLElement
  const nodeEl = target.closest('.tree-node-content') as HTMLElement
  if (nodeEl) {
    nodeEl.classList.add('tree-dragging')
  }
}

/**
 * 处理树节点拖拽结束
 */
const handleTreeNodeDragEnd = (event: DragEvent) => {
  const target = event.target as HTMLElement
  const nodeEl = target.closest('.tree-node-content') as HTMLElement
  if (nodeEl) {
    nodeEl.classList.remove('tree-dragging')
  }
  
  setTimeout(() => {
    if (dragOverNodeId.value === null) {
      draggedTreeNodeData.value = null
      draggedTreeNode.value = null
      dragType.value = null
    }
  }, 100)
}

/**
 * 处理树节点拖拽悬停
 */
const handleTreeDragOver = (event: DragEvent, data: any, _node: any) => {
  event.preventDefault()
  
  if (dragType.value === 'tree') {
    const draggedId = getNodeId(draggedTreeNodeData.value)
    const targetId = getNodeId(data)
    
    if (draggedId === targetId) {
      event.dataTransfer!.dropEffect = 'none'
      dragOverNodeId.value = null
      dragOverPosition.value = null
      return
    }
    
    if (isDescendant(draggedTreeNodeData.value, data)) {
      event.dataTransfer!.dropEffect = 'none'
      dragOverNodeId.value = null
      dragOverPosition.value = null
      return
    }
    
    const target = event.currentTarget as HTMLElement
    if (target) {
      const rect = target.getBoundingClientRect()
      const mouseY = event.clientY
      const nodeHeight = rect.height
      const relativeY = mouseY - rect.top
      const threshold = nodeHeight / 3
      
      if (relativeY < threshold) {
        dragOverPosition.value = 'before'
      } else if (relativeY > nodeHeight - threshold) {
        dragOverPosition.value = 'after'
      } else {
        dragOverPosition.value = 'inside'
      }
    }
  }
  
  event.dataTransfer!.dropEffect = 'move'
  dragOverNodeId.value = getNodeId(data)
}

/**
 * 检查 target 是否是 dragged 的子节点
 */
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

/**
 * 处理树节点拖拽离开
 */
const handleTreeDragLeave = (event: DragEvent) => {
  const relatedTarget = event.relatedTarget as HTMLElement
  const currentTarget = event.currentTarget as HTMLElement
  if (!relatedTarget || !currentTarget?.contains(relatedTarget)) {
    dragOverNodeId.value = null
    dragOverPosition.value = null
  }
}

/**
 * 处理树节点放置
 */
const handleTreeDrop = (event: DragEvent, data: any, node: any) => {
  event.preventDefault()
  event.stopPropagation()
  
  const position = dragOverPosition.value || 'inside'
  dragOverNodeId.value = null
  dragOverPosition.value = null
  
  if (dragType.value === 'tree' && draggedTreeNodeData.value) {
    const draggedId = getNodeId(draggedTreeNodeData.value)
    const targetId = getNodeId(data)
    
    if (draggedId === targetId) {
      draggedTreeNodeData.value = null
      draggedTreeNode.value = null
      dragType.value = null
      return
    }
    
    if (isDescendant(draggedTreeNodeData.value, data)) {
      draggedTreeNodeData.value = null
      draggedTreeNode.value = null
      dragType.value = null
      return
    }
    
    emit('tree-node-reorder', draggedTreeNodeData.value, draggedTreeNode.value, data, node, position)
    
    draggedTreeNodeData.value = null
    draggedTreeNode.value = null
    dragType.value = null
  } else if (dragType.value === 'row' && draggedRowData.value) {
    emit('row-drop-to-tree', draggedRowData.value, data, node)
    draggedRowData.value = null
    dragType.value = null
  }
}

/**
 * 初始化表格行的拖拽功能
 */
const initTableRowDrag = () => {
  if (!hasLeftPanel.value || !props.data || props.data.length === 0 || !props.treeData) {
    return
  }
  
  nextTick(() => {
    const tableEl = document.querySelector('.table-content .el-table__body-wrapper')
    if (!tableEl) return
    
    const oldRows = tableEl.querySelectorAll('.el-table__row')
    oldRows.forEach((row) => {
      const rowEl = row as HTMLElement
      rowEl.draggable = false
      rowEl.removeEventListener('dragstart', handleRowDragStart as EventListener)
      rowEl.removeEventListener('dragend', handleRowDragEnd as EventListener)
    })
    
    const rows = tableEl.querySelectorAll('.el-table__row')
    rows.forEach((row) => {
      const rowEl = row as HTMLElement
      rowEl.draggable = true
      rowEl.addEventListener('dragstart', handleRowDragStart as EventListener)
      rowEl.addEventListener('dragend', handleRowDragEnd as EventListener)
    })
  })
}

/**
 * 处理行拖拽开始
 */
const handleRowDragStart = (event: DragEvent) => {
  const target = event.target as HTMLElement
  const rowEl = target.closest('.el-table__row') as HTMLElement
  
  if (rowEl) {
    const tbody = rowEl.closest('tbody')
    if (!tbody) return
    
    const rowIndex = Array.from(tbody.querySelectorAll('.el-table__row')).indexOf(rowEl)
    const rowData = props.data[rowIndex]
    
    if (rowData) {
      draggedRowData.value = rowData
      dragType.value = 'row'
      event.dataTransfer!.effectAllowed = 'move'
      event.dataTransfer!.setData('text/plain', JSON.stringify(rowData))
      
      rowEl.classList.add('dragging')
    }
  }
}

/**
 * 处理行拖拽结束
 */
const handleRowDragEnd = (event: DragEvent) => {
  const target = event.target as HTMLElement
  const rowEl = target.closest('.el-table__row') as HTMLElement
  
  if (rowEl) {
    rowEl.classList.remove('dragging')
  }
  
  setTimeout(() => {
    if (dragOverNodeId.value === null) {
      draggedRowData.value = null
      dragType.value = null
    }
  }, 100)
}

// 监听数据变化，重新初始化拖拽
watch(
  () => [props.data, hasLeftPanel.value, props.treeData],
  () => {
    if (hasLeftPanel.value && props.treeData && props.treeData.length > 0 && props.data.length > 0) {
      initTableRowDrag()
    }
  },
  { immediate: true }
)

/**
 * 处理筛选图标点击
 */
const handleFilterClick = (prop: string) => {
  filterVisible[prop] = !filterVisible[prop]
}

/**
 * 处理筛选面板隐藏
 */
const handleFilterHide = (prop: string) => {
  filterVisible[prop] = false
}

/**
 * 检查是否有筛选值
 */
const hasFilterValue = (prop: string): boolean => {
  const value = filterValues[prop]
  if (Array.isArray(value)) {
    return value.length > 0
  }
  return value !== undefined && value !== null && value !== ''
}

/**
 * 获取筛选值的显示文本
 */
const getFilterDisplayValue = (col: ProColumn, value: any): string => {
  if (Array.isArray(value)) {
    if (value.length === 0) return ''
    const labels = value.map((val) => {
      const option = col.filterOptions?.find((opt) => opt.value === val)
      return option ? option.label : String(val)
    })
    return labels.join('、')
  } else {
    const option = col.filterOptions?.find((opt) => opt.value === value)
    return option ? option.label : String(value)
  }
}

/**
 * 获取表头悬浮提示内容
 */
const getColumnFilterTooltip = (col: ProColumn): string => {
  if (!col.filterable) return ''
  if (hasFilterValue(col.prop)) {
    const value = filterValues[col.prop]
    const display = getFilterDisplayValue(col, value)
    return display ? `当前筛选：${display}` : ''
  }
  return ''
}

/**
 * 检查确认后的筛选值是否有值
 */
const hasConfirmedFilterValue = (prop: string): boolean => {
  const value = confirmedFilterValues[prop]
  if (Array.isArray(value)) {
    return value.length > 0
  }
  return value !== undefined && value !== null && value !== ''
}

/**
 * 获取当前激活的筛选标签（基于确认后的筛选值）
 */
const activeFilterTags = computed(() => {
  const tags: Array<{ prop: string; label: string; displayValue: string }> = []
  props.columns?.forEach((col) => {
    if (col.filterable && hasConfirmedFilterValue(col.prop)) {
      const value = confirmedFilterValues[col.prop]
      const displayValue = getFilterDisplayValue(col, value)
      if (displayValue) {
        tags.push({
          prop: col.prop,
          label: col.label,
          displayValue
        })
      }
    }
  })
  return tags
})

/**
 * 处理筛选标签关闭
 */
const handleFilterTagClose = (prop: string) => {
  const col = props.columns?.find((c) => c.prop === prop)
  if (col) {
    filterValues[prop] = col.filterType === 'checkbox' ? [] : undefined
    // 清空确认后的筛选值
    delete confirmedFilterValues[prop]
  }
  // 重新触发筛选，清除该列的筛选值
  const filterPayload: Record<string, any> = {}
  props.columns?.forEach((c) => {
    if (c.filterable && c.prop !== prop) {
      const value = confirmedFilterValues[c.prop]
      if (Array.isArray(value) && value.length > 0) {
        filterPayload[c.prop] = value
      } else if (value !== undefined && value !== null && value !== '') {
        filterPayload[c.prop] = value
      }
    }
  })
  emit('filter', filterPayload)
  emit('filter-reset', prop)
}

/**
 * 处理筛选值变化
 */
const handleFilterChange = (_prop: string) => {
  // 可以在这里添加实时筛选逻辑，如果需要的话
}

/**
 * 处理筛选确认
 */
const handleFilterConfirm = (prop: string) => {
  filterVisible[prop] = false
  const filterPayload: Record<string, any> = {}
  props.columns?.forEach((col) => {
    if (col.filterable) {
      const value = filterValues[col.prop]
      if (Array.isArray(value) && value.length > 0) {
        filterPayload[col.prop] = value
        // 保存确认后的筛选值
        confirmedFilterValues[col.prop] = value
      } else if (value !== undefined && value !== null && value !== '') {
        filterPayload[col.prop] = value
        // 保存确认后的筛选值
        confirmedFilterValues[col.prop] = value
      } else {
        // 如果没有值，删除确认后的筛选值
        delete confirmedFilterValues[col.prop]
      }
    }
  })
  emit('filter', filterPayload)
}

/**
 * 处理筛选重置
 */
const handleFilterReset = (prop: string) => {
  const col = props.columns?.find((c) => c.prop === prop)
  if (col) {
    filterValues[prop] = col.filterType === 'checkbox' ? [] : undefined
    // 清空确认后的筛选值
    delete confirmedFilterValues[prop]
  }
  filterVisible[prop] = false
  emit('filter-reset', prop)
  // 重新触发筛选，清除该列的筛选值
  const filterPayload: Record<string, any> = {}
  props.columns?.forEach((c) => {
    if (c.filterable && c.prop !== prop) {
      const value = confirmedFilterValues[c.prop]
      if (Array.isArray(value) && value.length > 0) {
        filterPayload[c.prop] = value
      } else if (value !== undefined && value !== null && value !== '') {
        filterPayload[c.prop] = value
      }
    }
  })
  emit('filter', filterPayload)
}

/**
 * 处理点击外部区域关闭筛选框
 */
const handleClickOutside = (event: MouseEvent) => {
  const target = event.target as HTMLElement
  
  // 检查是否有打开的筛选框
  const hasOpenFilter = Object.values(filterVisible).some(v => v === true)
  if (!hasOpenFilter) {
    return
  }
  
  // 检查点击目标是否在筛选框内部
  // 1. 检查是否点击在 popover 内容区域（popover 会被渲染到 body 中）
  const popoverEl = document.querySelector('.table-filter-popover')
  if (popoverEl && (popoverEl.contains(target) || popoverEl === target)) {
    return
  }
  
  // 2. 检查是否点击在筛选图标上或其父元素
  const filterIconEl = target.closest('.filter-icon')
  if (filterIconEl) {
    return
  }
  
  // 3. 检查是否点击在表头筛选区域（包括图标和标签）
  const tableHeaderFilterEl = target.closest('.table-header-filter')
  if (tableHeaderFilterEl) {
    return
  }
  
  // 如果点击在外部区域，关闭所有打开的筛选框
  Object.keys(filterVisible).forEach((prop) => {
    if (filterVisible[prop]) {
      filterVisible[prop] = false
    }
  })
}

// 添加全局点击事件监听器
onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

// 移除全局点击事件监听器
onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})

// 暴露 tree ref 供父组件使用
defineExpose({
  treeRef
})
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
  /* 使用 border-box：height 包含 padding 和 border */
  /* 需要：32px按钮高度 + 8px底部间距 + 1px边框 = 41px（与左侧一致） */
  height: 41px; /* 32px(按钮) + 8px(底部间距) + 1px(边框) */
  box-sizing: border-box;
  padding-bottom: 8px; /* 底部间距，包含在 height 内 */
  border-bottom: 1px solid transparent; /* 添加透明边框，确保高度计算一致 */
}

.content-toolbar {
  margin-top: 0; /* 确保从顶部开始，与左侧面板头部对齐 */
  margin-bottom: 8px;
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.toolbar-search {
  display: flex;
  align-items: center;
  margin-left: 8px;
  
  .toolbar-search-form {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    
    :deep(.el-form-item) {
      margin-bottom: 0;
      margin-right: 0;
    }
    
    .toolbar-search-item {
      margin-bottom: 0;
    }
  }
}

.toolbar-center {
  display: flex;
  align-items: center;
}

.filter-tags-container {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-left: 8px;
}
.filter-tags-label{
  margin-right: 0px;
  font-size: 12px;
  // color: var(--el-text-color-secondary);
  // 主题色
  color: var(--el-color-primary);
  font-weight: 500;
  // text-overflow: ellipsis;
}

.filter-tag {
  margin: 0;
  padding: 0;
  // 使用 max-width 实现宽度动画，避免从 auto 到固定值无法过渡的问题
  max-width: 26px;
  height: 26px;
  border-radius: 13px;
  display: inline-flex;
  align-items: center;
  justify-content: start;
  overflow: hidden;
  white-space: nowrap;
  cursor: pointer;
  transition: max-width 0.3s ease, padding 0.3s ease;

  :deep(.el-tag__content) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
  }
  padding: 0 10px;
    max-width: 260px;
    // border-radius: 13px;
    justify-content: flex-start;
  // 悬停展开显示完整内容
  // &:hover {
  //   padding: 0 10px;
  //   max-width: 260px;
  //   // border-radius: 13px;
  //   justify-content: flex-start;
  // }
}

.button-icon {
  width: 15px;
  height: 15px;
  vertical-align: middle;
}

// 搜索卡片样式
.search-card {
  :deep(.el-card__body) {
    padding: 12px 16px;
  }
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
  border-top: none; /* 去掉顶部边框，让头部区域看起来没有边框 */
  border-radius: 0 0 4px 4px; /* 只保留底部圆角 */
  padding: 0 12px 12px 12px; /* 顶部无 padding，确保头部与右侧工具栏对齐 */
  background: var(--el-fill-color-blank);
  overflow: auto;
  transition: opacity 0.24s ease, transform 0.24s ease;
  height: 100%;
  display: flex;
  flex-direction: column;
  
  .table-sidebar-header {
    margin: 0 -12px 8px -12px; /* 负 margin 抵消左右 padding，使头部横跨整个宽度 */
    padding: 0 12px 0 12px; /* 左右 padding，无上下 padding */
    border-bottom: 1px solid var(--el-border-color-light); /* 恢复底部分割线 */
    flex-shrink: 0;
    display: flex;
    align-items: center;
    /* 使用 border-box：height 包含 padding 和 border */
    /* 需要：32px按钮高度 + 8px底部间距 + 8px额外间距（与右侧工具栏底部间距对齐）+ 1px边框 = 49px（与右侧表格上沿对齐） */
    height: 49px; /* 32px(按钮) + 8px(底部间距) + 8px(额外间距) + 1px(边框) */
    box-sizing: border-box;
    padding-bottom: 16px; /* 底部间距，包含在 height 内，使分割线与右侧表格上沿对齐 */
  }
  
  /* 左侧面板顶部固定区域（Tab选择器等） */
  /* 注意：插槽内容会被直接插入到DOM中，ViewSelector组件本身已有flex-shrink: 0 */
  
  .table-sidebar-content {
    flex: 1;
    min-height: 0;
    overflow: auto;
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

  /* 自定义内容区（卡片视图等）：与表格同高、可滚动 */
  .table-content-custom-body {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }

  &.with-sidebar-gap {
    margin-left: 12px;
    transition: margin-left 0.2s ease;
  }

  :deep(.el-table) {
    flex: 1;
    /* 表头文字颜色淡化，保持背景默认 */
    // --el-table-header-text-color: var(--el-text-color-secondary);
    --el-table-header-text-color: #929eae;
    --el-table-header-text-font-weight: normal;
  }

  /* 保持表头内元素继承文本色 */
  :deep(.el-table__header .cell) {
    color: inherit;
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

.edit-alias-form .edit-alias-row {
  margin-bottom: 16px;
}
.edit-alias-form .edit-alias-label {
  color: var(--el-text-color-regular);
  margin-right: 8px;
}
.edit-alias-form .edit-alias-value {
  color: var(--el-text-color-primary);
  font-weight: 500;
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

// 表头筛选样式
.table-header-filter {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  gap: 4px;

  .header-label {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .filter-icon {
    cursor: pointer;
    color: var(--el-text-color-secondary);
    font-size: 14px;
    transition: color 0.2s;
    flex-shrink: 0;

    &:hover {
      color: var(--el-color-primary);
    }

    &.is-active {
      color: var(--el-color-primary);
    }
  }
}

// 筛选面板内容样式
:deep(.table-filter-popover) {
  padding: 8px;

  .filter-content {
    display: flex;
    flex-direction: column;
    min-height: 0;
    width: 100%;

    .filter-checkbox,
    .filter-radio {
      max-height: 200px;
      overflow-y: auto;
      margin-bottom: 8px;
      padding-right: 4px;
      flex-shrink: 0;
      width: 100%;

      :deep(.el-radio-group) {
        display: flex !important;
        flex-direction: column !important;
        width: 100% !important;
      }

      .filter-option-item {
        padding: 2px 0;
        cursor: pointer;
        transition: background-color 0.2s;
        width: 100%;
        display: block;
        margin-bottom: 4px;

        &:hover {
          background-color: var(--el-fill-color-light);
          border-radius: 4px;
        }

        :deep(.el-checkbox),
        :deep(.el-radio) {
          width: 100%;
          margin: 0;
          padding: 2px 6px;
          font-size: 12px;
          display: block;
        }

        :deep(.el-checkbox__label),
        :deep(.el-radio__label) {
          padding-left: 6px;
          font-size: 12px;
        }
      }
    }

    .filter-actions {
      width: 100% !important;
      display: flex !important;
      justify-content: flex-end !important;
      align-items: center !important;
      gap: 8px !important;
      margin-top: auto;
      padding-top: 0;
      flex-shrink: 0;
      box-sizing: border-box;
    }
  }
}
</style>

<style>
.btnAnimation {
  position: relative;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
  transform: translateZ(0); /* avoid layout shift on hover */
}

.btnAnimation:hover {
  transform: translateY(-1px) scale(1.01);
  box-shadow: 0 8px 18px -6px var(--el-color-primary-light-7, rgba(64, 158, 255, 0.2));
  background-color: var(--el-button-bg-color, inherit);
  border-color: var(--el-button-border-color, inherit);
  color: var(--el-button-text-color, inherit);
}
</style>

<!-- <style>
/* 按钮shine动画效果 */
.btnAnimation {
  position: relative !important;
  overflow: hidden !important;
  transition: all 0.3s cubic-bezier(0.02, 0.01, 0.47, 1) !important;
}

.btnAnimation * {
  position: relative;
  z-index: 20;
}

/* shine效果 - 光带扫过 */
.btnAnimation::after {
  content: "";
  position: absolute;
  left: -75px;
  top: -50px;
  width: 50px;
  height: 155px;
  background: #c0c0c0;
  opacity: 0.5;
  transform: rotate(35deg);
  transition: all 350ms cubic-bezier(0.19, 1, 0.22, 1);
  z-index: 10;
  pointer-events: none;
}

/* hover时的旋转动画 */
.btnAnimation:hover {
  animation: rotate624 0.5s ease-in-out both;
}

/* hover时内容的抖动动画 */
.btnAnimation:hover * {
  animation: storm1261 0.5s ease-in-out both;
  animation-delay: 0.04s;
}

/* hover时shine光带扫过 */
.btnAnimation:hover::after {
  left: 120%;
  transition: all 350ms cubic-bezier(0.19, 1, 0.22, 1);
}

/* 按钮旋转动画 */
@keyframes rotate624 {
  0% {
    transform: rotate(0deg) translate3d(0, 0, 0);
  }
  25% {
    transform: rotate(3deg) translate3d(0, 0, 0);
  }
  50% {
    transform: rotate(-3deg) translate3d(0, 0, 0);
  }
  75% {
    transform: rotate(1deg) translate3d(0, 0, 0);
  }
  100% {
    transform: rotate(0deg) translate3d(0, 0, 0);
  }
}

/* 文字抖动动画 */
@keyframes storm1261 {
  0% {
    transform: translate3d(0, 0, 0) translateZ(0);
  }
  25% {
    transform: translate3d(4px, 0, 0) translateZ(0);
  }
  50% {
    transform: translate3d(-3px, 0, 0) translateZ(0);
  }
  75% {
    transform: translate3d(2px, 0, 0) translateZ(0);
  }
  100% {
    transform: translate3d(0, 0, 0) translateZ(0);
  }
}
</style> -->