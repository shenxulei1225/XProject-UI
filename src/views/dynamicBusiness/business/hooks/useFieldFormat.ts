/**
 * 字段格式化 Hook
 * 
 * 负责字段的格式化和缓存管理
 * 
 * @see XProject/.kiro/specs/architecture-pattern-alignment/design.md
 */

import { ref } from 'vue'
import type { Ref } from 'vue'

/**
 * 字段信息接口
 */
export interface FieldInfo {
  name: string
  unit?: string
  type?: string
  targetBusinessType?: string
  targetModelCode?: string
  displayFieldCode?: string
}

/**
 * useFieldFormat 返回值类型
 */
export interface UseFieldFormatReturn {
  /** 模型字段缓存 */
  modelFieldsCache: Ref<Record<string | number, Record<string, FieldInfo>>>
  /** 实体名称缓存 */
  entityNameCache: Ref<Record<string, string>>
  /** 获取字段名称 */
  getFieldName: (entity: any, fieldId: string | number) => string
  /** 获取字段单位 */
  getFieldUnit: (entity: any, fieldId: string | number) => string
  /** 获取字段信息 */
  getFieldInfo: (entity: any, fieldId: string | number) => FieldInfo | undefined
  /** 格式化字段值 */
  formatFieldValue: (value: any, fieldInfo?: FieldInfo) => string
  /** 解析自定义字段 */
  getParsedCustomFields: (customFieldsStr: any) => Record<string, any>
  /** 获取分类字段名称 */
  getCategoryFieldName: (category: any, fieldId: string | number) => string
  /** 获取分类字段单位 */
  getCategoryFieldUnit: (category: any, fieldId: string | number) => string
  /** 获取分类字段信息 */
  getCategoryFieldInfo: (category: any, fieldId: string | number) => FieldInfo | undefined
  /** 清除缓存 */
  clearCache: () => void
}

/**
 * 字段格式化 Hook
 */
export function useFieldFormat(): UseFieldFormatReturn {
  // 缓存
  const modelFieldsCache = ref<Record<string | number, Record<string, FieldInfo>>>({})
  const entityNameCache = ref<Record<string, string>>({})

  /**
   * 解析 customFields JSON 字符串
   */
  const getParsedCustomFields = (customFieldsStr: any): Record<string, any> => {
    if (!customFieldsStr) return {}
    try {
      return typeof customFieldsStr === 'string' ? JSON.parse(customFieldsStr) : customFieldsStr
    } catch (error) {
      console.error('解析 customFields 失败', error)
      return {}
    }
  }

  /**
   * 获取字段信息
   */
  const getFieldInfo = (entity: any, fieldId: string | number): FieldInfo | undefined => {
    const fieldIdStr = String(fieldId)
    if (entity.fieldMap && entity.fieldMap[fieldIdStr]) {
      const fieldInfo = entity.fieldMap[fieldIdStr]
      return typeof fieldInfo === 'object' ? fieldInfo : undefined
    }
    return undefined
  }

  /**
   * 获取字段名称
   */
  const getFieldName = (entity: any, fieldId: string | number): string => {
    const fieldIdStr = String(fieldId)
    if (entity.fieldMap && entity.fieldMap[fieldIdStr]) {
      const fieldInfo = entity.fieldMap[fieldIdStr]
      return typeof fieldInfo === 'string' ? fieldInfo : fieldInfo.name
    }
    return `字段${fieldIdStr}`
  }

  /**
   * 获取字段单位
   */
  const getFieldUnit = (entity: any, fieldId: string | number): string => {
    const fieldIdStr = String(fieldId)
    if (entity.fieldMap && entity.fieldMap[fieldIdStr]) {
      const fieldInfo = entity.fieldMap[fieldIdStr]
      if (typeof fieldInfo === 'object' && fieldInfo.unit) {
        const unit = fieldInfo.unit
        if (typeof unit === 'object') {
          return unit.label || unit.value || unit.name || ''
        }
        return unit
      }
    }
    return ''
  }

  /**
   * 格式化字段值
   */
  const formatFieldValue = (value: any, fieldInfo?: FieldInfo): string => {
    if (value === null || value === undefined) return '-'

    // 处理实体引用类型
    if (fieldInfo?.type === 'ENTITY_REF' && fieldInfo?.targetBusinessType && value) {
      const cacheKey = `${fieldInfo.targetBusinessType}_${value}`
      const entityName = entityNameCache.value[cacheKey]
      return entityName || String(value)
    }

    // 处理日期时间格式
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
      try {
        const date = new Date(value)
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')
        const hours = String(date.getHours()).padStart(2, '0')
        const minutes = String(date.getMinutes()).padStart(2, '0')
        const seconds = String(date.getSeconds()).padStart(2, '0')
        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
      } catch (error) {
        return value
      }
    }

    // 处理日期格式
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return value
    }

    return String(value)
  }

  /**
   * 获取分类字段信息
   */
  const getCategoryFieldInfo = (category: any, fieldId: string | number): FieldInfo | undefined => {
    const fieldIdStr = String(fieldId)
    if (category.fieldMap && category.fieldMap[fieldIdStr]) {
      const fieldInfo = category.fieldMap[fieldIdStr]
      return typeof fieldInfo === 'object' ? fieldInfo : undefined
    }
    return undefined
  }

  /**
   * 获取分类字段名称
   */
  const getCategoryFieldName = (category: any, fieldId: string | number): string => {
    const fieldIdStr = String(fieldId)
    if (category.fieldMap && category.fieldMap[fieldIdStr]) {
      const fieldInfo = category.fieldMap[fieldIdStr]
      return typeof fieldInfo === 'string' ? fieldInfo : fieldInfo.name
    }
    return `字段${fieldIdStr}`
  }

  /**
   * 获取分类字段单位
   */
  const getCategoryFieldUnit = (category: any, fieldId: string | number): string => {
    const fieldIdStr = String(fieldId)
    if (category.fieldMap && category.fieldMap[fieldIdStr]) {
      const fieldInfo = category.fieldMap[fieldIdStr]
      if (typeof fieldInfo === 'object' && fieldInfo.unit) {
        const unit = fieldInfo.unit
        if (typeof unit === 'object') {
          return unit.label || unit.value || unit.name || ''
        }
        return unit
      }
    }
    return ''
  }

  /**
   * 清除缓存
   */
  const clearCache = () => {
    modelFieldsCache.value = {}
    entityNameCache.value = {}
  }

  return {
    modelFieldsCache,
    entityNameCache,
    getFieldName,
    getFieldUnit,
    getFieldInfo,
    formatFieldValue,
    getParsedCustomFields,
    getCategoryFieldName,
    getCategoryFieldUnit,
    getCategoryFieldInfo,
    clearCache
  }
}
