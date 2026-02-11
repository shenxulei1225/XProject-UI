/**
 * 动态字段渲染组件类型定义
 */

import type { FieldLike } from './fieldUtils'

/**
 * 字段渲染模式
 */
export type FieldRenderMode = 'form' | 'preview'

/**
 * 字段渲染组件尺寸
 */
export type FieldSize = 'large' | 'default' | 'small'

/**
 * 关联字段选项
 */
export interface EntityRefOption {
  id: number | string
  name: string
  displayName?: string
  categoryName?: string
}

/**
 * 分组后的关联字段选项
 */
export interface GroupedEntityRefOption {
  label: string
  options: EntityRefOption[]
}

/**
 * DynamicFieldRenderer 组件 Props
 */
export interface DynamicFieldRendererProps {
  /** 字段对象 */
  field: FieldLike
  /** 字段值（v-model） */
  modelValue?: any
  /** 是否禁用 */
  disabled?: boolean
  /** 组件尺寸 */
  size?: FieldSize
  /** 占位符 */
  placeholder?: string
  /** 是否显示单位 */
  showUnit?: boolean
  /** 渲染模式 */
  mode?: FieldRenderMode
  /** 是否启用坐标类型的地图选点按钮（仅对 COORDINATE 类型生效） */
  enableCoordinateSelect?: boolean
  /** 关联字段选项（用于 ENTITY_REF 类型） */
  entityRefOptions?: EntityRefOption[]
  /** 关联字段选项加载状态 */
  entityRefOptionsLoading?: boolean
  /** 分组后的关联字段选项（用于 ENTITY_REF 类型） */
  groupedEntityRefOptions?: GroupedEntityRefOption[]
  /** REF_Multi 已选中的实体ID列表 */
  refMultiSelectedIds?: (number | string)[]
  /** REF_Multi 显示文本 */
  refMultiDisplayText?: string
  /** ENTITY_REF / ENTITY_REF_MULTI 名称回显：实体 ID -> 名称，用目标业务请求后传入，用于显示实体名称 */
  entityRefEntityNames?: Record<number | string, string>
  /** BATCH_ENTITY_REF 名称回显：实体 ID -> 名称，仅用于渲染已选实体名称，不参与选项加载 */
  batchEntityRefEntityNames?: Record<number | string, string>
}

/**
 * DynamicFieldRenderer 组件 Emits
 * 需满足 vue-ts 类型约束：Record<string, any[]>
 */
export interface DynamicFieldRendererEmits {
  [event: string]: any[]
  /** 更新字段值 */
  'update:modelValue': [value: any]
  /** 加载关联字段选项 */
  'load-entity-ref-options': [field: FieldLike]
  /** 打开 REF_Multi 弹窗 */
  'open-ref-multi-dialog': [field: FieldLike]
  /** 清除 REF_Multi 值 */
  'clear-ref-multi': [fieldId: number | string]
}
