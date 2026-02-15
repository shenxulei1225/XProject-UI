/**
 * 分类树 Hook
 * 
 * 负责分类树数据的加载、过滤和操作
 * 
 * 多视图支持：
 * - 监听 categoryTypeCode 变化
 * - 当分类类型变化时，自动重新加载分类树
 */

import { ref, computed, unref } from 'vue'
import type { Ref, ComputedRef } from 'vue'
import { ElMessage } from 'element-plus'
import { CategoryApi } from '@/api/system/category'
import * as BusinessModelApi from '@/api/businessModels'
import { treeToString } from '@/utils/tree'
import { useMessage } from '@/hooks/web/useMessage'
import type { UsePatternStrategyReturn } from '@/hooks/web/usePatternStrategy'

// ==================== 全局状态管理 ====================
/**
 * 分类树加载机制：
 * 1. 缓存优先：按 categoryTypeCode 缓存数据
 * 2. 锁机制：防止并发重复请求同一分类树
 * 3. 自动取消：切换分类类型时取消旧请求的后续逻辑
 */

// 全局加载锁：防止多个 hook 实例之间的重复调用
const globalCategoryTreeLoadingPromises = new Map<string, Promise<void>>()
const globalModelListLoadingPromises = new Map<string, Promise<void>>()

// 当前激活的分类类型：用于快速切换时判断是否过期
let globalCurrentActiveCategoryTypeCode: string | null = null

/**
 * ID类型定义
 */
type IdType = number | string

/**
 * 分类树节点接口
 */
export interface CategoryTreeNode {
  id: IdType
  name: string
  code?: string
  description?: string
  sort?: number
  status?: number
  parentId?: IdType | null
  /** 分类类型代码（解耦标识） */
  categoryTypeCode?: string
  isModel?: boolean
  originalModelId?: number
  categoryId?: IdType | null
  modelId?: number
  isDivider?: boolean
  customFields?: string | Record<string, any>
  fieldMap?: Record<string, any>
  children?: CategoryTreeNode[]
  [key: string]: any
}

/**
 * useCategoryTree 返回值类型
 */
export interface UseCategoryTreeReturn {
  categoryTree: Ref<CategoryTreeNode[]>
  originalCategoryTree: Ref<CategoryTreeNode[]>
  filteredCategoryTree: ComputedRef<CategoryTreeNode[]>
  categorySearchKeyword: Ref<string>
  categorySearchExpanded: Ref<boolean>
  categoryTreeExpanded: Ref<boolean>
  selectedCategoryId: Ref<IdType | null>
  selectedCategoryName: Ref<string>
  selectedCategoryDetail: Ref<CategoryTreeNode | null>
  leftTreeModelList: Ref<any[]>
  loadCategoryTree: () => Promise<void>
  loadLeftTreeModelList: () => Promise<void>
  handleCategoryNodeClick: (data: CategoryTreeNode, node?: any) => void
  handleAddCategory: () => void
  handleAddChildCategory: (row: CategoryTreeNode) => void
  handleEditCategory: (row: CategoryTreeNode) => void
  handleDeleteCategory: (row: CategoryTreeNode) => Promise<void>
  handleCategoryRefresh: () => Promise<void>
  toggleCategorySearch: () => void
  handleCategorySearchBlur: () => void
  handleViewAll: () => void
  getCategoryPath: (categoryId: any) => string
  isLeafNode: (data: CategoryTreeNode) => boolean
  normalizeTreeData: (nodes: any[]) => CategoryTreeNode[]
  addModelsToCategoryTree: (
    treeData: CategoryTreeNode[],
    models: any[],
    entities?: any[],
    includeEntities?: boolean
  ) => CategoryTreeNode[]
}

/**
 * useCategoryTree 选项
 */
export interface UseCategoryTreeOptions {
  /** 右侧实体列表的业务类型代码（用于模型合并判断） */
  rightContentBusinessType: Ref<string | undefined>
  /** 当前视图配置的分类类型代码（解耦核心入参） */
  categoryTypeCode: Ref<string> | ComputedRef<string>
  /** 模式策略 */
  patternStrategy: UsePatternStrategyReturn
  /** 分类抽屉引用 */
  categoryDrawerRef: Ref<any>
  /** 分类树组件引用 */
  categoryTreeRef: Ref<any>
  /** 是否显示分类树 */
  showCategoryTree: ComputedRef<boolean>
  /** 节点点击回调 */
  onNodeClick?: (data: CategoryTreeNode) => void
}

