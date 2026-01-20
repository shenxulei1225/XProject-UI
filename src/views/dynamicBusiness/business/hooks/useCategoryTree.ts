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

import { ref, computed, watch } from 'vue'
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
  /** 当前业务类型代码 */
  currentBusinessType: Ref<string | undefined>
  /** 激活的业务类型代码（支持Tab切换） */
  activeBusinessTypeCode: Ref<string>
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
    currentBusinessType,
    activeBusinessTypeCode,
    patternStrategy,
    categoryDrawerRef,
    categoryTreeRef,
    showCategoryTree,
    onNodeClick
  } = options
  console.log('[useCategoryTree] activeBusinessTypeCode (init):', activeBusinessTypeCode.value)
  // 追踪后续变化，便于定位初始为空的情况
  watch(
    () => activeBusinessTypeCode.value,
    (val, oldVal) => {
      console.log('[useCategoryTree] activeBusinessTypeCode changed:', { oldVal, val })
    },
    { immediate: false }
  )

  const message = useMessage()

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
        return { ...node, children: undefined }
      } else if (Array.isArray(node.children) && node.children.length > 0) {
        return { ...node, children: normalizeTreeData(node.children, false) }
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

  /**
   * 过滤后的分类树
   * 性能优化：
   * 1. 如果没有搜索关键词，直接返回原树引用（避免创建新对象，导致 el-tree 重新渲染）
   * 2. 优化过滤算法，减少不必要的对象创建
   */
  const filteredCategoryTree = computed(() => {
    const startTime = performance.now()
    const originalTree = categoryTree.value || []

    // 性能优化：如果没有搜索关键词，直接返回原树引用（避免创建新对象）
    // 这样 el-tree 不会重新渲染，因为引用没有变化
    if (!categorySearchKeyword.value || categorySearchKeyword.value.trim() === '') {
      const endTime = performance.now()
      // 只在耗时超过阈值时记录日志（避免日志过多）
      if (endTime - startTime > 5) {
        console.log('[filteredCategoryTree] ⏱️ 无搜索关键词，直接返回原树引用:', {
          nodeCount: originalTree.length,
          duration: `${(endTime - startTime).toFixed(2)} ms`
        })
      }
      return originalTree
    }

    const keyword = categorySearchKeyword.value.toLowerCase().trim()
    
    // 性能优化：使用更高效的过滤算法
    const filterTree = (nodes: CategoryTreeNode[]): CategoryTreeNode[] => {
      const result: CategoryTreeNode[] = []
      
      for (const node of nodes) {
        if (node.isDivider) {
          result.push(node)
          continue
        }

        let matches = false
        let filteredChildren: CategoryTreeNode[] = []

        if (node.isModel) {
          matches = node.name?.toLowerCase().includes(keyword) || false
        } else if (node.modelId && !node.isModel && !node.id?.toString().startsWith('model_') && 
            activeBusinessTypeCode.value !== String(currentBusinessType.value || '')) {
          matches = node.name?.toLowerCase().includes(keyword) || false
        } else {
          matches = node.name?.toLowerCase().includes(keyword) ||
            node.description?.toLowerCase().includes(keyword) || false
        }

        // 只在有子节点时才递归过滤
        if (node.children && node.children.length > 0) {
          filteredChildren = filterTree(node.children)
        }

        // 如果节点匹配或有匹配的子节点，则保留
        if (matches || filteredChildren.length > 0) {
          // 性能优化：只在需要修改时才创建新对象
          if (filteredChildren.length > 0 && filteredChildren.length !== (node.children?.length || 0)) {
            result.push({
              ...node,
              children: filteredChildren
            })
          } else if (matches) {
            // 节点匹配但子节点未变化，直接使用原节点
            result.push(node)
          } else {
            // 只有子节点匹配，需要更新 children
            result.push({
              ...node,
              children: filteredChildren
            })
          }
        }
      }
      
      return result
    }
    
    let filteredTree = filterTree(originalTree)

    // 过滤分割线（性能优化：合并到一次遍历）
    const filteredResult: CategoryTreeNode[] = []
    for (let i = 0; i < filteredTree.length; i++) {
      const node = filteredTree[i]
      if (node.isDivider) {
        const hasUngroupedModelBefore = i > 0 && filteredTree[i - 1]?.id?.toString().includes('ungrouped')
        const hasUngroupedModelAfter = i < filteredTree.length - 1 && filteredTree[i + 1]?.id?.toString().includes('ungrouped')

        if (hasUngroupedModelBefore || hasUngroupedModelAfter) {
          filteredResult.push(node)
        }
      } else {
        filteredResult.push(node)
      }
    }
    filteredTree = filteredResult

    const endTime = performance.now()
    const duration = endTime - startTime
    if (duration > 1) {
      console.log('[filteredCategoryTree] ⏱️ 过滤分类树耗时:', {
        originalNodeCount: originalTree.length,
        filteredNodeCount: filteredTree.length,
        keyword,
        duration: `${duration.toFixed(2)} ms`
      })
    }
    
    return filteredTree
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
    const businessTypeCode = activeBusinessTypeCode.value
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
            currentBusinessType: currentActiveBusinessType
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
            currentBusinessType: currentActiveBusinessType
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
            currentBusinessType: currentActiveBusinessType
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
    console.log('[loadCategoryTree] 🔒 开始加载分类树:', {
      forceRefresh,
      activeBusinessTypeCode: activeBusinessTypeCode.value,
      currentBusinessType: currentBusinessType.value,
      shouldMergeModel: patternStrategy.shouldMergeModelToTree.value
    })
    if (!activeBusinessTypeCode.value) {
      categoryTree.value = []
      return
    }

    const businessTypeCode = activeBusinessTypeCode.value
    const isCurrentBusiness = businessTypeCode === String(currentBusinessType.value)
    const shouldMergeModel = isCurrentBusiness && patternStrategy.shouldMergeModelToTree.value
    const lockKey = `tree_${businessTypeCode}`
    
    // ========== 步骤 1: 缓存优先策略 ==========
    // 如果有缓存，立即返回，不等待任何锁
    if (!forceRefresh && categoryTreeCache.has(businessTypeCode)) {
      let finalTree = categoryTreeCache.get(businessTypeCode)!
      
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
        isMerged: shouldMergeModel && mergedCategoryTreeCache.has(`${businessTypeCode}_merged_${getModelListHash(leftTreeModelList.value)}`)
      })
      return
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
            currentBusinessType: currentActiveBusinessType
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
            currentBusinessType: currentActiveBusinessType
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
          // eslint-disable-next-line prefer-const
          apiEndTime = performance.now()
          
          // 再次检查业务类型是否已变化（可能在 API 请求期间变化了）
          if (currentActiveBusinessType !== businessTypeCode) {
            console.log('[loadCategoryTree] 🚫 API 响应时业务类型已变化，丢弃结果:', {
              requestedBusinessType: businessTypeCode,
              currentBusinessType: currentActiveBusinessType
            })
            return
          }
          
          const responseSize = JSON.stringify(res).length
          const treeData = (Array.isArray(res) && res) || (res as any)?.list || (res as any)?.records || (res as any)?.data || []
          console.log('[loadCategoryTree] 🔵 API 响应: getCategoryTree', {
            requestId,
            lockKey,
            resultCount: treeData.length,
            responseSize: `${(responseSize / 1024).toFixed(1)} kB`,
            apiDuration: `${(apiEndTime - apiStartTime).toFixed(2)} ms`,
            timestamp: new Date().toISOString()
          })
          
          // 性能优化：直接使用原始数据，不再进行规范化处理
          // 如果后端数据格式正确（children 不是 null），这样可以避免不必要的深拷贝和递归处理
          // 如果遇到 children: null 的情况，el-tree 组件应该也能正常处理
          normalizedTree = treeData as CategoryTreeNode[]
          
          // 缓存原始分类树数据（避免重复规范化）
          categoryTreeCache.set(businessTypeCode, normalizedTree)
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
    return !data.children || data.children.length === 0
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
  const handleCategoryNodeClick = (data: CategoryTreeNode, _node?: any) => {
    if (data.isDivider) {
      return
    }

    const isCurrentBusiness = activeBusinessTypeCode.value === String(currentBusinessType.value)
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
      selectedCategoryId.value = null
      selectedCategoryName.value = ''
      onNodeClick?.(data)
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
        activeBusinessTypeCode.value === String(currentBusinessType.value || '')
      const businessTypeCode = isCurrentBusinessTree
        ? (patternStrategy.dmBusinessType.value || currentBusinessType.value)
        : (activeBusinessTypeCode.value || currentBusinessType.value)
      if (!businessTypeCode) {
        console.warn('[handleAddCategory] businessTypeCode 为空，无法新增分类')
        return
      }
      const action = patternStrategy.getAddChildAction()
      if (action === 'entity-category') {
        categoryDrawerRef.value.open('create', undefined, businessTypeCode, null, 0, true)
      } else {
        categoryDrawerRef.value.open('create', undefined, businessTypeCode)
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
        activeBusinessTypeCode.value === String(currentBusinessType.value || '')
      const businessTypeCode =
        row.businessTypeCode ||
        (isCurrentBusinessTree
          ? (patternStrategy.dmBusinessType.value || currentBusinessType.value)
          : (activeBusinessTypeCode.value || currentBusinessType.value))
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
    }
  }

  /**
   * 处理编辑分类
   */
  const handleEditCategory = (row: CategoryTreeNode) => {
    if (categoryDrawerRef.value && row.id) {
      // 优先使用分类节点本身的 businessTypeCode；否则按新增分类规则选择业务类型
      const isCurrentBusinessTree =
        activeBusinessTypeCode.value === String(currentBusinessType.value || '')
      const businessTypeCode =
        row.businessTypeCode ||
        (isCurrentBusinessTree
          ? (patternStrategy.dmBusinessType.value || currentBusinessType.value)
          : (activeBusinessTypeCode.value || currentBusinessType.value))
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
        activeBusinessTypeCode.value === String(currentBusinessType.value || '')
      const businessTypeCode =
        row.businessTypeCode ||
        (isCurrentBusinessTree
          ? (patternStrategy.dmBusinessType.value || currentBusinessType.value)
          : (activeBusinessTypeCode.value || currentBusinessType.value))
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
      const businessTypeCode = activeBusinessTypeCode.value
      if (businessTypeCode) {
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
        const isCurrentBusiness = businessTypeCode === String(currentBusinessType.value)
        const shouldMergeModel = isCurrentBusiness && patternStrategy.shouldMergeModelToTree.value
        
        if (shouldMergeModel) {
          // 先强制刷新模型列表
          await loadLeftTreeModelList(true)
        }
        // 然后强制刷新分类树
        await loadCategoryTree(true)
        
        console.log('[handleCategoryRefresh] ✅ 刷新完成')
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

  // 注意：视图切换的数据加载由 classIndex.vue 中的 handleViewChange 统一处理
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
