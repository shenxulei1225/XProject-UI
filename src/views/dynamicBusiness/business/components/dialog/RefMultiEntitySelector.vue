<template>
  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="900px"
    @close="handleClose"
  >
    <div v-loading="loading" style="min-height: 400px">
      <div style="display: flex; gap: 16px; height: 500px">
        <!-- 左侧分类树 -->
        <div style="width: 250px; border-right: 1px solid #e4e7ed; padding-right: 16px; overflow-y: auto">
          <div style="font-weight: 500; margin-bottom: 12px; color: #303133">分类筛选</div>
          <el-tree
            v-if="categoryTree.length > 0"
            :data="categoryTree"
            :props="{ children: 'children', label: 'name' }"
            node-key="id"
            :default-expand-all="false"
            :expand-on-click-node="false"
            :highlight-current="true"
            class="ref-multi-category-tree"
            @node-click="handleCategoryNodeClick"
          >
            <template #default="{ node, data }">
              <div
                class="tree-node-content"
                :class="{
                  'is-selected': selectedCategoryId === data.id
                }"
              >
                <span class="node-label">{{ node.label }}</span>
              </div>
            </template>
          </el-tree>
          <el-empty v-else description="暂无分类数据" :image-size="80" />
        </div>
        
        <!-- 右侧实体列表 -->
        <div style="flex: 1; display: flex; flex-direction: column">
          <el-input
            v-model="searchText"
            placeholder="搜索实体名称"
            clearable
            style="margin-bottom: 16px"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          <el-table
            ref="tableRef"
            :data="filteredEntities"
            max-height="400px"
            @selection-change="handleSelectionChange"
          >
            <el-table-column type="selection" width="55" />
            <el-table-column prop="name" label="实体名称" min-width="150" />
            <el-table-column prop="categoryName" label="分类" min-width="120">
              <template #default="{ row }">
                <!-- {{ row.categoryName || '未分类' }} -->
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-if="!loading && filteredEntities.length === 0" description="暂无数据" />
        </div>
      </div>
    </div>
    <template #footer>
      <div style="display: flex; justify-content: space-between; align-items: center">
        <span>已选择 {{ selectedEntities.length }} 项</span>
        <div>
          <el-button @click="handleClose">取消</el-button>
          <el-button type="primary" @click="handleConfirm">确定</el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { Search } from '@element-plus/icons-vue'
import { useMessage } from '@/hooks/web/useMessage'
import * as BusinessEntityApi from '@/api/businessEntities'
import * as CategoryApi from '@/api/system/category'

defineOptions({ name: 'RefMultiEntitySelector' })

interface Props {
  modelValue: boolean
  targetBusinessType: string | number
  fieldName?: string
  displayFieldCode?: string
  selectedIds?: (number | string)[]
}

