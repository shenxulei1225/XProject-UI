/**
 * 模板引擎核心类
 * 
 * 负责解析页面配置、生成页面组件、加载数据
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md
 */

import { ConfigParser } from './ConfigParser'
import { ConfigCache } from './ConfigCache'
import { PageConfigApi } from '@/api/system/pageConfig'
import type { PageConfig, ParsedPageConfig, PageType } from './types'
import { extractUserFriendlyMessage, getErrorMessage } from './ErrorMessages'

/**
 * 页面组件路径映射
 */
const PAGE_COMPONENT_PATHS = {
  'multi-tab-data-management': '@/views/dynamicBusiness/pages/MultiTabDataManagementPage.vue',
  'single-pattern-page': '@/views/dynamicBusiness/pages/SinglePatternPage.vue',
  'mixed-pattern-dashboard': '@/views/dynamicBusiness/pages/MixedPatternDashboard.vue'
} as const

/**
 * 模板引擎类
 * 
 * 职责：
 * - 加载页面配置（从后端API）
 * - 解析页面配置（使用ConfigParser）
 * - 验证配置有效性
 * - 获取页面组件路径（根据pageType）
 * - 管理配置缓存
 */
export class TemplateEngine {
  private configParser: ConfigParser
  private configCache: ConfigCache

  constructor() {
    this.configParser = new ConfigParser()
    this.configCache = new ConfigCache() // 默认 5 分钟 TTL
  }

  /**
   * 解析页面配置
   * 
   * 完整流程：
   * 1. 检查缓存
   * 2. 如果缓存存在且未过期，直接返回
   * 3. 否则，加载PageConfig（从后端API）
   * 4. 解析配置（使用ConfigParser）
   * 5. 验证配置（使用ConfigParser.validate）
   * 6. 缓存解析结果
   * 
   * @param menuId 菜单ID
   * @returns 解析后的页面配置
   * @throws {Error} 配置加载失败、解析失败或验证失败时抛出异常
   */
  async parseConfig(menuId: number): Promise<ParsedPageConfig> {
    // 1. 检查缓存
    const cached = this.configCache.get(menuId)
    if (cached) {
      console.log(`[TemplateEngine] 使用缓存的配置，menuId: ${menuId}`)
      return cached
    }

    // 2. 加载PageConfig
    const pageConfig = await this.loadPageConfig(menuId)

    // 3. 解析配置
    const parsed = this.configParser.parse(pageConfig)

    // 4. 验证配置
    this.validateConfig(parsed)

    // 5. 缓存解析结果
    this.configCache.set(menuId, parsed)
    console.log(`[TemplateEngine] 配置已缓存，menuId: ${menuId}`)

    return parsed
  }

  /**
   * 获取页面组件路径
   * 
   * 根据pageType返回对应的页面组件路径
   * 调用方可以使用Vue的defineAsyncComponent动态加载组件
   * 
   * @param config 解析后的页面配置
   * @returns 组件路径
   * @throws {Error} 不支持的页面类型时抛出异常
   */
  getComponentPath(config: ParsedPageConfig): string {
    const path = PAGE_COMPONENT_PATHS[config.pageType]
    
    if (!path) {
      throw new Error(getErrorMessage('COMPONENT_LOAD_ERROR'))
    }
    
    return path
  }

