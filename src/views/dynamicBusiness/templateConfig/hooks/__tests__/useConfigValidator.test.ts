import { describe, it, expect, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useConfigValidator } from '../useConfigValidator'
import type { ConfigFormData } from '../../components/ConfigForm.vue'

describe('useConfigValidator', () => {
  let formData: any

  beforeEach(() => {
    formData = ref<ConfigFormData>({
      pageName: '',
      businessType: '',
      tabs: [],
      fields: []
    })
  })

  describe('validatePageName', () => {
    it('应该验证页面名称不能为空', () => {
      const { validatePageName, errors } = useConfigValidator(formData)

      formData.value.pageName = ''
      const result = validatePageName()

      expect(result).toBe(false)
      expect(errors.value.pageName).toBe('页面名称不能为空')
    })

    it('应该验证页面名称长度不能超过50个字符', () => {
      const { validatePageName, errors } = useConfigValidator(formData)

      formData.value.pageName = 'a'.repeat(51)
      const result = validatePageName()

      expect(result).toBe(false)
      expect(errors.value.pageName).toBe('页面名称长度必须在1-50个字符之间')
    })

    it('应该验证页面名称长度不能少于1个字符', () => {
      const { validatePageName, errors } = useConfigValidator(formData)

      formData.value.pageName = ''
      const result = validatePageName()

      expect(result).toBe(false)
      expect(errors.value.pageName).toBe('页面名称不能为空')
    })

    it('应该通过有效的页面名称验证', () => {
      const { validatePageName, errors } = useConfigValidator(formData)

      formData.value.pageName = '设备管理'
      const result = validatePageName()

      expect(result).toBe(true)
      expect(errors.value.pageName).toBeUndefined()
    })

    it('应该自动去除页面名称的首尾空格', () => {
      const { validatePageName, errors } = useConfigValidator(formData)

      formData.value.pageName = '  设备管理  '
      const result = validatePageName()

      expect(result).toBe(true)
      expect(errors.value.pageName).toBeUndefined()
    })
  })

  describe('validateBusinessType', () => {
    it('应该验证业务类型不能为空', async () => {
      const { validateBusinessType, errors } = useConfigValidator(formData)

      formData.value.businessType = ''
      const result = await validateBusinessType()

      expect(result).toBe(false)
      expect(errors.value.businessType).toBe('业务类型不能为空')
    })

    it('应该验证已知业务类型存在', async () => {
      const { validateBusinessType, errors } = useConfigValidator(formData)

      formData.value.businessType = 'equipment'
      const result = await validateBusinessType()

      expect(result).toBe(true)
      expect(errors.value.businessType).toBeUndefined()
    })

    it('应该验证未知业务类型不存在', async () => {
      const { validateBusinessType, errors } = useConfigValidator(formData)

      formData.value.businessType = 'unknown-type'
      const result = await validateBusinessType()

      expect(result).toBe(false)
      expect(errors.value.businessType).toContain('不存在')
    })

    it('应该支持所有已知业务类型', async () => {
      const { validateBusinessType } = useConfigValidator(formData)

      const knownTypes = ['equipment', 'region', 'personnel']

      for (const type of knownTypes) {
        formData.value.businessType = type
        const result = await validateBusinessType()
        expect(result).toBe(true)
      }
    })
  })

  describe('validateTabs', () => {
    it('应该验证至少需要1个Tab', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = []
      const result = validateTabs()

      expect(result).toBe(false)
      expect(errors.value.tabs).toBe('至少需要配置1个Tab')
    })

    it('应该验证Tab名称不能重复', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = [
        { id: 'tab-1', name: '按分类查看', pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 },
        { id: 'tab-2', name: '按分类查看', pattern: 'B', leftTreeBusinessType: '', displayOrder: 1 }
      ]
      const result = validateTabs()

      expect(result).toBe(false)
      expect(errors.value.tabs).toContain('Tab名称重复')
      expect(errors.value.tabs).toContain('按分类查看')
    })

    it('应该验证Tab名称不能为空', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = [
        { id: 'tab-1', name: '', pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 }
      ]
      const result = validateTabs()

      expect(result).toBe(false)
      expect(errors.value.tabs).toBe('Tab名称不能为空')
    })

    it('应该验证Tab名称长度不能超过20个字符', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = [
        { id: 'tab-1', name: 'a'.repeat(21), pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 }
      ]
      const result = validateTabs()

      expect(result).toBe(false)
      expect(errors.value.tabs).toContain('长度必须在1-20个字符之间')
    })

    it('应该验证Tab必须选择架构模式', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = [
        { id: 'tab-1', name: '按分类查看', pattern: '', leftTreeBusinessType: '', displayOrder: 0 } as any
      ]
      const result = validateTabs()

      expect(result).toBe(false)
      expect(errors.value.tabs).toContain('必须选择架构模式')
    })

    it('应该验证Tab的架构模式必须有效', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = [
        { id: 'tab-1', name: '按分类查看', pattern: 'X' as any, leftTreeBusinessType: '', displayOrder: 0 }
      ]
      const result = validateTabs()

      expect(result).toBe(false)
      expect(errors.value.tabs).toContain('架构模式无效')
    })

    it('应该通过有效的Tab配置验证', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = [
        { id: 'tab-1', name: '按分类查看', pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 },
        { id: 'tab-2', name: '按区域查看', pattern: 'C', leftTreeBusinessType: 'region', displayOrder: 1 }
      ]
      const result = validateTabs()

      expect(result).toBe(true)
      expect(errors.value.tabs).toBeUndefined()
    })

    it('应该支持所有有效的架构模式', () => {
      const { validateTabs } = useConfigValidator(formData)

      const validPatterns = ['A', 'B', 'C', 'D']

      for (const pattern of validPatterns) {
        formData.value.tabs = [
          { id: 'tab-1', name: '测试Tab', pattern: pattern as any, leftTreeBusinessType: '', displayOrder: 0 }
        ]
        const result = validateTabs()
        expect(result).toBe(true)
      }
    })
  })

  describe('validateFields', () => {
    it('应该验证至少需要选择1个字段', () => {
      const { validateFields, errors } = useConfigValidator(formData)

      formData.value.fields = []
      const result = validateFields()

      expect(result).toBe(false)
      expect(errors.value.fields).toBe('至少需要选择1个显示字段')
    })

    it('应该通过有效的字段配置验证', () => {
      const { validateFields, errors } = useConfigValidator(formData)

      formData.value.fields = ['name', 'code', 'status']
      const result = validateFields()

      expect(result).toBe(true)
      expect(errors.value.fields).toBeUndefined()
    })
  })

  describe('validate', () => {
    it('应该验证所有字段', async () => {
      const { validate, errors } = useConfigValidator(formData)

      // 所有字段都为空
      const result = await validate()

      expect(result).toBe(false)
      expect(Object.keys(errors.value).length).toBeGreaterThan(0)
    })

    it('应该在所有字段有效时通过验证', async () => {
      const { validate, errors } = useConfigValidator(formData)

      formData.value = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          { id: 'tab-1', name: '按分类查看', pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 }
        ],
        fields: ['name', 'code']
      }

      const result = await validate()

      expect(result).toBe(true)
      expect(Object.keys(errors.value).length).toBe(0)
    })

    it('应该在验证过程中设置validating状态', async () => {
      const { validate, validating } = useConfigValidator(formData)

      expect(validating.value).toBe(false)

      const validatePromise = validate()
      expect(validating.value).toBe(true)

      await validatePromise
      expect(validating.value).toBe(false)
    })

    it('应该清除之前的验证错误', async () => {
      const { validate, errors } = useConfigValidator(formData)

      // 第一次验证（失败）
      await validate()
      expect(Object.keys(errors.value).length).toBeGreaterThan(0)

      // 修复所有错误
      formData.value = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          { id: 'tab-1', name: '按分类查看', pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 }
        ],
        fields: ['name', 'code']
      }

      // 第二次验证（成功）
      await validate()
      expect(Object.keys(errors.value).length).toBe(0)
    })
  })

  describe('clearErrors', () => {
    it('应该清除所有验证错误', async () => {
      const { validate, clearErrors, errors } = useConfigValidator(formData)

      // 触发验证错误
      await validate()
      expect(Object.keys(errors.value).length).toBeGreaterThan(0)

      // 清除错误
      clearErrors()
      expect(Object.keys(errors.value).length).toBe(0)
    })
  })

  describe('clearError', () => {
    it('应该清除指定字段的验证错误', async () => {
      const { validate, clearError, errors } = useConfigValidator(formData)

      // 触发验证错误
      await validate()
      expect(errors.value.pageName).toBeDefined()

      // 清除pageName的错误
      clearError('pageName')
      expect(errors.value.pageName).toBeUndefined()

      // 其他错误应该还在
      expect(Object.keys(errors.value).length).toBeGreaterThan(0)
    })
  })

  describe('边界情况', () => {
    it('应该处理null和undefined的formData', async () => {
      const nullFormData = ref(null as any)
      const { validate } = useConfigValidator(nullFormData)

      // 不应该抛出错误
      const result = await validate()
      expect(result).toBe(false)
    })

    it('应该处理Tab名称的首尾空格', () => {
      const { validateTabs } = useConfigValidator(formData)

      formData.value.tabs = [
        { id: 'tab-1', name: '  按分类查看  ', pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 }
      ]
      const result = validateTabs()

      expect(result).toBe(true)
    })

    it('应该正确识别多个重复的Tab名称', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = [
        { id: 'tab-1', name: '重复名称', pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 },
        { id: 'tab-2', name: '重复名称', pattern: 'B', leftTreeBusinessType: '', displayOrder: 1 },
        { id: 'tab-3', name: '重复名称', pattern: 'C', leftTreeBusinessType: '', displayOrder: 2 }
      ]
      const result = validateTabs()

      expect(result).toBe(false)
      expect(errors.value.tabs).toContain('重复名称')
    })
  })
})
