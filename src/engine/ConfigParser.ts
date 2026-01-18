/**
 * 配置解析器
 * 
 * 负责解析 PageConfig JSON，提取页面元数据
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md
 */

import type {
  PageConfig,
  ParsedPageConfig,
  ParsedViewConfig,
  ParsedSectionConfig,
  LayoutConfig,
  SectionConfig
} from './types'
import type { ViewConfig } from '@/types/view-config'

/**
 * 扩展的视图配置接口
 * 包含可选字段：enabled, displayOrder, isDefault
 */
interface ExtendedViewConfig extends ViewConfig {
  enabled?: boolean
  displayOrder?: number
  isDefault?: boolean
}
import { getErrorMessage } from './ErrorMessages'

/**
 * 配置解析器类
 * 
 * 职责：
 * - 解析 PageConfig JSON
 * - 提取页面类型、视图、布局、区域等配置
 * - 验证配置的有效性
 * - 处理默认值
 */
export class ConfigParser {
  /**
   * 解析页面配置
   * 
   * @param pageConfig 原始页面配置
   * @returns 解析后的页面配置
   * @throws {Error} 配置格式错误时抛出异常
   */
  parse(pageConfig: PageConfig): ParsedPageConfig {
    if (!pageConfig) {
      throw new Error(getErrorMessage('CONFIG_PARSE_ERROR'))
    }

    if (!pageConfig.pageType) {
      throw new Error(getErrorMessage('PAGE_TYPE_MISSING'))
    }

    if (!pageConfig.config) {
      throw new Error(getErrorMessage('CONFIG_PARSE_ERROR'))
    }

    return {
      pageType: pageConfig.pageType,
      pageName: pageConfig.config.pageName || '未命名页面',
      views: this.parseViews(pageConfig.config.views),
      defaultViewId: pageConfig.config.defaultView,
      layout: this.parseLayout(pageConfig.config.layout),
      sections: this.parseSections(pageConfig.config.sections)
    }
  }

  /**
   * 解析视图配置
   * 
   * @param views 视图配置数组
   * @returns 解析后的视图配置数组
   */
  parseViews(views?: ViewConfig[]): ParsedViewConfig[] {
    if (!views || !Array.isArray(views)) {
      return []
    }

    // 将 ViewConfig 转换为 ExtendedViewConfig
    const extendedViews = views as ExtendedViewConfig[]

    // 过滤掉禁用的视图（enabled !== false 表示启用）
    const enabledViews = extendedViews.filter(v => v.enabled !== false)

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
      
      return {
        id: v.id,
        name: v.name,
        pattern: v.pattern || 'B', // 默认使用模式B
        leftTreeBusinessType: v.leftTreeBusinessType,
        isDefault
      }
    })
  }

  /**
   * 解析布局配置
   * 
   * @param layout 布局配置
   * @returns 解析后的布局配置
   */
  parseLayout(layout?: any): LayoutConfig {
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
   * 解析区域配置（大屏/驾驶舱）
   * 
   * @param sections 区域配置数组
   * @returns 解析后的区域配置数组
   */
  parseSections(sections?: SectionConfig[]): ParsedSectionConfig[] {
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

  /**
   * 验证解析后的配置
   * 
   * @param config 解析后的配置
   * @throws {Error} 配置验证失败时抛出异常
   */
  validate(config: ParsedPageConfig): void {
    // 验证页面类型
    const validPageTypes = ['multi-tab-data-management', 'single-pattern-page', 'mixed-pattern-dashboard']
    if (!validPageTypes.includes(config.pageType)) {
      throw new Error(`不支持的页面类型: ${config.pageType}`)
    }

    // 验证多Tab页面必须有视图
    if (config.pageType === 'multi-tab-data-management') {
      if (!config.views || config.views.length === 0) {
        throw new Error('多Tab页面必须至少包含1个视图')
      }
    }

    // 验证每个视图必须有pattern
    if (config.views && config.views.length > 0) {
      config.views.forEach(view => {
        if (!view.pattern) {
          throw new Error(`视图"${view.name}"缺少 pattern 字段`)
        }

        // 验证 pattern 的有效性
        const validPatterns = ['A', 'B', 'C', 'D']
        if (!validPatterns.includes(view.pattern)) {
          throw new Error(`视图"${view.name}"的 pattern 无效: ${view.pattern}`)
        }
      })
    }

    // 验证默认视图ID是否存在
    if (config.defaultViewId) {
      const defaultView = config.views.find(v => v.id === config.defaultViewId)
      if (!defaultView) {
        throw new Error(`默认视图ID "${config.defaultViewId}" 不存在于视图列表中`)
      }
    }

    // 验证混合模式页面必须有区域配置
    if (config.pageType === 'mixed-pattern-dashboard') {
      if (!config.sections || config.sections.length === 0) {
        throw new Error('混合模式页面必须至少包含1个区域')
      }
    }

    // 验证区域配置
    if (config.sections && config.sections.length > 0) {
      config.sections.forEach(section => {
        // 验证区域类型
        const validSectionTypes = ['stat-card', 'chart', 'list', 'tree', 'map']
        if (!validSectionTypes.includes(section.type)) {
          throw new Error(`区域"${section.name}"的类型无效: ${section.type}`)
        }

        // 验证区域位置
        if (!section.position) {
          throw new Error(`区域"${section.name}"缺少位置配置`)
        }

        const { row, col, rowSpan, colSpan } = section.position
        if (row < 0 || col < 0 || rowSpan <= 0 || colSpan <= 0) {
          throw new Error(`区域"${section.name}"的位置配置无效`)
        }
      })
    }
  }

  /**
   * 获取默认视图
   * 
   * @param config 解析后的配置
   * @returns 默认视图，如果没有视图返回 null
   */
  getDefaultView(config: ParsedPageConfig): ParsedViewConfig | null {
    if (!config.views || config.views.length === 0) {
      return null
    }

    // 如果指定了默认视图ID，返回对应的视图
    if (config.defaultViewId) {
      const defaultView = config.views.find(v => v.id === config.defaultViewId)
      if (defaultView) {
        return defaultView
      }
    }

    // 否则返回第一个标记为默认的视图
    const markedDefaultView = config.views.find(v => v.isDefault)
    if (markedDefaultView) {
      return markedDefaultView
    }

    // 如果都没有，返回第一个视图
    return config.views[0]
  }

  /**
   * 根据ID获取视图
   * 
   * @param config 解析后的配置
   * @param viewId 视图ID
   * @returns 视图配置，如果不存在返回 null
   */
  getViewById(config: ParsedPageConfig, viewId: string): ParsedViewConfig | null {
    if (!config.views || config.views.length === 0) {
      return null
    }

    return config.views.find(v => v.id === viewId) || null
  }

  /**
   * 根据ID获取区域
   * 
   * @param config 解析后的配置
   * @param sectionId 区域ID
   * @returns 区域配置，如果不存在返回 null
   */
  getSectionById(config: ParsedPageConfig, sectionId: string): ParsedSectionConfig | null {
    if (!config.sections || config.sections.length === 0) {
      return null
    }

    return config.sections.find(s => s.id === sectionId) || null
  }
}
