/**
 * 组件工厂类
 * 
 * 负责根据pageType创建对应的页面组件配置
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md
 */

import type { Component } from 'vue'
import type { ParsedPageConfig, PageType } from './types'
import { getErrorMessage } from './ErrorMessages'

/**
 * 页面组件配置
 * 
 * 包含组件路径和组件元数据
 */
export interface PageComponentConfig {
  /** 组件路径（用于动态导入） */
  path: string
  /** 组件名称 */
  name: string
  /** 组件类型 */
  type: PageType
}

/**
 * 组件工厂类
 * 
 * 职责：
 * - 根据pageType创建对应的页面组件配置
 * - 提供组件路径用于动态导入
 * - 验证pageType的有效性
 */
export class ComponentFactory {
  /**
   * 页面组件路径映射
   */
  private static readonly COMPONENT_PATHS: Record<PageType, string> = {
    'multi-tab-data-management': '@/views/dynamicBusiness/pages/MultiTabDataManagementPage.vue',
    'single-pattern-page': '@/views/dynamicBusiness/pages/SinglePatternPage.vue',
    'mixed-pattern-dashboard': '@/views/dynamicBusiness/pages/MixedPatternDashboard.vue'
  }

  /**
   * 页面组件名称映射
   */
  private static readonly COMPONENT_NAMES: Record<PageType, string> = {
    'multi-tab-data-management': 'MultiTabDataManagementPage',
    'single-pattern-page': 'SinglePatternPage',
    'mixed-pattern-dashboard': 'MixedPatternDashboard'
  }

  /**
   * 创建页面组件配置
   * 
   * 根据解析后的页面配置，返回对应的组件配置
   * 
   * @param config 解析后的页面配置
   * @returns 页面组件配置
   * @throws {Error} 不支持的页面类型时抛出异常
   */
  createPageComponent(config: ParsedPageConfig): PageComponentConfig {
    const { pageType } = config

    // 验证pageType
    if (!this.isValidPageType(pageType)) {
      throw new Error(getErrorMessage('COMPONENT_LOAD_ERROR'))
    }

    // 根据pageType选择对应的创建方法
    switch (pageType) {
      case 'multi-tab-data-management':
        return this.createMultiTabPage(config)
      case 'single-pattern-page':
        return this.createSinglePatternPage(config)
      case 'mixed-pattern-dashboard':
        return this.createMixedPatternDashboard(config)
      default:
        throw new Error(getErrorMessage('COMPONENT_LOAD_ERROR'))
    }
  }

  /**
   * 创建多Tab数据管理页面组件配置
   * 
   * @param config 解析后的页面配置
   * @returns 页面组件配置
   */
  createMultiTabPage(config: ParsedPageConfig): PageComponentConfig {
    return {
      path: ComponentFactory.COMPONENT_PATHS['multi-tab-data-management'],
      name: ComponentFactory.COMPONENT_NAMES['multi-tab-data-management'],
      type: 'multi-tab-data-management'
    }
  }

  /**
   * 创建单模式页面组件配置
   * 
   * @param config 解析后的页面配置
   * @returns 页面组件配置
   */
  createSinglePatternPage(config: ParsedPageConfig): PageComponentConfig {
    return {
      path: ComponentFactory.COMPONENT_PATHS['single-pattern-page'],
      name: ComponentFactory.COMPONENT_NAMES['single-pattern-page'],
      type: 'single-pattern-page'
    }
  }

  /**
   * 创建混合模式页面（大屏/驾驶舱）组件配置
   * 
   * @param config 解析后的页面配置
   * @returns 页面组件配置
   */
  createMixedPatternDashboard(config: ParsedPageConfig): PageComponentConfig {
    return {
      path: ComponentFactory.COMPONENT_PATHS['mixed-pattern-dashboard'],
      name: ComponentFactory.COMPONENT_NAMES['mixed-pattern-dashboard'],
      type: 'mixed-pattern-dashboard'
    }
  }

  /**
   * 验证pageType是否有效
   * 
   * @param pageType 页面类型
   * @returns 是否有效
   */
  private isValidPageType(pageType: string): pageType is PageType {
    return pageType in ComponentFactory.COMPONENT_PATHS
  }

  /**
   * 获取所有支持的页面类型
   * 
   * @returns 支持的页面类型列表
   */
  getSupportedPageTypes(): PageType[] {
    return Object.keys(ComponentFactory.COMPONENT_PATHS) as PageType[]
  }

  /**
   * 根据pageType获取组件路径
   * 
   * @param pageType 页面类型
   * @returns 组件路径
   * @throws {Error} 不支持的页面类型时抛出异常
   */
  getComponentPath(pageType: PageType): string {
    const path = ComponentFactory.COMPONENT_PATHS[pageType]
    
    if (!path) {
      throw new Error(getErrorMessage('COMPONENT_LOAD_ERROR'))
    }
    
    return path
  }

  /**
   * 根据pageType获取组件名称
   * 
   * @param pageType 页面类型
   * @returns 组件名称
   * @throws {Error} 不支持的页面类型时抛出异常
   */
  getComponentName(pageType: PageType): string {
    const name = ComponentFactory.COMPONENT_NAMES[pageType]
    
    if (!name) {
      throw new Error(getErrorMessage('COMPONENT_LOAD_ERROR'))
    }
    
    return name
  }
}
