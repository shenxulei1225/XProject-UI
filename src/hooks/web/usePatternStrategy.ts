/**
 * 模式策略 Composable
 * 
 * 根据业务类型或菜单ID提供架构模式配置和行为策略
 * 
 * 支持两种配置获取方式：
 * 1. 通过 menuId 从后端获取配置（推荐）
 * 2. 通过 businessTypeCode 从本地映射获取配置（兼容旧代码）
 * 
 * 多视图支持：
 * - 支持在单个页面配置多个视图，通过 Tab 切换
 * - 每个视图可以有不同的左侧树业务类型
 * 
 * @see XProject/.kiro/specs/architecture-pattern-alignment/design.md
 * @see XProject/.kiro/specs/multi-view-architecture/design.md
 */

import { computed, ref, watch } from 'vue'
import type { Ref, ComputedRef } from 'vue'
import type { PatternConfig, ArchitecturePattern } from '@/types/pattern-config'
import type { ViewConfig } from '@/types/view-config'
import type { BusinessTypeRelationRespVO } from '@/api/system/businessType'
import { getPatternDefaults } from '@/config/pattern-config-map'

/**
 * 拖拽操作结果
 */
export interface DragDropResult {
  /** 操作类型 */
  type: 'model-category' | 'entity-category'
  /** 模型ID（model-category 类型时有值） */
  modelId?: number
  /** 实体ID（entity-category 类型时有值） */
  entityId?: number
  /** 分类ID */
  categoryId: number
}

/**
 * 实体对象接口（用于拖拽操作）
 */
export interface DragEntity {
  id: number
  modelId?: number
  [key: string]: any
}

/**
 * 分类对象接口（用于拖拽操作）
 */
export interface DragCategory {
  id: number
  [key: string]: any
}

/**
 * usePatternStrategy 返回值类型
 */
export interface UsePatternStrategyReturn {
  /** 当前模式配置 */
  patternConfig: ComputedRef<PatternConfig>
  /** 当前架构模式 */
  currentPattern: ComputedRef<ArchitecturePattern>
  /** 配置是否正在加载 */
  isLoading: ComputedRef<boolean>
  
  // 新模式判断（4 种模式 A/B/C/D）
  /** 是否为模式A（手动分类模式） */
  isPatternA: ComputedRef<boolean>
  /** 是否为模式B（按模型分类模式，极速分类） */
  isPatternB: ComputedRef<boolean>
  /** 是否为模式C（分类详情模式） */
  isPatternC: ComputedRef<boolean>
  /** 是否为模式D（跨业务关联模式） */
  isPatternD: ComputedRef<boolean>
  
  // 旧模式判断（兼容性，已废弃）
  /** @deprecated 请使用 isPatternC（模式C 对应旧模式G） */
  isPatternG: ComputedRef<boolean>
  /** @deprecated 请使用 isPatternA（模式A 对应旧模式F） */
  isPatternF: ComputedRef<boolean>
  
  /** 左侧树类型 */
  leftTreeType: ComputedRef<PatternConfig['leftTreeType']>
  /** 右侧内容类型 */
  rightContentType: ComputedRef<PatternConfig['rightContentType']>
  /** 是否显示模型管理按钮 */
  showModelManage: ComputedRef<boolean>
  /** 是否显示设备类型选择对话框 */
  showDeviceTypeSelect: ComputedRef<boolean>
  /** 分类抽屉是否启用实体模式 */
  categoryDrawerEntityMode: ComputedRef<boolean>
  /** 是否需要合并模型到分类树 */
  shouldMergeModelToTree: ComputedRef<boolean>
  /** 是否显示分类详情面板 */
  showCategoryDetail: ComputedRef<boolean>
  /** 是否显示双Tab（实体列表 + 分类详情） */
  showDualTabs: ComputedRef<boolean>
  /** 拖拽行为处理 */
  handleDragDrop: (entity: DragEntity, category: DragCategory) => DragDropResult | null
  /** 获取添加子节点行为 */
  getAddChildAction: () => PatternConfig['addChildBehavior']
  /** 是否支持拖拽 */
  isDragEnabled: ComputedRef<boolean>
  /** 当前视图的有效拖拽行为（根据视图的 pattern 动态计算） */
  effectiveDragBehavior: ComputedRef<'model-category' | 'entity-category' | 'none'>
  /**
   * 实体来源业务类型
   *
   * 为兼容旧实现而保留，当前始终等于 dmBusinessType（右侧实体业务类型）。
   * 即：不再单独维护“来源业务类型”的概念，实际只保留一条业务类型来源。
   */
  entitySourceBusinessType: ComputedRef<string | undefined>
  /** 数据管理配置里的业务类型（右侧列表业务类型） */
  dmBusinessType: ComputedRef<string | undefined>
  /** 刷新配置（从后端重新获取） */
  refreshConfig: () => Promise<void>
  
