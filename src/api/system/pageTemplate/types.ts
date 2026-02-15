/**
 * 页面模板相关类型定义
 */

/**
 * 页面模板配置
 */
export interface PageTemplate {
  /** 模板ID */
  templateId: string
  /** 模板名称 */
  templateName: string
  /** 模板版本 */
  templateVersion: string
  /** 模板类型 */
  templateType: 'page'
  /** 页面类型 */
  pageType: string
  /** 页面名称 */
  pageName: string
  /** 页面描述 */
  pageDescription: string
  /** 配置内容 */
  config: any
  /** 作者 */
  author: string
  /** 标签 */
  tags: string[]
  /** 创建时间 */
  createTime: string
}

/**
 * 应用模板请求
 */
export interface ApplyTemplateRequest {
  /** 菜单ID，0 或 null 表示自动创建新菜单 */
  menuId?: number | null
  /** 父菜单ID，用于在指定父菜单下创建子菜单 */
  parentMenuId?: number | null
  /** 模板ID */
  templateId: string
    /** 页面名称 */
    pageName: string
    /** 业务类型 */
    businessType: string
    /** 页面图标（可选，用于菜单展示） */
    pageIcon?: string
    /** Tab配置列表 */
    tabs: TabConfig[]
    /** 字段列表 */
  fields?: string[]
  /** 其他配置参数 */
  additionalConfig?: Record<string, any>
}

/**
 * Tab配置
 */
export interface TabConfig {
  /** Tab ID */
  id: string
  /** Tab名称 */
  name: string
  /** 架构模式 */
  pattern: 'A' | 'B' | 'C' 

  /** 左侧树分类类型代码（用于左树分类加载，解耦后使用） */
  leftTreeCategoryTypeCode?: string
  /** 右侧内容业务类型（实体列表的业务类型），如果未设置则使用页面级别的businessType */
  rightContentBusinessType?: string
  /** 显示顺序 */
  displayOrder: number
  /** 视图分类体系的根分类ID（见 ViewConfig.topLevelCategoryId 的语义说明） */
  topLevelCategoryId?: number | string | null
  /** 分类体系名称（用户友好的名称，如："设备类型分类"、"区域分类"） */
  categorySystemName?: string
}

/**
 * 应用模板响应
 */
export interface ApplyTemplateResponse {
  /** 页面配置ID */
  pageConfigId: number
  /** 菜单ID */
  menuId: number
  /** 是否创建了新菜单 */
  menuCreated: boolean
  /** 菜单路径（如果创建了新菜单） */
  menuPath?: string
  /** 菜单名称 */
  menuName: string
}
