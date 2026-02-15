/**
 * 配置标准化器
 * 
 * 职责：业务逻辑处理
 * - 过滤掉 enabled: false 的视图
 * - 按 displayOrder 排序
 * - 添加 isDefault 字段
 * - 设置默认值（如 pattern: 'B'）
 * - layout/sections 默认值处理
 * 
 * @see UI/配置架构分析与优化方案.md
 */

import type {
  PageConfig,
  ParsedPageConfig,
  ParsedViewConfig,
  ParsedSectionConfig,
  LayoutConfig,
  SectionConfig,
  PageType
} from './types'
import type { ViewConfig } from '@/types/view-config'

/**
 * 扩展的视图配置接口
 * 包含可选字段：enabled, displayOrder, isDefault, topLevelCategoryId, categorySystemName
 */
/**
 * 扩展的视图配置接口
 * 
 * 包含后端返回的额外字段，这些字段在 ViewConfig 中定义为可选
 */
interface ExtendedViewConfig extends ViewConfig {
  enabled?: boolean
  displayOrder?: number
  isDefault?: boolean
  /** 视图分类体系的根分类ID（见 ViewConfig.topLevelCategoryId 的语义说明） */
  topLevelCategoryId?: number | string | null
  /** 分类体系名称（见 ViewConfig.categorySystemName 的语义说明） */
  categorySystemName?: string
}

/**
 * 配置标准化器类
 * 
 * 职责：业务逻辑处理
 */
export class ConfigNormalizer {
  /**
   * 标准化配置（业务逻辑处理）
   * 处理过滤、排序、默认值等业务逻辑
   * 
   * @param config 解析后的配置
   * @returns 标准化后的配置
   */
  normalize(config: PageConfig): ParsedPageConfig {
    // 0. 处理 pageType：映射后端的大类到前端的子类
    const normalizedPageType = this.normalizePageType(config.pageType, config.config)

    // 1. 处理 views：过滤、排序、添加 isDefault 字段
    const normalizedViews = this.normalizeViews(config.config.views || [])

    // 2. 处理 layout：提供默认值
    const normalizedLayout = this.normalizeLayout(config.config.layout)

    // 3. 处理 sections：提供默认值
    const normalizedSections = this.normalizeSections(config.config.sections || [])

    return {
      pageType: normalizedPageType,
      pageName: config.config.pageName || '未命名页面',
      views: normalizedViews,
      defaultViewId: config.config.defaultView || (normalizedViews.length > 0 ? normalizedViews[0].id : undefined),
      layout: normalizedLayout,
      sections: normalizedSections
    }
  }

  /**
   * 标准化页面类型
   * 将后端的大类（如 data_management）映射为前端的子类（如 multi-tab-data-management）
   * 
   * @todo 临时方案：当前使用硬编码映射逻辑
   * - 需要统一前后端的 pageType 命名规范
   * - 需要采用注册机制实现页面类型映射，支持动态扩展
   * - 注册机制应该支持：
   *   1. 页面类型注册（后端类型 -> 前端类型）
   *   2. 页面组件注册（前端类型 -> 组件路径）
   *   3. 类型判断规则注册（根据配置内容自动判断类型）
   * 
   * @param pageType 后端返回的页面类型
   * @param config 配置内容（用于判断具体类型）
   * @returns 标准化后的页面类型
   */
  private normalizePageType(pageType: string, config: Record<string, any>): PageType {
    // 如果已经是前端支持的页面类型，直接返回（不进行自动转换，让验证器检查配置错误）
    const frontendPageTypes: PageType[] = ['multi-tab-data-management', 'single-pattern-page', 'mixed-pattern-dashboard']
    if (frontendPageTypes.includes(pageType as PageType)) {
      return pageType as PageType
    }

    // TODO: 临时映射逻辑，未来应使用注册机制
    // 映射后端大类到前端子类
    switch (pageType) {
      case 'data_management':
        // 根据配置内容判断具体类型
        // 如果有 sections 且数量 > 0，则是 mixed-pattern-dashboard
        if (config.sections && Array.isArray(config.sections) && config.sections.length > 0) {
          return 'mixed-pattern-dashboard'
        }
        // 如果有 views 且数量 > 0，则是 multi-tab-data-management
        if (config.views && Array.isArray(config.views) && config.views.length > 0) {
          return 'multi-tab-data-management'
        }
        // 如果既没有 views 也没有 sections，说明是旧配置（创建时还没有多Tab功能）
        // 映射为 single-pattern-page（单模式页面）
        return 'single-pattern-page'
      
      default:
        // 未知类型，默认映射为 multi-tab-data-management
        console.warn(`[ConfigNormalizer] 未知的页面类型: ${pageType}，默认映射为 multi-tab-data-management`)
        return 'multi-tab-data-management'
    }
  }

