import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import TemplateCard from '../TemplateCard.vue'
import type { PageTemplate } from '@/api/system/pageTemplate'

describe('TemplateCard', () => {
  const mockTemplate: PageTemplate = {
    templateId: 'template-001',
    templateName: '多Tab数据管理页面',
    templateVersion: '1.0.0',
    templateType: 'page',
    pageType: 'data_management',
    pageName: '设备管理',
    pageDescription: '适用于核心数据管理场景',
    config: {},
    author: '系统',
    tags: ['核心数据', '多视图'],
    createTime: '2026-01-18'
  }

  it('应该正确渲染模板信息', () => {
    const wrapper = mount(TemplateCard, {
      props: {
        template: mockTemplate
      }
    })

    // 验证模板名称
    expect(wrapper.find('.template-name').text()).toBe('多Tab数据管理页面')
    
    // 验证模板描述
    expect(wrapper.find('.template-description').text()).toBe('适用于核心数据管理场景')
    
    // 验证标签
    const tags = wrapper.findAll('.template-tags .el-tag')
    expect(tags).toHaveLength(2)
  })

  it('应该在悬停时显示查看详情按钮', async () => {
    const wrapper = mount(TemplateCard, {
      props: {
        template: mockTemplate
      }
    })

    // 初始状态不显示按钮
    expect(wrapper.find('.template-actions').exists()).toBe(false)

    // 触发鼠标悬停
    await wrapper.trigger('mouseenter')
    
    // 应该显示按钮
    expect(wrapper.find('.template-actions').exists()).toBe(true)
  })

  it('应该在点击时触发 select 事件', async () => {
    const wrapper = mount(TemplateCard, {
      props: {
        template: mockTemplate
      }
    })

    await wrapper.trigger('click')
    
    // 验证事件触发
    expect(wrapper.emitted('select')).toBeTruthy()
    expect(wrapper.emitted('select')?.[0]).toEqual([mockTemplate])
  })

  it('应该在点击查看详情按钮时触发 view-detail 事件', async () => {
    const wrapper = mount(TemplateCard, {
      props: {
        template: mockTemplate
      }
    })

    // 触发鼠标悬停以显示按钮
    await wrapper.trigger('mouseenter')
    
    // 点击查看详情按钮
    const detailButton = wrapper.find('.template-actions button')
    await detailButton.trigger('click')
    
    // 验证事件触发
    expect(wrapper.emitted('view-detail')).toBeTruthy()
    expect(wrapper.emitted('view-detail')?.[0]).toEqual([mockTemplate])
  })

  it('应该在选中时应用选中样式', () => {
    const wrapper = mount(TemplateCard, {
      props: {
        template: mockTemplate,
        selected: true
      }
    })

    expect(wrapper.find('.template-card').classes()).toContain('is-selected')
  })

  it('应该正确显示所有标签', () => {
    const wrapper = mount(TemplateCard, {
      props: {
        template: mockTemplate
      }
    })

    const tags = wrapper.findAll('.template-tags .el-tag')
    expect(tags[0].text()).toBe('核心数据')
    expect(tags[1].text()).toBe('多视图')
  })
})
