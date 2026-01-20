/**
 * 优化后代码的测试用例
 * 
 * 测试优化后的功能是否正常工作
 */

import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { useConfigValidator } from '../hooks/useConfigValidator'
import { ErrorHandler } from '../utils/errorHandler'
import { VALIDATION_RULES } from '../config/validationRules'
import type { ConfigFormData } from '../components/ConfigForm.vue'

describe('优化后的配置验证逻辑', () => {
  it('应该正确验证页面名称', async () => {
    const formData = ref<ConfigFormData>({
      pageName: '',
      businessType: 'equipment',
      tabs: [{ id: '1', name: 'Tab1', pattern: 'A', displayOrder: 0 }],
      fields: ['name']
    })

    const { validate, errors } = useConfigValidator(formData)
    const result = await validate()

    expect(result).toBe(false)
    expect(errors.value.length).toBeGreaterThan(0)
    expect(errors.value.some(e => e.field === 'pageName')).toBe(true)
  })

  it('应该正确验证Tab列表', async () => {
    const formData = ref<ConfigFormData>({
      pageName: '测试页面',
      businessType: 'equipment',
      tabs: [],
      fields: ['name']
    })

    const { validate, errors } = useConfigValidator(formData)
    const result = await validate()

    expect(result).toBe(false)
    expect(errors.value.some(e => e.field === 'tabs')).toBe(true)
  })

  it('应该正确验证字段列表', async () => {
    const formData = ref<ConfigFormData>({
      pageName: '测试页面',
      businessType: 'equipment',
      tabs: [{ id: '1', name: 'Tab1', pattern: 'A', displayOrder: 0 }],
      fields: []
    })

    const { validate, errors } = useConfigValidator(formData)
    const result = await validate()

    expect(result).toBe(false)
    expect(errors.value.some(e => e.field === 'fields')).toBe(true)
  })
})

describe('错误处理器', () => {
  it('应该正确解析网络错误', () => {
    const error = { message: 'Network Error' }
    const errorInfo = ErrorHandler.parseError(error)

    expect(errorInfo.type).toBe('network')
    expect(errorInfo.title).toBe('网络连接失败')
  })

  it('应该正确解析验证错误', () => {
    const error = new Error('配置验证失败')
    const errorInfo = ErrorHandler.parseError(error, 'config-validation-failed')

    expect(errorInfo.type).toBe('validation')
    expect(errorInfo.title).toBe('配置验证失败')
  })
})

describe('验证规则配置', () => {
  it('应该包含所有必需的验证规则', () => {
    expect(VALIDATION_RULES.pageName).toBeDefined()
    expect(VALIDATION_RULES.businessType).toBeDefined()
    expect(VALIDATION_RULES.tabs).toBeDefined()
    expect(VALIDATION_RULES.fields).toBeDefined()
  })

  it('页面名称规则应该有正确的配置', () => {
    const rules = VALIDATION_RULES.pageName
    expect(rules.required).toBe(true)
    expect(rules.minLength).toBe(1)
    expect(rules.maxLength).toBe(50)
    expect(rules.pattern).toBeInstanceOf(RegExp)
  })
})




















