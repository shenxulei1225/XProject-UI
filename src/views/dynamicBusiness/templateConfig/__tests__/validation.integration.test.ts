import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ref } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { useConfigValidator } from '../hooks/useConfigValidator'
import ConfigForm from '../components/ConfigForm.vue'
import type { ConfigFormData } from '../components/ConfigForm.vue'

/**
 * 配置验证和错误提示集成测试
 * 
 * 测试目标：
 * 1. 测试页面名称验证（必填、长度1-50）
 * 2. 测试业务类型验证（必填、存在性检查）
 * 3. 测试Tab列表验证（至少1个、名称唯一性）
 * 4. 测试字段列表验证（至少1个）
 * 5. 测试错误提示的准确性和友好性
 * 6. 测试验证时机（失焦、提交时）
 */

// Mock Element Plus
vi.mock('element-plus', async () => {
  const actual = await vi.importActual('element-plus')
  return {
    ...actual,
    ElMessage: {
      success: vi.fn(),
      error: vi.fn(),
      warning: vi.fn()
    }
  }
})

// Mock Element Plus Icons
vi.mock('@element-plus/icons-vue', () => ({
  Plus: 'Plus'
}))

describe('配置验证和错误提示集成测试', () => {
  describe('1. 页面名称验证', () => {
    let formData: any

    beforeEach(() => {
      formData = ref<ConfigFormData>({
        pageName: '',
        businessType: '',
        tabs: [],
        fields: []
      })
    })

    it('1.1 应该验证页面名称为必填项', () => {
      const { validatePageName, errors } = useConfigValidator(formData)

      formData.value.pageName = ''
      const result = validatePageName()

      expect(result).toBe(false)
      expect(errors.value.pageName).toBe('页面名称不能为空')
      expect(errors.value.pageName).toContain('不能为空')
    })

    it('1.2 应该验证页面名称长度不能少于1个字符', () => {
      const { validatePageName, errors } = useConfigValidator(formData)

      formData.value.pageName = ''
      const result = validatePageName()

      expect(result).toBe(false)
      expect(errors.value.pageName).toBeDefined()
    })

    it('1.3 应该验证页面名称长度不能超过50个字符', () => {
      const { validatePageName, errors } = useConfigValidator(formData)

      formData.value.pageName = 'a'.repeat(51)
      const result = validatePageName()

      expect(result).toBe(false)
      expect(errors.value.pageName).toContain('1-50')
      expect(errors.value.pageName).toContain('字符')
    })

    it('1.4 应该验证页面名称长度为50个字符时通过', () => {
      const { validatePageName, errors } = useConfigValidator(formData)

      formData.value.pageName = 'a'.repeat(50)
      const result = validatePageName()

      expect(result).toBe(true)
      expect(errors.value.pageName).toBeUndefined()
    })

    it('1.5 应该验证页面名称长度为1个字符时通过', () => {
      const { validatePageName, errors } = useConfigValidator(formData)

      formData.value.pageName = 'a'
      const result = validatePageName()

      expect(result).toBe(true)
      expect(errors.value.pageName).toBeUndefined()
    })

    it('1.6 应该自动去除页面名称的首尾空格', () => {
      const { validatePageName, errors } = useConfigValidator(formData)

      formData.value.pageName = '  设备管理  '
      const result = validatePageName()

      expect(result).toBe(true)
      expect(errors.value.pageName).toBeUndefined()
    })

    it('1.7 应该验证只包含空格的页面名称为无效', () => {
      const { validatePageName, errors } = useConfigValidator(formData)

      formData.value.pageName = '   '
      const result = validatePageName()

      expect(result).toBe(false)
      expect(errors.value.pageName).toBe('页面名称不能为空')
    })

    it('1.8 应该提供友好的错误提示信息', () => {
      const { validatePageName, errors } = useConfigValidator(formData)

      // 测试空值错误提示
      formData.value.pageName = ''
      validatePageName()
      expect(errors.value.pageName).toMatch(/不能为空/)

      // 测试长度错误提示
      formData.value.pageName = 'a'.repeat(51)
      validatePageName()
      expect(errors.value.pageName).toMatch(/长度/)
      expect(errors.value.pageName).toMatch(/1-50/)
    })
  })

  describe('2. 业务类型验证', () => {
    let formData: any

    beforeEach(() => {
      formData = ref<ConfigFormData>({
        pageName: '',
        businessType: '',
        tabs: [],
        fields: []
      })
    })

    it('2.1 应该验证业务类型为必填项', async () => {
      const { validateBusinessType, errors } = useConfigValidator(formData)

      formData.value.businessType = ''
      const result = await validateBusinessType()

      expect(result).toBe(false)
      expect(errors.value.businessType).toBe('业务类型不能为空')
    })

    it('2.2 应该验证已知业务类型存在（equipment）', async () => {
      const { validateBusinessType, errors } = useConfigValidator(formData)

      formData.value.businessType = 'equipment'
      const result = await validateBusinessType()

      expect(result).toBe(true)
      expect(errors.value.businessType).toBeUndefined()
    })

    it('2.3 应该验证已知业务类型存在（region）', async () => {
      const { validateBusinessType, errors } = useConfigValidator(formData)

      formData.value.businessType = 'region'
      const result = await validateBusinessType()

      expect(result).toBe(true)
      expect(errors.value.businessType).toBeUndefined()
    })

    it('2.4 应该验证已知业务类型存在（personnel）', async () => {
      const { validateBusinessType, errors } = useConfigValidator(formData)

      formData.value.businessType = 'personnel'
      const result = await validateBusinessType()

      expect(result).toBe(true)
      expect(errors.value.businessType).toBeUndefined()
    })

    it('2.5 应该验证未知业务类型不存在', async () => {
      const { validateBusinessType, errors } = useConfigValidator(formData)

      formData.value.businessType = 'unknown-type'
      const result = await validateBusinessType()

      expect(result).toBe(false)
      expect(errors.value.businessType).toContain('不存在')
      expect(errors.value.businessType).toContain('unknown-type')
    })

    it('2.6 应该提供友好的业务类型错误提示', async () => {
      const { validateBusinessType, errors } = useConfigValidator(formData)

      // 测试空值错误提示
      formData.value.businessType = ''
      await validateBusinessType()
      expect(errors.value.businessType).toMatch(/不能为空/)

      // 测试不存在错误提示
      formData.value.businessType = 'invalid-type'
      await validateBusinessType()
      expect(errors.value.businessType).toMatch(/不存在/)
    })
  })

  describe('3. Tab列表验证', () => {
    let formData: any

    beforeEach(() => {
      formData = ref<ConfigFormData>({
        pageName: '',
        businessType: '',
        tabs: [],
        fields: []
      })
    })

    it('3.1 应该验证至少需要1个Tab', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = []
      const result = validateTabs()

      expect(result).toBe(false)
      expect(errors.value.tabs).toBe('至少需要配置1个Tab')
      expect(errors.value.tabs).toContain('至少')
    })

    it('3.2 应该验证Tab名称不能重复', () => {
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

    it('3.3 应该验证多个重复的Tab名称', () => {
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

    it('3.4 应该验证Tab名称不能为空', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = [
        { id: 'tab-1', name: '', pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 }
      ]
      const result = validateTabs()

      expect(result).toBe(false)
      expect(errors.value.tabs).toBe('Tab名称不能为空')
    })

    it('3.5 应该验证Tab名称长度不能超过20个字符', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = [
        { id: 'tab-1', name: 'a'.repeat(21), pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 }
      ]
      const result = validateTabs()

      expect(result).toBe(false)
      expect(errors.value.tabs).toContain('长度')
      expect(errors.value.tabs).toContain('1-20')
    })

    it('3.6 应该验证Tab名称长度为20个字符时通过', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = [
        { id: 'tab-1', name: 'a'.repeat(20), pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 }
      ]
      const result = validateTabs()

      expect(result).toBe(true)
      expect(errors.value.tabs).toBeUndefined()
    })

    it('3.7 应该验证Tab必须选择架构模式', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = [
        { id: 'tab-1', name: '按分类查看', pattern: '', leftTreeBusinessType: '', displayOrder: 0 } as any
      ]
      const result = validateTabs()

      expect(result).toBe(false)
      expect(errors.value.tabs).toContain('必须选择架构模式')
    })

    it('3.8 应该验证Tab的架构模式必须有效（A/B/C/D）', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = [
        { id: 'tab-1', name: '按分类查看', pattern: 'X' as any, leftTreeBusinessType: '', displayOrder: 0 }
      ]
      const result = validateTabs()

      expect(result).toBe(false)
      expect(errors.value.tabs).toContain('架构模式无效')
    })

    it('3.9 应该支持所有有效的架构模式（A/B/C/D）', () => {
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

    it('3.10 应该通过有效的Tab配置验证', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = [
        { id: 'tab-1', name: '按分类查看', pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 },
        { id: 'tab-2', name: '按区域查看', pattern: 'C', leftTreeBusinessType: 'region', displayOrder: 1 }
      ]
      const result = validateTabs()

      expect(result).toBe(true)
      expect(errors.value.tabs).toBeUndefined()
    })

    it('3.11 应该提供友好的Tab验证错误提示', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      // 测试空列表错误提示
      formData.value.tabs = []
      validateTabs()
      expect(errors.value.tabs).toMatch(/至少/)

      // 测试重复名称错误提示
      formData.value.tabs = [
        { id: 'tab-1', name: '重复', pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 },
        { id: 'tab-2', name: '重复', pattern: 'B', leftTreeBusinessType: '', displayOrder: 1 }
      ]
      validateTabs()
      expect(errors.value.tabs).toMatch(/重复/)

      // 测试空名称错误提示
      formData.value.tabs = [
        { id: 'tab-1', name: '', pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 }
      ]
      validateTabs()
      expect(errors.value.tabs).toMatch(/不能为空/)
    })
  })

  describe('4. 字段列表验证', () => {
    let formData: any

    beforeEach(() => {
      formData = ref<ConfigFormData>({
        pageName: '',
        businessType: '',
        tabs: [],
        fields: []
      })
    })

    it('4.1 应该验证至少需要选择1个字段', () => {
      const { validateFields, errors } = useConfigValidator(formData)

      formData.value.fields = []
      const result = validateFields()

      expect(result).toBe(false)
      expect(errors.value.fields).toBe('至少需要选择1个显示字段')
      expect(errors.value.fields).toContain('至少')
    })

    it('4.2 应该通过有效的字段配置验证', () => {
      const { validateFields, errors } = useConfigValidator(formData)

      formData.value.fields = ['name', 'code', 'status']
      const result = validateFields()

      expect(result).toBe(true)
      expect(errors.value.fields).toBeUndefined()
    })

    it('4.3 应该支持选择单个字段', () => {
      const { validateFields, errors } = useConfigValidator(formData)

      formData.value.fields = ['name']
      const result = validateFields()

      expect(result).toBe(true)
      expect(errors.value.fields).toBeUndefined()
    })

    it('4.4 应该支持选择多个字段', () => {
      const { validateFields, errors } = useConfigValidator(formData)

      formData.value.fields = ['name', 'code', 'model', 'status', 'location']
      const result = validateFields()

      expect(result).toBe(true)
      expect(errors.value.fields).toBeUndefined()
    })

    it('4.5 应该提供友好的字段验证错误提示', () => {
      const { validateFields, errors } = useConfigValidator(formData)

      formData.value.fields = []
      validateFields()
      expect(errors.value.fields).toMatch(/至少/)
      expect(errors.value.fields).toMatch(/字段/)
    })
  })

  describe('5. 完整配置验证', () => {
    let formData: any

    beforeEach(() => {
      formData = ref<ConfigFormData>({
        pageName: '',
        businessType: '',
        tabs: [],
        fields: []
      })
    })

    it('5.1 应该验证所有字段都为空时失败', async () => {
      const { validate, errors } = useConfigValidator(formData)

      const result = await validate()

      expect(result).toBe(false)
      expect(Object.keys(errors.value).length).toBeGreaterThan(0)
      expect(errors.value.pageName).toBeDefined()
      expect(errors.value.businessType).toBeDefined()
      expect(errors.value.tabs).toBeDefined()
      expect(errors.value.fields).toBeDefined()
    })

    it('5.2 应该在所有字段有效时通过验证', async () => {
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

    it('5.3 应该在验证过程中设置validating状态', async () => {
      const { validate, validating } = useConfigValidator(formData)

      expect(validating.value).toBe(false)

      const validatePromise = validate()
      expect(validating.value).toBe(true)

      await validatePromise
      expect(validating.value).toBe(false)
    })

    it('5.4 应该清除之前的验证错误', async () => {
      const { validate, errors } = useConfigValidator(formData)

      // 第一次验证（失败）
      await validate()
      const errorCount = Object.keys(errors.value).length
      expect(errorCount).toBeGreaterThan(0)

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

    it('5.5 应该支持部分字段有效的情况', async () => {
      const { validate, errors } = useConfigValidator(formData)

      formData.value = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [], // 无效
        fields: [] // 无效
      }

      const result = await validate()

      expect(result).toBe(false)
      expect(errors.value.pageName).toBeUndefined() // 有效
      expect(errors.value.businessType).toBeUndefined() // 有效
      expect(errors.value.tabs).toBeDefined() // 无效
      expect(errors.value.fields).toBeDefined() // 无效
    })

    it('5.6 应该验证复杂的有效配置', async () => {
      const { validate, errors } = useConfigValidator(formData)

      formData.value = {
        pageName: '设备管理系统',
        businessType: 'equipment',
        tabs: [
          { id: 'tab-1', name: '按分类查看', pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 },
          { id: 'tab-2', name: '按区域查看', pattern: 'C', leftTreeBusinessType: 'region', displayOrder: 1 },
          { id: 'tab-3', name: '按人员查看', pattern: 'A', leftTreeBusinessType: 'personnel', displayOrder: 2 }
        ],
        fields: ['name', 'code', 'model', 'status', 'location', 'description']
      }

      const result = await validate()

      expect(result).toBe(true)
      expect(Object.keys(errors.value).length).toBe(0)
    })
  })

  describe('6. 错误提示的准确性和友好性', () => {
    let formData: any

    beforeEach(() => {
      formData = ref<ConfigFormData>({
        pageName: '',
        businessType: '',
        tabs: [],
        fields: []
      })
    })

    it('6.1 错误提示应该使用中文', async () => {
      const { validate, errors } = useConfigValidator(formData)

      await validate()

      // 检查所有错误提示都是中文
      Object.values(errors.value).forEach(error => {
        expect(error).toMatch(/[\u4e00-\u9fa5]/) // 包含中文字符
      })
    })

    it('6.2 错误提示应该明确指出问题', async () => {
      const { validate, errors } = useConfigValidator(formData)

      await validate()

      // 页面名称错误应该明确
      expect(errors.value.pageName).toContain('页面名称')
      expect(errors.value.pageName).toContain('不能为空')

      // 业务类型错误应该明确
      expect(errors.value.businessType).toContain('业务类型')
      expect(errors.value.businessType).toContain('不能为空')

      // Tab错误应该明确
      expect(errors.value.tabs).toContain('Tab')

      // 字段错误应该明确
      expect(errors.value.fields).toContain('字段')
    })

    it('6.3 错误提示应该包含具体的限制信息', () => {
      const { validatePageName, validateTabs, errors } = useConfigValidator(formData)

      // 页面名称长度限制
      formData.value.pageName = 'a'.repeat(51)
      validatePageName()
      expect(errors.value.pageName).toContain('1-50')

      // Tab名称长度限制
      formData.value.tabs = [
        { id: 'tab-1', name: 'a'.repeat(21), pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 }
      ]
      validateTabs()
      expect(errors.value.tabs).toContain('1-20')
    })

    it('6.4 重复名称错误应该列出重复的名称', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = [
        { id: 'tab-1', name: '重复Tab', pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 },
        { id: 'tab-2', name: '重复Tab', pattern: 'B', leftTreeBusinessType: '', displayOrder: 1 }
      ]
      validateTabs()

      expect(errors.value.tabs).toContain('重复')
      expect(errors.value.tabs).toContain('重复Tab')
    })

    it('6.5 业务类型不存在错误应该包含业务类型名称', async () => {
      const { validateBusinessType, errors } = useConfigValidator(formData)

      formData.value.businessType = 'invalid-type'
      await validateBusinessType()

      expect(errors.value.businessType).toContain('invalid-type')
      expect(errors.value.businessType).toContain('不存在')
    })
  })

  describe('7. 验证时机测试', () => {
    let formData: any

    beforeEach(() => {
      formData = ref<ConfigFormData>({
        pageName: '',
        businessType: '',
        tabs: [],
        fields: []
      })
    })

    it('7.1 应该支持单独验证页面名称（失焦时）', () => {
      const { validatePageName, errors } = useConfigValidator(formData)

      formData.value.pageName = ''
      validatePageName()

      expect(errors.value.pageName).toBeDefined()
      // 其他字段不应该有错误
      expect(errors.value.businessType).toBeUndefined()
      expect(errors.value.tabs).toBeUndefined()
      expect(errors.value.fields).toBeUndefined()
    })

    it('7.2 应该支持单独验证业务类型（失焦时）', async () => {
      const { validateBusinessType, errors } = useConfigValidator(formData)

      formData.value.businessType = ''
      await validateBusinessType()

      expect(errors.value.businessType).toBeDefined()
      // 其他字段不应该有错误
      expect(errors.value.pageName).toBeUndefined()
      expect(errors.value.tabs).toBeUndefined()
      expect(errors.value.fields).toBeUndefined()
    })

    it('7.3 应该支持单独验证Tab列表', () => {
      const { validateTabs, errors } = useConfigValidator(formData)

      formData.value.tabs = []
      validateTabs()

      expect(errors.value.tabs).toBeDefined()
      // 其他字段不应该有错误
      expect(errors.value.pageName).toBeUndefined()
      expect(errors.value.businessType).toBeUndefined()
      expect(errors.value.fields).toBeUndefined()
    })

    it('7.4 应该支持单独验证字段列表', () => {
      const { validateFields, errors } = useConfigValidator(formData)

      formData.value.fields = []
      validateFields()

      expect(errors.value.fields).toBeDefined()
      // 其他字段不应该有错误
      expect(errors.value.pageName).toBeUndefined()
      expect(errors.value.businessType).toBeUndefined()
      expect(errors.value.tabs).toBeUndefined()
    })

    it('7.5 应该支持提交时验证所有字段', async () => {
      const { validate, errors } = useConfigValidator(formData)

      await validate()

      // 所有字段都应该有错误
      expect(errors.value.pageName).toBeDefined()
      expect(errors.value.businessType).toBeDefined()
      expect(errors.value.tabs).toBeDefined()
      expect(errors.value.fields).toBeDefined()
    })
  })

  describe('8. 错误清除功能', () => {
    let formData: any

    beforeEach(() => {
      formData = ref<ConfigFormData>({
        pageName: '',
        businessType: '',
        tabs: [],
        fields: []
      })
    })

    it('8.1 应该支持清除所有验证错误', async () => {
      const { validate, clearErrors, errors } = useConfigValidator(formData)

      // 触发验证错误
      await validate()
      expect(Object.keys(errors.value).length).toBeGreaterThan(0)

      // 清除所有错误
      clearErrors()
      expect(Object.keys(errors.value).length).toBe(0)
    })

    it('8.2 应该支持清除指定字段的验证错误', async () => {
      const { validate, clearError, errors } = useConfigValidator(formData)

      // 触发验证错误
      await validate()
      expect(errors.value.pageName).toBeDefined()
      expect(errors.value.businessType).toBeDefined()

      // 清除pageName的错误
      clearError('pageName')
      expect(errors.value.pageName).toBeUndefined()

      // 其他错误应该还在
      expect(errors.value.businessType).toBeDefined()
      expect(Object.keys(errors.value).length).toBeGreaterThan(0)
    })

    it('8.3 字段验证通过时应该自动清除该字段的错误', () => {
      const { validatePageName, errors } = useConfigValidator(formData)

      // 先触发错误
      formData.value.pageName = ''
      validatePageName()
      expect(errors.value.pageName).toBeDefined()

      // 修复后再验证
      formData.value.pageName = '设备管理'
      validatePageName()
      expect(errors.value.pageName).toBeUndefined()
    })

    it('8.4 完整验证通过时应该清除所有错误', async () => {
      const { validate, errors } = useConfigValidator(formData)

      // 第一次验证（失败）
      await validate()
      expect(Object.keys(errors.value).length).toBeGreaterThan(0)

      // 修复所有错误后再验证
      formData.value = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          { id: 'tab-1', name: '按分类查看', pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 }
        ],
        fields: ['name', 'code']
      }

      await validate()
      expect(Object.keys(errors.value).length).toBe(0)
    })
  })

  describe('9. 边界情况和异常处理', () => {
    it('9.1 应该处理null和undefined的formData', async () => {
      const nullFormData = ref(null as any)
      const { validate } = useConfigValidator(nullFormData)

      // 不应该抛出错误
      const result = await validate()
      expect(result).toBe(false)
    })

    it('9.2 应该处理Tab名称的首尾空格', () => {
      const formData = ref<ConfigFormData>({
        pageName: '',
        businessType: '',
        tabs: [
          { id: 'tab-1', name: '  按分类查看  ', pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 }
        ],
        fields: []
      })

      const { validateTabs } = useConfigValidator(formData)
      const result = validateTabs()

      expect(result).toBe(true)
    })

    it('9.3 应该处理业务类型的首尾空格', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '',
        businessType: '  equipment  ',
        tabs: [],
        fields: []
      })

      const { validateBusinessType } = useConfigValidator(formData)
      const result = await validateBusinessType()

      expect(result).toBe(true)
    })

    it('9.4 应该正确识别多个不同的重复Tab名称', () => {
      const formData = ref<ConfigFormData>({
        pageName: '',
        businessType: '',
        tabs: [
          { id: 'tab-1', name: '重复1', pattern: 'A', leftTreeBusinessType: '', displayOrder: 0 },
          { id: 'tab-2', name: '重复1', pattern: 'B', leftTreeBusinessType: '', displayOrder: 1 },
          { id: 'tab-3', name: '重复2', pattern: 'C', leftTreeBusinessType: '', displayOrder: 2 },
          { id: 'tab-4', name: '重复2', pattern: 'D', leftTreeBusinessType: '', displayOrder: 3 }
        ],
        fields: []
      })

      const { validateTabs, errors } = useConfigValidator(formData)
      const result = validateTabs()

      expect(result).toBe(false)
      expect(errors.value.tabs).toContain('重复')
    })

    it('9.5 应该处理空字符串的业务类型', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '',
        businessType: '   ',
        tabs: [],
        fields: []
      })

      const { validateBusinessType, errors } = useConfigValidator(formData)
      const result = await validateBusinessType()

      expect(result).toBe(false)
      expect(errors.value.businessType).toContain('不能为空')
    })

    it('9.6 应该处理空数组的字段列表', () => {
      const formData = ref<ConfigFormData>({
        pageName: '',
        businessType: '',
        tabs: [],
        fields: []
      })

      const { validateFields, errors } = useConfigValidator(formData)
      const result = validateFields()

      expect(result).toBe(false)
      expect(errors.value.fields).toContain('至少')
    })
  })
})
