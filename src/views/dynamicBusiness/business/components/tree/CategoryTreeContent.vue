<template>
  <!-- 
    分类树内容组件
    用于 ProTable 的 #left-panel slot
  -->
  <div class="category-tree-content">
    <!-- 分类类型切换 Tab（原业务类型切换） -->
    <BusinessTypeTabs
      v-if="hasRelatedBusiness"
      v-model="activeCategoryTypeCode"
      :current-business-type="currentCategoryTypeCode"
      :related-relations="relatedBusinessRelations"
    />

    <!-- 头部操作区 -->
    <div class="header-title">
      <div class="header-title-left" :class="{ 'search-expanded': searchExpanded }">
        <el-button type="primary" plain @click="handleAddCategory" size="small" class="add-category-btn">
          <el-icon class="mr-4px"><Plus /></el-icon>
          <span class="btn-text">新增分类</span>
        </el-button>
        <div class="category-search-wrapper" :class="{ 'is-expanded': searchExpanded }">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索分类"
            clearable
            size="small"
            class="category-search-input"
            @input="handleSearch"
            @keyup.enter="handleSearch"
            @blur="handleSearchBlur"
            style="max-width: 150px"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          <el-button class="category-search-toggle" circle size="small" @click="toggleSearch">
            <el-icon><Search /></el-icon>
          </el-button>
        </div>
      </div>
    </div>

    <!-- 分类树 -->
    <el-tree
      v-if="treeData && treeData.length > 0"
      ref="treeRef"
      :data="treeData"
      :props="{ children: 'children', label: 'name' }"
      :default-expand-all="defaultExpandAll"
      :default-expanded-keys="defaultExpandedKeys"
      :highlight-current="true"
      :expand-on-click-node="false"
      :lazy="false"
      node-key="id"
      @node-click="handleNodeClick"
      @node-expand="handleNodeExpand"
      @node-collapse="handleNodeCollapse"
      class="category-tree-with-divider"
    >
      <template #default="{ node, data }">
        <TreeNodeContent
          :node="node"
          :data="data"
          :is-same-business="isPrimaryCategoryType"
          :drag-over-category-id="dragOverCategoryId"
          @add-child="handleAddChildCategory"
          @edit="handleEditCategory"
          @delete="handleDeleteCategory"
          @unbind-model="handleUnbindModel"
          @dragstart="handleDragStart"
          @dragend="handleDragEnd"
          @dragover="handleDragOver"
          @dragleave="handleDragLeave"
          @drop="handleDrop"
        />
      </template>
    </el-tree>

    <!-- 空状态 -->
    <el-empty
      v-else
      :description="searchKeyword ? '未找到匹配的分类' : '暂无分类数据'"
      :image-size="80"
      style="padding: 20px 0;"
    >
      <span style="color: #909399; font-size: 14px;">
        {{ searchKeyword ? '请尝试其他关键词' : '点击上方按钮添加分类' }}
      </span>
    </el-empty>
  </div>
</template>

<script setup lang="ts">
/**
 * 分类树内容组件
 * 
 * 用于 ProTable 的 #left-panel slot
 */
import { ref, computed, provide, onUnmounted, onMounted, nextTick, watch } from 'vue'
import { Plus, Search } from '@element-plus/icons-vue'
import BusinessTypeTabs from './BusinessTypeTabs.vue'
import TreeNodeContent from './TreeNodeContent.vue'
import type { BusinessTypeRelationRespVO } from '@/api/system/businessType'

const props = withDefaults(defineProps<{
  /** 树数据 */
  treeData: any[]
  /** 当前分类类型编码（解耦后使用） */
  currentCategoryTypeCode?: string
  /** 页面业务类型编码（用于判断是否为当前业务，显示解绑等操作） */
  pageBusinessType?: string
  /** 激活的分类类型编码（由外部控制） */
  activeCategoryTypeCode?: string
  /** 是否有关联业务 */
  hasRelatedBusiness?: boolean
  /** 关联业务关系列表 */
  relatedBusinessRelations?: BusinessTypeRelationRespVO[]
  /** 是否有选中项 */
  hasSelection?: boolean
  /** 是否默认展开所有节点 */
  defaultExpandAll?: boolean
  /** 拖拽悬停的分类ID */
  dragOverCategoryId?: number | string | null
}>(), {
  currentCategoryTypeCode: '',
  pageBusinessType: '',
  activeCategoryTypeCode: '',
  hasRelatedBusiness: false,
  relatedBusinessRelations: () => [],
  hasSelection: false,
  defaultExpandAll: false,
  dragOverCategoryId: null
})

