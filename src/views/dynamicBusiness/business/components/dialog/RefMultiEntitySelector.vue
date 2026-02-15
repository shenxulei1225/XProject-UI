<template>
  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="70%"
    @close="handleClose"
  >
    <div style="min-height: 400px">
      <div style="display: flex; gap: 16px; height: 500px">
        <!-- 左侧分类树 -->
        <div style="width: 35%; border-right: 1px solid #e4e7ed; padding-right: 16px; display: flex; flex-direction: column; height: 100%">
          <!-- <div style="font-weight: 500; margin-bottom: 12px; color: #303133; flex-shrink: 0">分类筛选</div> -->
          <!-- Tab 切换 -->
          <el-tabs
            v-if="matchedViews.length > 0"
            v-model="activeViewId"
            type="border-card"
            @tab-change="handleViewTabChange"
            class="category-tabs-wrapper"
          >
            <el-tab-pane
              v-for="view in matchedViews"
              :key="view.id"
              :label="view.name"
              :name="view.id"
            >
              <div class="category-tree-container" v-loading="categoryTreeLoading">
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
                <el-empty v-else-if="!categoryTreeLoading" description="暂无分类数据" :image-size="80" />
              </div>
            </el-tab-pane>
          </el-tabs>
          <!-- 没有匹配视图时显示分类树 -->
          <div v-else style="flex: 1; overflow-y: auto" v-loading="categoryTreeLoading">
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
            <el-empty v-else-if="!categoryTreeLoading" description="暂无分类数据" :image-size="80" />
          </div>
        </div>
        
        <!-- 右侧实体列表 -->
        <div style="flex: 1; display: flex; flex-direction: column" v-loading="entityListLoading">
          <el-input
            v-model="searchText"
            placeholder="搜索实体名称"
            clearable
            style="margin-bottom: 16px"
            @input="handleSearchInput"
            @clear="handleSearchClear"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          <el-table
            ref="tableRef"
            :data="entities"
            max-height="400px"
            @selection-change="handleSelectionChange"
          >
            <el-table-column type="selection" width="55" />
            <el-table-column prop="name" label="实体名称" min-width="150" />
            <!-- <el-table-column prop="categoryName" label="分类" min-width="120" /> -->
          </el-table>
          <el-empty v-if="!entityListLoading && entities.length === 0" description="暂无数据" />
          <!-- 分页组件 -->
          <el-pagination
            v-model:current-page="pageNo"
            v-model:page-size="pageSize"
            :page-sizes="[10, 20, 50, 100]"
            :total="total"
            layout="total, sizes, prev, pager, next, jumper"
            style="margin-top: 16px; justify-content: flex-end"
            @size-change="handleSizeChange"
            @current-change="handlePageChange"
          />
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
import { CategoryApi } from '@/api/system/category'
import { PageConfigApi } from '@/api/system/pageConfig'
import { EntityQueryScene, type EntityQueryParams } from '@/types/entity-query-scene'

defineOptions({ name: 'RefMultiEntitySelector' })

interface Props {
  modelValue: boolean
  targetBusinessType: string | number
  /** 分类类型代码（用于加载左侧分类树，解耦后使用） */
  categoryTypeCode?: string
  fieldName?: string
  displayFieldCode?: string
  selectedIds?: (number | string)[]
}

