<template>
  <!-- 
    分类树内容组件
    用于 ProTable 的 #left-panel slot
  -->
  <div class="category-tree-content">
    <!-- 业务类型切换 Tab -->
    <BusinessTypeTabs
      v-if="hasRelatedBusiness"
      v-model="activeBusinessTypeCode"
      :current-business-type="currentBusinessType"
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
    <!-- 性能优化：移除 key，让 Vue 复用组件实例，避免重新创建整个树 -->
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
          :is-same-business="isCurrentBusiness"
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
 * 用于 ProTable 的 #left-panel slot，包含：
 * - 业务类型切换 Tab
 * - 搜索和新增按钮
 * - el-tree 分类树
 * - 空状态
 */
import { ref, computed, provide, onUnmounted, onMounted, nextTick, watch } from 'vue'
import { Plus, Search } from '@element-plus/icons-vue'
import BusinessTypeTabs from './BusinessTypeTabs.vue'
import TreeNodeContent from './TreeNodeContent.vue'
import type { BusinessTypeRelationRespVO } from '@/api/system/businessType'

const props = withDefaults(defineProps<{
  /** 树数据 */
  treeData: any[]
  /** 当前业务类型编码（用于左侧树） */
  currentBusinessType?: string
  /** 页面业务类型编码（用于判断是否为当前业务，显示解绑等操作） */
  pageBusinessType?: string
  /** 激活的业务类型编码（外部控制，用于同步左侧树的业务类型） */
  activeBusinessTypeCode?: string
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
  currentBusinessType: '',
  pageBusinessType: '',
  activeBusinessTypeCode: '',
  hasRelatedBusiness: false,
  relatedBusinessRelations: () => [],
  hasSelection: false,
  defaultExpandAll: false, // 性能优化：默认不展开所有节点，减少初始渲染的 DOM 节点数量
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
  (e: 'business-type-change', code: string): void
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

// 当前激活的业务类型代码（用于业务类型切换 Tab）
// Vue3 性能优化：使用 computed 处理受控/非受控模式，避免不必要的 watch
// - 如果外部传入了 activeBusinessTypeCode prop，使用外部值（受控模式）
// - 否则使用内部 ref（非受控模式）
// 注意：computed 会自动响应 props 变化，无需额外的 watch
const internalActiveBusinessTypeCode = ref<string>(props.currentBusinessType || '')

const activeBusinessTypeCode = computed({
  get: () => {
    // 受控模式：优先使用外部传入的值（computed 会自动响应 props 变化）
    return props.activeBusinessTypeCode ?? internalActiveBusinessTypeCode.value
  },
  set: (value: string) => {
    // 非受控模式：更新内部状态
    // 受控模式下，setter 不会被调用（因为 v-model 会直接使用外部值）
    if (props.activeBusinessTypeCode === undefined) {
      internalActiveBusinessTypeCode.value = value
    }
  }
})

// 搜索状态
const searchKeyword = ref('')
const searchExpanded = ref(false)
const treeRef = ref<any>(null)

// 性能优化：保存用户当前的展开状态，数据更新后恢复
// key: businessTypeCode, value: expandedKeys
// 每个业务类型独立保存展开状态，首次加载时使用默认展开第一层节点的策略
const userExpandedKeysMap = ref<Map<string, (string | number)[]>>(new Map())
// 当前业务类型的展开状态
const userExpandedKeys = computed({
  get: () => {
    return userExpandedKeysMap.value.get(activeBusinessTypeCode.value) || []
  },
  set: (keys: (string | number)[]) => {
    userExpandedKeysMap.value.set(activeBusinessTypeCode.value, keys)
  }
})

// 滚动状态（用于控制 tooltip 显示）
const isScrolling = ref(false)
let scrollTimer: ReturnType<typeof setTimeout> | null = null

// 处理滚动事件
const handleScroll = () => {
  isScrolling.value = true
  if (scrollTimer) {
    clearTimeout(scrollTimer)
  }
  scrollTimer = setTimeout(() => {
    isScrolling.value = false
  }, 150) // 滚动停止150ms后才允许显示tooltip
}

// 是否为当前业务
// 判断逻辑：左侧树的业务类型（activeBusinessTypeCode）是否等于页面业务类型（pageBusinessType）
// 如果 pageBusinessType 未提供，则回退到 currentBusinessType（向后兼容）
const isCurrentBusiness = computed(() => {
  const pageBusinessType = props.pageBusinessType || props.currentBusinessType || ''
  return activeBusinessTypeCode.value === pageBusinessType
})

// 监听业务类型切换，重置首次加载状态并触发事件
watch(() => activeBusinessTypeCode.value, (newCode, oldCode) => {
  if (newCode !== oldCode && oldCode) {
    // 业务类型切换时，重置首次加载状态（新业务类型需要首次加载策略）
    // 但保留之前业务类型的展开状态
    console.log('[CategoryTreeContent] 业务类型切换，重置首次加载状态:', {
      from: oldCode,
      to: newCode
    })
    // 触发业务类型变化事件，让父组件知道需要重新加载分类树
    emit('business-type-change', newCode)
  }
})

/**
 * 性能优化：计算默认展开的节点 keys
 * 
 * 优化策略：
 * 1. 首次加载时只展开第一层节点，减少初始渲染的 DOM 节点数量
 * 2. 数据更新后保持用户当前的展开状态，提升用户体验
 * 3. 限制首次加载最多展开50个第一层节点，避免仍然渲染过多 DOM
 * 4. 不同业务类型独立保存展开状态
 * 
 * 注意：Element Plus 的 el-tree 不支持虚拟滚动，如果数据量非常大（>1000个节点），
 * 建议考虑：
 * - 使用懒加载（lazy loading）按需加载子节点
 * - 使用第三方虚拟滚动树组件（如 vue-virtual-scroller）
 * - 分页或分片加载树数据
 */
const defaultExpandedKeys = computed(() => {
  // 如果设置了 defaultExpandAll，返回空数组（el-tree 会自动展开所有）
  if (props.defaultExpandAll) {
    return []
  }
  
  // 检查当前业务类型是否已有保存的展开状态
  const savedKeys = userExpandedKeysMap.value.get(activeBusinessTypeCode.value)
  
  // 如果有保存的展开状态，使用保存的状态（保持用户体验）
  if (savedKeys && savedKeys.length > 0) {
    return savedKeys
  }
  
  // 首次加载时只展开第一层节点，减少初始渲染的 DOM 节点数量
  // 注意：当设置了 topLevelCategoryId 时，treeData 已经是第二层的节点
  if (props.treeData && props.treeData.length > 0) {
    return props.treeData
      .filter(node => node && node.id != null)
      .map(node => node.id)
      .slice(0, 50) // 限制最多展开50个节点，避免仍然渲染过多
  }
  
  return []
})

// 切换搜索框
const toggleSearch = () => {
  searchExpanded.value = !searchExpanded.value
  if (!searchExpanded.value) {
    searchKeyword.value = ''
    emit('search', '')
  }
}

// 搜索处理
const handleSearch = () => {
  emit('search', searchKeyword.value)
}

// 搜索框失焦
const handleSearchBlur = () => {
  if (!searchKeyword.value) {
    searchExpanded.value = false
  }
}


// 节点点击
const handleNodeClick = (data: any, node?: any) => {
  console.log('[CategoryTreeContent] 节点点击:', { data, node })
  emit('node-click', data, node)
}

// 节点展开：更新用户展开状态
const handleNodeExpand = (data: any, node?: any) => {
  if (treeRef.value && node && data) {
    try {
      const nodeKey = data.id || node.key || node.data?.id

      // 强制设置节点为展开状态，确保状态同步
      if (node.expand) {
        node.expand()
      }

      // 确保节点在展开keys中
      const currentExpandedKeys = treeRef.value.store?.getExpandedKeys?.() || []
      if (!currentExpandedKeys.includes(nodeKey) && !currentExpandedKeys.includes(String(nodeKey))) {
        const newExpandedKeys = [...currentExpandedKeys, nodeKey]
        treeRef.value.setExpandedKeys(newExpandedKeys)
      }

      // 更新缓存
      userExpandedKeysMap.value.set(activeBusinessTypeCode.value, treeRef.value.store?.getExpandedKeys?.() || [])

    } catch (error) {
      console.warn('[CategoryTreeContent] 更新展开状态失败:', error)
    }
  }
}

// 节点折叠：更新用户展开状态
const handleNodeCollapse = (data: any, node?: any) => {
  if (treeRef.value && node && data) {
    try {
      const nodeKey = data.id || node.key || node.data?.id

      // 强制设置节点为折叠状态，确保状态同步
      if (node.collapse) {
        node.collapse()
      }

      // 强制从展开keys中移除该节点
      const currentExpandedKeys = treeRef.value.store?.getExpandedKeys?.() || []
      const filteredKeys = currentExpandedKeys.filter(key => key !== nodeKey && key !== String(nodeKey))
      treeRef.value.setExpandedKeys(filteredKeys)

      // 更新缓存
      userExpandedKeysMap.value.set(activeBusinessTypeCode.value, filteredKeys)

    } catch (error) {
      console.warn('[CategoryTreeContent] 更新折叠状态失败:', error)
    }
  }
}


// 新增分类
const handleAddCategory = () => {
  emit('add')
}

// 新增子分类
const handleAddChildCategory = (data: any) => {
  emit('add-child', data)
}

// 编辑分类
const handleEditCategory = (data: any) => {
  emit('edit', data)
}

// 删除分类
const handleDeleteCategory = (data: any) => {
  emit('delete', data)
}

// 解除模型绑定
const handleUnbindModel = (data: any) => {
  emit('unbind-model', data)
}

// 查看全部
const handleViewAll = () => {
  emit('view-all')
}

// 拖拽事件
const handleDragStart = (event: DragEvent, data: any) => {
  if (data?.isModel) {
    // 模型节点：使用 model-dragstart 事件
    emit('model-dragstart', event, data)
  } else if (data?.isEntity) {
    // 实体节点：使用 entity-dragstart 事件
    emit('entity-dragstart', event, data)
  } else {
    // 分类节点：使用 dragstart 事件
    emit('dragstart', event, data)
  }
}

const handleDragEnd = (event: DragEvent, data: any) => {
  if (data?.isModel) {
    // 模型节点：使用 model-dragend 事件
    emit('model-dragend', event, data)
  } else if (data?.isEntity) {
    // 实体节点：使用 entity-dragend 事件
    emit('entity-dragend', event, data)
  } else {
    // 分类节点：使用 dragend 事件
    emit('dragend', event, data)
  }
}

const handleDragOver = (event: DragEvent, data: any) => {
  emit('dragover', event, data)
}

const handleDragLeave = (event: DragEvent, data: any) => {
  emit('dragleave', event, data)
}

const handleDrop = (event: DragEvent, data: any) => {
  emit('drop', event, data)
}

// 提供滚动状态给子组件
provide('isScrolling', isScrolling)

// 性能监控：监听树数据变化
watch(() => props.treeData, (newData, oldData) => {
  console.log('[CategoryTreeContent] 树数据变化:', {
    newDataCount: newData?.length || 0,
    oldDataCount: oldData?.length || 0,
    firstNode: newData?.[0] ? {
      id: newData[0].id,
      name: newData[0].name,
      childrenCount: newData[0].children?.length || 0,
      hasChildren: !!newData[0].children
    } : null
  })
  if (newData && newData.length > 0) {
    const currentBusinessType = activeBusinessTypeCode.value
    const hasSavedState = userExpandedKeysMap.value.has(currentBusinessType)
    
    // 如果有保存的展开状态，在数据更新后恢复
    if (hasSavedState && treeRef.value && oldData) {
      try {
        // 数据更新后，恢复展开状态
        nextTick(() => {
          if (treeRef.value) {
            const savedKeys = userExpandedKeysMap.value.get(currentBusinessType) || []
            if (savedKeys.length > 0) {
              // 过滤出仍然存在的节点 keys（因为数据可能已变化）
              const validKeys = savedKeys.filter(key => {
                // 检查 key 是否在新数据中存在
                const findNode = (nodes: any[]): any => {
                  for (const node of nodes) {
                    if (node.id === key) return node
                    if (node.children && node.children.length > 0) {
                      const found = findNode(node.children)
                      if (found) return found
                    }
                  }
                  return null
                }
                return findNode(newData) !== null
              })
              
              if (validKeys.length > 0) {
                treeRef.value.setExpandedKeys(validKeys)
                userExpandedKeysMap.value.set(currentBusinessType, validKeys)
              }
            }
          }
        })
      } catch (error) {
        console.warn('[CategoryTreeContent] 恢复展开状态失败:', error)
      }
    } else if (!hasSavedState) {
      // 首次加载后，保存初始展开的节点（第一层节点）
      nextTick(() => {
        if (treeRef.value) {
          try {
            const currentExpandedKeys = treeRef.value.store?.getExpandedKeys?.() || []
            if (currentExpandedKeys.length > 0) {
              userExpandedKeysMap.value.set(currentBusinessType, currentExpandedKeys)
            }
          } catch (error) {
            console.warn('[CategoryTreeContent] 保存初始展开状态失败:', error)
          }
        }
      })
    }
    
    const startTime = performance.now()
    // 使用 requestAnimationFrame 确保在浏览器下一次重绘前完成
    requestAnimationFrame(() => {
      nextTick(() => {
        const endTime = performance.now()
        const duration = endTime - startTime
        if (duration > 10) {
          console.log('[CategoryTreeContent] ⏱️ 树数据更新并渲染耗时:', {
            nodeCount: newData.length,
            duration: `${duration.toFixed(2)} ms`,
            defaultExpandAll: props.defaultExpandAll,
            businessType: currentBusinessType,
            hasSavedState,
            preservedExpandedKeys: userExpandedKeysMap.value.get(currentBusinessType)?.length || 0,
            dataChanged: newData !== oldData
          })
        }
      })
    })
  }
}, { immediate: false })

// 监听树容器的滚动事件
onMounted(() => {
  nextTick(() => {
    // el-tree 的滚动容器在内部，需要找到实际的滚动元素
    const treeEl = treeRef.value?.$el
    if (treeEl) {
      // 查找实际的滚动容器（通常是 .el-tree 或 .el-scrollbar__wrap）
      const scrollContainer = treeEl.querySelector('.el-scrollbar__wrap') || 
                              treeEl.querySelector('.el-tree') ||
                              treeEl
      scrollContainer.addEventListener('scroll', handleScroll, { passive: true })
    }
  })
})

onUnmounted(() => {
  if (scrollTimer) {
    clearTimeout(scrollTimer)
  }
  const treeEl = treeRef.value?.$el
  if (treeEl) {
    const scrollContainer = treeEl.querySelector('.el-scrollbar__wrap') || 
                            treeEl.querySelector('.el-tree') ||
                            treeEl
    scrollContainer.removeEventListener('scroll', handleScroll)
  }
})

// 暴露方法
defineExpose({
  setCurrentKey: (key: any) => treeRef.value?.setCurrentKey(key),
  treeRef
})
</script>


<style scoped lang="scss">
.category-tree-content {
  display: flex;
  flex-direction: column;
  flex: 1; /* 占据剩余空间 */
  min-height: 0; /* 重要：让 flex 子元素可以正确收缩 */
  overflow: hidden; /* 防止内容溢出 */
  padding: 12px; /* 添加内边距 */
}

.header-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  flex-shrink: 0; /* 防止头部被压缩 */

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
    flex-wrap: nowrap; /* 防止内容换行 */
    
    // 防止文本选择（不影响点击功能）
    user-select: none;
    -webkit-user-select: none;
    
    // 根据 Element Plus 官方文档：展开图标和 label 是并列的
    // 确保展开图标可见且可点击
    .el-tree-node__expand-icon {
      flex-shrink: 0 !important;
      pointer-events: auto !important;
      cursor: pointer !important;
    }
    
    // label 区域（自定义内容在这里）
    > .el-tree-node__label {
      flex: 1;
      min-width: 0;
      display: flex;
      align-items: center;
    }
  }
  
  // 树节点内容样式（在 .el-tree-node__label 内部）
  .tree-node-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    flex-wrap: nowrap !important; /* 强制不换行 */
    pointer-events: auto !important; /* 恢复默认点击行为 */
    cursor: pointer; /* 添加指针样式 */
    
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
        pointer-events: auto !important; /* 恢复标签的点击和拖拽功能 */
      }
    }
    
    .tree-node-actions {
      flex-shrink: 0 !important; /* 强制不压缩 */
      white-space: nowrap !important; /* 强制不换行 */
      margin-left: 8px;
      pointer-events: auto !important; /* 恢复操作按钮的点击功能 */
    }
  }
}
</style>
