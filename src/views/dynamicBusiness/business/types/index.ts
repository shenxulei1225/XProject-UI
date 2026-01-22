/**
 * 业务管理模块类型定义
 */

import type { BusinessTypeRelationRespVO } from '@/api/system/businessType'
import type { ArchitecturePattern, PatternConfig } from '@/types/pattern-config'

/**
 * 分类树节点数据
 */
export interface CategoryTreeNode {
  /** 节点ID */
  id: number | string
  /** 节点名称 */
  name: string
  /** 节点编码 */
  code?: string
  /** 父节点ID */
  parentId?: number | string
  /** 子节点 */
  children?: CategoryTreeNode[]
  /** 是否为模型节点 */
  isModel?: boolean
  /** 关联的模型ID */
  modelId?: number | string
  /** 是否为分割线节点 */
  isDivider?: boolean
  /** 排序 */
  sort?: number
  /** 状态 */
  status?: number
  /** 描述 */
  description?: string
  /** 自定义字段 */
  customFields?: string | Record<string, any>
}

/**
 * 实体数据
 */
export interface EntityData {
  /** 实体ID */
  id: number | string
  /** 实体名称 */
  name: string
  /** 模型ID */
  modelId?: number | string
  /** 模型名称 */
  modelName?: string
  /** 分类ID */
  categoryId?: number | string
  /** 分类到模型路径 */
  categoryToModelPath?: string
  /** 分类到模型路径（多个） */
  categoryToModelPaths?: string[]
  /** 状态 */
  status?: number
  /** 自定义字段 */
  customFields?: string | Record<string, any>
  /** 字段映射 */
  fieldMap?: Record<string, FieldInfo | string>
  /** 字段定义列表（后端API响应中包含） */
  fields?: FieldData[]
  /** 子实体 */
  children?: EntityData[]
  /** 父实体ID */
  parentId?: number | string
}

/**
 * 字段信息（简化版）
 */
export interface FieldInfo {
  /** 字段名称 */
  name: string
  /** 字段类型 */
  type?: string
  /** 字段单位 */
  unit?: string | { label?: string; value?: string; name?: string }
  /** 是否必填 */
  required?: boolean
  /** 默认值 */
  defaultValue?: any
}

/**
 * 字段数据（后端API响应格式，对应FieldRespVO）
 */
export interface FieldData {
  /** 字段ID */
  id: number
  /** 字段编码 */
  code: string
  /** 字段名称 */
  name: string
  /** 字段类型 */
  type: string
  /** 字段单位 */
  unit?: string
  /** 描述 */
  description?: string
  /** 来源 */
  source: string
  /** 状态 */
  status: number
  /** 是否可查询 */
  isSearchable?: boolean
  /** 是否可排序 */
  isSortable?: boolean
  /** 索引策略 */
  indexStrategy?: string
  /** 引用模型编码列表 */
  refModelCodes?: string
  /** 最大关联数量 */
  maxRelations?: number
  /** 选项列表 */
  options?: string
}

/**
 * 模型数据
 */
export interface ModelData {
  /** 模型ID */
  id: number | string
  /** 模型名称 */
  name: string
  /** 模型编码 */
  code: string
  /** 描述 */
  description?: string
  /** 业务类型编码 */
  businessTypeCode?: string
  /** 状态 */
  status?: number
}

/**
 * 实体查询参数
 */
export interface EntityQueryParams {
  /** 页码 */
  pageNo: number
  /** 每页数量 */
  pageSize: number
  /** 名称搜索 */
  name?: string
  /** 模型名称搜索 */
  modelName?: string
  /** 状态筛选 */
  status?: number
  /** 分类ID */
  categoryId?: number | string
  /** 模型ID */
  modelId?: number | string
  /** 业务类型编码 */
  businessTypeCode?: string
}

/**
 * 分类查询参数
 */
export interface CategoryQueryParams {
  /** 业务类型编码 */
  businessTypeCode: string
  /** 名称搜索 */
  name?: string
  /** 状态筛选 */
  status?: number
}

/**
 * 右侧面板 Tab 类型（模式C）
 */
export type RightPanelTab = 'entity-list' | 'category-detail'

