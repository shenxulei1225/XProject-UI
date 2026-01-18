import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import TemplateDetailDialog from '../TemplateDetailDialog.vue'
import type { PageTemplate } from '@/api/system/pageTemplate'

describe('TemplateDetailDialog', () => {
  const mockTemplate: PageTemplate = {
    templateId: 'template-001',
    templateName: '多Tab数据管理页面',
    templateVersion: '1.0.0',
    templateType: 'page',
    pageType: 'data_management',
    pageName: '设备管理',
    pageDescription: '适用于核心数据管理场景，支持多视图切换',
    config: {
      views: [
        {
          id: 'view-1',
          name: '按分类查看',
          pattern: 'A',
          leftTreeBusinessType: 'equipment'
        },
        {
          id: 'view-2',
          name: '按区域查看',
          pattern: 'C',
          leftTreeBusinessType: 'region'
        }
      ],
      fields: ['名称', '编号', '型号', '状态']
    },
    author: '系统',
    tags: ['核心数据', '多视图'],
    createTime: '2026-01-18'
  }

  it('应该正确渲染模板详情', () => {
    const wrapper = mount(TemplateDetailDialog, {
      props: {
        visible: true,
        template: mockTemplate
      }
    })

    // 验证模板名称
    expect(wrapper.text()).toContain('多Tab数据管理页面')
    
    // 验证模板描述
    expect(wrapper.text()).toContain('适用于核心数据管理场景')
  })

  it('应该正确显示 Tab 结构', () => {
    const wrapper = mount(TemplateDetailDialog, {
      props: {
        visible: true,
        template: mockTemplate
      }
    })

    // 验证 Tab 结构表格
    expect(wrapper.text()).toContain('Tab 结构')
    expect(wrapper.text()).toContain('按分类查看')
    expect(wrapper.text()).toContain('按区域查看')
  })

  it('应该正确显示字段列表', () => {
    const wrapper = mount(TemplateDetailDialog, {
      props: {
        visible: true,
        template: mockTemplate
      }
    })

    // 验证字段列表
    expect(wrapper.text()).toContain('字段列表')
    expect(wrapper.text()).toContain('名称')
    expect(wrapper.text()).toContain('编号')
    expect(wrapper.text()).toContain('型号')
    expect(wrapper.text()).toContain('状态')
  })

  it('应该在点击使用模板按钮时触发 use-template 事件', async () => {
    const wrapper = mount(TemplateDetailDialog, {
      props: {
        visible: true,
        template: mockTemplate
      }
    })

    // 查找并点击使用模板按钮
    const useButton = wrapper.findAll('button').find(btn => btn.text() === '使用此模板')
    await useButton?.trigger('click')
    
    // 验证事件触发
    expect(wrapper.emitted('use-template')).toBeTruthy()
    expect(wrapper.emitted('use-template')?.[0]).toEqual([mockTemplate])
  })

  it('应该在点击取消按钮时关闭对话框', async () => {
    const wrapper = mount(TemplateDetailDialog, {
      props: {
        visible: true,
        template: mockTemplate
      }
    })

    // 查找并点击取消按钮
    const cancelButton = wrapper.findAll('button').find(btn => btn.text() === '取消')
    await cancelButton?.trigger('click')
    
    // 验证 update:visible 事件触发
    expect(wrapper.emitted('update:visible')).toBeTruthy()
    expect(wrapper.emitted('update:visible')?.[0]).toEqual([false])
  })

  it('应该在模板为 null 时不显示内容', () => {
    const wrapper = mount(TemplateDetailDialog, {
      props: {
        visible: true,
        template: null
      }
    })

    // 验证不显示详情内容
    expect(wrapper.find('.template-detail').exists()).toBe(false)
  })
})
