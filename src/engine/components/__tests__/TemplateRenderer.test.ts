/**
 * TemplateRenderer 组件单元测试
 * 
 * 测试内容：
 * - 加载状态显示（骨架屏）
 * - 错误状态显示
 * - 根据 pageType 选择正确的页面组件
 * - 不支持的页面类型处理
 * - 刷新功能
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md
 */

import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import TemplateRenderer from '../TemplateRenderer.vue'
import type { ParsedPageConfig } from '../../types'

describe('TemplateRenderer', () => {
  /**
   * 创建测试用的页面配置
   */
  const createMockConfig = (pageType: string): ParsedPageConfig => ({
    pageType: pageType as any,
    pageName: '测试页面',
    views: [],
    defaultViewId: undefined,
    layout: {
      type: 'left-tree-right-list',
      leftWidth: '300px',
      rightWidth: 'auto'
    },
    sections: []
  })

  describe('加载状态', () => {
    it('应该在 loading=true 时显示骨架屏', () => {
      const wrapper = mount(TemplateRenderer, {
        props: {
          config: null,
          loading: true,
          error: null
        }
      })

      // 应该显示骨架屏
      expect(wrapper.find('.el-skeleton').exists()).toBe(true)
      // 不应该显示错误提示
      expect(wrapper.find('.el-result').exists()).toBe(false)
    })

    it('应该在 loading=false 且无错误时不显示骨架屏', () => {
      const config = createMockConfig('multi-tab-data-management')
      const wrapper = mount(TemplateRenderer, {
        props: {
          config,
          loading: false,
          error: null
        }
      })

      // 不应该显示骨架屏
      expect(wrapper.find('.el-skeleton').exists()).toBe(false)
    })
  })

  describe('错误状态', () => {
    it('应该在有错误时显示错误提示', () => {
      const error = new Error('配置加载失败')
      const wrapper = mount(TemplateRenderer, {
        props: {
          config: null,
          loading: false,
          error
        }
      })

      // 应该显示错误提示
      const result = wrapper.find('.el-result')
      expect(result.exists()).toBe(true)
      
      // 应该显示错误标题
      expect(wrapper.text()).toContain('页面加载失败')
      
      // 应该显示错误消息
      expect(wrapper.text()).toContain('配置加载失败')
      
      // 应该显示重试按钮
      expect(wrapper.find('button').text()).toContain('重试')
    })

    it('应该在点击重试按钮时触发 refresh 事件', async () => {
      const error = new Error('配置加载失败')
      const wrapper = mount(TemplateRenderer, {
        props: {
          config: null,
          loading: false,
          error
        }
      })

      // 点击重试按钮
      await wrapper.find('button').trigger('click')

      // 应该触发 refresh 事件
      expect(wrapper.emitted('refresh')).toBeTruthy()
      expect(wrapper.emitted('refresh')?.length).toBe(1)
    })
  })

  describe('页面组件选择', () => {
    it('应该为 multi-tab-data-management 类型选择正确的组件', () => {
      const config = createMockConfig('multi-tab-data-management')
      const wrapper = mount(TemplateRenderer, {
        props: {
          config,
          loading: false,
          error: null
        }
      })

      // 应该渲染模板渲染器容器
      expect(wrapper.find('.template-renderer').exists()).toBe(true)
      
      // 不应该显示错误或加载状态
      expect(wrapper.find('.el-skeleton').exists()).toBe(false)
      expect(wrapper.find('.el-result').exists()).toBe(false)
    })

    it('应该为 single-pattern-page 类型选择正确的组件', () => {
      const config = createMockConfig('single-pattern-page')
      const wrapper = mount(TemplateRenderer, {
        props: {
          config,
          loading: false,
          error: null
        }
      })

      // 应该渲染模板渲染器容器
      expect(wrapper.find('.template-renderer').exists()).toBe(true)
      
      // 不应该显示错误或加载状态
      expect(wrapper.find('.el-skeleton').exists()).toBe(false)
      expect(wrapper.find('.el-result').exists()).toBe(false)
    })

    it('应该为 mixed-pattern-dashboard 类型选择正确的组件', () => {
      const config = createMockConfig('mixed-pattern-dashboard')
      const wrapper = mount(TemplateRenderer, {
        props: {
          config,
          loading: false,
          error: null
        }
      })

      // 应该渲染模板渲染器容器
      expect(wrapper.find('.template-renderer').exists()).toBe(true)
      
      // 不应该显示错误或加载状态
      expect(wrapper.find('.el-skeleton').exists()).toBe(false)
      expect(wrapper.find('.el-result').exists()).toBe(false)
    })

    it('应该为不支持的页面类型显示警告', () => {
      const config = createMockConfig('unsupported-type')
      const wrapper = mount(TemplateRenderer, {
        props: {
          config,
          loading: false,
          error: null
        }
      })

      // 应该显示警告提示
      const result = wrapper.find('.el-result')
      expect(result.exists()).toBe(true)
      
      // 应该显示警告标题
      expect(wrapper.text()).toContain('不支持的页面类型')
      
      // 应该显示页面类型
      expect(wrapper.text()).toContain('unsupported-type')
      
      // 应该显示刷新按钮
      expect(wrapper.find('button').text()).toContain('刷新页面')
    })

    it('应该在 config 为 null 时显示警告', () => {
      const wrapper = mount(TemplateRenderer, {
        props: {
          config: null,
          loading: false,
          error: null
        }
      })

      // 应该显示警告提示
      const result = wrapper.find('.el-result')
      expect(result.exists()).toBe(true)
      
      // 应该显示警告标题
      expect(wrapper.text()).toContain('不支持的页面类型')
    })
  })

  describe('刷新功能', () => {
    it('应该在不支持的页面类型时点击刷新按钮触发 refresh 事件', async () => {
      const config = createMockConfig('unsupported-type')
      const wrapper = mount(TemplateRenderer, {
        props: {
          config,
          loading: false,
          error: null
        }
      })

      // 点击刷新按钮
      await wrapper.find('button').trigger('click')

      // 应该触发 refresh 事件
      expect(wrapper.emitted('refresh')).toBeTruthy()
      expect(wrapper.emitted('refresh')?.length).toBe(1)
    })
  })

  describe('属性默认值', () => {
    it('应该使用默认的 loading 和 error 值', () => {
      const config = createMockConfig('multi-tab-data-management')
      const wrapper = mount(TemplateRenderer, {
        props: {
          config
        }
      })

      // 不应该显示加载状态
      expect(wrapper.find('.el-skeleton').exists()).toBe(false)
      
      // 不应该显示错误状态
      expect(wrapper.find('.el-result').exists()).toBe(false)
    })
  })
})