  /**
   * 加载页面配置
   * 
   * 从后端API加载PageConfig，支持自动重试机制
   * 
   * @param menuId 菜单ID
   * @param retries 重试次数，默认2次
   * @returns 页面配置
   * @throws {Error} 配置不存在或加载失败时抛出异常
   */
  async loadPageConfig(menuId: number, retries: number = 2): Promise<PageConfig> {
    let lastError: Error | null = null
    
    for (let i = 0; i <= retries; i++) {
      try {
        const response = await PageConfigApi.getPageConfigByMenuId(menuId)
        
        if (!response) {
          throw new Error(getErrorMessage('CONFIG_PARSE_ERROR'))
        }

        // 页面类型映射：将后端返回的类型映射到模板引擎支持的类型
        const pageTypeMap: Record<string, PageType> = {
          'data_management': 'multi-tab-data-management',
          'multi-tab-data-management': 'multi-tab-data-management',
          'single-pattern-page': 'single-pattern-page',
          'mixed-pattern-dashboard': 'mixed-pattern-dashboard'
        }
        
        const mappedPageType = pageTypeMap[response.pageType] || response.pageType as PageType
        
        // 如果类型被映射，记录日志
        if (pageTypeMap[response.pageType] && pageTypeMap[response.pageType] !== response.pageType) {
          console.log(`[TemplateEngine] 页面类型映射: ${response.pageType} -> ${mappedPageType}`)
        }
        
        // 如果类型不在映射表中，记录警告（ConfigParser 会验证并抛出错误）
        if (!pageTypeMap[response.pageType]) {
          console.warn(`[TemplateEngine] 未知的页面类型: ${response.pageType}，将使用原始值`)
        }

        // 将后端响应转换为PageConfig格式
        const pageConfig: PageConfig = {
          pageType: mappedPageType,
          config: response.config
        }

        // 如果之前有重试，记录成功信息
        if (i > 0) {
          console.log(`[TemplateEngine] 加载页面配置成功 (第 ${i + 1} 次尝试)`)
        }

        return pageConfig
      } catch (error) {
        lastError = error as Error
        console.error(`[TemplateEngine] 加载页面配置失败 (尝试 ${i + 1}/${retries + 1}):`, error)
        
        // 如果不是最后一次尝试，等待后重试（指数退避）
        if (i < retries) {
          const delay = 1000 * (i + 1) // 1秒、2秒、3秒...
          console.log(`[TemplateEngine] ${delay}ms 后重试...`)
          await new Promise(resolve => setTimeout(resolve, delay))
        }
      }
    }
    
    // 所有重试都失败，抛出错误
    throw new Error(extractUserFriendlyMessage(lastError))
  }

  /**
   * 验证配置
   * 
   * 委托给ConfigParser进行验证
   * 
   * @param config 解析后的配置
   * @throws {Error} 配置验证失败时抛出异常
   */
  validateConfig(config: ParsedPageConfig): void {
    try {
      this.configParser.validate(config)
    } catch (error) {
      console.error('[TemplateEngine] 配置验证失败:', error)
      throw error
    }
  }

  /**
   * 获取默认视图
   * 
   * 委托给ConfigParser获取默认视图
   * 
   * @param config 解析后的配置
   * @returns 默认视图，如果没有视图返回null
   */
  getDefaultView(config: ParsedPageConfig) {
    return this.configParser.getDefaultView(config)
  }

  /**
   * 根据ID获取视图
   * 
   * 委托给ConfigParser根据ID查找视图
   * 
   * @param config 解析后的配置
   * @param viewId 视图ID
   * @returns 视图配置，如果不存在返回null
   */
  getViewById(config: ParsedPageConfig, viewId: string) {
    return this.configParser.getViewById(config, viewId)
  }

  /**
   * 根据ID获取区域
   * 
   * 委托给ConfigParser根据ID查找区域
   * 
   * @param config 解析后的配置
   * @param sectionId 区域ID
   * @returns 区域配置，如果不存在返回null
   */
  getSectionById(config: ParsedPageConfig, sectionId: string) {
    return this.configParser.getSectionById(config, sectionId)
  }

  /**
   * 清除配置缓存
   * 
   * @param menuId 菜单ID，如果不提供则清除所有缓存
   */
  clearCache(menuId?: number): void {
    this.configCache.clear(menuId)
    if (menuId !== undefined) {
      console.log(`[TemplateEngine] 已清除缓存，menuId: ${menuId}`)
    } else {
      console.log('[TemplateEngine] 已清除所有缓存')
    }
  }

  /**
   * 获取缓存统计信息
   * 
   * @returns 缓存统计信息
   */
  getCacheStats() {
    return this.configCache.getStats()
  }

  /**
   * 清理过期的缓存
   * 
   * @returns 清理的缓存项数量
   */
  cleanExpiredCache(): number {
    const count = this.configCache.cleanExpired()
    if (count > 0) {
      console.log(`[TemplateEngine] 已清理 ${count} 个过期缓存`)
    }
    return count
  }
}
