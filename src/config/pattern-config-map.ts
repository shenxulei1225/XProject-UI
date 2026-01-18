/**
 * 模式配置映射
 * 
 * 定义架构模式配置的获取和更新逻辑
 * 
 * 配置来源：system_page_config 表（后端存储）
 * 适用范围：仅数据管理页面
 * 
 * @see XProject/.kiro/specs/architecture-pattern-alignment/design.md
 * @see XProject/.kiro/specs/multi-view-architecture/design.md
 */

import type { PatternConfig, ArchitecturePattern } from '@/types/pattern-config'
import { PageConfigApi, PAGE_TYPE_DATA_MANAGEMENT } from '@/api/system/pageConfig'
import type { DataManagementConfig } from '@/api/system/pageConfig'
import type { ViewConfig } from '@/types/view-config'

/**
 * 默认模式配置（模式B）
 * 当页面未配置时使用此默认配置
 * 
 * 注意：Pattern 仅适用于数据管理页面
 */
export const DEFAULT_PATTERN_CONFIG: PatternConfig = {
  pattern: 'B',
  leftTreeType: 'category-model',
  rightContentType: 'entity-list',
  dragBehavior: 'model-category',
  addChildBehavior: 'category',
  showModelManage: true,
  showDeviceTypeSelect: true,
  categoryDrawerEntityMode: false
}

/**
 * 模式到配置的映射
 * 
 * 根据模式标识返回对应的默认配置
 */
const PATTERN_DEFAULTS: Record<ArchitecturePattern, Partial<PatternConfig>> = {
  // 模式A: Category-Entity 分类查看（手动一个个分类）
  A: {
    pattern: 'A',
    leftTreeType: 'category',
    rightContentType: 'entity-list',
    dragBehavior: 'entity-category',
    addChildBehavior: 'category',
    showModelManage: false,
    showDeviceTypeSelect: false,
    categoryDrawerEntityMode: false
  },
  // 模式B: Category-Model-Entity 三层（极速分类）
  B: {
    pattern: 'B',
    leftTreeType: 'category-model',
    rightContentType: 'entity-list',
    dragBehavior: 'model-category',
    addChildBehavior: 'category',
    showModelManage: true,
    showDeviceTypeSelect: true,
    categoryDrawerEntityMode: false
  },
  // 模式C: Category即Entity（分类即实体）
  C: {
    pattern: 'C',
    leftTreeType: 'category',
    rightContentType: 'entity-list-with-detail',
    dragBehavior: 'entity-category',
    addChildBehavior: 'entity-category',
    showModelManage: true,
    showDeviceTypeSelect: true,
    categoryDrawerEntityMode: true
  },
  // 模式D: Entity-Entity 业务关联
  D: {
    pattern: 'D',
    leftTreeType: 'category',
    rightContentType: 'relation-list',
    dragBehavior: 'none',
    addChildBehavior: 'category',
    showModelManage: false,
    showDeviceTypeSelect: false,
    categoryDrawerEntityMode: false
  }
}

/**
 * 配置缓存
 * 
 * 缓存已获取的页面配置，避免重复请求
 * key: menuId
 * value: PatternConfig
 */
const configCache = new Map<number, PatternConfig>()

/**
 * 完整配置缓存
 * 
 * 缓存完整的 DataManagementConfig（包含视图信息）
 * key: menuId
 * value: DataManagementConfig | null
 */
const fullConfigCache = new Map<number, DataManagementConfig | null>()

// ==================== 配置兼容层 ====================

/**
 * 旧配置格式接口（用于类型检查）
 * 
 * @deprecated 仅用于兼容旧配置格式
 */
interface LegacyDataManagementConfig {
  pattern?: 'A' | 'B' | 'C' | 'D'
  entitySourceBusinessType?: string
  leftTreeType?: string
  rightContentType?: string
  dragBehavior?: string
  addChildBehavior?: string
  showModelManage?: boolean
  showDeviceTypeSelect?: boolean
  categoryDrawerEntityMode?: boolean
  views?: ViewConfig[]
  defaultView?: string
  leftTreeBusinessType?: string
}