const props = withDefaults(defineProps<Props>(), {
  fieldName: '',
  displayFieldCode: undefined,
  selectedIds: () => [],
  categoryTypeCode: ''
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
const categoryTreeLoading = ref(false) // 分类树加载状态
const entityListLoading = ref(false) // 实体列表加载状态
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
// 分页相关
const pageNo = ref(1)
const pageSize = ref(20)
const total = ref(0)
// 收集的视图列表（rightContentBusinessType 匹配 targetBusinessType 的视图）
const matchedViews = ref<any[]>([])
// 当前激活的视图ID
const activeViewId = ref<string>('')
// 完整的分类树（用于根据 topLevelCategoryId 过滤）
const fullCategoryTree = ref<any[]>([])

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

// 解析分页响应
const parsePageResponse = (res: any): { list: any[], total: number } => {
  // 如果是数组，直接返回（兼容旧格式）
  if (Array.isArray(res)) {
    return { list: res, total: res.length }
  }
  
  // 如果是 PageResult 格式 { list, total }
  if (res?.list && Array.isArray(res.list) && typeof res.total === 'number') {
    return { list: res.list, total: res.total }
  }
  
  // 如果是其他格式 { records, total } 或 { data, total }
  if (res?.records && Array.isArray(res.records) && typeof res.total === 'number') {
    return { list: res.records, total: res.total }
  }
  
  if (res?.data) {
    // 如果 data 是数组
    if (Array.isArray(res.data)) {
      return { list: res.data, total: res.total || res.data.length }
    }
    // 如果 data 是对象，可能包含 list 和 total
    if (res.data.list && Array.isArray(res.data.list) && typeof res.data.total === 'number') {
      return { list: res.data.list, total: res.data.total }
    }
  }
  
  // 兼容旧格式：只有 list，没有 total
  const list = Array.isArray(res) ? res : (res?.list || res?.records || res?.data || [])
  return { list, total: list.length }
}

// 分类节点点击处理
const handleCategoryNodeClick = (data: any) => {
  // 如果点击的是已选中的分类，则取消选择
  if (selectedCategoryId.value === data.id) {
    selectedCategoryId.value = null
  } else {
    selectedCategoryId.value = data.id
  }
  // 重新加载数据（重置到第一页）
  pageNo.value = 1
  loadEntities()
}

// 是否正在设置表格选中状态（避免在设置选中状态时触发选择变化事件）
const isSettingSelection = ref(false)

// 搜索输入处理（防抖）
let searchTimer: any = null
const handleSearchInput = () => {
  // 清除之前的定时器
  if (searchTimer) {
    clearTimeout(searchTimer)
  }
  // 延迟执行搜索，避免频繁请求
  searchTimer = setTimeout(() => {
    pageNo.value = 1
    loadEntities()
  }, 500)
}

// 搜索清除处理
const handleSearchClear = () => {
  pageNo.value = 1
  loadEntities()
}

// 分页大小变化
const handleSizeChange = (size: number) => {
  pageSize.value = size
  pageNo.value = 1
  loadEntities()
}

// 页码变化
const handlePageChange = (page: number) => {
  pageNo.value = page
  loadEntities()
}

// 表格选择变化
const handleSelectionChange = (selection: any[]) => {
  // 如果正在设置选中状态，不更新 selectedEntities（避免被清空）
  if (isSettingSelection.value) return
  selectedEntities.value = selection
}

// 设置表格选中状态的辅助函数
const setTableSelection = () => {
  if (!tableRef.value || !dialogVisible.value) return

  // 使用双重 nextTick 确保表格已经渲染完成
  nextTick(() => {
    nextTick(() => {
      if (!tableRef.value || !dialogVisible.value || entityListLoading.value) return
      
      try {
        // 设置标志位，避免在设置选中状态时触发选择变化事件
        isSettingSelection.value = true
        
        // 先保存当前的选中状态，避免被 clearSelection 清空
        const currentSelected = [...selectedEntities.value]

        console.log('[RefMulti] setTableSelection 开始', {
          currentSelectedIds: currentSelected.map(e => e.id),
          entitiesIds: entities.value.map(e => e.id)
        })
        
        // 清除所有选中
        tableRef.value.clearSelection()
        
        // 重新设置选中
        if (currentSelected.length > 0 && entities.value.length > 0) {
          entities.value.forEach((row: any) => {
            const isSelected = currentSelected.some((selected: any) => {
              // 确保ID匹配（支持数字和字符串）
              return selected.id === row.id || 
                     String(selected.id) === String(row.id) || 
                     Number(selected.id) === Number(row.id)
            })
            if (isSelected) {
              console.log('[RefMulti] 表格打勾行', row.id)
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

// 监听实体列表变化，更新表格选中状态
// 注意：在数据加载过程中不触发，避免清空选中状态
watch([entities], () => {
  // 如果正在加载数据，不更新表格选中状态
  if (entityListLoading.value) return
  setTableSelection()
}, { immediate: false })

// 加载页面配置
const loadPageConfig = async () => {
  try {
    const res = await PageConfigApi.getPageConfigPage({
      pageNo: 1,
      pageSize: 200,
      pageType: 'data_management'
    })
    
    // 收集所有 config.views 中 rightContentBusinessType 等于 targetBusinessType 的视图
    const views: any[] = []
    if (res?.list && Array.isArray(res.list)) {
      res.list.forEach((item: any) => {
        if (item?.config?.views && Array.isArray(item.config.views)) {
          item.config.views.forEach((view: any) => {
            if (view.rightContentBusinessType === props.targetBusinessType) {
              views.push(view)
            }
          })
        }
      })
    }
    
    matchedViews.value = views
    
    // 如果有匹配的视图，默认选中第一个
    if (views.length > 0 && !activeViewId.value) {
      activeViewId.value = views[0].id || ''
    }
    
    console.log('匹配的视图:', views)
    
    return res
  } catch (error) {
    console.error('加载页面配置失败:', error)
    matchedViews.value = []
    // 不抛出错误，允许继续执行其他逻辑
    return null
  }
}

// 加载实体列表（分页）
const loadEntities = async () => {
  if (!props.targetBusinessType) {
    return
  }
  
  entityListLoading.value = true
  
  try {
    // 获取当前激活的视图（用于判断模式）
    const activeView = matchedViews.value.find(v => v.id === activeViewId.value)
    const currentPattern = activeView?.pattern || 'A' // 默认模式A
    
    // 根据参数和模式确定 Scene（与主页面逻辑一致）
    let scene: EntityQueryScene
    const isPatternA = currentPattern === 'A'
    const isPatternB = currentPattern === 'B'
    const isPatternC = currentPattern === 'C'
    const categoryId = selectedCategoryId.value
    const keyword = searchText.value?.trim() || ''
    const hasKeyword = keyword !== ''
    
    if (isPatternC) {
      // 模式C
      if (categoryId) {
        scene = EntityQueryScene.PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS
      } else {
        scene = EntityQueryScene.PATTERN_ABC_ALL_ENTITIES
      }
    } else if (isPatternA) {
      // 模式A
      if (categoryId) {
        scene = EntityQueryScene.PATTERN_A_CATEGORY_ENTITIES
      } else {
        scene = EntityQueryScene.PATTERN_ABC_ALL_ENTITIES
      }
    } else if (isPatternB) {
      // 模式B（当前组件不支持模型选择，所以只考虑分类）
      if (categoryId) {
        scene = EntityQueryScene.PATTERN_B_CATEGORY_ENTITIES
      } else {
        scene = EntityQueryScene.PATTERN_ABC_ALL_ENTITIES
      }
    } else {
      // 默认：查看全部
      scene = EntityQueryScene.PATTERN_ABC_ALL_ENTITIES
    }
    
    // 判断是否为"查看全部"场景（没有 categoryId 和搜索关键词）
    const isViewAll = scene === EntityQueryScene.PATTERN_ABC_ALL_ENTITIES && !categoryId && !hasKeyword
    
    let res
    if (isViewAll) {
      // 对于"查看全部"的场景，使用分页接口
      const pageParams: any = {
        businessTypeCode: props.targetBusinessType,
        pageNo: pageNo.value,
        pageSize: pageSize.value
      }
      
      res = await BusinessEntityApi.getBusinessEntityPage(pageParams)
    } else {
      // 对于其他场景，使用统一查询接口 queryEntities
      const params: EntityQueryParams = {
        scene,
        businessTypeCode: String(props.targetBusinessType),
        pageNo: pageNo.value,
        pageSize: pageSize.value
      }
      
      // 如果有搜索关键词，传递给后端
      if (hasKeyword) {
        params.keyword = keyword
      }
      
      // 如果选中了分类，传递 categoryId 参数
      if (categoryId !== null) {
        params.categoryId = categoryId
      }
      
      // 模式C：跨业务类型查询必须传递 entitySourceBusinessType
      if (scene === EntityQueryScene.PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS) {
        const entitySourceBusinessType = activeView?.leftTreeBusinessType || props.targetBusinessType
        if (entitySourceBusinessType) {
          params.entitySourceBusinessType = entitySourceBusinessType
        }
      }
      
      // 调用统一查询接口
      res = await BusinessEntityApi.queryEntities(params)
    }
    
    const pageResult = parsePageResponse(res)
    
    // 处理实体列表
    const options = pageResult.list.map((entity: any) => {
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
    total.value = pageResult.total

    console.log('[RefMulti] loadEntities 返回数据', {
      pageNo: pageNo.value,
      pageSize: pageSize.value,
      total: total.value,
      entitiesIds: entities.value.map(e => e.id),
      propsSelectedIds: props.selectedIds
    })
    
    // 等待DOM更新
    await nextTick()
    
    // 恢复已选中的实体（根据 props.selectedIds）
    restoreSelectedEntities()
    
    // 等待表格渲染完成后设置表格选中状态
    await nextTick()
    await nextTick()
    
    // 设置表格选中状态
    setTableSelection()
    
    entityListLoading.value = false
  } catch (error) {
    console.error('加载实体列表失败:', error)
    message.error('加载实体列表失败')
    entities.value = []
    total.value = 0
    entityListLoading.value = false
  }
}

// 根据视图加载分类树
const loadCategoryTreeByView = async (view: any) => {
  if (!view) {
    categoryTree.value = []
    return
  }
  
  // 严格模式：优先使用 props 传入的解耦分类类型
  const code = props.categoryTypeCode || view.leftTreeCategoryTypeCode || view.categoryTypeCode
  
  if (!code) {
    console.warn('[RefMultiEntitySelector] 严格模式：缺失 categoryTypeCode，分类树将不会加载')
    categoryTree.value = []
    return
  }
  
  categoryTreeLoading.value = true
  
  try {
    // 加载完整的分类树
    const categoryTreeRes = await CategoryApi.getCategoryTree({ categoryTypeCode: code }).catch(() => [])
    const treeData = (Array.isArray(categoryTreeRes) && categoryTreeRes) || categoryTreeRes?.list || categoryTreeRes?.records || categoryTreeRes?.data || []
    const normalizedTree = normalizeTreeData(treeData)
    fullCategoryTree.value = normalizedTree
    
    // 如果视图配置了 topLevelCategoryId，则只显示该根分类的子节点
    if (view.topLevelCategoryId != null) {
      const rootCategoryNode = normalizedTree.find((node: any) => String(node.id) === String(view.topLevelCategoryId))
      categoryTree.value = normalizeTreeData(rootCategoryNode?.children || [])
    } else {
      // 没有配置 topLevelCategoryId，显示整个分类树
      categoryTree.value = normalizedTree
    }
  } catch (error) {
    console.error('加载分类树失败:', error)
    categoryTree.value = []
    fullCategoryTree.value = []
  } finally {
    categoryTreeLoading.value = false
  }
}

// 视图 Tab 切换处理
const handleViewTabChange = (viewId: string) => {
  const view = matchedViews.value.find(v => v.id === viewId)
  if (view) {
    selectedCategoryId.value = null
    pageNo.value = 1
    // 切换 tab 时只加载分类树，不加载实体列表
    // 等用户点击分类节点时再加载对应的实体列表
    loadCategoryTreeByView(view)
    // 清空实体列表
    entities.value = []
    total.value = 0
  }
}

// 加载数据（初始化）
const loadData = async () => {
  if (!props.targetBusinessType) {
    message.error('缺少目标业务类型配置')
    return
  }
  
  // 重置状态
  searchText.value = ''
  selectedCategoryId.value = null
  pageNo.value = 1
  pageSize.value = 20
  // 注意：不要在这里清空 selectedEntities，等数据加载完成后再根据 props.selectedIds 恢复
  
  try {
    // 加载页面配置
    await loadPageConfig()
    
    // 如果有匹配的视图，加载第一个视图的分类树
    if (matchedViews.value.length > 0) {
      const firstView = matchedViews.value[0]
      activeViewId.value = firstView.id
      await loadCategoryTreeByView(firstView)
    } else {
      // 没有匹配的视图，严格使用 props.categoryTypeCode 加载分类树
      if (props.categoryTypeCode) {
        categoryTreeLoading.value = true
        try {
          const categoryTreeRes = await CategoryApi.getCategoryTree({ categoryTypeCode: props.categoryTypeCode }).catch(() => [])
          const treeData = (Array.isArray(categoryTreeRes) && categoryTreeRes) || categoryTreeRes?.list || categoryTreeRes?.records || categoryTreeRes?.data || []
          categoryTree.value = normalizeTreeData(treeData)
          fullCategoryTree.value = categoryTree.value
        } catch (error) {
          console.error('加载分类树失败:', error)
          categoryTree.value = []
          fullCategoryTree.value = []
        } finally {
          categoryTreeLoading.value = false
        }
      } else {
        console.warn('[RefMultiEntitySelector] 没有匹配视图且缺失 categoryTypeCode，不加载分类树')
        categoryTree.value = []
        fullCategoryTree.value = []
      }
    }
    
    // 加载实体列表
    await loadEntities()
  } catch (error) {
    console.error('加载数据失败:', error)
    message.error('加载数据失败')
    categoryTree.value = []
    fullCategoryTree.value = []
    entities.value = []
    total.value = 0
  }
}

// 恢复已选中实体的辅助函数
const restoreSelectedEntities = () => {
  console.log('[RefMulti] restoreSelectedEntities 调用', {
    propsSelectedIds: props.selectedIds,
    entitiesIds: entities.value.map(e => e.id)
  })

  if (!Array.isArray(props.selectedIds) || props.selectedIds.length === 0) {
    selectedEntities.value = []
    console.log('[RefMulti] props.selectedIds 为空，直接清空 selectedEntities')
    return
  }
  
  if (entities.value.length === 0) {
    console.log('[RefMulti] 当前页 entities 为空，暂时无法恢复选中')
    return
  }
  
  // 使用更严格的匹配逻辑
  selectedEntities.value = entities.value.filter((opt: any) => {
    const optId = opt.id
    const matched = props.selectedIds.some((id: any) => {
      // 确保ID匹配（支持数字和字符串）
      return id === optId || 
             String(id) === String(optId) || 
             Number(id) === Number(optId)
    })
    if (matched) {
      console.log('[RefMulti] 命中选中实体', { optId, propsSelectedIds: props.selectedIds })
    }
    return matched
  })

  console.log('[RefMulti] 恢复后的 selectedEntities', selectedEntities.value.map(e => e.id))
}

// 监听弹窗打开，加载数据
watch(() => props.modelValue, (newVal) => {
  if (newVal) {
    console.log('[RefMulti] modelValue 变化为 true，开始加载数据', {
      propsSelectedIds: props.selectedIds,
      targetBusinessType: props.targetBusinessType
    })
    loadData()
  } else {
    console.log('[RefMulti] 弹窗关闭，清空 selectedEntities')
    // 弹窗关闭时，清空选中状态
    selectedEntities.value = []
  }
})

// 监听弹窗打开和 selectedIds 的组合变化，确保在弹窗打开时能够正确恢复选中状态
watch([() => props.modelValue, () => props.selectedIds], ([isOpen, selectedIds]) => {
  // 只有当弹窗打开且数据已加载完成时才处理
  if (isOpen && !entityListLoading.value && entities.value.length > 0) {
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
  console.log('[RefMulti] handleConfirm 提交 selectedIds', selectedIds)
  emit('confirm', selectedIds)
  dialogVisible.value = false
}

// 关闭弹窗
const handleClose = () => {
  dialogVisible.value = false
}
</script>

<style scoped lang="scss">
.category-tabs-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  
  :deep(.el-tabs__content) {
    flex: 1;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  
  :deep(.el-tab-pane) {
    height: 100%;
    display: flex;
    flex-direction: column;
  }
}

.category-tree-container {
  flex: 1;
  overflow-y: auto;
  padding: 12px 0;
}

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
    background-color: #eaeaee;
    color: var(--el-color-primary);
  }
}

.tree-node-content {
  display: flex;
  align-items: center;
  width: 100%;
  
  &.is-selected {
    color: var(--el-color-primary);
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
