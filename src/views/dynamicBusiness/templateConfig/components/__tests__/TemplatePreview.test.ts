import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import TemplatePreview from '../TemplatePreview.vue'
import type { PreviewData } from '../TemplatePreview.vue'

describe('TemplatePreview', () => {
  describe('组件渲染', () => {
    it('应该正确渲染预览组件', () => {
      const preview: PreviewData = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          { name: '按分类查看', pattern: 'A' },
          { name: '按区域查看', pattern: 'C', businessType: 'region' }
        ],
        fields: ['名称', '编号', '型号']
      }

      const wrapper = mount(TemplatePreview, {
        props: { preview }
      })

      expect(wrapper.find('.template-preview').exists()).toBe(true)
      expect(wrapper.find('.preview-header h3').text()).toBe('实时预览')
    })

    it('应该显示页面名称', () => {
      const preview: PreviewData = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [],
        fields: []
      }

      const wrapper = mount(TemplatePreview, {
        props: { preview }
      })

      expect(wrapper.find('.page-title').text()).toBe('设备管理')
    })

    it('应该显示默认页面名称当未提供时', () => {
      const preview: PreviewData = {
        tabs: [],
        fields: []
      }

      const wrapper = mount(TemplatePreview, {
        props: { preview }
      })

      expect(wrapper.find('.page-title').text()).toBe('页面名称')
    })

    it('应该显示业务类型标签', () => {
      const preview: PreviewData = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [],
        fields: []
      }

      const wrapper = mount(TemplatePreview, {
        props: { preview }
      })

      // 业务类型标签在 preview-header 中
      const headerText = wrapper.find('.preview-header').text()
      expect(headerText).toContain('equipment')
    })
  })

  describe('Tab 结构预览', () => {
    it('应该正确渲染 Tab 列表', () => {
      const preview: PreviewData = {
        pageName: '设备管理',
        tabs: [
          { name: '按分类查看', pattern: 'A' },
          { name: '按区域查看', pattern: 'C', businessType: 'region' }
        ],
        fields: []
      }

      const wrapper = mount(TemplatePreview, {
        props: { preview }
      })

      const tabs = wrapper.findAll('.tab-item')
      expect(tabs).toHaveLength(2)
      expect(tabs[0].text()).toContain('按分类查看')
      expect(tabs[1].text()).toContain('按区域查看')
    })

    it('应该标记第一个 Tab 为默认', () => {
      const preview: PreviewData = {
        pageName: '设备管理',
        tabs: [
          { name: '按分类查看', pattern: 'A' },
          { name: '按区域查看', pattern: 'C' }
        ],
        fields: []
      }

      const wrapper = mount(TemplatePreview, {
        props: { preview }
      })

      const tabs = wrapper.findAll('.tab-item')
      expect(tabs[0].classes()).toContain('is-default')
      expect(tabs[0].text()).toContain('默认')
      expect(tabs[1].classes()).not.toContain('is-default')
    })

    it('应该显示 Tab 的模式标签', () => {
      const preview: PreviewData = {
        pageName: '设备管理',
        tabs: [
          { name: '按分类查看', pattern: 'A' }
        ],
        fields: []
      }

      const wrapper = mount(TemplatePreview, {
        props: { preview }
      })

      const tab = wrapper.find('.tab-item')
      expect(tab.text()).toContain('A')
    })

    it('应该显示 Tab 的业务类型（如果有）', () => {
      const preview: PreviewData = {
        pageName: '设备管理',
        tabs: [
          { name: '按区域查看', pattern: 'C', businessType: 'region' }
        ],
        fields: []
      }

      const wrapper = mount(TemplatePreview, {
        props: { preview }
      })

      const tab = wrapper.find('.tab-item')
      expect(tab.text()).toContain('region')
    })

    it('应该显示空状态当没有 Tab 时', () => {
      const preview: PreviewData = {
        pageName: '设备管理',
        tabs: [],
        fields: []
      }

      const wrapper = mount(TemplatePreview, {
        props: { preview }
      })

      expect(wrapper.find('.empty-tabs').exists()).toBe(true)
      expect(wrapper.find('.empty-tabs').text()).toBe('暂无 Tab 配置')
    })
  })

  describe('页面布局预览', () => {
    it('应该显示分类树占位符', () => {
      const preview: PreviewData = {
        pageName: '设备管理',
        tabs: [],
        fields: []
      }

      const wrapper = mount(TemplatePreview, {
        props: { preview }
      })

      expect(wrapper.find('.tree-placeholder').exists()).toBe(true)
      expect(wrapper.find('.tree-placeholder').text()).toContain('分类树')
    })

    it('应该显示字段列表', () => {
      const preview: PreviewData = {
        pageName: '设备管理',
        tabs: [],
        fields: ['名称', '编号', '型号']
      }

      const wrapper = mount(TemplatePreview, {
        props: { preview }
      })

      const columns = wrapper.findAll('.table-column')
      expect(columns).toHaveLength(3)
      expect(columns[0].text()).toBe('名称')
      expect(columns[1].text()).toBe('编号')
      expect(columns[2].text()).toBe('型号')
    })

    it('应该显示空状态当没有字段时', () => {
      const preview: PreviewData = {
        pageName: '设备管理',
        tabs: [],
        fields: []
      }

      const wrapper = mount(TemplatePreview, {
        props: { preview }
      })

      expect(wrapper.find('.empty-fields').exists()).toBe(true)
      expect(wrapper.find('.empty-fields').text()).toBe('暂无字段配置')
    })

    it('应该显示表格行占位符', () => {
      const preview: PreviewData = {
        pageName: '设备管理',
        tabs: [],
        fields: ['名称', '编号']
      }

      const wrapper = mount(TemplatePreview, {
        props: { preview }
      })

      const rows = wrapper.findAll('.table-row')
      expect(rows).toHaveLength(3) // 显示 3 行占位符
    })
  })

  describe('响应式更新', () => {
    it('应该响应预览数据的变化', async () => {
      const preview: PreviewData = {
        pageName: '设备管理',
        tabs: [],
        fields: []
      }

      const wrapper = mount(TemplatePreview, {
        props: { preview }
      })

      expect(wrapper.find('.page-title').text()).toBe('设备管理')

      // 更新预览数据
      await wrapper.setProps({
        preview: {
          pageName: '人员管理',
          tabs: [{ name: '按部门查看', pattern: 'A' }],
          fields: ['姓名', '工号']
        }
      })

      expect(wrapper.find('.page-title').text()).toBe('人员管理')
      expect(wrapper.findAll('.tab-item')).toHaveLength(1)
      expect(wrapper.findAll('.table-column')).toHaveLength(2)
    })
  })
})