/**
 * 标准化配置格式
 * 
 * 将旧配置格式转换为新格式，处理以下兼容性问题：
 * 1. 将 entitySourceBusinessType 转换为 leftTreeBusinessType
 * 2. 如果没有 views 数组但有 entitySourceBusinessType，自动创建默认视图
 * 
 * @param config 原始配置（可能是旧格式或新格式）
 * @returns 标准化后的配置
 * 
 * @example
 * // 旧格式配置
 * const oldConfig = { pattern: 'C', entitySourceBusinessType: 'region' }
 * const normalized = normalizeConfig(oldConfig)
 * // 结果: { pattern: 'C', leftTreeBusinessType: 'region', views: [...] }
 */
export function normalizeConfig(config: LegacyDataManagementConfig | DataManagementConfig): DataManagementConfig {
  // 如果配置为空，返回空对象
  if (!config) {
    return {} as DataManagementConfig
  }

  // 创建配置副本，避免修改原对象
  const normalized: DataManagementConfig = { ...config } as DataManagementConfig

  // 兼容性处理1：将 entitySourceBusinessType 转换为 leftTreeBusinessType
  if ('entitySourceBusinessType' in config && config.entitySourceBusinessType) {
    // 如果新字段不存在，使用旧字段的值
    if (!normalized.leftTreeBusinessType) {
      normalized.leftTreeBusinessType = config.entitySourceBusinessType
    }
    // 保留旧字段用于向后兼容（某些旧代码可能仍在使用）
    // 但在新代码中应该使用 leftTreeBusinessType
  }

  // 兼容性处理2：如果没有 views 数组但有 leftTreeBusinessType，自动创建默认视图
  if (!normalized.views && normalized.leftTreeBusinessType && normalized.pattern) {
    normalized.views = [{
      id: 'default',
      name: '默认视图',
      leftTreeBusinessType: normalized.leftTreeBusinessType,
      pattern: normalized.pattern
    }]
    normalized.defaultView = 'default'
  }

  // 兼容性处理3：确保 views 数组中的视图也使用新字段名
  if (normalized.views && Array.isArray(normalized.views)) {
    normalized.views = normalized.views.map(view => {
      const normalizedView: ViewConfig = { ...view }
      // 如果视图中使用了旧字段名（理论上不应该，但以防万一）
      if ('entitySourceBusinessType' in view && (view as any).entitySourceBusinessType) {
        if (!normalizedView.leftTreeBusinessType) {
          normalizedView.leftTreeBusinessType = (view as any).entitySourceBusinessType
        }
      }
      return normalizedView
    })
  }

  return normalized
}

/**
 * 根据模式标识获取默认配置
 * 
 * @param pattern 模式标识 (A/B/C/D)
 * @returns 模式配置
 */
export function getPatternDefaults(pattern: ArchitecturePattern): PatternConfig {
  const defaults = PATTERN_DEFAULTS[pattern]
  if (!defaults) {
    console.warn(`[PatternConfig] 未知模式 "${pattern}"，使用默认配置（模式B）`)
    return { ...DEFAULT_PATTERN_CONFIG }
  }
  return { ...DEFAULT_PATTERN_CONFIG, ...defaults }
}

/**
 * 获取页面的模式配置
 * 
 * 配置来源：system_page_config 表（后端存储）
 * 适用范围：仅数据管理页面
 * 
 * 此函数会自动处理配置兼容性：
 * - 将旧字段名 entitySourceBusinessType 转换为 leftTreeBusinessType
 * - 为没有 views 数组的配置自动创建默认视图
 * 
 * @param menuId 菜单ID
 * @param useCache 是否使用缓存，默认 true
 * @returns 模式配置
 */
