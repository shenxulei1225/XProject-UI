import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import TemplateConfigurator from '../TemplateConfigurator.vue'
import type { PageTemplate } from '@/api/system/pageTemplate/types'

// Mock API
vi.mock('@/api/system/pageTemplate', () => ({
  applyTemplate: vi.fn(() => Promise.resolve({ data: 123 }))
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

describe('TemplateConfigurator', () => {
  let template: PageTemplate

  beforeEach(() => {
    template = {
      templateId: 'template-1',
      templateName: '多Tab数据管理页面',
      templateVersion: '1.0.0',
      templateType: 'page',
      pageType: 'multi-tab-data-management',
      pageName: '设备管理',
      pageDescription: '多Tab数据管理页面模板',
      config: {
        pageName: '设备管理',
        businessType: 'equipment',
        pattern: 'A',
        views: [
          {
            id: 'view-1',
            name: '按分类查看',
            pattern: 'A',
            displayOrder: 1,
            isDefault: true,
            enabled: true,
            fields: ['名称', '编号']
          }
        ]
      },
      author: 'system',
      tags: ['数据管理', '多Tab'],
      createTime: '2026-01-18'
    }
  })

  describe('组件渲染', () => {
    it('应该正确渲染配置器', () => {
      const wrapper = mount(TemplateConfigurator, {
        props: {
          modelValue: true,
          template,
          menuId: 1
        }
      })

      expect(wrapper.find('.configurator-layout').exists()).toBe(true)
      expect(wrapper.find('.config-panel').exists()).toBe(true)
      expect(wrapper.find('.preview-panel').exists()).toBe(true)
    })

    it('应该显示对话框标题', () => {
      const wrapper = mount(TemplateConfigurator, {
        props: {
          modelValue: true,
          template
        }
      })

      // 对话框标题在 el-dialog 组件中
      expect(wrapper.html()).toContain('配置页面模板')
    })

    it('应该显示取消和应用按钮', () => {
      const wrapper = mount(TemplateConfigurator, {
        props: {
          modelValue: true,
          template
        }
      })

      const buttons = wrapper.findAll('.dialog-footer button')
      expect(buttons).toHaveLength(2)
    })
  })

  describe('表单初始化', () => {
    it('应该从模板初始化表单数据', async () => {
      const wrapper = mount(TemplateConfigurator, {
        props: {
          modelValue: true,
          template
        }
      })

      await nextTick()

      // 检查表单数据是否正确初始化
      const component = wrapper.vm as any
      expect(component.formData.pageName).toBe('设备管理')
      expect(component.formData.businessType).toBe('equipment')
      expect(component.formData.tabs).toHaveLength(1)
      expect(component.formData.fields).toEqual(['名称', '编号'])
    })

    it('应该在对话框打开时初始化表单', async () => {
      const wrapper = mount(TemplateConfigurator, {
        props: {
          modelValue: false,
          template
        }
      })

      // 打开对话框
      await wrapper.setProps({ modelValue: true })
      await nextTick()

      const component = wrapper.vm as any
      expect(component.formData.pageName).toBe('设备管理')
    })
  })

  describe('用户交互', () => {
    it('应该在点击取消时关闭对话框', async () => {
      const wrapper = mount(TemplateConfigurator, {
        props: {
          modelValue: true,
          template
        }
      })

      const cancelButton = wrapper.findAll('.dialog-footer button')[0]
      await cancelButton.trigger('click')

      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
    })

    it('应该在应用成功后触发 success 事件', async () => {
      const { applyTemplate } = await import('@/api/system/pageTemplate')
      vi.mocked(applyTemplate).mockResolvedValue({ data: 456 } as any)

      const wrapper = mount(TemplateConfigurator, {
        props: {
          modelValue: true,
          template,
          menuId: 1
        }
      })

      await nextTick()

      // 点击应用按钮
      const applyButton = wrapper.findAll('.dialog-footer button')[1]
      await applyButton.trigger('click')

      // 等待异步操作完成
      await nextTick()
      await nextTick()

      expect(wrapper.emitted('success')).toBeTruthy()
    })
  })

  describe('配置验证', () => {
    it('应该在配置无效时显示警告', async () => {
      const { ElMessage } = await import('element-plus')

      const wrapper = mount(TemplateConfigurator, {
        props: {
          modelValue: true,
          template
        }
      })

      await nextTick()

      // 清空必填字段
      const component = wrapper.vm as any
      component.formData.pageName = ''

      // 点击应用按钮
      const applyButton = wrapper.findAll('.dialog-footer button')[1]
      await applyButton.trigger('click')

      await nextTick()

      expect(ElMessage.warning).toHaveBeenCalled()
    })
  })

  describe('API 调用', () => {
    it('应该调用 applyTemplate API', async () => {
      const { applyTemplate } = await import('@/api/system/pageTemplate')

      const wrapper = mount(TemplateConfigurator, {
        props: {
          modelValue: true,
          template,
          menuId: 1
        }
      })

      await nextTick()

      // 点击应用按钮
      const applyButton = wrapper.findAll('.dialog-footer button')[1]
      await applyButton.trigger('click')

      await nextTick()
      await nextTick()

      expect(applyTemplate).toHaveBeenCalled()
    })

    it('应该在 API 失败时显示错误消息', async () => {
      const { applyTemplate } = await import('@/api/system/pageTemplate')
      const { ElMessage } = await import('element-plus')

      vi.mocked(applyTemplate).mockRejectedValue(new Error('网络错误'))

      const wrapper = mount(TemplateConfigurator, {
        props: {
          modelValue: true,
          template,
          menuId: 1
        }
      })

      await nextTick()

      // 点击应用按钮
      const applyButton = wrapper.findAll('.dialog-footer button')[1]
      await applyButton.trigger('click')

      await nextTick()
      await nextTick()

      expect(ElMessage.error).toHaveBeenCalled()
    })
  })

  describe('加载状态', () => {
    it('应该在应用时显示加载状态', async () => {
      const { applyTemplate } = await import('@/api/system/pageTemplate')

      // 模拟延迟
      vi.mocked(applyTemplate).mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve({ data: 123 } as any), 100))
      )

      const wrapper = mount(TemplateConfigurator, {
        props: {
          modelValue: true,
          template,
          menuId: 1
        }
      })

      await nextTick()

      const component = wrapper.vm as any
      expect(component.applying).toBe(false)

      // 点击应用按钮
      const applyButton = wrapper.findAll('.dialog-footer button')[1]
      await applyButton.trigger('click')

      await nextTick()

      expect(component.applying).toBe(true)
    })
  })
})
