/**
 * 视图配置类型定义
 * 
 * 用于多视图架构，支持在单个数据管理页面通过 Tab 切换不同视图
 * 
 * @see .kiro/specs/multi-view-architecture/design.md
 */

import type { ArchitecturePattern } from './pattern-config'

/**
 * 视图配置接口
 * 
 * 定义单个视图的属性，包括视图标识、名称、左侧树业务类型等
 */
export interface ViewConfig {
  /** 视图唯一标识 */
  id: string
  /** 视图显示名称 */
  name: string
  /** 
   * 左侧树的业务类型
   * - null/undefined: 使用当前页面的 businessType（模式A/B）
   * - 具体值: 使用指定的业务类型（模式C）
   */
  leftTreeBusinessType?: string | null
  /** 
   * 视图使用的模式（可覆盖页面基础模式）
   * 如果不指定，则使用页面的基础模式
   */
  pattern?: ArchitecturePattern
  /** 
   * 来源模板ID
   * 如果视图是从模板创建的，记录模板ID
   */
  templateId?: string
}

/**
 * 视图模板接口
 * 
 * 预定义的可复用视图配置，如"区域视图"模板
 */
export interface ViewTemplate {
  /** 模板唯一标识 */
  id: string
  /** 模板显示名称 */
  name: string
  /** 模板描述 */
  description?: string
  /** 
   * 左侧树的业务类型
   * 模板固定的业务类型配置
   */
  leftTreeBusinessType: string
  /** 
   * 模板使用的模式
   * 通常区域视图使用模式C
   */
  pattern: ArchitecturePattern
  /** 模板图标（可选） */
  icon?: string
}

// ==================== 预置视图模板常量 ====================

/**
 * 区域视图模板
 * 
 * 用于在任意业务页面添加区域视图
 * - 左侧树显示区域分类（region 业务类型）
 * - 右侧列表显示当前页面业务类型的实体
 * - 使用模式C（跨业务关联）
 */
export const REGION_VIEW_TEMPLATE: ViewTemplate = {
  id: 'region-view',
  name: '区域视图',
  description: '按区域分类查看数据，左侧显示区域树，右侧显示该区域下的实体',
  leftTreeBusinessType: 'region',
  pattern: 'C',
  icon: 'ep:location'
}

/**
 * 所有预置视图模板列表
 */
export const VIEW_TEMPLATES: ViewTemplate[] = [
  REGION_VIEW_TEMPLATE
]

/**
 * 根据模板ID获取视图模板
 * @param templateId 模板ID
 * @returns 视图模板，如果不存在返回 undefined
 */
export function getViewTemplateById(templateId: string): ViewTemplate | undefined {
  return VIEW_TEMPLATES.find(t => t.id === templateId)
}

/**
 * 根据模板创建视图配置
 * @param template 视图模板
 * @param viewId 视图ID（可选，默认使用模板ID）
 * @param viewName 视图名称（可选，默认使用模板名称）
 * @returns 视图配置
 */
export function createViewFromTemplate(
  template: ViewTemplate,
  viewId?: string,
  viewName?: string
): ViewConfig {
  return {
    id: viewId || template.id,
    name: viewName || template.name,
    leftTreeBusinessType: template.leftTreeBusinessType,
    pattern: template.pattern,
    templateId: template.id
  }
}
