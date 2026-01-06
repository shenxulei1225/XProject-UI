/**
 * 动态业务组件类型定义
 */

/** 业务配置表单 */
export interface BusinessForm {
  name: string
  code: string
  needCategory: boolean
  categoryIsEntity: boolean
  businessTypeId: number | null
}

/** 分类节点 */
export interface CategoryNode {
  id: number
  name: string
  parentId: number | null
  description?: string
  children?: CategoryNode[]
  isEntity?: boolean
  entityModelId?: number
  customFields?: Record<string, any>
}

/** 分类表单 */
export interface CategoryForm {
  id: number | null
  name: string
  parentId: number | null
  description: string
  customFields: Record<number, any>
}

/** 模型信息 */
export interface ModelInfo {
  id: number
  name: string
  description?: string
  businessTypeCode?: string
}

/** 字段选项（用于 ENUM/SELECT 类型） */
export interface FieldOption {
  label: string
  value: string
}

/** 模型字段 */
export interface ModelField {
  id: number
  fieldId: number
  modelId: number
  required: boolean
  field: {
    id: number
    name: string
    code: string
    type: string
    unit?: string
    options?: string  // JSON 字符串格式的选项列表
  }
}

/** 字段信息 */
export interface FieldInfo {
  id: number
  name: string
  code: string
  type: string
  unit?: string
}

/** 字段表单 */
export interface FieldForm {
  name: string
  code: string
  type: string
  unit: string
  options: FieldOption[]  // ENUM/SELECT 类型的选项列表
}

/** 模型表单 */
export interface ModelForm {
  name: string
  description: string
}

/** 实体信息 */
export interface EntityInfo {
  id: number
  name: string
  customFields?: Record<string, any>
}

/** 实体表单 */
export interface EntityForm {
  name: string
  customFields: Record<number, string>
}

/** 操作日志 */
export interface OperationLog {
  message: string
  success: boolean
  time: string
}

/** 加载状态 */
export interface LoadingState {
  createBusiness: boolean
  createCategory: boolean
  createModel: boolean
  createField: boolean
  createEntity: boolean
  moveCategory: boolean
  deleteCategory: boolean
}

/** 分类对话框模式 */
export type CategoryDialogMode = 'add' | 'edit'

/** 向导步骤 */
export enum WizardStep {
  CREATE_BUSINESS = 0,
  CATEGORY_CONFIG = 1,
  MANAGEMENT = 2,
  SELECT_MODEL = 3,
  DATA_MANAGEMENT = 4
}