/**
 * 查看模式（模式C）
 */
export type ViewMode = 'all' | 'uncategorized'

/**
 * 拖拽状态
 */
export interface DragState {
  /** 正在拖拽的实体 */
  draggedEntity: EntityData | null
  /** 正在拖拽的模型节点 */
  draggedModelNode: CategoryTreeNode | null
  /** 拖拽悬停的分类ID */
  dragOverCategoryId: number | string | null
}

/**
 * 分类树 Hook 返回类型
 */
export interface UseCategoryTreeReturn {
  /** 分类树数据 */
  categoryTree: CategoryTreeNode[]
  /** 原始分类树（不含模型节点） */
  originalCategoryTree: CategoryTreeNode[]
  /** 过滤后的分类树 */
  filteredCategoryTree: CategoryTreeNode[]
  /** 搜索关键词 */
  searchKeyword: string
  /** 是否展开所有节点 */
  expanded: boolean
  /** 加载状态 */
  loading: boolean
  /** 选中的分类ID */
  selectedCategoryId: number | string | null
  /** 选中的分类名称 */
  selectedCategoryName: string
  /** 选中的模型ID */
  selectedModelId: number | string | null
  /** 加载分类树 */
  loadCategoryTree: (businessTypeCode: string) => Promise<void>
  /** 刷新分类树 */
  refreshCategoryTree: () => Promise<void>
  /** 搜索分类 */
  searchCategory: (keyword: string) => void
  /** 选中分类 */
  selectCategory: (id: number | string | null, name?: string) => void
  /** 选中模型 */
  selectModel: (id: number | string | null) => void
  /** 清除选中 */
  clearSelection: () => void
}

/**
 * 实体列表 Hook 返回类型
 */
export interface UseEntityListReturn {
  /** 实体列表 */
  entityList: EntityData[]
  /** 过滤后的实体列表 */
  filteredEntities: EntityData[]
  /** 总数 */
  total: number
  /** 加载状态 */
  loading: boolean
  /** 查询参数 */
  queryParams: EntityQueryParams
  /** 加载实体列表 */
  loadEntityList: () => Promise<void>
  /** 刷新实体列表 */
  refreshEntityList: () => Promise<void>
  /** 搜索实体 */
  searchEntity: (params: Partial<EntityQueryParams>) => void
  /** 重置搜索 */
  resetSearch: () => void
  /** 分页变化 */
  handlePageChange: (page: number) => void
  /** 每页数量变化 */
  handlePageSizeChange: (size: number) => void
}

/**
 * 拖拽 Hook 返回类型
 */
export interface UseDragDropReturn {
  /** 拖拽状态 */
  dragState: DragState
  /** 是否启用拖拽 */
  isDragEnabled: boolean
  /** 开始拖拽实体 */
  startDragEntity: (entity: EntityData) => void
  /** 开始拖拽模型节点 */
  startDragModelNode: (node: CategoryTreeNode) => void
  /** 结束拖拽 */
  endDrag: () => void
  /** 拖拽悬停 */
  dragOver: (categoryId: number | string) => void
  /** 拖拽离开 */
  dragLeave: () => void
  /** 放置 */
  drop: (targetCategoryId: number | string) => Promise<void>
}

/**
 * 字段格式化 Hook 返回类型
 */
export interface UseFieldFormatReturn {
  /** 解析自定义字段 */
  parseCustomFields: (customFields: string | Record<string, any> | null | undefined) => Record<string, any>
  /** 获取字段名称 */
  getFieldName: (entity: EntityData, fieldId: string | number) => string
  /** 获取字段单位 */
  getFieldUnit: (entity: EntityData, fieldId: string | number) => string
  /** 获取字段信息 */
  getFieldInfo: (entity: EntityData, fieldId: string | number) => FieldInfo | undefined
  /** 格式化字段值 */
  formatFieldValue: (value: any, fieldInfo?: FieldInfo) => string
}

/**
 * 业务类型关联关系（重新导出）
 */
export type { BusinessTypeRelationRespVO }

/**
 * 架构模式相关类型（重新导出）
 */
export type { ArchitecturePattern, PatternConfig }