const emit = defineEmits<{
  (e: 'node-click', data: any, node?: any): void
  (e: 'add'): void
  (e: 'add-child', data: any): void
  (e: 'edit', data: any): void
  (e: 'delete', data: any): void
  (e: 'unbind-model', data: any): void
  (e: 'view-all'): void
  (e: 'search', keyword: string): void
  (e: 'category-type-change', code: string): void
  (e: 'dragstart', event: DragEvent, data: any): void
  (e: 'dragend', event: DragEvent, data: any): void
  (e: 'dragover', event: DragEvent, data: any): void
  (e: 'dragleave', event: DragEvent, data: any): void
  (e: 'drop', event: DragEvent, data: any): void
  (e: 'model-dragstart', event: DragEvent, data: any): void
  (e: 'model-dragend', event: DragEvent, data: any): void
  (e: 'entity-dragstart', event: DragEvent, data: any): void
  (e: 'entity-dragend', event: DragEvent, data: any): void
}>()

// 内部管理的激活分类类型
const internalActiveCategoryTypeCode = ref<string>(props.currentCategoryTypeCode || '')

const activeCategoryTypeCode = computed({
  get: () => {
    return props.activeCategoryTypeCode !== undefined ? props.activeCategoryTypeCode : internalActiveCategoryTypeCode.value
  },
  set: (value: string) => {
    if (props.activeCategoryTypeCode === undefined) {
      internalActiveCategoryTypeCode.value = value
    }
  }
})

// 搜索状态
const searchKeyword = ref('')
const searchExpanded = ref(false)
const treeRef = ref<any>(null)

// 展开状态保存
const userExpandedKeysMap = ref<Map<string, (string | number)[]>>(new Map())
const userExpandedKeys = computed({
  get: () => {
    return userExpandedKeysMap.value.get(activeCategoryTypeCode.value) || []
  },
  set: (keys: (string | number)[]) => {
    userExpandedKeysMap.value.set(activeCategoryTypeCode.value, keys)
  }
})

// 滚动状态
const isScrolling = ref(false)
let scrollTimer: ReturnType<typeof setTimeout> | null = null

const handleScroll = () => {
  isScrolling.value = true
  if (scrollTimer) clearTimeout(scrollTimer)
  scrollTimer = setTimeout(() => {
    isScrolling.value = false
  }, 150)
}

// 是否为当前页面的主分类类型
const isPrimaryCategoryType = computed(() => {
  const pageBusinessType = props.pageBusinessType || ''
  return activeCategoryTypeCode.value === pageBusinessType
})

// 监听切换
watch(() => activeCategoryTypeCode.value, (newCode, oldCode) => {
  if (newCode !== oldCode && oldCode) {
    emit('category-type-change', newCode)
  }
})

const defaultExpandedKeys = computed(() => {
  if (props.defaultExpandAll) return []
  const savedKeys = userExpandedKeysMap.value.get(activeCategoryTypeCode.value)
  if (savedKeys && savedKeys.length > 0) return savedKeys
  if (props.treeData && props.treeData.length > 0) {
    return props.treeData.filter(node => node && node.id != null).map(node => node.id).slice(0, 50)
  }
  return []
})

const toggleSearch = () => {
  searchExpanded.value = !searchExpanded.value
  if (!searchExpanded.value) {
    searchKeyword.value = ''
    emit('search', '')
  }
}

const handleSearch = () => {
  emit('search', searchKeyword.value)
}

const handleSearchBlur = () => {
  if (!searchKeyword.value) searchExpanded.value = false
}

const handleNodeClick = (data: any, node?: any) => {
  emit('node-click', data, node)
}

const handleNodeExpand = (data: any, node?: any) => {
  if (treeRef.value && node && data) {
    try {
      const nodeKey = data.id || node.key
      if (node.expand) node.expand()
      const currentExpandedKeys = treeRef.value.store?.getExpandedKeys?.() || []
      if (!currentExpandedKeys.includes(nodeKey)) {
        treeRef.value.setExpandedKeys([...currentExpandedKeys, nodeKey])
      }
      userExpandedKeysMap.value.set(activeCategoryTypeCode.value, treeRef.value.store?.getExpandedKeys?.() || [])
    } catch {}
  }
}

const handleNodeCollapse = (data: any, node?: any) => {
  if (treeRef.value && node && data) {
    try {
      const nodeKey = data.id || node.key
      if (node.collapse) node.collapse()
      const currentExpandedKeys = treeRef.value.store?.getExpandedKeys?.() || []
      const filteredKeys = currentExpandedKeys.filter(key => key !== nodeKey)
      treeRef.value.setExpandedKeys(filteredKeys)
      userExpandedKeysMap.value.set(activeCategoryTypeCode.value, filteredKeys)
    } catch {}
  }
}

