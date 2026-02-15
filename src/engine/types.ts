/**
 * 页面模板引擎类型定义
 * 
 * 定义模板引擎使用的核心类型
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md
 */

import type { ArchitecturePattern } from '@/types/pattern-config'
import type { ViewConfig } from '@/types/view-config'

// ==================== 页面类型 ====================

/**
 * 页面类型
 * - multi-tab-data-management: 多Tab数据管理页面
 * - single-pattern-page: 单模式页面
 * - mixed-pattern-dashboard: 混合模式页面（大屏/驾驶舱）
 */
export type PageType = 'multi-tab-data-management' | 'single-pattern-page' | 'mixed-pattern-dashboard'

// ==================== 布局配置 ====================

/**
 * 布局类型
 * - left-tree-right-list: 左侧树右侧列表（默认）
 * - left-tree-right-panel: 左侧树右侧面板
 * - grid: 网格布局（大屏）
 */
export type LayoutType = 'left-tree-right-list' | 'left-tree-right-panel' | 'grid'

/**
 * 布局配置
 */
export interface LayoutConfig {
  /** 布局类型 */
  type: LayoutType
  /** 左侧宽度 */
  leftWidth?: string
  /** 右侧宽度 */
  rightWidth?: string
}

// ==================== 区域配置（大屏/驾驶舱） ====================

/**
 * 区域类型
 * - stat-card: 统计卡片
 * - chart: 图表
 * - list: 列表
 * - tree: 树形结构
 * - map: 地图
 */
export type SectionType = 'stat-card' | 'chart' | 'list' | 'tree' | 'map'

/**
 * 区域位置配置
 */
export interface SectionPosition {
  /** 行起始位置 */
  row: number
  /** 列起始位置 */
  col: number
  /** 行跨度 */
  rowSpan: number
  /** 列跨度 */
  colSpan: number
}

/**
 * 区域配置
 */
export interface SectionConfig {
  /** 区域ID */
  sectionId: string
  /** 区域名称 */
  sectionName: string
  /** 区域类型 */
  sectionType: SectionType
  /** 架构模式（如果区域需要数据加载） */
  pattern?: ArchitecturePattern
  /** 区域位置 */
  position: SectionPosition
  /** 区域特定配置 */
  config?: Record<string, any>
}

// ==================== 页面配置 ====================

/**
 * 页面配置（原始格式，从后端获取）
 */
export interface PageConfig {
  /** 页面类型 */
  pageType: PageType
  /** 配置内容 */
  config: {
    /** 页面名称 */
    pageName?: string
    /** 视图列表（多Tab页面） */
    views?: ViewConfig[]
    /** 默认视图ID */
    defaultView?: string
    /** 布局配置 */
    layout?: LayoutConfig
    /** 区域配置（大屏/驾驶舱） */
    sections?: SectionConfig[]
    /** 其他配置 */
    [key: string]: any
  }
}

// ==================== 解析后的配置 ====================

/**
 * 解析后的视图配置
 */
export interface ParsedViewConfig {
  /** 视图ID */
  id: string
  /** 视图名称 */
  name: string
  /** 架构模式 */
  pattern: ArchitecturePattern
  /** 左侧树业务类型（旧字段，逐步废弃：分类加载请使用 leftTreeCategoryTypeCode/categoryTypeCode） */
  leftTreeBusinessType?: string
  /** 左侧树分类类型代码（用于左树分类加载，解耦后使用） */
  leftTreeCategoryTypeCode?: string
  /** 通用分类类型代码（无左右区分的页面/或作为 fallback） */
  categoryTypeCode?: string
  /** 右侧内容业务类型（实体列表的业务类型），如果未设置则使用页面级别的businessType */
  rightContentBusinessType?: string
  /** 是否为默认视图 */
  isDefault: boolean
  /** 
   * 分类体系名称（用户友好的名称）
   * 
   * 示例："设备类型分类"、"区域分类"、"任务分类"
   */
  categorySystemName?: string
  /** 
   * 视图分类体系的根分类ID
   * 
   * 语义说明：
   * - 有值（number | string）：该视图配置了独立的分类体系，显示该分类的子节点作为分类树
   * - null/undefined：该视图没有配置分类体系，不显示分类树（返回空数组）
   * 
   * 用途：在多视图页面中，不同视图可以使用不同的分类体系，通过指定根分类ID实现分类隔离
   */
  topLevelCategoryId?: number | string | null
  /**
   * 默认显示的列（业务基础字段 ID 或 fieldCode 列表）
   * 用于右侧实体列表表格默认勾选显示的列
   */
  defaultDisplayFields?: string[]
  /** 
   * 列别名配置数组
   * 
   * 用于存储该视图中字段的别名配置
   * 每个元素包含字段编码、字段ID、字段类型和别名
   */
  aliasOption?: Array<{
    fieldCode: string
    fieldId: number | string
    fieldType: string
    alias: string
  }>
}

/**
 * 解析后的区域配置
 */
