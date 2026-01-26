/**
 * 分类树 Hook
 * 
 * 负责分类树数据的加载、过滤和操作
 * 
 * 多视图支持：
 * - 监听 patternStrategy.currentLeftTreeBusinessType 变化
 * - 当左侧树业务类型变化时，自动重新加载分类树
 * 
 * @see XProject/.kiro/specs/architecture-pattern-alignment/design.md
 * @see XProject/.kiro/specs/multi-view-architecture/design.md
 */

import { ref, computed, nextTick, unref } from 'vue'
import type { Ref, ComputedRef } from 'vue'
import { ElMessage } from 'element-plus'
import * as CategoryApi from '@/api/system/category'
import * as BusinessModelApi from '@/api/businessModels'
import { treeToString } from '@/utils/tree'
import { useMessage } from '@/hooks/web/useMessage'
import type { UsePatternStrategyReturn } from '@/hooks/web/usePatternStrategy'

// ==================== 全局状态管理 ====================
/**
 * Tab 切换数据加载机制设计：
 * 
 * 1. **缓存优先策略**：
 *    - 优先使用缓存数据，立即返回，不等待
 *    - 只在缓存不存在时才发起 API 请求
 * 
 * 2. **取消机制**：
 *    - 使用 AbortController 取消之前的请求
 *    - 快速切换时，取消未完成的请求，避免资源浪费
 * 
 * 3. **锁机制简化**：
 *    - 只在真正需要 API 请求时使用锁
 *    - 如果数据已存在，直接返回，不等待锁
 * 
 * 4. **状态管理**：
 *    - 跟踪当前激活的业务类型
 *    - 切换时取消之前的请求
 */

// 全局加载锁：防止多个 hook 实例之间的重复调用
const globalCategoryTreeLoadingPromises = new Map<string, Promise<void>>()
const globalModelListLoadingPromises = new Map<string, Promise<void>>()

// 当前激活的业务类型：用于快速切换时取消之前的请求
let currentActiveBusinessType: string | null = null

/**
 * 分类树节点接口
 */
