<template>
  <section class="pro-table">
    <!-- 搜索卡片 -->
    <el-card v-if="searchFields.length" shadow="never" class="mb-10px" style="border-radius: var(--border-radius-base) !important;">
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
    <el-card shadow="never" class="table-card" style="border-radius: var(--border-radius-base) !important;">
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
            <slot name="left-panel"></slot>
          </aside>
        </div>

        <div
          class="table-content"
          :class="{ 'with-sidebar-gap': hasLeftPanel && !sidebarCollapsed }"
        >
          <el-table
            v-loading="loading"
            :data="data"
            :row-key="rowKey"
            :tree-props="treeProps"
            :default-expand-all="defaultExpandAll"
            border
            height="100%"
            style="width: 100%;flex: 1;"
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
import { computed, reactive, ref, useSlots, watch } from 'vue'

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
}>()

const searchFormRef = ref()
const searchModel = reactive<Record<string, any>>({})
const visibleColumns = ref<string[]>([])
const sidebarCollapsed = ref(false)
const slots = useSlots()
const hasLeftPanel = computed(() => !!slots['left-panel'])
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

watch(
  () => visibleColumns.value,
  () => {
    emit('update:columns', displayColumns.value)
  }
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
  padding: 12px;
  background: var(--el-fill-color-blank);
  overflow: auto;
  transition: opacity 0.24s ease, transform 0.24s ease;
  height: 100%;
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