  // ==================== 多视图支持（新增） ====================
  
  /** 
   * 视图列表
   * 
   * 返回当前页面配置的所有视图
   * 如果没有配置视图，返回空数组
   */
  views: ComputedRef<ViewConfig[]>
  
  /** 
   * 当前激活的视图ID
   * 
   * 响应式引用，可以通过 setActiveView 方法修改
   */
  activeViewId: Ref<string>
  
  /** 
   * 当前激活的视图配置
   * 
   * 根据 activeViewId 从 views 中获取对应的视图配置
   * 如果找不到，返回 undefined
   */
  activeView: ComputedRef<ViewConfig | undefined>
  
  /** 
   * 设置激活视图
   * 
   * @param viewId 要激活的视图ID
   */
  setActiveView: (viewId: string) => void
  
  /** 
   * 当前视图的左侧树业务类型
   * 
   * 根据当前激活视图的配置返回：
   * - 如果视图配置了 leftTreeBusinessType，返回该值
   * - 如果视图未配置（null/undefined），返回 null（表示使用当前页面的 businessType）
   * 
   * 用于模式A/B自动填充和模式C跨业务查询
   */
  currentLeftTreeBusinessType: ComputedRef<string>
  
  /**
   * 是否有多个视图
   * 
   * 用于判断是否需要显示视图切换 Tab
   */
  hasMultipleViews: ComputedRef<boolean>
}

/**
 * usePatternStrategy 选项
 */
export interface UsePatternStrategyOptions {
  /**
   * 模式配置（从 TemplateEngine.process 获取）
   * 必须提供，不再支持通过 menuId 或 businessTypeCode 加载
   */
  patternConfig: Ref<PatternConfig>
  /**
   * 关联业务关系列表（可选）
   * 用于自动生成关联业务的视图 tab
   */
  relatedBusinessRelations?: Ref<BusinessTypeRelationRespVO[]>
  /**
   * 模板引擎解析的视图列表（可选）
   * 优先级高于后端配置的视图列表
   * 如果提供，views 会优先使用此视图列表
   */
  templateViews?: Ref<ViewConfig[]>
  /**
   * 模板引擎管理的 activeViewId（可选）
   * 如果提供，usePatternStrategy 将使用此 activeViewId，而不是自己维护一个
   * 这样可以消除数据冗余，确保单一数据源
   */
  templateActiveViewId?: Ref<string>
}

/**
 * 模式策略 Composable（简化版）
 * 
 * 不再负责加载配置，只使用传入的 PatternConfig
 * 
 * @param businessTypeCode 业务类型代码（响应式引用）- 仅用于兼容性，不再用于加载配置
 * @param options 选项配置（必须提供 patternConfig）
 * @returns 模式策略相关的计算属性和方法
 * 
 * @example
 * ```ts
 * // 从 TemplateEngine.process 获取 patternConfig
 * const processed = templateEngine.process(rawConfig)
 * const strategy = usePatternStrategy(ref(''), { 
 *   patternConfig: computed(() => processed.patternConfig)
 * })
 * ```
 */