export interface CategoryTreeNode {
  id: number | string
  name: string
  code?: string
  description?: string
  sort?: number
  status?: number
  parentId?: number | string | null
  businessTypeCode?: string
  isModel?: boolean
  originalModelId?: number
  categoryId?: number | string | null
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
  /** 分类树数据 */
  categoryTree: Ref<CategoryTreeNode[]>
  /** 原始分类树数据（未合并模型） */
  originalCategoryTree: Ref<CategoryTreeNode[]>
  /** 过滤后的分类树 */
  filteredCategoryTree: ComputedRef<CategoryTreeNode[]>
  /** 分类搜索关键词 */
  categorySearchKeyword: Ref<string>
  /** 搜索框是否展开 */
  categorySearchExpanded: Ref<boolean>
  /** 树是否默认展开 */
  categoryTreeExpanded: Ref<boolean>
  /** 当前选中的分类ID */
  selectedCategoryId: Ref<string | number | null>
  /** 当前选中的分类名称 */
  selectedCategoryName: Ref<string>
  /** 当前选中的分类详情 */
  selectedCategoryDetail: Ref<CategoryTreeNode | null>
  /** 左侧树专用的模型列表 */
  leftTreeModelList: Ref<any[]>
  /** 加载分类树 */
  loadCategoryTree: () => Promise<void>
  /** 加载左侧树模型列表 */
  loadLeftTreeModelList: () => Promise<void>
  /** 处理分类节点点击 */
  handleCategoryNodeClick: (data: CategoryTreeNode, node?: any) => void
  /** 处理新增分类 */
  handleAddCategory: () => void
  /** 处理新增子分类 */
  handleAddChildCategory: (row: CategoryTreeNode) => void
  /** 处理编辑分类 */
  handleEditCategory: (row: CategoryTreeNode) => void
  /** 处理删除分类 */
  handleDeleteCategory: (row: CategoryTreeNode) => Promise<void>
  /** 处理分类刷新 */
  handleCategoryRefresh: () => Promise<void>
  /** 切换搜索框展开状态 */
  toggleCategorySearch: () => void
  /** 处理搜索框失焦 */
  handleCategorySearchBlur: () => void
  /** 查看全部 */
  handleViewAll: () => void
  /** 获取分类路径 */
  getCategoryPath: (categoryId: any) => string
  /** 判断是否为叶子节点 */
  isLeafNode: (data: CategoryTreeNode) => boolean
  /** 规范化树数据 */
  normalizeTreeData: (nodes: any[]) => CategoryTreeNode[]
  /** 将模型添加到分类树 */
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
  /** 右侧实体列表的业务类型代码 */
  rightContentBusinessType: Ref<string | undefined>
  /** 视图的业务类型代码（用于左侧树，支持多视图切换） */
  viewBusinessTypeCode: Ref<string> | ComputedRef<string>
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
 * 
 * @param options 配置选项
 * @returns 分类树相关的状态和方法
 */
export function useCategoryTree(options: UseCategoryTreeOptions): UseCategoryTreeReturn {
  const {
    rightContentBusinessType,
    viewBusinessTypeCode,
    patternStrategy,
    categoryDrawerRef,
    categoryTreeRef,
    showCategoryTree,
    onNodeClick
  } = options
  

  const message = useMessage()

  // 当前激活的业务类型代码（用于左侧树，支持多视图切换）
  // viewBusinessTypeCode 可能是 Ref 或 ComputedRef，统一处理为 computed
  const activeBusinessTypeCode = computed(() => {
    return unref(viewBusinessTypeCode) || ''
  })

  // 分类树数据
  const categoryTree = ref<CategoryTreeNode[]>([])
  const originalCategoryTree = ref<CategoryTreeNode[]>([])
  // 性能优化：默认不展开所有节点，只展开第一层，减少初始渲染的 DOM 节点数量
  // 用户可以通过点击节点来展开子节点，提升页面加载速度
  const categoryTreeExpanded = ref(false)

  // 分类搜索
  const categorySearchKeyword = ref('')
  const categorySearchExpanded = ref(false)

  // 选中状态
  const selectedCategoryId = ref<string | number | null>(null)
  const selectedCategoryName = ref('')
  const selectedCategoryDetail = ref<CategoryTreeNode | null>(null)

  // 左侧树模型列表
  const leftTreeModelList = ref<any[]>([])

  // ==================== 缓存机制 ====================
  // 分类树缓存：按 businessType 缓存原始分类树数据（未合并模型）
  const categoryTreeCache = new Map<string, CategoryTreeNode[]>()
  // 合并后的分类树缓存：按 businessType + modelListHash 缓存（避免重复合并）
  const mergedCategoryTreeCache = new Map<string, CategoryTreeNode[]>()
  // 模型列表缓存：按 businessType 缓存
  const modelListCache = new Map<string, any[]>()
  // 使用全局加载锁：防止多个 hook 实例之间的重复调用
  const loadingPromises = globalCategoryTreeLoadingPromises
  const modelListLoadingPromises = globalModelListLoadingPromises
  
  // 生成模型列表的哈希值（用于缓存合并后的树）
  const getModelListHash = (models: any[]): string => {
    if (!models || models.length === 0) return 'empty'
    // 使用模型ID和categoryId生成简单的哈希
    return models.map(m => `${m.id}_${m.categoryId || m.categoryIds?.join(',') || ''}`).join('|')
  }

  /**
   * 规范化树节点数据
   * 性能优化：
   * 1. 避免不必要的深拷贝，只在需要时修改
   * 2. 减少日志输出（只在顶层调用时记录）
   */
  const normalizeTreeData = (nodes: any[], isTopLevel: boolean = false): CategoryTreeNode[] => {
    if (!Array.isArray(nodes) || nodes.length === 0) {
      return []
    }
    const startTime = isTopLevel ? performance.now() : 0
    const result = nodes.map(node => {
      // 只在需要修改时才创建新对象
      if (node.children === null) {
        // 后端返回null，删除children属性，让el-tree判断为叶子节点
        const { children, ...rest } = node
        return rest
      } else if (Array.isArray(node.children) && node.children.length > 0) {
        return { ...node, children: normalizeTreeData(node.children, false) }
      } else if (Array.isArray(node.children) && node.children.length === 0) {
        // 空数组也删除children属性，让el-tree判断为叶子节点
        const { children, ...rest } = node
        return rest
      }
      return node
    })
    if (isTopLevel) {
      const endTime = performance.now()
      const duration = endTime - startTime
      if (duration > 1) {
        console.log('[normalizeTreeData] ⏱️ 规范化树数据总耗时:', {
          topLevelNodeCount: nodes.length,
          duration: `${duration.toFixed(2)} ms`
        })
      }
    }
    return result
  }

  /**
   * 将模型数据添加到分类树中
   * 性能优化：减少不必要的深拷贝和递归调用
   */
  const addModelsToCategoryTree = (
    treeData: CategoryTreeNode[],
    models: any[],
    entities: any[] = [],
    includeEntities: boolean = false
  ): CategoryTreeNode[] => {
    const startTime = performance.now()
    const categoryModelMap = new Map<number | string, any[]>()
    const modelEntityMap = new Map<number, any[]>()

    // 按模型分组实体（只在需要时处理）
    if (includeEntities && entities && entities.length > 0) {
      const groupEntitiesByModel = (entityList: any[]): void => {
        entityList.forEach(entity => {
          if (entity.modelId) {
            if (!modelEntityMap.has(entity.modelId)) {
              modelEntityMap.set(entity.modelId, [])
            }
            modelEntityMap.get(entity.modelId)!.push(entity)
          }
          if (entity.children && entity.children.length > 0) {
            groupEntitiesByModel(entity.children)
          }
        })
      }
      groupEntitiesByModel(entities)
    }

    // 按分类分组模型（优化：预先构建映射表）
    models.forEach(model => {
      const categoryIds = model.categoryIds || (model.categoryId ? [model.categoryId] : [])

      categoryIds.forEach((categoryId: number | string) => {
        if (categoryId) {
          if (!categoryModelMap.has(categoryId)) {
            categoryModelMap.set(categoryId, [])
          }

          const modelEntities = includeEntities ? (modelEntityMap.get(model.id) || []) : []

          const modelNode: CategoryTreeNode = {
            ...model,
            id: `model_${model.id}_${categoryId}`,
            originalModelId: model.id,
            name: model.name,
            isModel: true,
            categoryId: categoryId,
            children: includeEntities && modelEntities.length > 0 ? modelEntities : undefined
          }

          categoryModelMap.get(categoryId)!.push(modelNode)
        }
      })
    })

    // 处理节点，添加模型（优化：只在需要时创建新对象）
    const processNode = (node: CategoryTreeNode): CategoryTreeNode => {
      const hasModels = categoryModelMap.has(node.id)
      const hasChildren = node.children && node.children.length > 0

      // 如果节点不需要修改，直接返回
      if (!hasModels && !hasChildren) {
        return node
      }

      // 需要修改，创建新对象
      const processedNode: CategoryTreeNode = { ...node }

      if (hasModels) {
        const modelList = categoryModelMap.get(node.id)!
        processedNode.children = processedNode.children || []
        // 优化：使用 unshift 而不是展开运算符（如果模型列表很大）
        processedNode.children = [...modelList, ...processedNode.children]
      }

      if (hasChildren) {
        processedNode.children = processedNode.children!.map((child: CategoryTreeNode) => {
          // 模型节点不需要递归处理
          if (child.isModel) {
            return child
          }
          return processNode(child)
        })
      }

      return processedNode
    }

    const result = treeData.map(node => processNode(node))
    const endTime = performance.now()
    console.log('[addModelsToCategoryTree] ⏱️ 合并模型到分类树耗时:', {
      treeNodeCount: treeData.length,
      modelCount: models.length,
      duration: `${(endTime - startTime).toFixed(2)} ms`
    })
    return result
  }

  // 缓存过滤后的树，确保引用稳定（避免 el-tree 重新渲染丢失展开状态）
  let cachedFilteredTree: CategoryTreeNode[] | null = null
  let cachedTopLevelCategoryId: number | string | null | undefined = null
  let cachedSearchKeyword: string = ''
  let cachedTreeRef: CategoryTreeNode[] | null = null

  const filteredCategoryTree = computed(() => {
    const currentTree = categoryTree.value || []
    const activeView = patternStrategy.activeView.value
    const topLevelCategoryId = activeView?.topLevelCategoryId
    const keyword = categorySearchKeyword.value?.trim() || ''

    // 调试信息：检查分类树和视图配置
    if (currentTree.length > 0) {
      console.log('[filteredCategoryTree] 分类树过滤前:', {
        topLevelCategoryId,
        activeViewId: activeView?.id,
        activeViewName: activeView?.name,
        activeViewLeftTreeBusinessType: activeView?.leftTreeBusinessType,
        currentTreeRootNodes: currentTree.map(node => ({
          id: node.id,
          name: node.name,
          businessTypeCode: (node as any).businessTypeCode,
          childrenCount: node.children?.length || 0
        })),
        viewBusinessTypeCode: viewBusinessTypeCode.value
      })
    }

    // 检查缓存是否有效
    if (cachedFilteredTree &&
        cachedTopLevelCategoryId === topLevelCategoryId &&
        cachedSearchKeyword === keyword &&
        cachedTreeRef === currentTree) {
      return cachedFilteredTree
    }

    /**
     * 根据视图的 topLevelCategoryId 配置过滤分类树
     * 
     * 语义说明：
     * - topLevelCategoryId 有值：该视图配置了独立的分类体系，显示该根分类的子节点
     * - topLevelCategoryId 为 null/undefined 但 leftTreeBusinessType 有值（跨业务视图）：
     *   显示整个分类树（因为跨业务视图通常需要显示完整的其他业务类型的分类树）
     * - topLevelCategoryId 为 null/undefined 且 leftTreeBusinessType 也为空：
     *   不显示分类树（返回空数组）
     * 
     * 这样设计的原因：
     * 1. 数据隔离：不同视图可以使用不同的分类体系，避免显示错误的分类数据
     * 2. 业务逻辑清晰：只有配置了分类体系的视图才显示分类树
     * 3. 跨业务视图支持：区域视图等跨业务视图需要显示完整的其他业务类型的分类树
     * 4. 避免混淆：防止在未配置分类体系时显示其他页面的分类数据
     */
    let treeToFilter: CategoryTreeNode[] = []
    
    if (topLevelCategoryId != null) {
      // 视图配置了分类体系：查找根分类节点，显示其子节点
      const rootCategoryNode = currentTree.find(node => String(node.id) === String(topLevelCategoryId))
      treeToFilter = rootCategoryNode?.children || []

      // 调试信息：检查分类体系根节点处理后的数据
      console.log('[filteredCategoryTree] 视图配置了分类体系（topLevelCategoryId 有值）:', {
        topLevelCategoryId,
        rootCategoryNodeFound: !!rootCategoryNode,
        rootCategoryNodeName: rootCategoryNode?.name,
        rootCategoryNodeBusinessTypeCode: (rootCategoryNode as any)?.businessTypeCode,
        rootCategoryNodeChildrenCount: rootCategoryNode?.children?.length || 0,
        filteredTreeCount: treeToFilter.length,
        firstChildNode: treeToFilter[0] ? {
          id: treeToFilter[0].id,
          name: treeToFilter[0].name,
          hasChildren: !!treeToFilter[0].children,
          childrenCount: treeToFilter[0].children?.length || 0,
          childrenType: Array.isArray(treeToFilter[0].children) ? 'array' : typeof treeToFilter[0].children
        } : null
      })
    } else if (activeView?.leftTreeBusinessType) {
      // 跨业务视图（如区域视图）：没有配置 topLevelCategoryId，但配置了 leftTreeBusinessType
      // 显示整个分类树（因为跨业务视图需要显示完整的其他业务类型的分类树）
      treeToFilter = currentTree
      console.log('[filteredCategoryTree] 跨业务视图（leftTreeBusinessType 有值），显示整个分类树:', {
        activeViewId: activeView?.id,
        activeViewName: activeView?.name,
        activeViewLeftTreeBusinessType: activeView?.leftTreeBusinessType,
        currentTreeRootNodesCount: currentTree.length,
        reason: '跨业务视图（如区域视图）需要显示完整的其他业务类型的分类树'
      })
    } else {
      // 视图未配置分类体系且不是跨业务视图：不显示分类树，返回空数组
      console.log('[filteredCategoryTree] 视图未配置分类体系（topLevelCategoryId 为 null/undefined），不显示分类树:', {
        activeViewId: activeView?.id,
        activeViewName: activeView?.name,
        activeViewLeftTreeBusinessType: activeView?.leftTreeBusinessType,
        currentTreeRootNodesCount: currentTree.length,
        reason: '视图未配置 topLevelCategoryId 且不是跨业务视图，表示该视图没有独立的分类体系，应该不显示分类树'
      })
      treeToFilter = []
    }

    // 如果没有搜索关键词，直接返回
    if (!keyword) {
      cachedFilteredTree = treeToFilter
      cachedTopLevelCategoryId = topLevelCategoryId
      cachedSearchKeyword = keyword
      cachedTreeRef = currentTree
      return treeToFilter
    }

    // 搜索过滤
    const filterTree = (nodes: CategoryTreeNode[]): CategoryTreeNode[] => {
      const result: CategoryTreeNode[] = []

      for (const node of nodes) {
        if (node.isDivider) {
          result.push(node)
          continue
        }

        // 检查当前节点是否匹配
        const nodeMatches = (node.name?.toLowerCase().includes(keyword) ||
                           node.description?.toLowerCase().includes(keyword)) || false

        // 递归过滤子节点
        let filteredChildren: CategoryTreeNode[] = []
        if (node.children && node.children.length > 0) {
          filteredChildren = filterTree(node.children)
        }

        // 如果节点匹配，或者有匹配的子节点，则保留该节点
        if (nodeMatches || filteredChildren.length > 0) {
          const newNode = { ...node }

          // 如果有过滤后的子节点，设置 children；否则清空 children
          if (filteredChildren.length > 0) {
            newNode.children = filteredChildren
          } else {
            newNode.children = []
          }

          result.push(newNode)
        }
      }

      return result
    }

    const result = filterTree(treeToFilter)

    // 调试信息：检查过滤后的树结构
    console.log('[filteredCategoryTree] 过滤结果:', {
      originalCount: treeToFilter.length,
      filteredCount: result.length,
      hasTopLevelCategoryId: !!topLevelCategoryId,
      keyword,
      firstFewNodes: result.slice(0, 3).map(node => ({
        id: node.id,
        name: node.name,
        hasChildren: !!node.children,
        childrenCount: node.children?.length || 0,
        isLeaf: isLeafNode(node)
      }))
    })

    // 更新缓存
    cachedFilteredTree = result
    cachedTopLevelCategoryId = topLevelCategoryId
    cachedSearchKeyword = keyword
    cachedTreeRef = currentTree

    return result
  })

  /**
   * 加载左侧树模型列表
   * 
   * 设计原则：
   * 1. 缓存优先：如果有缓存，立即返回，不等待
   * 2. 取消机制：如果业务类型已变化，取消之前的请求
   * 3. 锁机制：只在真正需要 API 请求时使用锁
   * 
   * @param forceRefresh 是否强制刷新（忽略缓存）
   */
  const loadLeftTreeModelList = async (forceRefresh: boolean = false) => {
    const businessTypeCode = viewBusinessTypeCode.value || ''
    if (!businessTypeCode) {
      leftTreeModelList.value = []
      return
    }
    
    // ========== 步骤 1: 缓存优先策略 ==========
    // 如果有缓存，立即返回，不等待任何锁
    if (!forceRefresh && modelListCache.has(businessTypeCode)) {
      const cachedData = modelListCache.get(businessTypeCode)!
      leftTreeModelList.value = cachedData
      console.log('[loadLeftTreeModelList] 📦 使用缓存数据（立即返回）:', {
        businessTypeCode,
        modelCount: cachedData.length
      })
      return
    }
    
    // ========== 步骤 2: 检查是否有正在进行的请求 ==========
    const lockKey = `model_${businessTypeCode}`
    
    // 如果业务类型已变化，取消之前的请求
    if (currentActiveBusinessType && currentActiveBusinessType !== businessTypeCode) {
      // 取消之前的请求（如果有）
      if (modelListLoadingPromises.has(`model_${currentActiveBusinessType}`)) {
        console.log('[loadLeftTreeModelList] 🚫 业务类型已变化，取消之前的请求:', {
          previousBusinessType: currentActiveBusinessType,
          newBusinessType: businessTypeCode
        })
        // 清除之前的锁（不等待，直接清除）
        modelListLoadingPromises.delete(`model_${currentActiveBusinessType}`)
      }
    }
    
    // 更新当前激活的业务类型
    currentActiveBusinessType = businessTypeCode
    
    // 如果已有正在进行的请求（相同业务类型），等待它完成
    if (modelListLoadingPromises.has(lockKey)) {
      console.log('[loadLeftTreeModelList] ⏳ 等待已有请求完成:', {
        lockKey,
        businessTypeCode
      })
      
      try {
        // 添加超时机制（最多等待 3 秒）
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => {
            reject(new Error(`等待超时: ${lockKey}`))
          }, 3000)
        })
        
        // 添加业务类型检查：在等待期间定期检查业务类型是否已变化
        let checkInterval: NodeJS.Timeout | null = null
        const businessTypeCheckPromise = new Promise((_, reject) => {
          checkInterval = setInterval(() => {
            if (currentActiveBusinessType !== businessTypeCode) {
              if (checkInterval) clearInterval(checkInterval)
              reject(new Error(`业务类型已变化: ${businessTypeCode} -> ${currentActiveBusinessType}`))
            }
          }, 50) // 每 50ms 检查一次
        })
        
        try {
          await Promise.race([
            modelListLoadingPromises.get(lockKey)!,
            timeoutPromise,
            businessTypeCheckPromise
          ])
        } finally {
          // 清除定时器
          if (checkInterval) {
            clearInterval(checkInterval)
            checkInterval = null
          }
        }
        
        // 等待完成后，再次检查业务类型是否已变化
        if (currentActiveBusinessType !== businessTypeCode) {
          console.log('[loadLeftTreeModelList] 🚫 等待完成后业务类型已变化，取消:', {
            requestedBusinessType: businessTypeCode,
            rightContentBusinessType: currentActiveBusinessType
          })
          return
        }
        
        // 使用缓存数据
        if (modelListCache.has(businessTypeCode)) {
          leftTreeModelList.value = modelListCache.get(businessTypeCode)!
          console.log('[loadLeftTreeModelList] ✅ 等待完成，使用缓存数据')
          return
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error)
        // 如果是业务类型变化，直接返回
        if (errorMessage.includes('业务类型已变化')) {
          console.log('[loadLeftTreeModelList] 🚫 等待期间业务类型已变化，取消等待')
          return
        }
        // 超时或出错，清除锁并继续执行
        console.warn('[loadLeftTreeModelList] ⚠️ 等待超时或出错，清除锁:', {
          lockKey,
          error: errorMessage
        })
        modelListLoadingPromises.delete(lockKey)
        // 继续执行下面的加载逻辑
      }
    }
    
    // ========== 步骤 3: 发起新的 API 请求 ==========
    console.log('[loadLeftTreeModelList] 🔒 开始加载（需要 API 请求）:', {
      lockKey,
      businessTypeCode
    })
    
    const loadPromise = (async () => {
      try {
        // 再次检查业务类型是否已变化（可能在等待期间变化了）
        if (currentActiveBusinessType !== businessTypeCode) {
          console.log('[loadLeftTreeModelList] 🚫 业务类型已变化，取消本次请求:', {
            requestedBusinessType: businessTypeCode,
            rightContentBusinessType: currentActiveBusinessType
          })
          return
        }
        
        const params = { businessTypeCode }
        const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        console.log('[loadLeftTreeModelList] 🔵 实际调用 API: getBusinessModelList', {
          requestId,
          lockKey,
          params,
          timestamp: new Date().toISOString()
        })
        
        const res = await BusinessModelApi.getBusinessModelList(params)
        const list = (Array.isArray(res) && res) || (res as any)?.list || (res as any)?.records || (res as any)?.data || []
        
        // 再次检查业务类型是否已变化（可能在 API 请求期间变化了）
        if (currentActiveBusinessType !== businessTypeCode) {
          console.log('[loadLeftTreeModelList] 🚫 API 响应时业务类型已变化，丢弃结果:', {
            requestedBusinessType: businessTypeCode,
            rightContentBusinessType: currentActiveBusinessType
          })
          return
        }
        
        console.log('[loadLeftTreeModelList] 🔵 API 响应: getBusinessModelList', {
          requestId,
          lockKey,
          resultCount: list.length,
          timestamp: new Date().toISOString()
        })
        
        // 缓存结果
        modelListCache.set(businessTypeCode, list)
        leftTreeModelList.value = list
        console.log('[loadLeftTreeModelList] ✅ 加载完成:', {
          lockKey,
          modelCount: list.length
        })
      } catch (error) {
        // 再次检查业务类型是否已变化
        if (currentActiveBusinessType !== businessTypeCode) {
          console.log('[loadLeftTreeModelList] 🚫 请求失败但业务类型已变化，忽略错误')
          return
        }
        console.error('[loadLeftTreeModelList] ❌ 获取模型列表失败', error)
        leftTreeModelList.value = []
      } finally {
        // 清除锁
        modelListLoadingPromises.delete(lockKey)
        console.log('[loadLeftTreeModelList] 🔓 释放锁:', lockKey)
      }
    })()
    
    // 立即设置锁，防止在 await 之前有新的调用进来
    modelListLoadingPromises.set(lockKey, loadPromise)
    console.log('[loadLeftTreeModelList] 🔐 锁已设置:', lockKey)
    await loadPromise
  }

  /**
   * 加载分类树
   * 
   * 设计原则：
   * 1. 缓存优先：如果有缓存，立即返回，不等待
   * 2. 取消机制：如果业务类型已变化，取消之前的请求
   * 3. 锁机制：只在真正需要 API 请求时使用锁
   * 
   * 模型合并逻辑：
   * - 如果 leftTreeModelList 已有数据且需要合并，则自动合并
   * - 调用方负责在需要时先调用 loadLeftTreeModelList
   * 
   * @param forceRefresh 是否强制刷新（忽略缓存）
   */
  const loadCategoryTree = async (forceRefresh: boolean = false) => {
    if (!viewBusinessTypeCode.value) {
      categoryTree.value = []
      return
    }

    const businessTypeCode = viewBusinessTypeCode.value || ''
    const isCurrentBusiness = businessTypeCode === String(rightContentBusinessType.value)
    const shouldMergeModel = isCurrentBusiness && patternStrategy.shouldMergeModelToTree.value
    const lockKey = `tree_${businessTypeCode}`
    
    // ========== 步骤 1: 缓存优先策略 ==========
    // 如果有缓存，立即返回，不等待任何锁
    if (!forceRefresh && categoryTreeCache.has(businessTypeCode)) {
      let finalTree = categoryTreeCache.get(businessTypeCode)!
      
      // 验证缓存数据的业务类型是否正确
      if (finalTree.length > 0) {
        const firstNode = finalTree[0]
        const cachedBusinessType = (firstNode as any).businessTypeCode
        if (cachedBusinessType && cachedBusinessType !== businessTypeCode) {
          console.error('[loadCategoryTree] ⚠️ 缓存数据业务类型不匹配，清除缓存:', {
            requestedBusinessType: businessTypeCode,
            cachedBusinessType,
            cachedNodeName: firstNode.name,
            cachedNodeId: firstNode.id
          })
          categoryTreeCache.delete(businessTypeCode)
          // 继续执行下面的逻辑，重新加载
        } else {
          // 如果需要合并模型，检查合并后的缓存
          if (shouldMergeModel && leftTreeModelList.value.length > 0) {
            const modelListHash = getModelListHash(leftTreeModelList.value)
            const mergedCacheKey = `${businessTypeCode}_merged_${modelListHash}`
            if (mergedCategoryTreeCache.has(mergedCacheKey)) {
              finalTree = mergedCategoryTreeCache.get(mergedCacheKey)!
            } else {
              // 需要合并但未缓存，继续执行下面的逻辑
              console.log('[loadCategoryTree] 🔄 需要合并模型但未缓存，继续执行合并逻辑')
            }
          }
          
          // 更新数据引用以触发响应式
          if (categoryTree.value !== finalTree) {
            categoryTree.value = finalTree
          }
          console.log('[loadCategoryTree] 📦 使用缓存数据（立即返回）:', {
            businessTypeCode,
            nodeCount: finalTree.length,
            firstRootNode: finalTree[0] ? {
              id: finalTree[0].id,
              name: finalTree[0].name,
              businessTypeCode: (finalTree[0] as any).businessTypeCode
            } : null,
            isMerged: shouldMergeModel && mergedCategoryTreeCache.has(`${businessTypeCode}_merged_${getModelListHash(leftTreeModelList.value)}`)
          })
          return
        }
      }
    }
    
    // ========== 步骤 2: 检查是否有正在进行的请求 ==========
    // 如果业务类型已变化，取消之前的请求
    if (currentActiveBusinessType && currentActiveBusinessType !== businessTypeCode) {
      // 取消之前的请求（如果有）
      if (loadingPromises.has(`tree_${currentActiveBusinessType}`)) {
        console.log('[loadCategoryTree] 🚫 业务类型已变化，取消之前的请求:', {
          previousBusinessType: currentActiveBusinessType,
          newBusinessType: businessTypeCode
        })
        // 清除之前的锁（不等待，直接清除）
        loadingPromises.delete(`tree_${currentActiveBusinessType}`)
      }
    }
    
    // 更新当前激活的业务类型
    currentActiveBusinessType = businessTypeCode
    
    // 如果已有正在进行的请求（相同业务类型），等待它完成
    if (!forceRefresh && loadingPromises.has(lockKey)) {
      console.log('[loadCategoryTree] ⏳ 等待已有请求完成:', {
        lockKey,
        businessTypeCode
      })
      
      try {
        // 添加超时机制（最多等待 3 秒）
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => {
            reject(new Error(`等待超时: ${lockKey}`))
          }, 3000)
        })
        
        // 添加业务类型检查：在等待期间定期检查业务类型是否已变化
        let checkInterval: NodeJS.Timeout | null = null
        const businessTypeCheckPromise = new Promise((_, reject) => {
          checkInterval = setInterval(() => {
            if (currentActiveBusinessType !== businessTypeCode) {
              if (checkInterval) clearInterval(checkInterval)
              reject(new Error(`业务类型已变化: ${businessTypeCode} -> ${currentActiveBusinessType}`))
            }
          }, 50) // 每 50ms 检查一次
        })
        
        try {
          await Promise.race([
            loadingPromises.get(lockKey)!,
            timeoutPromise,
            businessTypeCheckPromise
          ])
        } finally {
          // 清除定时器
          if (checkInterval) {
            clearInterval(checkInterval)
            checkInterval = null
          }
        }
        
        // 等待完成后，再次检查业务类型是否已变化
        if (currentActiveBusinessType !== businessTypeCode) {
          console.log('[loadCategoryTree] 🚫 等待完成后业务类型已变化，取消:', {
            requestedBusinessType: businessTypeCode,
            rightContentBusinessType: currentActiveBusinessType
          })
          return
        }
        
        // 使用缓存数据
        if (categoryTreeCache.has(businessTypeCode)) {
          let finalTree = categoryTreeCache.get(businessTypeCode)!
          
          // 如果需要合并模型，检查合并后的缓存
          if (shouldMergeModel && leftTreeModelList.value.length > 0) {
            const modelListHash = getModelListHash(leftTreeModelList.value)
            const mergedCacheKey = `${businessTypeCode}_merged_${modelListHash}`
            if (mergedCategoryTreeCache.has(mergedCacheKey)) {
              finalTree = mergedCategoryTreeCache.get(mergedCacheKey)!
            }
          }
          
          if (categoryTree.value !== finalTree) {
            categoryTree.value = finalTree
          }
          console.log('[loadCategoryTree] ✅ 等待完成，使用缓存数据')
          return
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error)
        // 如果是业务类型变化，直接返回
        if (errorMessage.includes('业务类型已变化')) {
          console.log('[loadCategoryTree] 🚫 等待期间业务类型已变化，取消等待')
          return
        }
        // 超时或出错，清除锁并继续执行
        console.warn('[loadCategoryTree] ⚠️ 等待超时或出错，清除锁:', {
          lockKey,
          error: errorMessage
        })
        loadingPromises.delete(lockKey)
        // 继续执行下面的加载逻辑
      }
    }
    
    // ========== 步骤 3: 发起新的 API 请求 ==========
    console.log('[loadCategoryTree] 🔒 开始加载（需要 API 请求）:', {
      lockKey,
      businessTypeCode
    })
    
    const loadPromise = (async () => {
      try {
        // 再次检查业务类型是否已变化（可能在等待期间变化了）
        if (currentActiveBusinessType !== businessTypeCode) {
          console.log('[loadCategoryTree] 🚫 业务类型已变化，取消本次请求:', {
            requestedBusinessType: businessTypeCode,
            rightContentBusinessType: currentActiveBusinessType
          })
          return
        }
        
        let normalizedTree: CategoryTreeNode[]
        const loadStartTime = performance.now()
        let apiStartTime: number = 0
        let apiEndTime: number = 0
        
        // 再次检查缓存（可能在等待期间其他请求已经完成）
        if (!forceRefresh && categoryTreeCache.has(businessTypeCode)) {
          console.log('[loadCategoryTree] 📦 使用缓存数据（跳过 API 请求）:', businessTypeCode)
          normalizedTree = categoryTreeCache.get(businessTypeCode)!
        } else {
          const params = { businessTypeCode }
          console.log('[loadCategoryTree] 📡 发起 API 请求:', { businessTypeCode, params })
          const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
          const paramsString = JSON.stringify(params)
          console.log('[loadCategoryTree] 🔵 实际调用 API: getCategoryTree', {
            requestId,
            lockKey,
            params: paramsString,
            businessTypeCode,
            timestamp: new Date().toISOString(),
            apiUrl: '/system/category/tree',  // 明确显示应该调用的接口
            callStack: new Error().stack?.split('\n').slice(0, 8).join('\n')
          })
          // 确保使用正确的分类树接口，而不是实体树接口
          // eslint-disable-next-line prefer-const
          apiStartTime = performance.now()
          console.log('[loadCategoryTree] 🎯 调用分类树接口 CategoryApi.getCategoryTree，应该请求: /system/category/tree')
          const res = await CategoryApi.getCategoryTree(params)
          console.log('[loadCategoryTree] ✅ 分类树接口调用完成，响应:', res)
          
          // 详细记录原始响应，便于排查问题
          console.log('[loadCategoryTree] 📋 原始 API 响应详情:', {
            responseType: Array.isArray(res) ? 'array' : typeof res,
            isArray: Array.isArray(res),
            hasData: !!(res as any)?.data,
            hasList: !!(res as any)?.list,
            hasRecords: !!(res as any)?.records,
            responseKeys: res && typeof res === 'object' ? Object.keys(res) : [],
            firstItem: Array.isArray(res) && res.length > 0 ? {
              id: res[0].id,
              name: res[0].name,
              businessTypeCode: res[0].businessTypeCode
            } : (res as any)?.data?.[0] ? {
              id: (res as any).data[0].id,
              name: (res as any).data[0].name,
              businessTypeCode: (res as any).data[0].businessTypeCode
            } : null,
            fullResponse: JSON.parse(JSON.stringify(res)) // 完整响应，便于调试
          })
          // eslint-disable-next-line prefer-const
          apiEndTime = performance.now()
          
          // 再次检查业务类型是否已变化（可能在 API 请求期间变化了）
          if (currentActiveBusinessType !== businessTypeCode) {
            console.log('[loadCategoryTree] 🚫 API 响应时业务类型已变化，丢弃结果:', {
              requestedBusinessType: businessTypeCode,
              rightContentBusinessType: currentActiveBusinessType
            })
            return
          }
          
          const responseSize = JSON.stringify(res).length
          const treeData = (Array.isArray(res) && res) || (res as any)?.list || (res as any)?.records || (res as any)?.data || []
          
          // 详细记录分类树根节点信息，便于排查数据问题
          const rootNodeInfo = treeData.length > 0 ? {
            id: treeData[0].id,
            name: treeData[0].name,
            businessTypeCode: treeData[0].businessTypeCode,
            code: treeData[0].code,
            parentId: treeData[0].parentId,
            childrenCount: treeData[0].children?.length || 0
          } : null
          
          console.log('[loadCategoryTree] 🔵 API 响应: getCategoryTree', {
            requestId,
            lockKey,
            requestedBusinessTypeCode: businessTypeCode,
            resultCount: treeData.length,
            responseSize: `${(responseSize / 1024).toFixed(1)} kB`,
            apiDuration: `${(apiEndTime - apiStartTime).toFixed(2)} ms`,
            timestamp: new Date().toISOString(),
            rootNode: rootNodeInfo,
            warning: rootNodeInfo && rootNodeInfo.businessTypeCode === businessTypeCode && rootNodeInfo.name === '维修管理' && businessTypeCode === 'task'
              ? '⚠️ 数据配置错误：task 业务类型的分类名称是"维修管理"，应该改为"任务管理"'
              : undefined
          })
          
          // 规范化树数据，确保 children 字段正确
          normalizedTree = normalizeTreeData(treeData, true)
          
          // 验证 API 返回的数据业务类型是否正确
          if (normalizedTree.length > 0) {
            const firstNode = normalizedTree[0]
            const returnedBusinessType = (firstNode as any).businessTypeCode
            if (returnedBusinessType && returnedBusinessType !== businessTypeCode) {
              console.error('[loadCategoryTree] ⚠️ API 返回的数据业务类型不匹配:', {
                requestedBusinessType: businessTypeCode,
                returnedBusinessType,
                returnedNodeName: firstNode.name,
                returnedNodeId: firstNode.id,
                warning: 'API 返回的分类树业务类型与请求不一致，可能存在数据问题或缓存污染'
              })
              // 不缓存错误的数据，避免污染缓存
              throw new Error(`API 返回的分类树业务类型不匹配: 请求 ${businessTypeCode}，返回 ${returnedBusinessType}`)
            }
          }
          
          // 缓存原始分类树数据（避免重复规范化）
          categoryTreeCache.set(businessTypeCode, normalizedTree)
          
          console.log('[loadCategoryTree] 💾 已缓存分类树数据:', {
            businessTypeCode,
            nodeCount: normalizedTree.length,
            firstRootNode: normalizedTree[0] ? {
              id: normalizedTree[0].id,
              name: normalizedTree[0].name,
              businessTypeCode: (normalizedTree[0] as any).businessTypeCode
            } : null
          })
        }

        // 再次检查业务类型是否已变化（可能在处理期间变化了）
        if (currentActiveBusinessType !== businessTypeCode) {
          console.log('[loadCategoryTree] 🚫 处理数据时业务类型已变化，丢弃结果')
          return
        }
        
        originalCategoryTree.value = normalizedTree

        // 如果需要合并模型，等待模型列表加载完成（如果正在加载）
        const mergeStartTime = performance.now()
        if (shouldMergeModel) {
          // 优化：如果模型列表正在加载，等待它完成（最多等待2秒）
          const modelLockKey = `model_${businessTypeCode}`
          if (modelListLoadingPromises.has(modelLockKey)) {
            console.log('[loadCategoryTree] ⏳ 等待模型列表加载完成（用于合并）:', {
              businessTypeCode,
              modelLockKey
            })
            try {
              const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error('等待模型列表超时')), 2000)
              })
              await Promise.race([
                modelListLoadingPromises.get(modelLockKey)!,
                timeoutPromise
              ])
              console.log('[loadCategoryTree] ✅ 模型列表加载完成，继续合并')
            } catch (error) {
              console.warn('[loadCategoryTree] ⚠️ 等待模型列表超时或失败，跳过合并:', error)
            }
          }
          
          // 如果模型列表已有数据，则进行合并
          if (leftTreeModelList.value.length > 0) {
          // 检查合并后的树缓存（避免重复合并）
          const modelListHash = getModelListHash(leftTreeModelList.value)
          const mergedCacheKey = `${businessTypeCode}_merged_${modelListHash}`
          
          if (!forceRefresh && mergedCategoryTreeCache.has(mergedCacheKey)) {
            console.log('[loadCategoryTree] 📦 使用合并后的缓存数据（跳过合并操作）:', {
              businessTypeCode,
              modelListHash,
              cacheKey: mergedCacheKey
            })
            normalizedTree = mergedCategoryTreeCache.get(mergedCacheKey)!
          } else {
            console.log('[loadCategoryTree] 🔄 开始合并模型到分类树:', {
              categoryNodeCount: normalizedTree.length,
              modelCount: leftTreeModelList.value.length,
              modelListHash
            })
            // 注意：这里会创建新的树结构
            normalizedTree = addModelsToCategoryTree(normalizedTree, leftTreeModelList.value, [], false)
            // 缓存合并后的树（避免重复合并）
            mergedCategoryTreeCache.set(mergedCacheKey, normalizedTree)
            const mergeEndTime = performance.now()
            console.log('[loadCategoryTree] ✅ 合并模型完成，总耗时:', {
              duration: `${(mergeEndTime - mergeStartTime).toFixed(2)} ms`
            })
          }
        } else {
          const mergeEndTime = performance.now()
            console.log('[loadCategoryTree] ⏭️ 跳过模型合并（模型列表为空）:', {
            shouldMergeModel,
            modelListLength: leftTreeModelList.value.length,
              duration: `${(mergeEndTime - mergeStartTime).toFixed(2)} ms`
            })
          }
        } else {
          const mergeEndTime = performance.now()
          console.log('[loadCategoryTree] ⏭️ 跳过模型合并（不需要合并）:', {
            shouldMergeModel,
            duration: `${(mergeEndTime - mergeStartTime).toFixed(2)} ms`
          })
        }

        // 最后一次检查业务类型是否已变化
        if (currentActiveBusinessType !== businessTypeCode) {
          console.log('[loadCategoryTree] 🚫 更新数据前业务类型已变化，丢弃结果')
          return
        }

        // 性能优化：只有在数据引用真的变化时才更新，避免不必要的响应式触发
        if (categoryTree.value !== normalizedTree) {
          categoryTree.value = normalizedTree
        } else {
          console.log('[loadCategoryTree] 🔄 数据引用未变化，跳过更新（避免不必要的响应式触发）')
        }
        
        const loadEndTime = performance.now()
        const totalDuration = loadEndTime - loadStartTime
        
        // 计算数据处理耗时（不包括 API 请求）
        const apiDuration = apiEndTime > 0 ? (apiEndTime - apiStartTime) : 0
        const dataProcessingDuration = totalDuration - apiDuration
        
        console.log('[loadCategoryTree] ⏱️ 总耗时（包括所有处理）:', {
          totalDuration: `${totalDuration.toFixed(2)} ms`,
          dataProcessingDuration: `${dataProcessingDuration.toFixed(2)} ms`,
          apiDuration: apiDuration > 0 ? `${apiDuration.toFixed(2)} ms` : 'N/A (使用缓存)'
        })
        console.log('[loadCategoryTree] ✅ 加载完成:', {
          lockKey,
          nodeCount: normalizedTree.length,
          finalNodeCount: normalizedTree.length
        })
        
        // 性能优化：只警告数据处理部分的耗时（不包括 API 请求）
        // API 请求耗时是网络相关的，不应该作为性能问题
        if (dataProcessingDuration > 50) {
          console.warn('[loadCategoryTree] ⚠️ 数据处理耗时较长，建议检查:', {
            dataProcessingDuration: `${dataProcessingDuration.toFixed(2)} ms`,
            totalDuration: `${totalDuration.toFixed(2)} ms`,
            apiDuration: apiDuration > 0 ? `${apiDuration.toFixed(2)} ms` : 'N/A (使用缓存)',
            usedCache: !forceRefresh && categoryTreeCache.has(businessTypeCode),
            mergedCache: shouldMergeModel && mergedCategoryTreeCache.has(`${businessTypeCode}_merged_${getModelListHash(leftTreeModelList.value)}`)
          })
        }
      } catch (error) {
        // 再次检查业务类型是否已变化
        if (currentActiveBusinessType !== businessTypeCode) {
          console.log('[loadCategoryTree] 🚫 请求失败但业务类型已变化，忽略错误')
          return
        }
        console.error('[loadCategoryTree] ❌ 获取分类树失败', error)
        ElMessage.error('加载分类树失败')
        categoryTree.value = []
      } finally {
        // 清除锁
        loadingPromises.delete(lockKey)
        console.log('[loadCategoryTree] 🔓 释放锁:', lockKey)
      }
    })()
    
    // 立即设置锁，防止在 await 之前有新的调用进来
    loadingPromises.set(lockKey, loadPromise)
    console.log('[loadCategoryTree] 🔐 锁已设置:', lockKey)
    await loadPromise
  }

  /**
   * 获取分类路径
   */
  const getCategoryPath = (categoryId: any): string => {
    if (!categoryId) {
      return ''
    }

    if (!Array.isArray(originalCategoryTree.value) || !originalCategoryTree.value.length) {
      return ''
    }

    try {
      return treeToString(originalCategoryTree.value, categoryId) || ''
    } catch (error) {
      console.error('获取分类路径失败', error)
      return ''
    }
  }

  /**
   * 判断是否为叶子节点
   */
  const isLeafNode = (data: CategoryTreeNode): boolean => {
    if (data.isDivider) {
      return true
    }
    if (data.modelId && !data.isModel && !data.id?.toString().startsWith('model_')) {
      return true
    }
    if (data.isModel) {
      if (data.children && data.children.length > 0) {
        return false
      }
      return true
    }
    // 处理后端数据中 children 可能为 null 的情况
    const isLeaf = data.children === null || data.children === undefined || data.children.length === 0

    // 调试信息
    if (data.name && !isLeaf) {
      console.log('[isLeafNode] 非叶子节点:', {
        name: data.name,
        id: data.id,
        children: data.children,
        childrenLength: data.children?.length,
        isLeaf
      })
    }

    return isLeaf
  }

  /**
   * 切换搜索框展开状态
   */
  const toggleCategorySearch = () => {
    categorySearchExpanded.value = !categorySearchExpanded.value
    if (!categorySearchExpanded.value) {
      categorySearchKeyword.value = ''
    }
  }

  /**
   * 处理搜索框失焦
   */
  const handleCategorySearchBlur = () => {
    if (!categorySearchKeyword.value) {
      categorySearchExpanded.value = false
    }
  }

  /**
   * 处理分类节点点击
   * 
   * 支持两种视图模式：
   * 1. 当前业务视图（isCurrentBusiness = true）：点击分类/模型节点筛选实体
   * 2. 区域视图（isCurrentBusiness = false）：点击分类节点筛选关联实体
   */
  const handleCategoryNodeClick = (data: CategoryTreeNode, node?: any) => {
    if (data.isDivider) {
      return
    }

    const isCurrentBusiness = viewBusinessTypeCode.value === String(rightContentBusinessType.value)
    const isEntityNode = !isCurrentBusiness && data.modelId && !data.isModel && !data.id?.toString().startsWith('model_')

    // 如果是实体节点（其他业务视图中的实体）
    if (isEntityNode) {
      selectedCategoryId.value = null
      selectedCategoryName.value = ''
      onNodeClick?.(data)
      return
    }

    // 如果是模型节点
    if (data.isModel && data.originalModelId) {
      // 模型节点需要通过树结构获取父分类ID
      // el-tree 的 node 对象包含 parent 属性，指向父节点
      let parentCategoryId: number | string | null = null
      
      if (node?.parent && node.parent.data && !node.parent.data.isModel) {
        // 父节点是分类节点
        parentCategoryId = node.parent.data.id
      } else if (data.categoryId) {
        // 如果模型节点有 categoryId（在添加到树时设置的关联关系），使用它
        parentCategoryId = data.categoryId
      } else if (data.parentId) {
        // 如果模型节点有 parentId，使用它
        parentCategoryId = data.parentId
      }
      
      // 将父分类ID附加到 data 对象上，传递给 onNodeClick
      const dataWithCategoryId = {
        ...data,
        parentCategoryId // 添加父分类ID，供 onNodeClick 使用
      }
      
      selectedCategoryId.value = null
      selectedCategoryName.value = ''
      onNodeClick?.(dataWithCategoryId)
      return
    }

    // 如果是分类节点（支持当前业务和区域视图）
    if (!data.isModel && !isEntityNode) {
      selectedCategoryId.value = data.id
      selectedCategoryName.value = data.name
      selectedCategoryDetail.value = data
      onNodeClick?.(data)
    }
  }

  /**
   * 处理新增分类
   */
  const handleAddCategory = () => {
    if (categoryDrawerRef.value) {
      // 业务类型选择规则：
      // - 多视图：默认使用左侧树对应业务类型 activeBusinessTypeCode
      // - 特殊：当处于“当前业务分类”tab（左侧树=当前业务）时，新增分类要用后端配置的 configBusinessType
      //   这里对应 patternStrategy.dmBusinessType（来自数据管理配置 businessType）
      const isCurrentBusinessTree =
        activeBusinessTypeCode.value === String(rightContentBusinessType.value || '')
      const businessTypeCode = isCurrentBusinessTree
        ? (patternStrategy.dmBusinessType.value || rightContentBusinessType.value)
        : (activeBusinessTypeCode.value || rightContentBusinessType.value)
      if (!businessTypeCode) {
        console.warn('[handleAddCategory] businessTypeCode 为空，无法新增分类')
        return
      }

      // 默认父级分类规则：
      // - 如果当前视图配置了 topLevelCategoryId，则新建分类默认挂在该视图的根分类下
      // - 否则默认顶级（parentId = null），保持与系统原有行为一致
      const activeView = patternStrategy.activeView.value
      let defaultParentId: number | null = null
      if (activeView && activeView.topLevelCategoryId != null) {
        try {
          defaultParentId = Number(activeView.topLevelCategoryId)
        } catch {
          defaultParentId = null
        }
      }

      const action = patternStrategy.getAddChildAction()
      if (action === 'entity-category') {
        // 实体分类模式下，仍然以 defaultParentId 作为父级（若为 null 则为顶级）
        categoryDrawerRef.value.open('create', undefined, businessTypeCode, defaultParentId, 0)
      } else {
        categoryDrawerRef.value.open('create', undefined, businessTypeCode, defaultParentId)
      }
    }
  }

  /**
   * 处理新增子分类
   */
  const handleAddChildCategory = (row: CategoryTreeNode) => {
    let maxSort = 0
    if (row.children && row.children.length > 0) {
      const sortValues = row.children.map((child: CategoryTreeNode) => child.sort || 0)
      if (sortValues.length > 0) {
        maxSort = Math.max(...sortValues)
      }
    }
    const nextSort = maxSort + 1

    if (categoryDrawerRef.value) {
      // 优先使用分类节点本身的 businessTypeCode；否则按新增分类规则选择业务类型
      const isCurrentBusinessTree =
        activeBusinessTypeCode.value === String(rightContentBusinessType.value || '')
      const businessTypeCode =
        row.businessTypeCode ||
        (isCurrentBusinessTree
          ? (patternStrategy.dmBusinessType.value || rightContentBusinessType.value)
          : (activeBusinessTypeCode.value || rightContentBusinessType.value))
      
      if (!businessTypeCode) {
        console.warn('[handleAddChildCategory] businessTypeCode 为空，无法新增子分类')
        return
      }
      const action = patternStrategy.getAddChildAction()
      if (action === 'entity-category') {
        categoryDrawerRef.value.open('create', undefined, businessTypeCode, row.id ?? null, nextSort, true)
      } else {
        categoryDrawerRef.value.open('create', undefined, businessTypeCode, row.id ?? null, nextSort)
      }
    } else {
      console.warn('[handleAddChildCategory] categoryDrawerRef.value 为空，无法打开 drawer')
    }
  }

  /**
   * 处理编辑分类
   */
  const handleEditCategory = (row: CategoryTreeNode) => {
    if (categoryDrawerRef.value && row.id) {
      // 优先使用分类节点本身的 businessTypeCode；否则按新增分类规则选择业务类型
      const isCurrentBusinessTree =
        activeBusinessTypeCode.value === String(rightContentBusinessType.value || '')
      const businessTypeCode =
        row.businessTypeCode ||
        (isCurrentBusinessTree
          ? (patternStrategy.dmBusinessType.value || rightContentBusinessType.value)
          : (activeBusinessTypeCode.value || rightContentBusinessType.value))
      if (!businessTypeCode) {
        console.warn('[handleEditCategory] businessTypeCode 为空，无法编辑分类')
        return
      }
      categoryDrawerRef.value.open('update', row.id, businessTypeCode)
    }
  }

  /**
   * 处理删除分类
   */
  const handleDeleteCategory = async (row: CategoryTreeNode) => {
    if (!row.id) return
    try {
      const childCategories = row.children?.filter((child: CategoryTreeNode) => !child.isModel) || []
      const modelNodes = row.children?.filter((child: CategoryTreeNode) => child.isModel) || []
      const hasChildCategories = childCategories.length > 0
      const hasModelRelations = modelNodes.length > 0

      let content: string | undefined
      if (hasChildCategories && hasModelRelations) {
        content = `该分类存在 ${childCategories.length} 个子分类和 ${modelNodes.length} 个关联模型，继续删除将会同时删除所有子分类并解除模型关联，是否继续？`
      } else if (hasChildCategories) {
        content = `该分类存在 ${childCategories.length} 个子分类，继续删除将会同时删除所有子分类，是否继续？`
      } else if (hasModelRelations) {
        content = `该分类存在 ${modelNodes.length} 个关联模型，继续删除将会解除所有模型关联，是否继续？`
      }

      await message.delConfirm(content)
      // 优先使用分类节点本身的 businessTypeCode；否则按新增分类规则选择业务类型
      const isCurrentBusinessTree =
        activeBusinessTypeCode.value === String(rightContentBusinessType.value || '')
      const businessTypeCode =
        row.businessTypeCode ||
        (isCurrentBusinessTree
          ? (patternStrategy.dmBusinessType.value || rightContentBusinessType.value)
          : (activeBusinessTypeCode.value || rightContentBusinessType.value))
      if (!businessTypeCode) {
        console.warn('[handleDeleteCategory] businessTypeCode 为空，无法删除分类')
        return
      }
      const obj = {
        id: row.id,
        businessTypeCode: businessTypeCode,
        cascade: hasChildCategories || hasModelRelations ? true : false
      }
      await CategoryApi.deleteCategory(obj)
      message.success('删除成功')
      await handleCategoryRefresh()
    } catch {}
  }

  /**
   * 处理分类刷新
   * 
   * 强制刷新缓存，重新从后端加载数据
   */
  const handleCategoryRefresh = async () => {
    if (showCategoryTree.value) {
      // 清除当前业务类型的缓存
      const businessTypeCode = viewBusinessTypeCode.value
      if (businessTypeCode) {
        // 【关键优化】在刷新前，先保存当前的展开状态
        // 这样刷新后可以恢复展开状态，提升用户体验
        let savedExpandedKeys: (string | number)[] = []
        const treeInstance = categoryTreeRef.value?.treeRef || categoryTreeRef.value
        if (treeInstance) {
          try {
            const currentExpandedKeys = treeInstance.store?.getExpandedKeys?.() || []
            savedExpandedKeys = currentExpandedKeys
            console.log('[handleCategoryRefresh] 💾 保存当前展开状态:', {
              businessTypeCode,
              expandedKeysCount: savedExpandedKeys.length
            })
          } catch (error) {
            console.warn('[handleCategoryRefresh] 保存展开状态失败:', error)
          }
        }
        
        // 清除原始分类树缓存
        categoryTreeCache.delete(businessTypeCode)
        // 清除模型列表缓存
        modelListCache.delete(businessTypeCode)
        // 清除所有合并后的分类树缓存（因为模型列表可能已变化）
        const keysToDelete: string[] = []
        mergedCategoryTreeCache.forEach((_, key) => {
          if (key.startsWith(`${businessTypeCode}_merged_`)) {
            keysToDelete.push(key)
          }
        })
        keysToDelete.forEach(key => mergedCategoryTreeCache.delete(key))
        
        console.log('[handleCategoryRefresh] 🗑️ 已清除缓存:', {
          businessTypeCode,
          clearedMergedCacheCount: keysToDelete.length
        })
        
        // 强制刷新：先加载模型列表（如果需要），再加载分类树
        const isCurrentBusiness = businessTypeCode === String(rightContentBusinessType.value)
        const shouldMergeModel = isCurrentBusiness && patternStrategy.shouldMergeModelToTree.value
        
        if (shouldMergeModel) {
          // 先强制刷新模型列表
          await loadLeftTreeModelList(true)
        }
        // 然后强制刷新分类树（forceRefresh=true 确保从后端重新加载数据）
        await loadCategoryTree(true)
        
        // 【关键优化】刷新后，恢复展开状态
        // 使用 setTimeout 确保在 CategoryTreeContent 的 watch 执行后再恢复
        // 这样可以避免 watch 中的恢复逻辑覆盖我们的恢复
        if (savedExpandedKeys.length > 0) {
          // 等待树数据更新完成（需要多次 nextTick 和 setTimeout，确保 DOM 完全更新）
          await nextTick()
          await nextTick()
          
          // 使用 setTimeout 延迟恢复，确保 CategoryTreeContent 的 watch 已经执行完毕
          setTimeout(async () => {
            const treeInstance = categoryTreeRef.value?.treeRef || categoryTreeRef.value
            if (treeInstance) {
              try {
                // 过滤出仍然存在的节点 keys（因为数据可能已变化）
                const validKeys = savedExpandedKeys.filter(key => {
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
                  return findNode(categoryTree.value) !== null
                })
                
                if (validKeys.length > 0) {
                  // 强制设置展开状态，确保所有节点都展开
                  treeInstance.setExpandedKeys(validKeys)
                  
                  // 再次等待一个 tick，确保展开状态已应用
                  await nextTick()
                  
                  // 验证展开状态是否正确应用
                  const currentExpandedKeys = treeInstance.store?.getExpandedKeys?.() || []
                  console.log('[handleCategoryRefresh] ✅ 恢复展开状态:', {
                    businessTypeCode,
                    savedCount: savedExpandedKeys.length,
                    restoredCount: validKeys.length,
                    actualExpandedCount: currentExpandedKeys.length,
                    restoredKeys: validKeys.slice(0, 5), // 只打印前5个，避免日志过长
                    actualKeys: currentExpandedKeys.slice(0, 5)
                  })
                  
                  // 如果展开状态没有完全恢复，再次尝试
                  if (currentExpandedKeys.length < validKeys.length) {
                    console.warn('[handleCategoryRefresh] ⚠️ 展开状态未完全恢复，再次尝试')
                    await nextTick()
                    treeInstance.setExpandedKeys(validKeys)
                  }
                }
              } catch (error) {
                console.warn('[handleCategoryRefresh] 恢复展开状态失败:', error)
              }
            }
          }, 100) // 延迟 100ms，确保 watch 执行完毕
        }
        
        console.log('[handleCategoryRefresh] ✅ 刷新完成:', {
          businessTypeCode,
          shouldMergeModel,
          categoryTreeNodeCount: categoryTree.value.length
        })
      }
    }
  }

  /**
   * 查看全部
   */
  const handleViewAll = () => {
    selectedCategoryId.value = null
    selectedCategoryName.value = ''
    selectedCategoryDetail.value = null
    if (categoryTreeRef.value) {
      if (typeof categoryTreeRef.value.setCurrentKey === 'function') {
        categoryTreeRef.value.setCurrentKey(null)
      }
    }
  }

  // 注意：视图切换的数据加载由 MultiTabDataManagementPage.vue 中的 handleViewChange 统一处理
  // 不再在此处监听 currentLeftTreeBusinessType 变化，避免重复加载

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
    getCategoryPath,
    isLeafNode,
    normalizeTreeData,
    addModelsToCategoryTree
  }
}
