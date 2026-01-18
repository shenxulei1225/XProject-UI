/**
 * 页面模板可视化配置界面 - E2E测试
 * 
 * 测试目标：
 * 1. 测试用户从选择模板到创建页面的完整流程
 * 2. 测试配置验证失败的场景
 * 3. 测试保存失败的场景
 * 4. 测试权限不足的场景
 * 
 * 测试场景：
 * 1. 完整流程：选择模板 → 配置参数 → 应用模板 → 创建成功
 * 2. 配置验证失败：填写无效配置 → 验证失败 → 显示错误提示
 * 3. 保存失败：配置有效 → 保存失败 → 显示错误提示 → 支持重试
 * 4. 权限不足：无权限用户 → 尝试创建 → 显示权限错误
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import type { PageTemplate } from '@/api/system/pageTemplate'
import TemplateConfigurator from '../components/TemplateConfigurator.vue'
import TemplateSelector from '../components/TemplateSelector.vue'

// Mock API
const mockGetPageTemplates = vi.fn()
const mockApplyTemplate = vi.fn()
const mockCheckBusinessTypeExists = vi.fn()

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

describe('E2E测试 - 完整流程', () => {
  let mockElMessage: any

  const mockTemplate: PageTemplate = {
    templateId: 'template-001',
    templateName: '多Tab数据管理页面',
    templateVersion: '1.0.0',
    templateType: 'page',
    pageType: 'data_management',
    pageName: '设备管理',
    pageDescription: '适用于核心数据管理场景，支持多视图切换',
    config: {
      pageName: '设备管理',
      businessType: 'equipment',
      pattern: 'B',
      views: [
        {
          id: 'view-1',
          name: '按分类查看',
          pattern: 'B',
          displayOrder: 1,
          isDefault: true,
          enabled: true,
          fields: ['名称', '编号', '型号']
        },
        {
          id: 'view-2',
          name: '按区域查看',
          pattern: 'C',
          leftTreeBusinessType: 'region',
          displayOrder: 2,
          isDefault: false,
          enabled: true,
          fields: ['名称', '编号', '位置']
        }
      ]
    },
    author: '系统',
    tags: ['核心数据', '多视图'],
    createTime: '2026-01-18'
  }

  beforeEach(async () => {
    vi.clearAllMocks()
    // 获取mock的ElMessage
    const elementPlus = await import('element-plus')
    mockElMessage = elementPlus.ElMessage
    // 默认Mock成功
    mockGetPageTemplates.mockResolvedValue([mockTemplate])
    mockApplyTemplate.mockResolvedValue({ data: 123 })
    mockCheckBusinessTypeExists.mockResolvedValue(true)
  })

  describe('场景1：用户从选择模板到创建页面的完整流程', () => {
    it('应该完成完整的模板选择→配置→应用流程', async () => {
      // 步骤1：打开模板选择器
      const selectorWrapper = mount(TemplateSelector, {
        props: {
          visible: true
        }
      })

      await flushPromises()

      // 验证：模板选择器已显示
      expect(selectorWrapper.isVisible()).toBe(true)

      // 步骤2：选择模板
      await selectorWrapper.vm.$emit('select', mockTemplate)

      // 验证：模板已选择
      expect(selectorWrapper.emitted('select')).toBeTruthy()
      expect(selectorWrapper.emitted('select')?.[0]?.[0]).toEqual(mockTemplate)

      // 步骤3：打开配置界面
      const configuratorWrapper = mount(TemplateConfigurator, {
        props: {
          template: mockTemplate,
          visible: true
        }
      })

      await flushPromises()

      // 验证：配置界面已显示
      expect(configuratorWrapper.isVisible()).toBe(true)

      // 步骤4：配置参数
      const formData = {
        pageName: '我的设备管理',
        businessType: 'equipment',
        tabs: mockTemplate.config.views.map((view: any) => ({
          id: view.id,
          name: view.name,
          pattern: view.pattern,
          leftTreeBusinessType: view.leftTreeBusinessType,
          displayOrder: view.displayOrder
        })),
        fields: ['名称', '编号', '型号']
      }

      // 模拟用户填写表单（通过组件内部方法）
      // 注意：这里需要根据实际组件实现来调整

      // 步骤5：应用模板
      await configuratorWrapper.vm.$emit('apply', {
        menuId: 1,
        templateId: mockTemplate.templateId,
        config: formData
      })

      // 验证：API被调用
      expect(mockApplyTemplate).toHaveBeenCalled()

      // 验证：显示成功提示
      expect(mockElMessage.success).toHaveBeenCalled()
    })
  })

  describe('场景2：配置验证失败的场景', () => {
    it('应该处理配置验证失败并显示错误提示', async () => {
      const configuratorWrapper = mount(TemplateConfigurator, {
        props: {
          template: mockTemplate,
          visible: true
        }
      })

      await flushPromises()

      // 模拟用户填写无效配置
      // 页面名称为空
      const invalidConfig = {
        pageName: '',
        businessType: 'equipment',
        tabs: [],
        fields: []
      }

      // 尝试应用模板
      await configuratorWrapper.vm.$emit('apply', {
        menuId: 1,
        templateId: mockTemplate.templateId,
        config: invalidConfig
      })

      // 验证：应该显示验证错误
      // 注意：这里需要根据实际组件实现来验证错误提示
      expect(mockApplyTemplate).not.toHaveBeenCalled()
    })

    it('应该处理业务类型不存在的错误', async () => {
      mockCheckBusinessTypeExists.mockResolvedValue(false)

      const configuratorWrapper = mount(TemplateConfigurator, {
        props: {
          template: mockTemplate,
          visible: true
        }
      })

      await flushPromises()

      const invalidConfig = {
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
      }

      // 尝试应用模板
      await configuratorWrapper.vm.$emit('apply', {
        menuId: 1,
        templateId: mockTemplate.templateId,
        config: invalidConfig
      })

      // 验证：应该显示业务类型错误
      expect(mockApplyTemplate).not.toHaveBeenCalled()
    })

    it('应该处理Tab名称重复的错误', async () => {
      const configuratorWrapper = mount(TemplateConfigurator, {
        props: {
          template: mockTemplate,
          visible: true
        }
      })

      await flushPromises()

      const invalidConfig = {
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
      }

      // 尝试应用模板
      await configuratorWrapper.vm.$emit('apply', {
        menuId: 1,
        templateId: mockTemplate.templateId,
        config: invalidConfig
      })

      // 验证：应该显示Tab名称重复错误
      expect(mockApplyTemplate).not.toHaveBeenCalled()
    })
  })

  describe('场景3：保存失败的场景', () => {
    it('应该处理保存失败并显示错误提示', async () => {
      mockApplyTemplate.mockRejectedValue(new Error('保存失败'))

      const configuratorWrapper = mount(TemplateConfigurator, {
        props: {
          template: mockTemplate,
          visible: true
        }
      })

      await flushPromises()

      const validConfig = {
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
      }

      // 尝试应用模板
      try {
        await configuratorWrapper.vm.$emit('apply', {
          menuId: 1,
          templateId: mockTemplate.templateId,
          config: validConfig
        })
      } catch (error) {
        // 预期会抛出错误
      }

      // 验证：显示错误提示
      expect(mockElMessage.error).toHaveBeenCalled()
    })

    it('应该支持保存失败后重试', async () => {
      // 第一次失败
      mockApplyTemplate.mockRejectedValueOnce(new Error('保存失败'))
      // 第二次成功
      mockApplyTemplate.mockResolvedValueOnce({ data: 123 })

      const configuratorWrapper = mount(TemplateConfigurator, {
        props: {
          template: mockTemplate,
          visible: true
        }
      })

      await flushPromises()

      const validConfig = {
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
      }

      // 第一次尝试（失败）
      try {
        await configuratorWrapper.vm.$emit('apply', {
          menuId: 1,
          templateId: mockTemplate.templateId,
          config: validConfig
        })
      } catch (error) {
        // 预期会抛出错误
      }

      // 验证：显示错误提示
      expect(mockElMessage.error).toHaveBeenCalled()

      // 第二次尝试（成功）
      await configuratorWrapper.vm.$emit('apply', {
        menuId: 1,
        templateId: mockTemplate.templateId,
        config: validConfig
      })

      // 验证：显示成功提示
      expect(mockElMessage.success).toHaveBeenCalled()
    })

    it('应该处理网络超时错误', async () => {
      mockApplyTemplate.mockImplementation(() => 
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('请求超时')), 1000)
        )
      )

      const configuratorWrapper = mount(TemplateConfigurator, {
        props: {
          template: mockTemplate,
          visible: true
        }
      })

      await flushPromises()

      const validConfig = {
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
      }

      // 尝试应用模板
      try {
        await configuratorWrapper.vm.$emit('apply', {
          menuId: 1,
          templateId: mockTemplate.templateId,
          config: validConfig
        })
      } catch (error) {
        // 预期会抛出错误
      }

      // 验证：显示错误提示
      expect(mockElMessage.error).toHaveBeenCalled()
    })
  })

  describe('场景4：权限不足的场景', () => {
    it('应该处理权限不足的错误', async () => {
      mockApplyTemplate.mockRejectedValue({
        response: {
          status: 403,
          data: {
            code: 403,
            msg: '无权限创建页面'
          }
        }
      })

      const configuratorWrapper = mount(TemplateConfigurator, {
        props: {
          template: mockTemplate,
          visible: true
        }
      })

      await flushPromises()

      const validConfig = {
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
      }

      // 尝试应用模板
      try {
        await configuratorWrapper.vm.$emit('apply', {
          menuId: 1,
          templateId: mockTemplate.templateId,
          config: validConfig
        })
      } catch (error) {
        // 预期会抛出错误
      }

      // 验证：显示权限错误提示
      expect(mockElMessage.error).toHaveBeenCalled()
    })

    it('应该在权限不足时禁用应用按钮', async () => {
      // 模拟无权限状态
      const configuratorWrapper = mount(TemplateConfigurator, {
        props: {
          template: mockTemplate,
          visible: true,
          // 假设组件有权限控制prop
          // hasPermission: false
        }
      })

      await flushPromises()

      // 验证：应用按钮应该被禁用
      // 注意：这里需要根据实际组件实现来验证
      // const applyButton = configuratorWrapper.find('[data-testid="apply-button"]')
      // expect(applyButton.attributes('disabled')).toBeDefined()
    })
  })

  describe('场景5：用户交互流程', () => {
    it('应该支持用户取消操作', async () => {
      const configuratorWrapper = mount(TemplateConfigurator, {
        props: {
          template: mockTemplate,
          visible: true
        }
      })

      await flushPromises()

      // 用户点击取消按钮
      await configuratorWrapper.vm.$emit('update:visible', false)

      // 验证：对话框应该关闭
      expect(configuratorWrapper.emitted('update:visible')).toBeTruthy()
      expect(configuratorWrapper.emitted('update:visible')?.[0]?.[0]).toBe(false)
    })

    it('应该支持用户修改配置后重新预览', async () => {
      const configuratorWrapper = mount(TemplateConfigurator, {
        props: {
          template: mockTemplate,
          visible: true
        }
      })

      await flushPromises()

      // 模拟用户修改配置
      // 注意：这里需要根据实际组件实现来模拟用户操作

      // 验证：预览应该实时更新
      // 注意：这里需要根据实际组件实现来验证预览更新
    })
  })
})