  /**
   * 标准化视图配置
   * 
   * @param views 视图配置数组
   * @returns 标准化后的视图配置数组
   */
  private normalizeViews(views: ViewConfig[]): ParsedViewConfig[] {
    if (!views || !Array.isArray(views)) {
      return []
    }

    // 将 ViewConfig 转换为 ExtendedViewConfig
    const extendedViews = views as ExtendedViewConfig[]
    const originalCount = extendedViews.length

    // 过滤掉禁用的视图（enabled !== false 表示启用）
    const enabledViews = extendedViews.filter(v => v.enabled !== false)

    // 如果所有视图都被禁用，记录警告（但不在标准化阶段抛出错误，让验证阶段处理）
    if (originalCount > 0 && enabledViews.length === 0) {
      console.warn(`[ConfigNormalizer] 配置中有 ${originalCount} 个视图，但全部被禁用（enabled: false）`)
    }

    // 按显示顺序排序（displayOrder 越小越靠前）
    const sortedViews = enabledViews.sort((a, b) => {
      const orderA = a.displayOrder ?? 0
      const orderB = b.displayOrder ?? 0
      return orderA - orderB
    })

    // 转换为解析后的格式
    return sortedViews.map((v, index) => {
      // 如果显式设置了 isDefault，使用显式值
      // 否则，只有第一个视图才默认为默认视图
      const isDefault = v.isDefault === true || (v.isDefault === undefined && index === 0)

      // 自动计算分类类型代码，增加回退逻辑以支持旧配置
      // 优先级：视图级分类代码 > 视图级通用分类代码 > 视图级业务类型 > 页面级业务类型
      const categoryTypeCode = (v as any).leftTreeCategoryTypeCode || 
                              (v as any).categoryTypeCode || 
                              v.leftTreeBusinessType || 
                              (config as any).config?.businessType || 
                              undefined

      // 调试日志：检查原始视图配置是否包含第一级别分类字段和右侧业务类型
      if (index === 0) {
        console.log('[ConfigNormalizer] 处理第一个视图配置:', {
          viewId: v.id,
          viewName: v.name,
          computedCategoryTypeCode: categoryTypeCode,
          allKeys: Object.keys(v)
        })
      }

      return {
        id: v.id,
        name: v.name,
        pattern: v.pattern || 'B', // 默认使用模式B
        leftTreeBusinessType: v.leftTreeBusinessType || undefined,
        leftTreeCategoryTypeCode: categoryTypeCode,
        categoryTypeCode: (v as any).categoryTypeCode || undefined,
        rightContentBusinessType: (v as any).rightContentBusinessType || (config as any).config?.businessType || undefined,
        isDefault,
        // 保留第一级别分类相关字段
        topLevelCategoryId: (v as any).topLevelCategoryId,
        categorySystemName: (v as any).categorySystemName,
        // 默认显示的列（业务基础字段 ID 或 fieldCode 列表）
        defaultDisplayFields: Array.isArray((v as any).defaultDisplayFields)
          ? (v as any).defaultDisplayFields.map((id: any) => String(id))
          : undefined,
        // 保留列别名配置
        aliasOption: Array.isArray((v as any).aliasOption) ? (v as any).aliasOption : undefined
      }
    })
  }

  /**
   * 标准化布局配置
   * 
   * @param layout 布局配置
   * @returns 标准化后的布局配置
   */
  private normalizeLayout(layout?: any): LayoutConfig {
    if (!layout) {
      // 返回默认布局配置
      return {
        type: 'left-tree-right-list',
        leftWidth: '300px',
        rightWidth: 'auto'
      }
    }

    return {
      type: layout.type || 'left-tree-right-list',
      leftWidth: layout.leftWidth || '300px',
      rightWidth: layout.rightWidth || 'auto'
    }
  }

  /**
   * 标准化区域配置
   * 
   * @param sections 区域配置数组
   * @returns 标准化后的区域配置数组
   */
  private normalizeSections(sections?: SectionConfig[]): ParsedSectionConfig[] {
    if (!sections || !Array.isArray(sections)) {
      return []
    }

    return sections.map(s => ({
      id: s.sectionId,
      name: s.sectionName,
      type: s.sectionType,
      pattern: s.pattern,
      position: s.position,
      config: s.config
    }))
  }
}
