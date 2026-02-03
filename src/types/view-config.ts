/**
 * 视图配置类型定义
 * 
 * 用于多视图架构，支持在单个数据管理页面通过 Tab 切换不同视图
 * 
 * @see .kiro/specs/multi-view-architecture/design.md
 */

import type { ArchitecturePattern } from './pattern-config'

/**
 * 列别名配置
 */
export interface AliasOption {
  /** 字段编码 */
  fieldCode: string
  /** 字段ID */
  fieldId: number | string
  /** 字段类型 */
  fieldType: string
  /** 别名 */
  alias: string
}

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
   * 右侧内容业务类型（实体列表的业务类型）
   * - null/undefined: 使用页面级别的 businessType（默认值）
   * - 具体值: 使用指定的业务类型，允许不同视图使用不同的右侧业务对象
   * 
   * 用途：支持视图级别的右侧业务对象配置，例如：
   * - 左侧"区域视图"（task）+ 右侧"设备对象"（equipment）
   * - 左侧"设备分类视图"（equipment）+ 右侧"任务对象"（task）
   */
  rightContentBusinessType?: string | null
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
  /** 
   * 视图分类体系的根分类ID
   * 
   * 语义说明：
   * - 有值（number | string）：该视图配置了独立的分类体系，显示该分类的子节点作为分类树
   * - null/undefined：该视图没有配置分类体系，不显示分类树（返回空数组）
   * 
   * 用途：在多视图页面中，不同视图可以使用不同的分类体系（如"设备类型分类"、"区域分类"）
   * 通过指定根分类ID，可以只显示该分类体系下的子分类，实现分类隔离
   */
  topLevelCategoryId?: number | string | null
  /** 
   * 分类体系名称（用户友好的名称）
   * 
   * 语义说明：
   * - 用于显示和创建分类体系时的标识
   * - 通常与 topLevelCategoryId 配合使用，用于创建或查找对应的根分类
   * 
   * 示例："设备类型分类"、"区域分类"、"任务分类"
   */
  categorySystemName?: string
  /** 
   * 列别名配置数组
   * 
   * 用于存储该视图中字段的别名配置
   * 每个元素包含字段编码、字段ID、字段类型和别名
   */
  aliasOption?: AliasOption[]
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