const props = withDefaults(defineProps<Props>(), {
  fieldName: '',
  displayFieldCode: undefined,
  selectedIds: () => []
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: [selectedIds: number[]]
}>()

const message = useMessage()

// 弹窗显示状态
const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

// 弹窗标题
const dialogTitle = computed(() => {
  return props.fieldName ? `选择${props.fieldName}` : '选择实体'
})

// 加载状态
const loading = ref(false)
// 搜索文本
const searchText = ref('')
// 实体列表
const entities = ref<any[]>([])
// 已选中的实体
const selectedEntities = ref<any[]>([])
// 分类树
const categoryTree = ref<any[]>([])
// 选中的分类ID
const selectedCategoryId = ref<number | null>(null)
// 表格引用
const tableRef = ref()

// 规范化树节点数据，将 null 的 children 转换为 undefined
const normalizeTreeData = (nodes: any[]): any[] => {
  if (!Array.isArray(nodes)) {
    return []
  }
  return nodes.map(node => {
    const normalizedNode = { ...node }
    // 将 null 的 children 转换为 undefined，空数组保持不变
    if (normalizedNode.children === null) {
      normalizedNode.children = undefined
    } else if (Array.isArray(normalizedNode.children) && normalizedNode.children.length > 0) {
      // 递归处理子节点
      normalizedNode.children = normalizeTreeData(normalizedNode.children)
    }
    return normalizedNode
  })
}

// 获取分类及其所有子分类的ID列表（递归）
const getCategoryAndChildrenIds = (categoryId: number, tree: any[]): number[] => {
  const ids: number[] = [categoryId]
  
  const findNodeAndChildren = (nodes: any[], targetId: number): any => {
    for (const node of nodes) {
      if (node.id === targetId) {
        return node
      }
      if (node.children && node.children.length > 0) {
        const found = findNodeAndChildren(node.children, targetId)
        if (found) return found
      }
    }
    return null
  }
  
  const collectChildrenIds = (node: any) => {
    if (node.children && node.children.length > 0) {
      node.children.forEach((child: any) => {
        ids.push(child.id)
        collectChildrenIds(child)
      })
    }
  }
  
  const targetNode = findNodeAndChildren(tree, categoryId)
  if (targetNode) {
    collectChildrenIds(targetNode)
  }
  
  return ids
}

// 过滤实体列表（根据分类和搜索文本）
const filteredEntities = computed(() => {
  let filtered = entities.value
  
  // 根据分类筛选
  if (selectedCategoryId.value !== null) {
    const categoryIds = getCategoryAndChildrenIds(selectedCategoryId.value, categoryTree.value)
    filtered = filtered.filter((entity: any) => 
      entity.categoryId && categoryIds.includes(entity.categoryId)
    )
  }
  
  // 根据搜索文本筛选
  if (searchText.value) {
    const searchTextLower = searchText.value.toLowerCase()
    filtered = filtered.filter((entity: any) => 
      entity.name?.toLowerCase().includes(searchTextLower) ||
      entity.displayName?.toLowerCase().includes(searchTextLower) ||
      entity.categoryName?.toLowerCase().includes(searchTextLower)
    )
  }
  
  return filtered
})

// 分类节点点击处理
const handleCategoryNodeClick = (data: any) => {
  // 如果点击的是已选中的分类，则取消选择
  if (selectedCategoryId.value === data.id) {
    selectedCategoryId.value = null
  } else {
    selectedCategoryId.value = data.id
  }
}

// 是否正在设置表格选中状态（避免在设置选中状态时触发选择变化事件）
const isSettingSelection = ref(false)

// 表格选择变化
const handleSelectionChange = (selection: any[]) => {
  // 如果正在设置选中状态，不更新 selectedEntities（避免被清空）
  if (isSettingSelection.value) return
  selectedEntities.value = selection
}

// 设置表格选中状态的辅助函数
const setTableSelection = () => {
  if (!tableRef.value || !dialogVisible.value) return
  
  // 如果正在加载数据，不更新表格选中状态
  if (loading.value) return
  
  // 使用双重 nextTick 确保表格已经渲染完成
  nextTick(() => {
    nextTick(() => {
      if (!tableRef.value || !dialogVisible.value || loading.value) return
      
      try {
        // 设置标志位，避免在设置选中状态时触发选择变化事件
        isSettingSelection.value = true
        
        // 先保存当前的选中状态，避免被 clearSelection 清空
        const currentSelected = [...selectedEntities.value]
        
        // 清除所有选中
        tableRef.value.clearSelection()
        
        // 重新设置选中
        if (currentSelected.length > 0 && filteredEntities.value.length > 0) {
          filteredEntities.value.forEach((row: any) => {
            const isSelected = currentSelected.some((selected: any) => {
              // 确保ID匹配（支持数字和字符串）
              return selected.id === row.id || 
                     String(selected.id) === String(row.id) || 
                     Number(selected.id) === Number(row.id)
            })
            if (isSelected) {
              tableRef.value.toggleRowSelection(row, true)
            }
          })
        }
        
        // 恢复 selectedEntities（因为 toggleRowSelection 会触发选择变化事件）
        selectedEntities.value = currentSelected
        
        // 重置标志位
        isSettingSelection.value = false
      } catch (error) {
        console.error('设置表格选中状态失败:', error)
        isSettingSelection.value = false
      }
    })
  })
}

// 监听搜索文本和过滤结果变化，更新表格选中状态
// 注意：在数据加载过程中不触发，避免清空选中状态
watch([searchText, filteredEntities], () => {
  // 如果正在加载数据，不更新表格选中状态
  if (loading.value) return
  setTableSelection()
}, { immediate: false })

// 加载数据
const loadData = async () => {
  if (!props.targetBusinessType) {
    message.error('缺少目标业务类型配置')
    return
  }
  
  loading.value = true
  searchText.value = ''
  selectedCategoryId.value = null
  // 注意：不要在这里清空 selectedEntities，等数据加载完成后再根据 props.selectedIds 恢复
  
  try {
    // 并行加载分类树和实体列表
    const [categoryTreeRes, entitiesRes] = await Promise.all([
      CategoryApi.getCategoryTree({ businessTypeCode: props.targetBusinessType }).catch(() => []),
      BusinessEntityApi.getBusinessEntityList({
        businessTypeCode: props.targetBusinessType,
        status: '1' // 只获取启用状态的实体
      })
    ])
    
    // 处理分类树
    const treeData = (Array.isArray(categoryTreeRes) && categoryTreeRes) || categoryTreeRes?.list || categoryTreeRes?.records || categoryTreeRes?.data || []
    categoryTree.value = normalizeTreeData(treeData)
    
    // 处理实体列表
    const entitiesData = (Array.isArray(entitiesRes) && entitiesRes) || entitiesRes?.list || entitiesRes?.records || entitiesRes?.data || []
    const options = entitiesData.map((entity: any) => {
      let displayName = entity.name // 默认使用 name 字段
      
      // 如果指定了展示字段，尝试从 customFields 中获取
      if (props.displayFieldCode && entity.customFields) {
        const customFields = typeof entity.customFields === 'string' 
          ? JSON.parse(entity.customFields) 
          : entity.customFields
        // 尝试通过字段编码查找值
        const displayValue = Object.values(customFields).find((v: any) => v !== null && v !== undefined)
        if (displayValue) {
          displayName = String(displayValue)
        }
      }
      
      return {
        id: entity.id,
        name: entity.name,
        categoryId: entity.categoryId,
        categoryName: entity.categoryName,
        displayName: displayName
      }
    })
    
    entities.value = options
    
    // 等待DOM更新
    await nextTick()
    
    // 恢复已选中的实体（根据 props.selectedIds）
    restoreSelectedEntities()
    
    // 等待表格渲染完成后设置表格选中状态
    await nextTick()
    await nextTick()
    
    // 使用多次尝试确保表格完全渲染后再设置选中状态
    const trySetSelection = (retries = 3) => {
      if (!dialogVisible.value || !tableRef.value) return
      
      // 每次尝试都重新恢复选中状态，确保使用最新的 props.selectedIds
      restoreSelectedEntities()
      
      // 先保存当前的选中状态，避免被 clearSelection 清空
      const currentSelected = [...selectedEntities.value]
      
      if (currentSelected.length > 0 && filteredEntities.value.length > 0) {
        // 尝试设置选中状态
        try {
          // 设置标志位，避免在设置选中状态时触发选择变化事件
          isSettingSelection.value = true
          
          tableRef.value.clearSelection()
          filteredEntities.value.forEach((row: any) => {
            const isSelected = currentSelected.some((selected: any) => {
              return selected.id === row.id || 
                     String(selected.id) === String(row.id) || 
                     Number(selected.id) === Number(row.id)
            })
            if (isSelected) {
              tableRef.value.toggleRowSelection(row, true)
            }
          })
          
          // 恢复 selectedEntities（因为 toggleRowSelection 会触发选择变化事件）
          selectedEntities.value = currentSelected
          
          // 重置标志位
          isSettingSelection.value = false
          
          // 验证是否设置成功（检查实际选中的数量是否匹配）
          const currentSelection = tableRef.value.getSelectionRows()
          const expectedCount = currentSelected.length
          const actualCount = currentSelection.length
          
          // 如果设置失败，重试
          if (actualCount !== expectedCount && retries > 0) {
            setTimeout(() => trySetSelection(retries - 1), 100)
          }
        } catch (error) {
          console.error('设置表格选中状态失败:', error)
          isSettingSelection.value = false
          if (retries > 0) {
            setTimeout(() => trySetSelection(retries - 1), 100)
          }
        }
      } else if (currentSelected.length === 0) {
        // 如果没有选中项，确保表格也是未选中状态
        try {
          isSettingSelection.value = true
          tableRef.value.clearSelection()
          isSettingSelection.value = false
        } catch (error) {
          console.error('清空表格选中状态失败:', error)
          isSettingSelection.value = false
        }
      }
    }
    
    // 在设置选中状态完成后再设置 loading 为 false
    // 使用较长的延迟，确保 props.selectedIds 已经更新
    setTimeout(() => {
      // 再次恢复选中状态，确保使用最新的 props.selectedIds
      restoreSelectedEntities()
      trySetSelection()
      // 确保选中状态设置完成后再结束加载状态
      setTimeout(() => {
        // 在结束加载状态前，再次恢复选中状态，确保使用最新的 props.selectedIds
        restoreSelectedEntities()
        setTableSelection()
        loading.value = false
      }, 150)
    }, 300)
  } catch (error) {
    console.error('加载数据失败:', error)
    message.error('加载数据失败')
    entities.value = []
    categoryTree.value = []
    loading.value = false
  }
}

// 恢复已选中实体的辅助函数
const restoreSelectedEntities = () => {
  if (!Array.isArray(props.selectedIds) || props.selectedIds.length === 0) {
    selectedEntities.value = []
    return
  }
  
  if (entities.value.length === 0) {
    return
  }
  
  // 使用更严格的匹配逻辑
  selectedEntities.value = entities.value.filter((opt: any) => {
    const optId = opt.id
    return props.selectedIds.some((id: any) => {
      // 确保ID匹配（支持数字和字符串）
      return id === optId || 
             String(id) === String(optId) || 
             Number(id) === Number(optId)
    })
  })
}

// 监听弹窗打开，加载数据
watch(() => props.modelValue, (newVal) => {
  if (newVal) {
    loadData()
  } else {
    // 弹窗关闭时，清空选中状态
    selectedEntities.value = []
  }
})

// 监听弹窗打开和 selectedIds 的组合变化，确保在弹窗打开时能够正确恢复选中状态
watch([() => props.modelValue, () => props.selectedIds], ([isOpen, selectedIds]) => {
  // 只有当弹窗打开且数据已加载完成时才处理
  if (isOpen && !loading.value && entities.value.length > 0) {
    // 恢复已选中的实体
    restoreSelectedEntities()
    // 延迟设置表格选中状态，确保表格已完全渲染
    setTimeout(() => {
      setTableSelection()
    }, 100)
  }
}, { immediate: false })

// 确认选择
const handleConfirm = () => {
  const selectedIds = selectedEntities.value.map((entity: any) => entity.id)
  emit('confirm', selectedIds)
  dialogVisible.value = false
}

// 关闭弹窗
const handleClose = () => {
  dialogVisible.value = false
}
</script>

<style scoped lang="scss">
.ref-multi-category-tree {
  :deep(.el-tree-node__content) {
    height: 32px;
    padding: 0 8px;
    border-radius: 4px;
    transition: background-color 0.2s;
    
    &:hover {
      background-color: #f5f7fa;
    }
  }
  
  :deep(.el-tree-node.is-current > .el-tree-node__content) {
    background-color: #ecf5ff;
    color: #409eff;
  }
}

.tree-node-content {
  display: flex;
  align-items: center;
  width: 100%;
  
  &.is-selected {
    color: #409eff;
    font-weight: 500;
  }
  
  .node-label {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
