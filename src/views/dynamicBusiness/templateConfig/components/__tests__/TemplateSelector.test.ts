import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import TemplateSelector from '../TemplateSelector.vue'
import { PageTemplateApi } from '@/api/system/pageTemplate'
import type { PageTemplate } from '@/api/system/pageTemplate'

// Mock API
vi.mock('@/api/system/pageTemplate', () => ({
  PageTemplateApi: {
    getPageTemplates: vi.fn()
  }
}))

// Mock 子组件
vi.mock('../TemplateCard.vue', () => ({
  default: {
    name: 'TemplateCard',
    template: '<div class="template-card" @click="$emit(\'select\', template)">{{ template.templateName }}</div>',
    props: ['template', 'selected'],
    emits: ['select', 'view-detail']
  }
}))

vi.mock('../TemplateDetailDialog.vue', () => ({
  default: {
    name: 'TemplateDetailDialog',
    template: '<div class="template-detail-dialog"></div>',
    props: ['visible', 'template'],
    emits: ['update:visible', 'use-template']
  }
}))

describe('TemplateSelector', () => {
  const mockTemplates: PageTemplate[] = [
    {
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
    },
    {
      templateId: 'template-002',
      templateName: '单模式数据管理页面',
      templateVersion: '1.0.0',
      templateType: 'page',
      pageType: 'data_management',
      pageName: '人员管理',
      pageDescription: '适用于基础数据管理场景',
      config: {},
      author: '系统',
      tags: ['基础数据'],
      createTime: '2026-01-18'
    }
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    // 默认 Mock 返回成功
    vi.mocked(PageTemplateApi.getPageTemplates).mockResolvedValue(mockTemplates)
  })

  it('应该正确渲染模板选择对话框', async () => {
    const wrapper = mount(TemplateSelector, {
      props: {
        visible: true
      }
    })

    await flushPromises()

    // 验证对话框标题
    expect(wrapper.text()).toContain('选择页面模板')
  })

  it('应该在加载时显示骨架屏', () => {
    // Mock API 延迟返回
    vi.mocked(PageTemplateApi.getPageTemplates).mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve(mockTemplates), 1000))
    )

    const wrapper = mount(TemplateSelector, {
      props: {
        visible: true
      }
    })

    // 验证显示加载状态
    expect(wrapper.find('.loading-container').exists()).toBe(true)
  })

  it('应该在加载完成后显示模板网格', async () => {
    const wrapper = mount(TemplateSelector, {
      props: {
        visible: true
      }
    })

    await flushPromises()

    // 验证显示模板网格
    expect(wrapper.find('.template-grid').exists()).toBe(true)
    
    // 验证显示所有模板卡片
    const cards = wrapper.findAll('.template-card')
    expect(cards).toHaveLength(2)
  })

  it('应该在模板列表为空时显示空状态', async () => {
    // Mock API 返回空数组
    vi.mocked(PageTemplateApi.getPageTemplates).mockResolvedValue([])

    const wrapper = mount(TemplateSelector, {
      props: {
        visible: true
      }
    })

    await flushPromises()

    // 验证显示空状态
    expect(wrapper.text()).toContain('暂无可用模板')
  })

  it('应该在选择模板后触发 select 事件', async () => {
    const wrapper = mount(TemplateSelector, {
      props: {
        visible: true
      }
    })

    await flushPromises()

    // 模拟选择模板（通过 TemplateDetailDialog 的 use-template 事件）
    const detailDialog = wrapper.findComponent({ name: 'TemplateDetailDialog' })
    await detailDialog.vm.$emit('use-template', mockTemplates[0])

    // 验证触发 select 事件
    expect(wrapper.emitted('select')).toBeTruthy()
    expect(wrapper.emitted('select')?.[0]).toEqual([mockTemplates[0]])
  })

  it('应该在关闭对话框时重置选中状态', async () => {
    const wrapper = mount(TemplateSelector, {
      props: {
        visible: true
      }
    })

    await flushPromises()

    // 选择一个模板
    const cards = wrapper.findAll('.template-card')
    await cards[0].trigger('click')

    // 关闭对话框
    await wrapper.setProps({ visible: false })

    // 重新打开对话框
    await wrapper.setProps({ visible: true })

    // 验证选中状态已重置（通过检查没有卡片被标记为 selected）
    // 这里我们通过检查组件内部状态来验证
    expect(wrapper.vm.selectedTemplate).toBeNull()
  })
})