export async function getPatternConfigByMenuId(
  menuId: number,
  useCache: boolean = true
): Promise<PatternConfig> {
  // 检查缓存
  if (useCache && configCache.has(menuId)) {
    return configCache.get(menuId)!
  }

  let config = { ...DEFAULT_PATTERN_CONFIG }

  try {
    const pageConfig = await PageConfigApi.getPageConfigByMenuId(menuId)
    if (pageConfig?.pageType === PAGE_TYPE_DATA_MANAGEMENT && pageConfig?.config) {
      // 使用 normalizeConfig 处理配置兼容性
      const dmConfig = normalizeConfig(pageConfig.config as DataManagementConfig)
      
      // 如果有 pattern，先获取该模式的默认配置
      if (dmConfig.pattern) {
        config = getPatternDefaults(dmConfig.pattern)
      }
      
      // 然后用后端配置覆盖
      config = {
        ...config,
        pattern: dmConfig.pattern || config.pattern,
        leftTreeType: dmConfig.leftTreeType || config.leftTreeType,
        rightContentType: dmConfig.rightContentType || config.rightContentType,
        dragBehavior: dmConfig.dragBehavior || config.dragBehavior,
        addChildBehavior: dmConfig.addChildBehavior || config.addChildBehavior,
        showModelManage: dmConfig.showModelManage ?? config.showModelManage,
        showDeviceTypeSelect: dmConfig.showDeviceTypeSelect ?? config.showDeviceTypeSelect,
        categoryDrawerEntityMode: dmConfig.categoryDrawerEntityMode ?? false,
        // 使用新字段名 leftTreeBusinessType，同时保持向后兼容
        entitySourceBusinessType: dmConfig.leftTreeBusinessType || dmConfig.entitySourceBusinessType
      }
    }
  } catch (error) {
    console.warn(`[PatternConfig] 获取页面配置失败 (menuId=${menuId}):`, error)
  }

  // 更新缓存
  configCache.set(menuId, config)

  return config
}

/**
 * 获取页面的完整数据管理配置（包含视图信息）
 * 
 * 与 getPatternConfigByMenuId 不同，此函数返回完整的 DataManagementConfig，
 * 包括 views 数组和 defaultView 等多视图相关配置。
 * 
 * @param menuId 菜单ID
 * @param useCache 是否使用缓存，默认 true
 * @returns 完整的数据管理配置，如果不存在返回 null
 */
export async function getDataManagementConfigByMenuId(
  menuId: number,
  useCache: boolean = true
): Promise<DataManagementConfig | null> {
  // 检查缓存
  if (useCache && fullConfigCache.has(menuId)) {
    return fullConfigCache.get(menuId)!
  }

  try {
    const pageConfig = await PageConfigApi.getPageConfigByMenuId(menuId)
    let result: DataManagementConfig | null = null
    
    if (pageConfig?.pageType === PAGE_TYPE_DATA_MANAGEMENT && pageConfig?.config) {
      // 使用 normalizeConfig 处理配置兼容性
      result = normalizeConfig(pageConfig.config as DataManagementConfig)
    }
    
    // 更新缓存
    fullConfigCache.set(menuId, result)
    return result
  } catch (error) {
    console.warn(`[PatternConfig] 获取数据管理配置失败 (menuId=${menuId}):`, error)
    return null
  }
}

/**
 * 更新页面的模式配置
 * 
 * @param menuId 菜单ID
 * @param pattern 新的模式标识
 */
