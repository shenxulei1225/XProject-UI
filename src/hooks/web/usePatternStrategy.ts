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
import type { DataManagementConfig } from '@/api/system/pageConfig'
import { 
  getPatternConfig, 
  getPatternConfigByMenuId,
  getDataManagementConfigByMenuId,
  getPatternDefaults,
  DEFAULT_PATTERN_CONFIG,
  clearPatternConfigCache
} from '@/config/pattern-config-map'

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
  /** 实体来源业务类型（模式C特有） */
  entitySourceBusinessType: ComputedRef<string | undefined>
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
  currentLeftTreeBusinessType: ComputedRef<string | null>
  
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
   * 菜单ID（推荐使用）
   * 通过 menuId 从后端获取配置
   */
  menuId?: Ref<number | undefined>
  /**
   * 业务类型代码（兼容旧代码）
   * @deprecated 请使用 menuId 替代
   */
  businessTypeCode?: Ref<string>
}

/**
 * 模式策略 Composable
 * 
 * @param businessTypeCode 业务类型代码（响应式引用）- 兼容旧代码
 * @param options 选项配置（可选）
 * @returns 模式策略相关的计算属性和方法
 * 
 * @example
 * ```ts
 * // 方式1：通过 menuId 获取配置（推荐）
 * const menuId = computed(() => route.meta.menuId as number)
 * const strategy = usePatternStrategy(ref(''), { menuId })
 * 
 * // 方式2：通过 businessTypeCode 获取配置（兼容旧代码）
 * const businessTypeCode = ref('equipment')
 * const strategy = usePatternStrategy(businessTypeCode)
 * ```
 */
