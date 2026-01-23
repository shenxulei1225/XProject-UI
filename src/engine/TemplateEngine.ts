/**
 * 模板引擎核心类
 * 
 * 统一入口，协调各处理步骤
 * 
 * 职责：
 * - 协调配置处理流程（解析 → 标准化 → 验证 → 提取模式配置）
 * - 获取页面组件路径（根据pageType）
 * 
 * @see UI/配置架构分析与优化方案.md
 */

import { ConfigParser } from './ConfigParser'
import { ConfigNormalizer } from './ConfigNormalizer'
import { ConfigValidator } from './ConfigValidator'
import { PatternConfigExtractor } from './PatternConfigExtractor'
import type { ParsedPageConfig } from './types'
import type { PatternConfig } from '@/types/pattern-config'
import type { PageConfigRespVO } from '@/api/system/pageConfig'
import { getErrorMessage } from './ErrorMessages'

/**
 * 页面组件路径映射
 * 
 * @todo 临时方案：当前使用硬编码映射
 * - 需要采用注册机制实现页面组件动态注册
 * - 注册机制应该支持：
 *   1. 页面组件注册（pageType -> 组件路径）
 *   2. 组件懒加载配置
 *   3. 组件加载错误处理
 *   4. 支持动态注册新页面类型，无需修改核心代码
 */
const PAGE_COMPONENT_PATHS: Record<string, string> = {
  'multi-tab-data-management': '@/engine/pages/MultiTabDataManagementPage.vue',
  'single-pattern-page': '@/engine/pages/SinglePatternPage.vue',
  'mixed-pattern-dashboard': '@/engine/pages/MixedPatternDashboard.vue'
}

/**
 * 处理结果
 */
export interface ProcessResult {
  /** 页面配置 */
  pageConfig: ParsedPageConfig
  /** 模式配置 */
  patternConfig: PatternConfig
}

/**
 * 模板引擎类
 * 
 * 职责：统一入口，协调各处理步骤
 */
export class TemplateEngine {
  private parser: ConfigParser
  private normalizer: ConfigNormalizer
  private validator: ConfigValidator
  private extractor: PatternConfigExtractor

  constructor() {
    this.parser = new ConfigParser()
    this.normalizer = new ConfigNormalizer()
    this.validator = new ConfigValidator()
    this.extractor = new PatternConfigExtractor()
  }

  /**
   * 处理配置（统一入口）
   * 依次执行：解析 → 标准化 → 验证 → 提取模式配置
   * 
   * @param rawConfig 后端原始配置
   * @returns 处理结果（包含页面配置和模式配置）
   * @throws {Error} 配置处理失败时抛出异常
   */
  process(rawConfig: PageConfigRespVO): ProcessResult {
    // 1. 解析（格式转换）
    const parsed = this.parser.parse(rawConfig)

    // 2. 标准化（业务逻辑处理）
    const normalized = this.normalizer.normalize(parsed)

    // 3. 验证
    this.validator.validate(normalized, rawConfig)

    // 4. 提取模式配置
    const patternConfig = this.extractor.extract(rawConfig)

    console.log('[TemplateEngine] 配置处理完成:', {
      menuId: rawConfig.menuId,
      pageType: normalized.pageType,
      viewsCount: normalized.views.length,
      pattern: patternConfig.pattern
    })

    return {
      pageConfig: normalized,
      patternConfig
    }
  }

  /**
   * 获取页面组件路径
   * 
   * 根据pageType返回对应的页面组件路径
   * 调用方可以使用Vue的defineAsyncComponent动态加载组件
   * 
   * 优化：single-pattern-page 也使用 MultiTabDataManagementPage 实现
   * 当只有一个视图时，ViewSelector 会自动隐藏 Tab，实现统一维护
   * 
   * @param config 解析后的页面配置
   * @returns 组件路径
   * @throws {Error} 不支持的页面类型时抛出异常
   */
  getComponentPath(config: ParsedPageConfig): string {
    // 统一使用 MultiTabDataManagementPage 处理单视图和多视图
    // 当 views.length <= 1 时，ViewSelector 会自动隐藏 Tab
    if (config.pageType === 'single-pattern-page' || config.pageType === 'multi-tab-data-management') {
      return PAGE_COMPONENT_PATHS['multi-tab-data-management']
    }
    
    const path = PAGE_COMPONENT_PATHS[config.pageType]
    
    if (!path) {
      throw new Error(getErrorMessage('COMPONENT_LOAD_ERROR'))
    }
    
    return path
  }

  /**
   * 获取默认视图
   * 
   * @param config 解析后的配置
   * @returns 默认视图，如果没有视图返回null
   */
  getDefaultView(config: ParsedPageConfig) {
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
   * @returns 视图配置，如果不存在返回null
   */
  getViewById(config: ParsedPageConfig, viewId: string) {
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
   * @returns 区域配置，如果不存在返回null
   */
  getSectionById(config: ParsedPageConfig, sectionId: string) {
    if (!config.sections || config.sections.length === 0) {
      return null
    }

    return config.sections.find(s => s.id === sectionId) || null
  }
}