const handleAddCategory = () => emit('add')
const handleAddChildCategory = (data: any) => emit('add-child', data)
const handleEditCategory = (data: any) => emit('edit', data)
const handleDeleteCategory = (data: any) => emit('delete', data)
const handleUnbindModel = (data: any) => emit('unbind-model', data)
const handleViewAll = () => emit('view-all')

const handleDragStart = (event: DragEvent, data: any) => {
  if (data?.isModel) emit('model-dragstart', event, data)
  else if (data?.isEntity) emit('entity-dragstart', event, data)
  else emit('dragstart', event, data)
}

const handleDragEnd = (event: DragEvent, data: any) => {
  if (data?.isModel) emit('model-dragend', event, data)
  else if (data?.isEntity) emit('entity-dragend', event, data)
  else emit('dragend', event, data)
}

const handleDragOver = (event: DragEvent, data: any) => emit('dragover', event, data)
const handleDragLeave = (event: DragEvent, data: any) => emit('dragleave', event, data)
const handleDrop = (event: DragEvent, data: any) => emit('drop', event, data)

provide('isScrolling', isScrolling)

watch(() => props.treeData, (newData, oldData) => {
  if (newData && newData.length > 0) {
    const code = activeCategoryTypeCode.value
    if (userExpandedKeysMap.value.has(code) && treeRef.value && oldData) {
      nextTick(() => {
        if (!treeRef.value) return
        const savedKeys = userExpandedKeysMap.value.get(code) || []
        const validKeys = savedKeys.filter(key => {
          const findNode = (nodes: any[]): any => {
            for (const n of nodes) {
              if (n.id === key) return n
              if (n.children?.length) { const f = findNode(n.children); if (f) return f }
            }
            return null
          }
          return findNode(newData) !== null
        })
        treeRef.value.setExpandedKeys(validKeys)
      })
    } else if (!userExpandedKeysMap.value.has(code)) {
      nextTick(() => {
        if (treeRef.value) {
          const keys = treeRef.value.store?.getExpandedKeys?.() || []
          if (keys.length > 0) userExpandedKeysMap.value.set(code, keys)
        }
      })
    }
  }
}, { immediate: false })

onMounted(() => {
  nextTick(() => {
    const treeEl = treeRef.value?.$el
    if (treeEl) {
      const container = treeEl.querySelector('.el-scrollbar__wrap') || treeEl.querySelector('.el-tree') || treeEl
      container.addEventListener('scroll', handleScroll, { passive: true })
    }
  })
})

onUnmounted(() => {
  if (scrollTimer) clearTimeout(scrollTimer)
  const treeEl = treeRef.value?.$el
  if (treeEl) {
    const container = treeEl.querySelector('.el-scrollbar__wrap') || treeEl.querySelector('.el-tree') || treeEl
    container.removeEventListener('scroll', handleScroll)
  }
})

defineExpose({
  setCurrentKey: (key: any) => treeRef.value?.setCurrentKey(key),
  treeRef
})
</script>

<style scoped lang="scss">
.category-tree-content {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 12px;
}

.header-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  flex-shrink: 0;

  .header-title-left {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: nowrap;

    &.search-expanded {
      .add-category-btn {
        .btn-text {
          display: none;
        }
        .mr-4px {
          margin-right: 0;
        }
      }
    }
  }

  .category-search-wrapper {
    display: flex;
    align-items: center;
    height: 32px;

    .category-search-input {
      width: 0;
      overflow: hidden;
      transition: width 0.25s ease;
      margin-right: 8px;
    }

    &.is-expanded {
      .category-search-input {
        width: 150px;
      }
    }
  }
}

:deep(.category-tree-with-divider) {
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  
  .el-tree {
    min-height: 0;
    overflow: visible;
  }
  
  .el-tree-node__content {
    height: auto;
    min-height: 32px;
    display: flex;
    align-items: center;
    flex-wrap: nowrap;
    user-select: none;
    -webkit-user-select: none;
    
    .el-tree-node__expand-icon {
      flex-shrink: 0 !important;
      pointer-events: auto !important;
      cursor: pointer !important;
    }
    
    > .el-tree-node__label {
      flex: 1;
      min-width: 0;
      display: flex;
      align-items: center;
    }
  }
  
  .tree-node-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    flex-wrap: nowrap !important;
    pointer-events: auto !important;
    cursor: pointer;
    
    .tree-node-main {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      
      .node-label {
        display: inline-block;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        pointer-events: auto !important;
      }
    }
    
    .tree-node-actions {
      flex-shrink: 0 !important;
      white-space: nowrap !important;
      margin-left: 8px;
      pointer-events: auto !important;
    }
  }
}
</style>
