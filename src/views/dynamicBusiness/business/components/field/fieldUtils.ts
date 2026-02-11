/**
 * 字段工具函数
 */

/**
 * 字段对象类型（兼容不同的字段数据结构）
 */
export interface FieldLike {
  id?: number
  name?: string
  type?: string
  code?: string
  unit?: string | { label?: string; value?: string; name?: string }
  options?: any
  uiConfig?: any
  description?: string
  // 关联字段属性
  targetBusinessType?: string | number
  targetBusinessTypeName?: string
  targetModelCode?: string
  targetModelName?: string
  displayFieldCode?: string
  targetNameFieldCode?: string
  // 嵌套字段结构（如 ModelField.field）
  field?: FieldLike
}

export interface BooleanUiConfig {
  widget?: 'switch' | 'radio' | string
  trueText?: string
  falseText?: string
}

/**
 * 获取字段单位
 */
export function getFieldUnit(field: FieldLike | null | undefined): string {
  if (!field) return ''
  
  const fieldObj = field.field || field
  const unit = fieldObj?.unit
  
  if (!unit) return ''
  
  // 如果是对象，优先使用 label，否则使用 value
  if (typeof unit === 'object') {
    return unit.label || unit.value || unit.name || ''
  }
  
  // 如果是字符串，直接返回
  return unit
}

/**
 * 获取字段类型
 */
export function getFieldType(field: FieldLike | null | undefined): string {
  if (!field) return 'STRING'
  
  const fieldObj = field.field || field
  return fieldObj?.type || 'STRING'
}

/**
 * 获取枚举选项
 */
export function getEnumOptions(field: FieldLike | null | undefined): Array<{ label: string; value: any }> {
  if (!field) return []
  
  const fieldObj = field.field || field
  const fieldType = fieldObj?.type
  
  if (fieldType !== 'ENUM') return []
  
  // 后端返回的枚举选项字段
  const optionData = fieldObj?.options
  
  if (Array.isArray(optionData)) {
    return optionData
  }
  
  if (typeof optionData === 'string') {
    try {
      return JSON.parse(optionData)
    } catch (e) {
      console.error('解析枚举选项失败', e)
    }
  }
  
  return []
}

/**
 * 获取布尔字段 UI 配置
 */
export function getBooleanUiConfig(field: FieldLike | null | undefined): BooleanUiConfig {
  if (!field) return {}
  const fieldObj: any = (field as any).field || field
  const raw = fieldObj?.uiConfig
  if (!raw) return {}

  // uiConfig 可能是对象（少数场景）或字符串（后端 TEXT）
  if (typeof raw === 'object') {
    return (raw.boolean as BooleanUiConfig) || {}
  }
  if (typeof raw === 'string') {
    const text = raw.trim()
    if (!text) return {}
    try {
      const parsed = JSON.parse(text)
      return (parsed?.boolean as BooleanUiConfig) || {}
    } catch (e) {
      return {}
    }
  }
  return {}
}

/**
 * 规范化字段值（根据字段类型转换）
 */
export function normalizeFieldValue(value: any, fieldType: string): any {
  if (value === null || value === undefined || value === '') {
    return value
  }
  
  switch (fieldType) {
    case 'COORDINATE': {
      // 统一使用对象 { lng, lat }
      if (typeof value === 'string') {
        try {
          const parsed = JSON.parse(value)
          if (parsed && typeof parsed === 'object') {
            if ('lng' in parsed && 'lat' in parsed) {
              return {
                lng: parsed.lng,
                lat: parsed.lat
              }
            }
            // 兼容数组 [lng, lat]
            if (Array.isArray(parsed) && parsed.length >= 2) {
              return {
                lng: parsed[0],
                lat: parsed[1]
              }
            }
          }
        } catch {
          return null
        }
      }
      if (typeof value === 'object') {
        const lng = (value as any).lng
        const lat = (value as any).lat
        if (lng === undefined || lat === undefined) {
          return null
        }
        return { lng, lat }
      }
      if (Array.isArray(value) && value.length >= 2) {
        return {
          lng: value[0],
          lat: value[1]
        }
      }
      return null
    }
    case 'BOOLEAN':
      if (typeof value === 'string') {
        return value === 'true' || value === '1'
      }
      return Boolean(value)
    case 'INTEGER':
    case 'NUMBER':
      if (typeof value === 'string') {
        const numValue = parseInt(value)
        return isNaN(numValue) ? null : numValue
      }
      return typeof value === 'number' ? value : null
    case 'FLOAT':
      if (typeof value === 'string') {
        const floatValue = parseFloat(value)
        return isNaN(floatValue) ? null : floatValue
      }
      return typeof value === 'number' ? value : null
    case 'ENTITY_REF':
      if (value !== null && value !== undefined && value !== '') {
        const numValue = typeof value === 'string' ? parseInt(value) : Number(value)
        return isNaN(numValue) ? value : numValue
      }
      return value
    case 'ENTITY_REF_MULTI':
      if (Array.isArray(value)) {
        return value.map(item => typeof item === 'string' ? parseInt(item) : Number(item)).filter(item => !isNaN(item))
      }
      return []
    case 'FILE':
      if (typeof value === 'string') {
        try {
          return JSON.parse(value)
        } catch (e) {
          return value
        }
      }
      return value
    case 'BATCH_ENTITY_REF':
      // 批量关联字段：统一为 [{ label, entityIds, entityNames? }, ...] 数组
      if (typeof value === 'string') {
        try {
          const parsed = JSON.parse(value)
          if (Array.isArray(parsed)) {
            return parsed
          }
        } catch {
          return []
        }
      }
      return Array.isArray(value) ? value : []
    default:
      return value
  }
}

/**
 * 获取字段的默认值（根据字段类型）
 */
export function getFieldDefaultValue(field: FieldLike, defaultValue?: any): any {
  if (defaultValue !== null && defaultValue !== undefined && defaultValue !== '') {
    return normalizeFieldValue(defaultValue, getFieldType(field))
  }
  
  const fieldType = getFieldType(field)
  
  switch (fieldType) {
    case 'COORDINATE':
      return {
        lng: null,
        lat: null
      }
    case 'BOOLEAN':
      return false
    case 'INTEGER':
    case 'FLOAT':
    case 'NUMBER':
      return null
    case 'DATE':
    case 'DATETIME':
      return null
    case 'ENUM': {
      const opts = getEnumOptions(field)
      return opts.length > 0 ? opts[0].value : ''
    }
    case 'ENTITY_REF_MULTI':
    case 'REF_Multi':
      return []
    case 'BATCH_ENTITY_REF':
      return []
    default:
      return ''
  }
}

/**
 * 判断是否为关联字段类型
 */
export function isEntityRefType(type: string): boolean {
  return type === 'ENTITY_REF' || type === 'ENTITY_REF_MULTI' || type === 'REF_Multi'
}
