import { ref, type Ref } from 'vue'
import { useDebounceFn } from '@vueuse/core'
import type { ConfigFormData } from '../components/ConfigForm.vue'
import { VALIDATION_RULES, type ValidationError } from '../config/validationRules'
import { checkBusinessTypeExists } from '@/api/system/businessType'

/**
 * 配置验证 Hook（优化版）
 */
export function useConfigValidator(formData: Ref<ConfigFormData>) {
  // 验证错误列表
  const errors = ref<ValidationError[]>([])
  
  // 验证中状态
  const validating = ref(false)

  // 业务类型检查缓存
  const businessTypeCache = new Map<string, boolean>()

  /**
   * 通用字段验证器
   */
  const validateField = async (
    fieldName: string,
    value: any,
    rules: any
  ): Promise<ValidationError[]> => {
    const fieldErrors: ValidationError[] = []

    // 必填验证
    const isEmptyArray = Array.isArray(value) && value.length === 0
    const isEmptyString = typeof value === 'string' && value.trim() === ''
    if (rules.required && (!value || isEmptyArray || isEmptyString)) {
      fieldErrors.push({
        field: fieldName,
        rule: 'required',
        message: rules.messages.required,
        value
      })
      return fieldErrors
    }

    // 字符串类型验证
    if (typeof value === 'string') {
      // 长度验证
      if (rules.minLength && value.length < rules.minLength) {
        fieldErrors.push({
          field: fieldName,
          rule: 'minLength',
          message: rules.messages.minLength,
          value
        })
      }

      if (rules.maxLength && value.length > rules.maxLength) {
        fieldErrors.push({
          field: fieldName,
          rule: 'maxLength',
          message: rules.messages.maxLength,
          value
        })
      }

      // 正则验证
      if (rules.pattern && !rules.pattern.test(value)) {
        fieldErrors.push({
          field: fieldName,
          rule: 'pattern',
          message: rules.messages.pattern,
          value
        })
      }
    }

    // 注意：业务类型的异步验证在 validateBusinessType 中单独处理
    // 这里不再处理，避免重复验证

    return fieldErrors
  }

  /**
   * 验证页面名称
   */
  const validatePageName = async (): Promise<ValidationError[]> => {
    const value = formData.value.pageName?.trim()
    return validateField('pageName', value, VALIDATION_RULES.pageName)
  }

  /**
   * 验证业务类型（带防抖和缓存）
   */
  const validateBusinessTypeInternal = async (): Promise<ValidationError[]> => {
    const value = formData.value.businessType?.trim()
    
    if (!value) {
      return [{
        field: 'businessType',
        rule: 'required',
        message: VALIDATION_RULES.businessType.messages.required || '业务类型不能为空',
        value
      }]
    }

    // 检查缓存
    if (businessTypeCache.has(value)) {
      const exists = businessTypeCache.get(value)!
      if (!exists) {
        return [{
          field: 'businessType',
          rule: 'notExists',
          message: (VALIDATION_RULES.businessType.messages.notExists || '业务类型不存在: {value}').replace('{value}', value),
          value
        }]
      }
      return []
    }

    // API 检查
    try {
      const response = await checkBusinessTypeExists(value)
      const exists = response?.data ?? response
      
      // 更新缓存
      businessTypeCache.set(value, !!exists)
      
      if (!exists) {
        return [{
          field: 'businessType',
          rule: 'notExists',
          message: (VALIDATION_RULES.businessType.messages.notExists || '业务类型不存在: {value}').replace('{value}', value),
          value
        }]
      }
      
      return []
    } catch (error) {
      console.error('业务类型检查失败:', error)
      return [{
        field: 'businessType',
        rule: 'checkFailed',
        message: '业务类型验证失败，请稍后重试',
        value
      }]
    }
  }

  /**
   * 验证业务类型（带防抖）
   */
  const validateBusinessType = useDebounceFn(validateBusinessTypeInternal, 500)

  /**
   * 验证 Tab 列表
   */
  const validateTabs = async (): Promise<ValidationError[]> => {
    const tabs = formData.value.tabs
    const fieldErrors: ValidationError[] = []

    // 检查是否至少有一个 Tab
    if (!tabs || tabs.length === 0) {
      fieldErrors.push({
        field: 'tabs',
        rule: 'required',
        message: VALIDATION_RULES.tabs.messages.required || '至少需要配置一个 Tab'
      })
      return fieldErrors
    }

    // 检查 Tab 名称唯一性
    const tabNames = tabs.map(tab => tab.name?.trim() || '')
    const duplicates = tabNames.filter((name, index) => tabNames.indexOf(name) !== index)
    
    if (duplicates.length > 0) {
      const uniqueDuplicates = Array.from(new Set(duplicates))
      uniqueDuplicates.forEach(name => {
        fieldErrors.push({
          field: 'tabs',
          rule: 'duplicate',
          message: (VALIDATION_RULES.tabs.messages.duplicate || 'Tab 名称重复: {value}').replace('{value}', name),
          value: name
        })
      })
    }

    // 验证每个 Tab 的名称
    for (let i = 0; i < tabs.length; i++) {
      const tab = tabs[i]
      const tabNameErrors = await validateField(
        `tabs[${i}].name`,
        tab.name?.trim(),
        VALIDATION_RULES.tabName
      )
      fieldErrors.push(...tabNameErrors)

      // 验证 pattern
      if (!tab.pattern || !['A', 'B', 'C', 'D'].includes(tab.pattern)) {
        fieldErrors.push({
          field: `tabs[${i}].pattern`,
          rule: 'invalid',
          message: `Tab "${tab.name}" 必须选择有效的架构模式（A/B/C/D）`,
          value: tab.pattern
        })
      }
    }

    return fieldErrors
  }

  /**
   * 验证字段列表
   * TODO: 字段配置校验已暂停，后期恢复
   */
  const validateFields = async (): Promise<ValidationError[]> => {
    // 暂时跳过字段配置校验
    return []
    // const fields = formData.value.fields
    // return validateField('fields', fields, VALIDATION_RULES.fields)
  }

  /**
   * 验证所有配置
   */
  const validate = async (): Promise<boolean> => {
    validating.value = true
    errors.value = []

    try {
      // 并行验证所有字段
      // TODO: validateFields() 已暂停校验，后期恢复
      const results = await Promise.all([
        validatePageName(),
        validateBusinessType(),
        validateTabs(),
        validateFields() // 当前返回空数组，不进行校验
      ])

      // 合并所有错误
      errors.value = results.flat()

      return errors.value.length === 0
    } catch (error) {
      console.error('配置验证失败:', error)
      errors.value.push({
        field: 'general',
        rule: 'exception',
        message: '配置验证失败，请检查所有字段'
      })
      return false
    } finally {
      validating.value = false
    }
  }

  /**
   * 获取字段错误信息（兼容旧接口）
   */
  const getFieldErrors = (fieldName: string): ValidationError[] => {
    return errors.value.filter(error => error.field === fieldName)
  }

  /**
   * 获取字段错误消息（兼容旧接口）
   */
  const getFieldErrorMessage = (fieldName: string): string => {
    const fieldErrors = getFieldErrors(fieldName)
    return fieldErrors.map(error => error.message).join('; ')
  }

  /**
   * 获取错误对象（兼容旧接口）
   */
  const getErrorsObject = (): Record<string, string> => {
    const errorsObj: Record<string, string> = {}
    errors.value.forEach(error => {
      if (!errorsObj[error.field]) {
        errorsObj[error.field] = error.message
      } else {
        errorsObj[error.field] += '; ' + error.message
      }
    })
    return errorsObj
  }

  /**
   * 清除所有验证错误
   */
  const clearErrors = () => {
    errors.value = []
  }

  /**
   * 清除指定字段的验证错误
   */
  const clearError = (field: string) => {
    errors.value = errors.value.filter(error => error.field !== field)
  }

  return {
    errors,
    validating,
    validate,
    validatePageName,
    validateBusinessType,
    validateTabs,
    validateFields,
    getFieldErrors,
    getFieldErrorMessage,
    getErrorsObject,
    clearErrors,
    clearError
  }
}