export const usePatternStrategy = (
  businessTypeCode: Ref<string>,
  options?: UsePatternStrategyOptions
): UsePatternStrategyReturn => {
  // 配置状态
  const configRef = ref<PatternConfig>({ ...DEFAULT_PATTERN_CONFIG })
  const isLoading = ref(false)
  
  // 多视图状态
  const dataManagementConfigRef = ref<DataManagementConfig | null>(null)
  const activeViewId = ref<string>('')

  // 从后端加载配置
  const loadConfigFromBackend = async (menuId: number) => {
    isLoading.value = true
    try {
      // 只调用一次 API，获取完整配置
      const dmConfig = await getDataManagementConfigByMenuId(menuId)
      dataManagementConfigRef.value = dmConfig
      
      // 从完整配置中提取 PatternConfig
      if (dmConfig?.pattern) {
        const patternDefaults = getPatternDefaults(dmConfig.pattern)
        configRef.value = {
          ...patternDefaults,
          pattern: dmConfig.pattern,
          leftTreeType: dmConfig.leftTreeType || patternDefaults.leftTreeType,
          rightContentType: dmConfig.rightContentType || patternDefaults.rightContentType,
          dragBehavior: dmConfig.dragBehavior || patternDefaults.dragBehavior,
          addChildBehavior: dmConfig.addChildBehavior || patternDefaults.addChildBehavior,
          showModelManage: dmConfig.showModelManage ?? patternDefaults.showModelManage,
          showDeviceTypeSelect: dmConfig.showDeviceTypeSelect ?? patternDefaults.showDeviceTypeSelect,
          categoryDrawerEntityMode: dmConfig.categoryDrawerEntityMode ?? false,
          entitySourceBusinessType: dmConfig.leftTreeBusinessType || dmConfig.entitySourceBusinessType
        }
      } else {
        configRef.value = { ...DEFAULT_PATTERN_CONFIG }
      }
      
      // 设置默认激活视图
      if (dmConfig?.views && dmConfig.views.length > 0) {
        activeViewId.value = dmConfig.defaultView || dmConfig.views[0].id
      } else {
        activeViewId.value = ''
      }
    } catch (error) {
      console.error('[PatternStrategy] 加载配置失败:', error)
      configRef.value = { ...DEFAULT_PATTERN_CONFIG }
      dataManagementConfigRef.value = null
      activeViewId.value = ''
    } finally {
      isLoading.value = false
    }
  }

  // 从本地映射加载配置（兼容旧代码）
  const loadConfigFromLocal = (code: string) => {
    configRef.value = getPatternConfig(code)
    // 本地配置不支持多视图
    dataManagementConfigRef.value = null
    activeViewId.value = ''
  }

  // 刷新配置
  const refreshConfig = async () => {
    if (options?.menuId?.value) {
      clearPatternConfigCache(options.menuId.value)
      await loadConfigFromBackend(options.menuId.value)
    } else if (businessTypeCode.value) {
      loadConfigFromLocal(businessTypeCode.value)
    }
  }

  // 监听 menuId 变化
  if (options?.menuId) {
    watch(
      () => options.menuId?.value,
      async (newMenuId) => {
        if (newMenuId) {
          // 优化：不阻塞，先使用默认配置，然后异步加载真实配置
          // 这样页面可以立即渲染，配置加载完成后自动更新
          loadConfigFromBackend(newMenuId).catch(error => {
            console.error('[PatternStrategy] 加载配置失败，使用默认配置:', error)
          })
        }
      },
      { immediate: true }
    )
  }

  // 监听 businessTypeCode 变化（仅当没有 menuId 时）
  watch(
    () => businessTypeCode.value,
    (newCode) => {
      // 如果有 menuId，优先使用 menuId
      if (options?.menuId?.value) {
        return
      }
      if (newCode) {
        loadConfigFromLocal(newCode)
      }
    },
    { immediate: !options?.menuId }
  )

  // 当前模式配置
  const patternConfig = computed(() => configRef.value)

  // ==================== 多视图支持（需要在 currentPattern 之前定义） ====================

  /**
   * 视图列表
   * 
   * 返回当前页面配置的所有视图
   * 如果没有配置视图，返回空数组
   */
  const views = computed<ViewConfig[]>(() => {
    return dataManagementConfigRef.value?.views || []
  })

  /**
   * 当前激活的视图配置
   * 
   * 根据 activeViewId 从 views 中获取对应的视图配置
   * 如果找不到，返回 undefined
   */
  const activeView = computed<ViewConfig | undefined>(() => {
    if (!activeViewId.value || views.value.length === 0) {
      return undefined
    }
    return views.value.find(v => v.id === activeViewId.value)
  })

  // 当前模式（优先使用当前激活视图的 pattern，否则使用页面级别的 pattern）
  const currentPattern = computed(() => {
    // 如果当前激活视图配置了 pattern，优先使用
    if (activeView.value?.pattern) {
      return activeView.value.pattern
    }
    // 否则使用页面级别的 pattern
    return patternConfig.value.pattern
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

  // ==================== 动态配置计算（根据当前激活视图） ====================
  // 
  // 设计原则：
  // 1. 如果视图配置了独立的 pattern，使用该 pattern 对应的默认配置
  // 2. 否则使用页面级别的配置
  // 
  // 这样可以支持不同视图使用不同的模式，而不需要为每个视图保存完整配置

  // 获取当前视图的有效配置（优先使用视图的 pattern 对应的默认配置）
  const effectivePatternConfig = computed(() => {
    // 如果视图配置了独立的 pattern，使用该 pattern 的默认配置
    if (activeView.value?.pattern) {
      const viewPatternDefaults = getPatternDefaults(activeView.pattern)
      // 合并：视图 pattern 的默认配置 + 页面级别的自定义配置
      return {
        ...viewPatternDefaults,
        ...patternConfig.value,
        pattern: activeView.value.pattern  // 确保使用视图的 pattern
      }
    }
    // 否则使用页面级别的配置
    return patternConfig.value
  })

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
    isPatternC.value || effectivePatternConfig.value.rightContentType === 'category-detail'
  )

  // 是否显示双Tab（实体列表 + 分类详情）- 模式C特有
  const showDualTabs = computed(() => 
    isPatternC.value || effectivePatternConfig.value.rightContentType === 'category-detail'
  )

  // 是否支持拖拽（根据当前视图的有效配置）
  const isDragEnabled = computed(() => 
    effectivePatternConfig.value.dragBehavior !== 'none'
  )

  // 当前视图的有效拖拽行为（用于拖拽操作）
  const effectiveDragBehavior = computed(() => 
    effectivePatternConfig.value.dragBehavior
  )

  // 实体来源业务类型（模式C特有，用于加载不同业务类型的实体）
  const entitySourceBusinessType = computed(() => 
    patternConfig.value.entitySourceBusinessType
  )

  // ==================== 多视图支持（其他方法） ====================

  /**
   * 设置激活视图
   * 
   * @param viewId 要激活的视图ID
   */
  const setActiveView = (viewId: string): void => {
    // 验证 viewId 是否存在于 views 中
    const viewExists = views.value.some(v => v.id === viewId)
    if (viewExists) {
      activeViewId.value = viewId
    } else {
      console.warn(`[PatternStrategy] 视图 "${viewId}" 不存在，无法切换`)
    }
  }

  /**
   * 当前视图的左侧树业务类型
   * 
   * 根据当前激活视图的配置返回：
   * - 如果视图配置了 leftTreeBusinessType，返回该值
   * - 如果视图未配置（null/undefined），返回 null（表示使用当前页面的 businessType）
   * - 如果没有视图配置，回退到 entitySourceBusinessType（兼容旧配置）
   * 
   * 用于模式A/B自动填充和模式C跨业务查询
   */
  const currentLeftTreeBusinessType = computed<string | null>(() => {
    // 优先使用当前激活视图的配置
    if (activeView.value) {
      return activeView.value.leftTreeBusinessType || null
    }
    // 回退到 entitySourceBusinessType（兼容旧配置）
    return entitySourceBusinessType.value || null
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
    const behavior = effectiveDragBehavior.value

    switch (behavior) {
      case 'model-category':
        // 模式B：关联实体的模型到分类
        if (!entity.modelId) {
          console.warn('[PatternStrategy] 实体没有关联模型，无法执行 model-category 拖拽')
          return null
        }
        return {
          type: 'model-category',
          modelId: entity.modelId,
          categoryId: category.id
        }

      case 'entity-category':
        // 模式A/C：直接关联实体到分类
        return {
          type: 'entity-category',
          entityId: entity.id,
          categoryId: category.id
        }

      case 'none':
      default:
        // 不支持拖拽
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
    patternConfig,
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