export const usePatternStrategy = (
  businessTypeCode: Ref<string>,
  options: UsePatternStrategyOptions
): UsePatternStrategyReturn => {
  // 配置状态：直接使用传入的 patternConfig
  const patternConfig = options.patternConfig
  
  // 加载状态：不再需要，因为配置已经处理完成
  const isLoading = computed(() => false)
  
  // 如果模板引擎传入了 activeViewId，使用它的；否则自己维护一个
  // 这样可以消除数据冗余，确保单一数据源
  const internalActiveViewId = ref<string>('')
  const activeViewId = options.templateActiveViewId || internalActiveViewId
  
  // 关联业务关系（从选项获取）
  const relatedBusinessRelations = options.relatedBusinessRelations || ref<BusinessTypeRelationRespVO[]>([])
  
  // 模板引擎解析的视图列表（从选项获取，用于 views computed）
  const templateViews = options.templateViews

  // 刷新配置（已简化，不再需要）
  const refreshConfig = async () => {
    console.warn('[PatternStrategy] refreshConfig 已废弃，配置由 TemplateEngine 统一管理')
  }

  // ==================== 多视图支持（需要在 currentPattern 之前定义） ====================

  /**
   * 视图列表
   * 
   * 优先使用模板引擎传入的视图列表
   * 如果没有，则根据关联业务关系生成视图
   */
  const views = computed<ViewConfig[]>(() => {
    // 优先使用模板引擎传入的视图列表
    if (templateViews?.value && templateViews.value.length > 0) {
      return templateViews.value
    }

    // 如果没有模板视图，根据关联业务关系生成视图
    const relations = relatedBusinessRelations.value || []
    if (relations.length > 0) {
      return relations.map(rel => ({
        id: `related-${rel.targetBusinessTypeCode}`,
        name: (rel as any).targetBusinessTypeName || rel.targetBusinessTypeCode || '关联业务',
        leftTreeBusinessType: rel.targetBusinessTypeCode,
        pattern: 'C' as ArchitecturePattern
      }))
    }

    return []
  })

  /**
   * 自动设置默认激活视图为当前业务的视图
   * 
   * 监听 views 变化，当视图列表更新且 activeViewId 为空时，
   * 自动选择当前业务的视图（leftTreeBusinessType 为 null 或等于当前业务类型）
   * 
   * 注意：如果使用了外部 activeViewId，不自动设置（由外部管理）
   */
  watch(
    () => views.value,
    (newViews) => {
      // 如果使用了模板引擎管理的 activeViewId，不自动设置（由模板引擎管理）
      if (options?.templateActiveViewId) {
        return
      }
      
      // 如果已经有激活的视图，且该视图在列表中仍然存在，则不更改
      if (activeViewId.value && newViews.some(v => v.id === activeViewId.value)) {
        return
      }
      
      // 如果没有激活的视图或激活的视图不存在了，则查找当前业务的视图
      if (newViews.length > 0) {
        const currentBusinessCode = businessTypeCode.value
        
        // 优先查找当前业务的视图（leftTreeBusinessType 为 null 或等于当前业务类型）
        const currentBusinessView = newViews.find(v => 
          !v.leftTreeBusinessType || v.leftTreeBusinessType === currentBusinessCode
        )
        
        if (currentBusinessView) {
          internalActiveViewId.value = currentBusinessView.id
          return
        }
        
        // 如果没有找到当前业务的视图，使用第一个视图
        internalActiveViewId.value = newViews[0].id
      } else {
        internalActiveViewId.value = ''
      }
    },
    { immediate: true }
  )

  /**
   * 当前激活的视图配置
   * 
   * 【优化】简化计算逻辑，统一数据源
   * 根据 activeViewId 从 views 中获取对应的视图配置
   * views 已经统一管理（优先使用 externalViews，否则使用后端配置）
   * 
   * 如果找不到，返回 undefined
   */
  const activeView = computed<ViewConfig | undefined>(() => {
    if (!activeViewId.value || views.value.length === 0) {
      return undefined
    }
    
    const found = views.value.find(v => v.id === activeViewId.value)
    if (!found && activeViewId.value) {
      console.warn(`[PatternStrategy] 视图 "${activeViewId.value}" 不在视图列表中`, {
        activeViewId: activeViewId.value,
        availableViews: views.value.map(v => v.id)
      })
    } else if (found) {
      console.log(`[PatternStrategy] 找到激活视图:`, {
        id: found.id,
        name: found.name,
        pattern: found.pattern,
        topLevelCategoryId: (found as any).topLevelCategoryId,
        categorySystemName: (found as any).categorySystemName,
        leftTreeBusinessType: found.leftTreeBusinessType,
        fullView: found
      })
    }
    return found
  })

  // ==================== 动态配置计算（根据当前激活视图） ====================
  // 
  // 设计原则：
  // 1. 如果视图配置了独立的 pattern，使用该 pattern 对应的默认配置
  // 2. 否则使用页面级别的配置
  // 
  // 这样可以支持不同视图使用不同的模式，而不需要为每个视图保存完整配置

  // 获取当前视图的有效配置（优先使用视图的 pattern 对应的默认配置）
  const effectivePatternConfig = computed(() => {
    // 【关键修复】如果 activeView 存在且配置了 pattern，使用视图的 pattern
    // 注意：activeView 可能来自 patternStrategy.views（后端配置）或外部传入的视图列表（模板引擎解析）
    if (activeView.value?.pattern) {
      const viewPatternDefaults = getPatternDefaults(activeView.value.pattern)
      // 合并：视图 pattern 的默认配置 + 页面级别的自定义配置
      // 注意：视图 pattern 的默认配置应该优先，特别是 dragBehavior 等关键配置
      // 页面级别的配置只用于覆盖非 pattern 相关的自定义配置
      return {
        ...viewPatternDefaults,
        // 只保留页面级别配置中与 pattern 无关的自定义字段（如 entitySourceBusinessType）
        entitySourceBusinessType: patternConfig.value.entitySourceBusinessType,
        pattern: activeView.value.pattern  // 确保使用视图的 pattern
      }
    }
    // 否则使用页面级别的配置
    return patternConfig.value
  })

  // 【优化】当前模式直接从 effectivePatternConfig 派生
  // effectivePatternConfig 已经处理了视图 pattern 和页面 pattern 的优先级
  // currentPattern 只是它的一个属性访问，不需要重复计算
  const currentPattern = computed(() => {
    return effectivePatternConfig.value.pattern
  })

  // 新模式判断（4 种模式 A/B/C/D）
  const isPatternA = computed(() => currentPattern.value === 'A')
  const isPatternB = computed(() => currentPattern.value === 'B')
  const isPatternC = computed(() => currentPattern.value === 'C')
  const isPatternD = computed(() => currentPattern.value === 'D')

  // 旧模式判断（兼容性）
  // 注意：旧模式G对应新模式C，旧模式F对应新模式A
  const isPatternG = computed(() => currentPattern.value === 'C')  // 旧G -> 新C
  const isPatternF = computed(() => currentPattern.value === 'A')  // 旧F -> 新A

  // 左侧树类型
  const leftTreeType = computed(() => effectivePatternConfig.value.leftTreeType)

  // 右侧内容类型
  const rightContentType = computed(() => effectivePatternConfig.value.rightContentType)

  // 是否显示模型管理按钮
  const showModelManage = computed(() => effectivePatternConfig.value.showModelManage)

  // 是否显示设备类型选择对话框
  const showDeviceTypeSelect = computed(() => effectivePatternConfig.value.showDeviceTypeSelect)

  // 分类抽屉是否启用实体模式
  const categoryDrawerEntityMode = computed(() => effectivePatternConfig.value.categoryDrawerEntityMode)

  // 是否需要合并模型到分类树
  const shouldMergeModelToTree = computed(() => 
    effectivePatternConfig.value.leftTreeType === 'category-model'
  )

  // 是否显示分类详情面板（模式C）
  const showCategoryDetail = computed(() => 
    isPatternC.value || effectivePatternConfig.value.rightContentType === 'entity-list-with-detail'
  )

  // 是否显示双Tab（实体列表 + 分类详情）- 模式C特有
  const showDualTabs = computed(() => 
    isPatternC.value || effectivePatternConfig.value.rightContentType === 'entity-list-with-detail'
  )

  // 是否支持拖拽（根据当前视图的有效配置）
  const isDragEnabled = computed(() => 
    effectivePatternConfig.value.dragBehavior !== 'none'
  )

  // 当前视图的有效拖拽行为（用于拖拽操作）
  const effectiveDragBehavior = computed(() => 
    effectivePatternConfig.value.dragBehavior
  )

  // 实体来源业务类型（兼容字段，当前与 dmBusinessType 保持一致）
  // 说明：
  // - 旧实现中尝试将其作为“与右侧列表业务类型不同的实体来源类型”
  // - 但在当前产品语义下，每个视图只绑定一种实体业务类型，由用户在配置时明确选择
  // - 因此这里不再单独维护来源类型，直接复用 businessTypeCode（即 dmBusinessType）
  const entitySourceBusinessType = computed<string | undefined>(() => {
    return businessTypeCode.value || undefined
  })

  // 数据管理配置里的业务类型（右侧列表业务类型）
  // 现在从 businessTypeCode 参数获取（不再从配置中获取）
  const dmBusinessType = computed<string | undefined>(() => {
    return businessTypeCode.value || undefined
  })

  // ==================== 多视图支持（其他方法） ====================

  /**
   * 设置激活视图
   * 
   * @param viewId 要激活的视图ID
   * 
   * 注意：如果使用了模板引擎管理的 activeViewId，此方法不会生效（由模板引擎管理）
   */
  const setActiveView = (viewId: string): void => {
    // 如果使用了模板引擎管理的 activeViewId，不处理（由模板引擎管理）
    if (options?.templateActiveViewId) {
      console.warn(`[PatternStrategy] 使用了模板引擎管理的 activeViewId，setActiveView 不会生效，请直接修改模板引擎的 activeViewId`)
      return
    }
    
    // 验证 viewId 是否存在于 views 中
    const viewExists = views.value.some(v => v.id === viewId)
    if (viewExists) {
      internalActiveViewId.value = viewId
    } else {
      console.warn(`[PatternStrategy] 视图 "${viewId}" 不存在，无法切换`)
    }
  }

  /**
   * 当前视图的左侧树业务类型
   * 
   * 根据当前激活视图的配置返回：
   * - 如果视图配置了 leftTreeBusinessType，返回该值
   * - 如果视图未配置（null/undefined），返回当前页面的 businessType
   * - 如果没有视图配置，回退到当前页面的 businessType
   * 
   * 用于模式A/B自动填充和模式C跨业务查询
   */
  const currentLeftTreeBusinessType = computed<string>(() => {
    // 优先使用当前激活视图的配置
    if (activeView.value) {
      // 如果视图配置了 leftTreeBusinessType，使用它
      if (activeView.value.leftTreeBusinessType) {
        return activeView.value.leftTreeBusinessType
      }
      // 如果视图未配置，使用当前页面的 businessType
      return businessTypeCode.value || ''
    }
    // 如果没有视图配置，同样使用当前页面的 businessType
    return businessTypeCode.value || ''
  })

  /**
   * 是否有多个视图
   * 
   * 用于判断是否需要显示视图切换 Tab
   */
  const hasMultipleViews = computed<boolean>(() => {
    return views.value.length > 1
  })

  /**
   * 拖拽行为处理
   * 
   * @param entity 被拖拽的实体
   * @param category 目标分类
   * @returns 拖拽操作结果，如果不支持拖拽则返回 null
   */
  const handleDragDrop = (entity: DragEntity, category: DragCategory): DragDropResult | null => {
    // 使用当前视图的有效拖拽行为（如果视图配置了 pattern，会使用对应的默认配置）
    // 同时根据当前模式强制约束拖拽语义，避免配置错误导致模式语义混乱：
    // - 模式A/C：始终使用 entity-category（实体关联分类）
    // - 模式B：始终使用 model-category（模型绑定分类）
    // - 模式D：不支持拖拽
    const pattern = currentPattern.value
    const originalBehavior = effectiveDragBehavior.value
    let behavior = originalBehavior

    // 根据模式强制覆盖拖拽行为，确保模式语义正确
    if (pattern === 'A' || pattern === 'C') {
      behavior = 'entity-category'
      console.log('[PatternStrategy.handleDragDrop] 模式A/C：强制使用 entity-category，覆盖原配置:', {
        pattern,
        originalBehavior,
        finalBehavior: behavior
      })
    } else if (pattern === 'B') {
      behavior = 'model-category'
      console.log('[PatternStrategy.handleDragDrop] 模式B：强制使用 model-category，覆盖原配置:', {
        pattern,
        originalBehavior,
        finalBehavior: behavior
      })
    } else if (pattern === 'D') {
      console.log('[PatternStrategy.handleDragDrop] 模式D：不支持拖拽')
      return null
    }
    
    console.log('[PatternStrategy.handleDragDrop] 开始处理拖拽:', {
      entityId: entity.id,
      entityName: entity.name,
      entityModelId: entity.modelId,
      categoryId: category.id,
      currentPattern: pattern,
      originalEffectiveDragBehavior: originalBehavior,
      finalDragBehavior: behavior
    })

    switch (behavior) {
      case 'model-category':
        // 模式B：关联实体的模型到分类
        if (!entity.modelId) {
          console.warn('[PatternStrategy] 实体没有关联模型，无法执行 model-category 拖拽')
          return null
        }
        const result = {
          type: 'model-category' as const,
          modelId: entity.modelId,
          categoryId: category.id
        }
        console.log('[PatternStrategy.handleDragDrop] 返回 model-category 结果:', result)
        return result

      case 'entity-category':
        // 模式A/C：直接关联实体到分类
        const entityResult = {
          type: 'entity-category' as const,
          entityId: entity.id,
          categoryId: category.id
        }
        console.log('[PatternStrategy.handleDragDrop] 返回 entity-category 结果:', entityResult)
        return entityResult

      case 'none':
      default:
        // 不支持拖拽
        console.warn('[PatternStrategy.handleDragDrop] 当前模式不支持拖拽，behavior:', behavior)
        return null
    }
  }

  /**
   * 获取添加子节点行为
   * 
   * @returns 添加子节点行为类型
   */
  const getAddChildAction = (): PatternConfig['addChildBehavior'] => {
    return patternConfig.value.addChildBehavior
  }

  return {
    patternConfig: computed(() => patternConfig.value),
    currentPattern,
    isLoading: computed(() => isLoading.value),
    // 新模式判断
    isPatternA,
    isPatternB,
    isPatternC,
    isPatternD,
    // 旧模式判断（兼容性）
    isPatternG,
    isPatternF,
    // 其他属性
    leftTreeType,
    rightContentType,
    showModelManage,
    showDeviceTypeSelect,
    categoryDrawerEntityMode,
    shouldMergeModelToTree,
    showCategoryDetail,
    showDualTabs,
    handleDragDrop,
    getAddChildAction,
    isDragEnabled,
    effectiveDragBehavior,
    entitySourceBusinessType,
    dmBusinessType,
    refreshConfig,
    // 多视图支持
    views,
    activeViewId,
    activeView,
    setActiveView,
    currentLeftTreeBusinessType,
    hasMultipleViews
  }
}
