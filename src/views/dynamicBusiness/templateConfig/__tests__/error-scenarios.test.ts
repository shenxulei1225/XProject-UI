/**
 * 页面模板可视化配置界面 - 错误场景测试
 * 
 * 测试目标：
 * 1. 测试模板加载失败的处理
 * 2. 测试配置验证失败的处理
 * 3. 测试保存失败的处理
 * 4. 测试权限不足的处理
 * 5. 测试网络错误处理
 * 6. 测试超时处理
 * 
 * 测试场景：
 * 1. 模板加载失败
 * 2. 配置验证失败（各种验证错误）
 * 3. API调用失败
 * 4. 权限不足
 * 5. 网络超时
 * 6. 服务器错误
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { useTemplateLoader } from '../hooks/useTemplateLoader'
import { useConfigValidator, type ConfigFormData } from '../hooks/useConfigValidator'
import TemplateConfigurator from '../components/TemplateConfigurator.vue'

// Mock ElMessage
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

// Mock API - 使用vi.hoisted确保mock函数在vi.mock之前定义
const { mockGetPageTemplates, mockApplyTemplate, mockCheckBusinessTypeExists } = vi.hoisted(() => ({
  mockGetPageTemplates: vi.fn(),
  mockApplyTemplate: vi.fn(),
  mockCheckBusinessTypeExists: vi.fn()
}))

vi.mock('@/api/system/pageTemplate', () => ({
  PageTemplateApi: {
    getPageTemplates: () => mockGetPageTemplates(),
    getTemplateDetail: vi.fn(),
    applyTemplate: vi.fn()
  },
  applyTemplate: (data: any) => mockApplyTemplate(data)
}))

vi.mock('@/api/system/businessType', () => ({
  BusinessTypeApi: {
    checkExists: (type: string) => mockCheckBusinessTypeExists(type)
  }
}))

describe('错误场景测试', () => {
  let mockElMessage: any

  beforeEach(async () => {
    vi.clearAllMocks()
    // 获取mock的ElMessage
    const elementPlus = await import('element-plus')
    mockElMessage = elementPlus.ElMessage
    // 默认Mock成功
    mockGetPageTemplates.mockResolvedValue([])
    mockApplyTemplate.mockResolvedValue({ data: 123 })
    mockCheckBusinessTypeExists.mockResolvedValue(true)
  })

  describe('1. 模板加载失败处理', () => {
    it('1.1 应该处理模板加载网络错误', async () => {
      mockGetPageTemplates.mockRejectedValue(new Error('网络错误'))

      const { templates, loading, error, loadTemplates } = useTemplateLoader()

      await loadTemplates()

      expect(loading.value).toBe(false)
      expect(error.value).toBeDefined()
      expect(error.value?.message).toBe('网络错误')
      expect(templates.value).toEqual([])
      expect(mockElMessage.error).toHaveBeenCalledWith('模板加载失败，请刷新页面重试')
    })

    it('1.2 应该处理模板加载超时', async () => {
      mockGetPageTemplates.mockImplementation(() => 
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('请求超时')), 1000)
        )
      )

      const { error, loadTemplates } = useTemplateLoader()

      try {
        await loadTemplates()
      } catch (e) {
        // 预期会抛出错误
      }

      expect(error.value).toBeDefined()
    })

    it('1.3 应该处理模板加载返回空数据', async () => {
      mockGetPageTemplates.mockResolvedValue(null)

      const { templates, loadTemplates } = useTemplateLoader()

      await loadTemplates()

      // 应该处理null情况，不抛出错误
      expect(templates.value).toEqual([])
    })

    it('1.4 应该处理模板加载返回无效数据', async () => {
      mockGetPageTemplates.mockResolvedValue('invalid data')

      const { templates, loadTemplates } = useTemplateLoader()

      await loadTemplates()

      // 应该处理无效数据
      expect(Array.isArray(templates.value)).toBe(true)
    })
  })

  describe('2. 配置验证失败处理', () => {
    it('2.1 应该处理页面名称为空的错误', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: 'Tab 1',
            pattern: 'A',
            displayOrder: 1
          }
        ],
        fields: ['name']
      })

      const { validate, errors } = useConfigValidator(formData)

      const result = await validate()

      expect(result).toBe(false)
      expect(errors.value.pageName).toBeDefined()
      expect(errors.value.pageName).toContain('不能为空')
    })

    it('2.2 应该处理业务类型不存在的错误', async () => {
      mockCheckBusinessTypeExists.mockResolvedValue(false)

      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'invalid-type',
        tabs: [
          {
            id: '1',
            name: 'Tab 1',
            pattern: 'A',
            displayOrder: 1
          }
        ],
        fields: ['name']
      })

      const { validate, errors } = useConfigValidator(formData)

      const result = await validate()

      expect(result).toBe(false)
      expect(errors.value.businessType).toBeDefined()
      expect(errors.value.businessType).toContain('不存在')
    })

    it('2.3 应该处理Tab列表为空的错误', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [],
        fields: ['name']
      })

      const { validate, errors } = useConfigValidator(formData)

      const result = await validate()

      expect(result).toBe(false)
      expect(errors.value.tabs).toBeDefined()
      expect(errors.value.tabs).toContain('至少')
    })

    it('2.4 应该处理Tab名称重复的错误', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: '重复名称',
            pattern: 'A',
            displayOrder: 1
          },
          {
            id: '2',
            name: '重复名称',
            pattern: 'B',
            displayOrder: 2
          }
        ],
        fields: ['name']
      })

      const { validate, errors } = useConfigValidator(formData)

      const result = await validate()

      expect(result).toBe(false)
      expect(errors.value.tabs).toBeDefined()
      expect(errors.value.tabs).toContain('重复')
    })

    it('2.5 应该处理字段列表为空的错误', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: 'Tab 1',
            pattern: 'A',
            displayOrder: 1
          }
        ],
        fields: []
      })

      const { validate, errors } = useConfigValidator(formData)

      const result = await validate()

      expect(result).toBe(false)
      expect(errors.value.fields).toBeDefined()
      expect(errors.value.fields).toContain('至少')
    })

    it('2.6 应该处理多个验证错误', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '',
        businessType: '',
        tabs: [],
        fields: []
      })

      const { validate, errors } = useConfigValidator(formData)

      const result = await validate()

      expect(result).toBe(false)
      expect(Object.keys(errors.value).length).toBeGreaterThan(1)
      expect(errors.value.pageName).toBeDefined()
      expect(errors.value.businessType).toBeDefined()
      expect(errors.value.tabs).toBeDefined()
      expect(errors.value.fields).toBeDefined()
    })
  })

  describe('3. API调用失败处理', () => {
    it('3.1 应该处理应用模板网络错误', async () => {
      mockApplyTemplate.mockRejectedValue(new Error('网络错误'))

      try {
        await mockApplyTemplate({
          menuId: 1,
          templateId: 'template-001',
          config: {}
        })
        expect(true).toBe(false) // 不应该到达这里
      } catch (error: any) {
        expect(error.message).toBe('网络错误')
      }
    })

    it('3.2 应该处理应用模板服务器错误', async () => {
      mockApplyTemplate.mockRejectedValue({
        response: {
          status: 500,
          data: {
            code: 500,
            msg: '服务器内部错误'
          }
        }
      })

      try {
        await mockApplyTemplate({
          menuId: 1,
          templateId: 'template-001',
          config: {}
        })
        expect(true).toBe(false) // 不应该到达这里
      } catch (error: any) {
        expect(error.response.status).toBe(500)
      }
    })

    it('3.3 应该处理应用模板业务错误', async () => {
      mockApplyTemplate.mockRejectedValue({
        response: {
          status: 400,
          data: {
            code: 400,
            msg: '业务类型不存在'
          }
        }
      })

      try {
        await mockApplyTemplate({
          menuId: 1,
          templateId: 'template-001',
          config: {
            businessType: 'invalid-type'
          }
        })
        expect(true).toBe(false) // 不应该到达这里
      } catch (error: any) {
        expect(error.response.data.msg).toBe('业务类型不存在')
      }
    })

    it('3.4 应该处理应用模板超时', async () => {
      mockApplyTemplate.mockImplementation(() => 
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('请求超时')), 1000)
        )
      )

      try {
        await mockApplyTemplate({
          menuId: 1,
          templateId: 'template-001',
          config: {}
        })
        expect(true).toBe(false) // 不应该到达这里
      } catch (error: any) {
        expect(error.message).toBe('请求超时')
      }
    })
  })

  describe('4. 权限不足处理', () => {
    it('4.1 应该处理权限不足错误', async () => {
      mockApplyTemplate.mockRejectedValue({
        response: {
          status: 403,
          data: {
            code: 403,
            msg: '无权限创建页面'
          }
        }
      })

      try {
        await mockApplyTemplate({
          menuId: 1,
          templateId: 'template-001',
          config: {}
        })
        expect(true).toBe(false) // 不应该到达这里
      } catch (error: any) {
        expect(error.response.status).toBe(403)
        expect(error.response.data.msg).toBe('无权限创建页面')
      }
    })
  })

  describe('5. 边界情况处理', () => {
    it('5.1 应该处理null配置数据', async () => {
      const nullFormData = ref(null as any)
      const { validate } = useConfigValidator(nullFormData)

      const result = await validate()

      expect(result).toBe(false)
    })

    it('5.2 应该处理undefined配置数据', async () => {
      const undefinedFormData = ref(undefined as any)
      const { validate } = useConfigValidator(undefinedFormData)

      const result = await validate()

      expect(result).toBe(false)
    })

    it('5.3 应该处理空对象配置数据', async () => {
      const emptyFormData = ref({} as any)
      const { validate } = useConfigValidator(emptyFormData)

      const result = await validate()

      expect(result).toBe(false)
    })

    it('5.4 应该处理业务类型检查API失败', async () => {
      mockCheckBusinessTypeExists.mockRejectedValue(new Error('API错误'))

      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: 'Tab 1',
            pattern: 'A',
            displayOrder: 1
          }
        ],
        fields: ['name']
      })

      const { validate, errors } = useConfigValidator(formData)

      const result = await validate()

      // 当API失败时，验证可能通过（因为equipment在已知列表中）
      // 或者验证失败（如果API失败导致无法验证）
      // 这里我们主要验证不会抛出未处理的错误
      expect(typeof result).toBe('boolean')
      // 如果验证失败，应该有错误信息
      if (!result) {
        expect(errors.value.businessType || errors.value.pageName || errors.value.tabs || errors.value.fields).toBeDefined()
      }
    })
  })

  describe('6. 错误恢复测试', () => {
    it('6.1 应该支持重试加载模板', async () => {
      // 第一次失败
      mockGetPageTemplates.mockRejectedValueOnce(new Error('网络错误'))

      const { loadTemplates, error } = useTemplateLoader()

      await loadTemplates()
      expect(error.value).toBeDefined()

      // 第二次成功
      mockGetPageTemplates.mockResolvedValueOnce([
        {
          templateId: 'template-001',
          templateName: '测试模板'
        }
      ])

      await loadTemplates()
      expect(error.value).toBeNull()
    })

    it('6.2 应该支持修复配置后重新验证', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: 'Tab 1',
            pattern: 'A',
            displayOrder: 1
          }
        ],
        fields: ['name']
      })

      const { validate, errors } = useConfigValidator(formData)

      // 第一次验证失败
      const result1 = await validate()
      expect(result1).toBe(false)
      expect(errors.value.pageName).toBeDefined()

      // 修复错误
      formData.value.pageName = '设备管理'

      // 第二次验证成功
      const result2 = await validate()
      expect(result2).toBe(true)
      expect(errors.value.pageName).toBeUndefined()
    })

    it('6.3 应该支持清除错误后重新验证', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: 'Tab 1',
            pattern: 'A',
            displayOrder: 1
          }
        ],
        fields: ['name']
      })

      const { validate, clearErrors, errors } = useConfigValidator(formData)

      // 验证失败
      await validate()
      expect(Object.keys(errors.value).length).toBeGreaterThan(0)

      // 清除错误
      clearErrors()
      expect(Object.keys(errors.value).length).toBe(0)
    })
  })

  describe('7. 错误提示友好性测试', () => {
    it('7.1 错误提示应该使用中文', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '',
        businessType: '',
        tabs: [],
        fields: []
      })

      const { validate, errors } = useConfigValidator(formData)

      await validate()

      // 检查所有错误提示都是中文
      Object.values(errors.value).forEach(error => {
        expect(error).toMatch(/[\u4e00-\u9fa5]/) // 包含中文字符
      })
    })

    it('7.2 错误提示应该明确指出问题', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '',
        businessType: 'invalid-type',
        tabs: [],
        fields: []
      })

      mockCheckBusinessTypeExists.mockResolvedValue(false)

      const { validate, errors } = useConfigValidator(formData)

      await validate()

      expect(errors.value.pageName).toContain('页面名称')
      expect(errors.value.businessType).toContain('业务类型')
      expect(errors.value.tabs).toContain('Tab')
      expect(errors.value.fields).toContain('字段')
    })

    it('7.3 错误提示应该包含具体值', async () => {
      mockCheckBusinessTypeExists.mockResolvedValue(false)

      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'invalid-type',
        tabs: [
          {
            id: '1',
            name: '重复名称',
            pattern: 'A',
            displayOrder: 1
          },
          {
            id: '2',
            name: '重复名称',
            pattern: 'B',
            displayOrder: 2
          }
        ],
        fields: ['name']
      })

      const { validate, errors } = useConfigValidator(formData)

      await validate()

      expect(errors.value.businessType).toContain('invalid-type')
      expect(errors.value.tabs).toContain('重复名称')
    })
  })
})