export interface ParsedSectionConfig {
  /** 区域ID */
  id: string
  /** 区域名称 */
  name: string
  /** 区域类型 */
  type: SectionType
  /** 架构模式 */
  pattern?: ArchitecturePattern
  /** 区域位置 */
  position: SectionPosition
  /** 区域配置 */
  config?: Record<string, any>
}

/**
 * 解析后的页面配置
 */
export interface ParsedPageConfig {
  /** 页面类型 */
  pageType: PageType
  /** 页面名称 */
  pageName: string
  /** 视图列表 */
  views: ParsedViewConfig[]
  /** 默认视图ID */
  defaultViewId?: string
  /** 布局配置 */
  layout: LayoutConfig
  /** 区域配置 */
  sections: ParsedSectionConfig[]
}

// ==================== 数据加载相关 ====================

/**
 * 树节点
 */
export interface TreeNode {
  /** 节点ID */
  id: string | number
  /** 节点名称 */
  name: string
  /** 父节点ID */
  parentId?: string | number
  /** 子节点 */
  children?: TreeNode[]
  /** 节点类型（category/model/entity） */
  type?: string
  /** 其他属性 */
  [key: string]: any
}

/**
 * 实体列表查询参数
 * 
 * 用于查询实体列表的参数，支持按分类或模型过滤
 * 
 * @example
 * ```typescript
 * // 查询设备分类下的实体
 * const params: EntityListParams = {
 *   businessType: 'equipment',
 *   categoryId: 123,
 *   pageNo: 1,
 *   pageSize: 20
 * }
 * 
 * // 查询设备模型下的实体
 * const params: EntityListParams = {
 *   businessType: 'equipment',
 *   modelId: 456,
 *   pageNo: 1,
 *   pageSize: 20
 * }
 * ```
 */
export interface EntityListParams {
  /** 业务类型（如 'equipment', 'region', 'personnel'） */
  businessType: string
  /** 分类ID（与 modelId 互斥，如果同时提供则优先使用 categoryId） */
  categoryId?: number | null
  /** 模型ID（与 categoryId 互斥，如果同时提供则优先使用 categoryId） */
  modelId?: number | null
  /** 页码（从1开始，默认1） */
  pageNo?: number
  /** 每页数量（默认20） */
  pageSize?: number
}

/**
 * 实体列表响应
 * 
 * 包含实体列表数据和分页信息
 * 
 * @example
 * ```typescript
 * const response: EntityListResponse = {
 *   list: [
 *     { id: 1, name: '实体1', status: 'active' },
 *     { id: 2, name: '实体2', status: 'inactive' }
 *   ],
 *   total: 100
 * }
 * ```
 */
export interface EntityListResponse {
  /** 实体列表数据 */
  list: any[]
  /** 总记录数（用于分页） */
  total: number
  /** 当前页码（可选） */
  pageNo?: number
  /** 每页数量（可选） */
  pageSize?: number
}

/**
 * 视图数据
 * 
 * 包含视图所需的所有数据：分类树和实体列表
 * 
 * @example
 * ```typescript
 * const viewData: ViewData = {
 *   treeData: [
 *     { id: 1, name: '分类1', children: [] }
 *   ],
 *   entityList: {
 *     list: [{ id: 1, name: '实体1' }],
 *     total: 1
 *   }
 * }
 * ```
 */
export interface ViewData {
  /** 分类树数据（左侧树结构） */
  treeData: TreeNode[]
  /** 实体列表数据（右侧列表） */
  entityList: EntityListResponse
}

/**
 * 区域数据
 * 
 * 用于大屏/驾驶舱页面的区域数据
 * 
 * @example
 * ```typescript
 * // 统计卡片数据
 * const sectionData: SectionData = {
 *   sectionId: 'stat-card-1',
 *   data: {
 *     title: '设备总数',
 *     value: 1234,
 *     unit: '个',
 *     trend: '+12%'
 *   }
 * }
 * 
 * // 图表数据
 * const sectionData: SectionData = {
 *   sectionId: 'chart-1',
 *   data: {
 *     chartType: 'line',
 *     xAxis: ['1月', '2月', '3月'],
 *     series: [{ name: '数据1', data: [120, 200, 150] }]
 *   }
 * }
 * ```
 */
export interface SectionData {
  /** 区域ID（对应 SectionConfig.sectionId） */
  sectionId: string
  /** 数据内容（根据区域类型不同而不同） */
  data: any
}

// ==================== 拖拽相关 ====================

/**
 * 拖拽数据
 * 
 * 用于实体拖拽操作的数据结构
 * 
 * @example
 * ```typescript
 * // 将实体拖拽到目标分类
 * const dragData: DragData = {
 *   entityId: 123,
 *   targetCategoryId: 456,
 *   businessType: 'equipment'
 * }
 * 
 * // 调用拖拽API
 * await dragEntity(dragData)
 * ```
 */
export interface DragData {
  /** 拖拽的实体ID */
  entityId: number
  /** 目标分类ID（拖拽到的分类） */
  targetCategoryId: number
  /** 业务类型（如 'equipment', 'region', 'personnel'） */
  businessType: string
}