export async function updatePagePatternConfig(
  menuId: number,
  pattern: ArchitecturePattern
): Promise<void> {
  try {
    // 获取当前配置
    const currentPageConfig = await PageConfigApi.getPageConfigByMenuId(menuId)
    
    // 获取新模式的默认配置
    const patternDefaults = getPatternDefaults(pattern)
    
    // 合并配置：保留当前配置中的自定义值，更新模式相关的值
    const newConfig: DataManagementConfig = {
      ...(currentPageConfig?.config as DataManagementConfig || {}),
      pattern: patternDefaults.pattern,
      leftTreeType: patternDefaults.leftTreeType,
      rightContentType: patternDefaults.rightContentType,
      dragBehavior: patternDefaults.dragBehavior,
      addChildBehavior: patternDefaults.addChildBehavior,
      showModelManage: patternDefaults.showModelManage,
      showDeviceTypeSelect: patternDefaults.showDeviceTypeSelect,
      categoryDrawerEntityMode: patternDefaults.categoryDrawerEntityMode
    }

    // 如果页面配置不存在，创建新配置
    if (!currentPageConfig) {
      await PageConfigApi.savePageConfig({
        menuId,
        pageType: PAGE_TYPE_DATA_MANAGEMENT,
        config: newConfig
      })
    } else {
      // 更新配置
      await PageConfigApi.updatePageConfigContent({
        menuId,
        config: newConfig
      })
    }

    // 清除缓存
    configCache.delete(menuId)
  } catch (error) {
    console.error(`[PatternConfig] 更新页面配置失败 (menuId=${menuId}):`, error)
    throw error
  }
}

/**
 * 清除配置缓存
 * 
 * @param menuId 菜单ID，不传则清除所有缓存
 */
export function clearPatternConfigCache(menuId?: number): void {
  if (menuId !== undefined) {
    configCache.delete(menuId)
    fullConfigCache.delete(menuId)
  } else {
    configCache.clear()
    fullConfigCache.clear()
  }
}

/**
 * 检查是否有缓存的配置
 * 
 * @param menuId 菜单ID
 * @returns 是否有缓存
 */
export function hasPatternConfigCache(menuId: number): boolean {
  return configCache.has(menuId)
}

// ==================== 兼容性函数（过渡期使用） ====================

/**
 * 兼容性映射表
 * 
 * @deprecated 请使用 getPatternConfigByMenuId 替代
 * 
 * 注意：这个映射表仅用于过渡期兼容，新代码应该使用 getPatternConfigByMenuId
 */
export const PATTERN_CONFIG_MAP: Record<string, PatternConfig> = {
  equipment: getPatternDefaults('B'),  // 设备管理 -> 模式B
  region: getPatternDefaults('C'),     // 区域管理 -> 模式C
  personnel: getPatternDefaults('A')   // 人员管理 -> 模式A
}

/**
 * 根据业务类型代码获取模式配置
 * 
 * @deprecated 请使用 getPatternConfigByMenuId 替代
 * @param businessTypeCode 业务类型代码
 * @returns 模式配置
 */
export function getPatternConfig(businessTypeCode: string): PatternConfig {
  // 使用 Object.hasOwn 避免原型链污染问题
  if (!Object.hasOwn(PATTERN_CONFIG_MAP, businessTypeCode)) {
    console.warn(`[PatternConfig] 未找到业务类型 "${businessTypeCode}" 的配置，使用默认配置（模式B）`)
    return { ...DEFAULT_PATTERN_CONFIG }
  }
  
  return PATTERN_CONFIG_MAP[businessTypeCode]
}

/**
 * 检查业务类型是否有配置
 * 
 * @deprecated 请使用 getPatternConfigByMenuId 替代
 * @param businessTypeCode 业务类型代码
 * @returns 是否有配置
 */
export function hasPatternConfig(businessTypeCode: string): boolean {
  // 使用 Object.hasOwn 避免原型链污染问题
  return Object.hasOwn(PATTERN_CONFIG_MAP, businessTypeCode)
}

/**
 * 获取所有已配置的业务类型代码
 * 
 * @deprecated 请使用 PageConfigApi.getPageConfigListByPageType 替代
 * @returns 业务类型代码数组
 */
export function getConfiguredBusinessTypes(): string[] {
  return Object.keys(PATTERN_CONFIG_MAP)
}