/**
 * 分类树 Hook
 */
export function useCategoryTree(options: UseCategoryTreeOptions): UseCategoryTreeReturn {
  const {
    rightContentBusinessType,
    categoryTypeCode,
    patternStrategy,
    categoryDrawerRef,
    categoryTreeRef,
    showCategoryTree,
    onNodeClick
  } = options
  
  const message = useMessage()

  // 当前激活的分类类型代码
  const activeCategoryTypeCode = computed(() => {
    const code = unref(categoryTypeCode)
    if (!code && showCategoryTree.value) {
      console.warn('[useCategoryTree] 缺失 categoryTypeCode，分类树将不会加载')
    }
    return code || ''
  })

  // 基础状态
  const categoryTree = ref<CategoryTreeNode[]>([])
  const originalCategoryTree = ref<CategoryTreeNode[]>([])
  const categoryTreeExpanded = ref(false)
  const categorySearchKeyword = ref('')
  const categorySearchExpanded = ref(false)
  const selectedCategoryId = ref<IdType | null>(null)
  const selectedCategoryName = ref('')
  const selectedCategoryDetail = ref<CategoryTreeNode | null>(null)
  const leftTreeModelList = ref<any[]>([])

  // 缓存池
  const categoryTreeCache = new Map<string, CategoryTreeNode[]>()
  const mergedCategoryTreeCache = new Map<string, CategoryTreeNode[]>()
  const modelListCache = new Map<string, any[]>()

  const getModelListHash = (models: any[]): string => {
    if (!models || models.length === 0) return 'empty'
    return models.map(m => `${m.id}_${m.categoryId || m.categoryIds?.join(',') || ''}`).join('|')
  }

  const normalizeTreeData = (nodes: any[]): CategoryTreeNode[] => {
    if (!Array.isArray(nodes) || nodes.length === 0) return []
    return nodes.map(node => {
      if (node.children === null || (Array.isArray(node.children) && node.children.length === 0)) {
        const { children, ...rest } = node
        return rest
      } else if (Array.isArray(node.children) && node.children.length > 0) {
        return { ...node, children: normalizeTreeData(node.children) }
      }
      return node
    })
  }

  const addModelsToCategoryTree = (
    treeData: CategoryTreeNode[],
    models: any[],
    entities: any[] = [],
    includeEntities: boolean = false
  ): CategoryTreeNode[] => {
    const categoryModelMap = new Map<IdType, any[]>()
    const modelEntityMap = new Map<number, any[]>()

    if (includeEntities && entities && entities.length > 0) {
      const groupEntitiesByModel = (entityList: any[]): void => {
        entityList.forEach(entity => {
          if (entity.modelId) {
            if (!modelEntityMap.has(entity.modelId)) modelEntityMap.set(entity.modelId, [])
            modelEntityMap.get(entity.modelId)!.push(entity)
          }
          if (entity.children?.length) groupEntitiesByModel(entity.children)
        })
      }
      groupEntitiesByModel(entities)
    }

    models.forEach(model => {
      const categoryIds = model.categoryIds || (model.categoryId ? [model.categoryId] : [])
      categoryIds.forEach((catId: IdType) => {
        if (catId) {
          if (!categoryModelMap.has(catId)) categoryModelMap.set(catId, [])
          const modelNode: CategoryTreeNode = {
            ...model,
            id: `model_${model.id}_${catId}`,
            originalModelId: model.id,
            name: model.name,
            isModel: true,
            categoryId: catId,
            children: includeEntities && modelEntityMap.has(model.id) ? modelEntityMap.get(model.id) : undefined
          }
          categoryModelMap.get(catId)!.push(modelNode)
        }
      })
    })

    const processNode = (node: CategoryTreeNode): CategoryTreeNode => {
      const hasModels = categoryModelMap.has(node.id)
      const hasChildren = node.children && node.children.length > 0
      if (!hasModels && !hasChildren) return node
      const processedNode: CategoryTreeNode = { ...node }
      if (hasModels) {
        const modelList = categoryModelMap.get(node.id)!
        processedNode.children = [...modelList, ...(processedNode.children || [])]
      }
      if (hasChildren) {
        processedNode.children = processedNode.children!.map((child: CategoryTreeNode) => child.isModel ? child : processNode(child))
      }
      return processedNode
    }
    return treeData.map(node => processNode(node))
  }

  const filteredCategoryTree = computed(() => {
    const currentTree = categoryTree.value || []
    const activeView = patternStrategy.activeView.value
    const topLevelCategoryId = activeView?.topLevelCategoryId
    const keyword = categorySearchKeyword.value?.trim().toLowerCase() || ''

    let treeToFilter: CategoryTreeNode[] = []
    if (topLevelCategoryId != null) {
      const rootNode = currentTree.find(n => String(n.id) === String(topLevelCategoryId))
      treeToFilter = rootNode?.children || []
    } else if (activeCategoryTypeCode.value) {
      treeToFilter = currentTree
    }

    if (!keyword) return treeToFilter

    const filterFn = (nodes: CategoryTreeNode[]): CategoryTreeNode[] => {
      const result: CategoryTreeNode[] = []
      nodes.forEach(node => {
        if (node.isDivider) { result.push(node); return }
        const matches = node.name?.toLowerCase().includes(keyword) || node.description?.toLowerCase().includes(keyword)
        const children = node.children?.length ? filterFn(node.children) : []
        if (matches || children.length) {
          result.push({ ...node, children: children.length ? children : [] })
        }
      })
      return result
    }
    return filterFn(treeToFilter)
  })

  /**
   * 加载模型列表
   */
  const loadLeftTreeModelList = async (forceRefresh: boolean = false) => {
    const code = activeCategoryTypeCode.value
    if (!code) {
      if (showCategoryTree.value) console.error('[useCategoryTree] 拒绝加载模型列表：categoryTypeCode 为空')
      leftTreeModelList.value = []
      return
    }
    
    if (!forceRefresh && modelListCache.has(code)) {
      leftTreeModelList.value = modelListCache.get(code)!
      return
    }
    
    const lockKey = `model_${code}`
    if (globalCurrentActiveCategoryTypeCode && globalCurrentActiveCategoryTypeCode !== code) {
      globalModelListLoadingPromises.delete(`model_${globalCurrentActiveCategoryTypeCode}`)
    }
    globalCurrentActiveCategoryTypeCode = code
    
    if (globalModelListLoadingPromises.has(lockKey)) {
      try {
        await Promise.race([
          globalModelListLoadingPromises.get(lockKey)!,
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000))
        ])
        if (globalCurrentActiveCategoryTypeCode === code && modelListCache.has(code)) {
          leftTreeModelList.value = modelListCache.get(code)!
          return
        }
      } catch {
        globalModelListLoadingPromises.delete(lockKey)
      }
    }
    
    const loadPromise = (async () => {
      try {
        if (globalCurrentActiveCategoryTypeCode !== code) return
        const res = await BusinessModelApi.getBusinessModelList({ businessTypeCode: code })
        const data: any = res
        const list = (Array.isArray(data) && data) || data?.list || data?.records || data?.data || []
        if (globalCurrentActiveCategoryTypeCode !== code) return
        modelListCache.set(code, list)
        leftTreeModelList.value = list
      } catch {
        if (globalCurrentActiveCategoryTypeCode === code) leftTreeModelList.value = []
      } finally {
        globalModelListLoadingPromises.delete(lockKey)
      }
    })()
    
    globalModelListLoadingPromises.set(lockKey, loadPromise)
    await loadPromise
  }

  /**
   * 等待现有请求完成，带超时和分类类型变化检查
   */
  const waitForRequestCompletion = async (promise: Promise<void>, code: string, lockKey: string) => {
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error(`等待超时: ${lockKey}`)), 3000)
    })
    
    let checkInterval: NodeJS.Timeout | null = null
    const typeCheckPromise = new Promise((_, reject) => {
      checkInterval = setInterval(() => {
        if (globalCurrentActiveCategoryTypeCode !== code) {
          if (checkInterval) clearInterval(checkInterval)
          reject(new Error('分类类型已变化'))
        }
      }, 50)
    })
    
    try {
      await Promise.race([promise, timeoutPromise, typeCheckPromise])
    } finally {
      if (checkInterval) clearInterval(checkInterval)
    }
  }

  /**
   * 加载分类树
   */
  const loadCategoryTree = async (forceRefresh: boolean = false) => {
    const code = activeCategoryTypeCode.value
    if (!code) {
      if (showCategoryTree.value) {
        console.error('[useCategoryTree] 严格模式：缺失 categoryTypeCode，拒绝加载分类树')
      }
      categoryTree.value = []
      return
    }

    const isPrimaryCategoryType = code === String(rightContentBusinessType.value)
    const shouldMergeModel = isPrimaryCategoryType && patternStrategy.shouldMergeModelToTree.value
    const lockKey = `tree_${code}`
    
    if (!forceRefresh && categoryTreeCache.has(code)) {
      let finalTree = categoryTreeCache.get(code)!
      if (shouldMergeModel && leftTreeModelList.value.length) {
        const hash = getModelListHash(leftTreeModelList.value)
        const mergedKey = `${code}_merged_${hash}`
        if (mergedCategoryTreeCache.has(mergedKey)) {
          finalTree = mergedCategoryTreeCache.get(mergedKey)!
        }
      }
      categoryTree.value = finalTree
      return
    }
    
    if (globalCurrentActiveCategoryTypeCode && globalCurrentActiveCategoryTypeCode !== code) {
      globalCategoryTreeLoadingPromises.delete(`tree_${globalCurrentActiveCategoryTypeCode}`)
    }
    globalCurrentActiveCategoryTypeCode = code
    
    if (!forceRefresh && globalCategoryTreeLoadingPromises.has(lockKey)) {
      try {
        const promise = globalCategoryTreeLoadingPromises.get(lockKey)!
        await waitForRequestCompletion(promise, code, lockKey)
        if (globalCurrentActiveCategoryTypeCode !== code) return
        if (categoryTreeCache.has(code)) {
          categoryTree.value = categoryTreeCache.get(code)!
          return
        }
      } catch (error) {
        if (String(error).includes('分类类型已变化')) return
        globalCategoryTreeLoadingPromises.delete(lockKey)
      }
    }
    
    const loadPromise = (async () => {
      try {
        if (globalCurrentActiveCategoryTypeCode !== code) return
        let normalizedTree: CategoryTreeNode[]
        const res = await CategoryApi.getCategoryTree({ categoryTypeCode: code })
        if (globalCurrentActiveCategoryTypeCode !== code) return
        const treeData = (Array.isArray(res) && res) || (res as any)?.list || (res as any)?.records || (res as any)?.data || []
        normalizedTree = normalizeTreeData(treeData)
        categoryTreeCache.set(code, normalizedTree)
        originalCategoryTree.value = normalizedTree

        if (shouldMergeModel && leftTreeModelList.value.length) {
          normalizedTree = addModelsToCategoryTree(normalizedTree, leftTreeModelList.value)
          mergedCategoryTreeCache.set(`${code}_merged_${getModelListHash(leftTreeModelList.value)}`, normalizedTree)
        }
        if (globalCurrentActiveCategoryTypeCode === code) categoryTree.value = normalizedTree
      } catch (error) {
        if (globalCurrentActiveCategoryTypeCode === code) {
          ElMessage.error('加载分类树失败')
          categoryTree.value = []
        }
      } finally {
        globalCategoryTreeLoadingPromises.delete(lockKey)
      }
    })()
    
    globalCategoryTreeLoadingPromises.set(lockKey, loadPromise)
    await loadPromise
  }

  const handleCategoryNodeClick = (data: CategoryTreeNode, node?: any) => {
    if (node && (data.id === unref(selectedCategoryId))) {
      selectedCategoryId.value = null
      selectedCategoryName.value = ''
      onNodeClick?.({} as CategoryTreeNode)
      return
    }
    
    const isPrimary = activeCategoryTypeCode.value === String(rightContentBusinessType.value)
    if (!isPrimary && data.modelId && !data.isModel && !data.id?.toString().startsWith('model_')) {
      selectedCategoryId.value = null
      onNodeClick?.(data)
      return
    }

    if (data.isModel && data.originalModelId) {
      const parentId = node?.parent?.data?.id || data.categoryId || null
      onNodeClick?.({ ...data, parentCategoryId: parentId })
      return
    }

    if (!data.isModel) {
      selectedCategoryId.value = data.id
      selectedCategoryName.value = data.name
      selectedCategoryDetail.value = data
      onNodeClick?.(data)
    }
  }

  const handleAddCategory = () => {
    const code = activeCategoryTypeCode.value
    if (!code) return
    const activeView = patternStrategy.activeView.value
    const rootId = activeView?.topLevelCategoryId != null ? Number(activeView.topLevelCategoryId) : null
    const action = patternStrategy.getAddChildAction()
    categoryDrawerRef.value?.open('create', undefined, code, rootId, action === 'entity-category' ? 0 : undefined)
  }

  const handleAddChildCategory = (row: CategoryTreeNode) => {
    const code = row.categoryTypeCode || activeCategoryTypeCode.value
    if (!code) return
    const sorts = row.children?.map(c => c.sort || 0) || [0]
    const nextSort = Math.max(...sorts) + 1
    const action = patternStrategy.getAddChildAction()
    categoryDrawerRef.value?.open('create', undefined, code, row.id, nextSort, action === 'entity-category')
  }

  const handleEditCategory = (row: CategoryTreeNode) => {
    const code = row.categoryTypeCode || activeCategoryTypeCode.value
    if (code && row.id) categoryDrawerRef.value?.open('update', row.id, code)
  }

  const handleDeleteCategory = async (row: CategoryTreeNode) => {
    if (!row.id) return
    try {
      const hasChildren = !!(row.children?.length)
      await message.delConfirm(hasChildren ? '该分类存在子项，删除将同步删除或解除关联，是否继续？' : undefined)
      const code = row.categoryTypeCode || activeCategoryTypeCode.value
      if (!code) return
      await CategoryApi.deleteCategory({ id: row.id, categoryTypeCode: code, cascade: hasChildren })
      message.success('删除成功')
      await handleCategoryRefresh()
    } catch {}
  }

  const handleCategoryRefresh = async () => {
    const code = activeCategoryTypeCode.value
    if (!code) return
    categoryTreeCache.delete(code)
    modelListCache.delete(code)
    mergedCategoryTreeCache.clear()
    
    if (code === String(rightContentBusinessType.value) && patternStrategy.shouldMergeModelToTree.value) {
      await loadLeftTreeModelList(true)
    }
    await loadCategoryTree(true)
  }

  const toggleCategorySearch = () => {
    categorySearchExpanded.value = !categorySearchExpanded.value
    if (!categorySearchExpanded.value) categorySearchKeyword.value = ''
  }

  const handleCategorySearchBlur = () => {
    if (!categorySearchKeyword.value) categorySearchExpanded.value = false
  }

  const handleViewAll = () => {
    selectedCategoryId.value = null
    selectedCategoryName.value = ''
    categoryTreeRef.value?.setCurrentKey(null)
  }

  return {
    categoryTree,
    originalCategoryTree,
    filteredCategoryTree,
    categorySearchKeyword,
    categorySearchExpanded,
    categoryTreeExpanded,
    selectedCategoryId,
    selectedCategoryName,
    selectedCategoryDetail,
    leftTreeModelList,
    loadCategoryTree,
    loadLeftTreeModelList,
    handleCategoryNodeClick,
    handleAddCategory,
    handleAddChildCategory,
    handleEditCategory,
    handleDeleteCategory,
    handleCategoryRefresh,
    toggleCategorySearch,
    handleCategorySearchBlur,
    handleViewAll,
    getCategoryPath: (id: any) => id && originalCategoryTree.value.length ? treeToString(originalCategoryTree.value, id) || '' : '',
    isLeafNode: (d: any) => d.isDivider || (d.modelId && !d.isModel) || (d.isModel && !d.children?.length) || !d.children?.length,
    normalizeTreeData,
    addModelsToCategoryTree
  }
}
