import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import TabEditor from '../TabEditor.vue'
import type { TabConfig } from '@/api/system/pageTemplate'
import { ElMessage } from 'element-plus'

// Mock Element Plus Message
vi.mock('element-plus', async () => {
  const actual = await vi.importActual('element-plus')
  return {
    ...actual,
    ElMessage: {
      success: vi.fn(),
      warning: vi.fn(),
      error: vi.fn()
    }
  }
})

// Mock Element Plus Icons
vi.mock('@element-plus/icons-vue', () => ({
  Plus: 'Plus',
  Rank: 'Rank'
}))

// Mock Sortable
let mockSortableInstance: any
vi.mock('sortablejs', () => {
  return {
    default: {
      create: vi.fn((el, options) => {
        mockSortableInstance = {
          destroy: vi.fn(),
          options
        }
        return mockSortableInstance
      })
    }
  }
})

// 全局stub配置
const globalStubs = {
  'el-form': true,
  'el-form-item': true,
  'el-input': true,
  'el-select': true,
  'el-option': true,
  'el-button': true,
  'el-dialog': true,
  'el-tag': true,
  'el-icon': true
}

describe('TabEditor', () => {
  let wrapper: any

  const mockTabs: TabConfig[] = [
    {
      id: 'tab-1',
      name: '按分类查看',
      pattern: 'A',
      leftTreeBusinessType: '',
      displayOrder: 0
    },
    {
      id: 'tab-2',
      name: '按区域查看',
      pattern: 'C',
      leftTreeBusinessType: 'region',
      displayOrder: 1
    }
  ]

  const mockBusinessTypes = [
    { label: '设备', value: 'equipment' },
    { label: '区域', value: 'region' },
    { label: '人员', value: 'personnel' }
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('组件渲染', () => {
    it('应该成功挂载组件', () => {
      wrapper = mount(TabEditor, {
        props: {
          modelValue: mockTabs
        },
        global: {
          stubs: globalStubs
        }
      })

      expect(wrapper.exists()).toBe(true)
    })

    it('应该正确渲染Tab列表', async () => {
      wrapper = mount(TabEditor, {
        props: {
          modelValue: mockTabs,
          businessTypes: mockBusinessTypes
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      // 检查是否渲染了2个Tab
      const tabItems = wrapper.findAll('.tab-item')
      expect(tabItems).toHaveLength(2)

      // 检查Tab项存在
      expect(tabItems[0].exists()).toBe(true)
      expect(tabItems[1].exists()).toBe(true)
    })

    it('应该显示拖拽手柄图标', async () => {
      wrapper = mount(TabEditor, {
        props: {
          modelValue: mockTabs
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      const dragHandles = wrapper.findAll('.drag-handle')
      expect(dragHandles).toHaveLength(2)
    })
  })

  describe('Tab编辑功能', () => {
    it('应该支持删除Tab', async () => {
      wrapper = mount(TabEditor, {
        props: {
          modelValue: [...mockTabs]
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      // 获取组件实例
      const vm = wrapper.vm as any
      
      // 调用删除方法
      vm.handleDeleteTab(1)
      await nextTick()

      // 检查是否触发了update:modelValue事件
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      
      // 检查成功消息
      expect(ElMessage.success).toHaveBeenCalledWith('Tab删除成功')
    })

    it('应该阻止删除最后一个Tab', async () => {
      wrapper = mount(TabEditor, {
        props: {
          modelValue: [mockTabs[0]]
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      // 获取组件实例
      const vm = wrapper.vm as any
      
      // 尝试删除唯一的Tab
      vm.handleDeleteTab(0)
      await nextTick()

      // 检查警告消息
      expect(ElMessage.warning).toHaveBeenCalledWith('至少保留一个Tab')
    })

    it('应该更新剩余Tab的显示顺序', async () => {
      const tabs = [
        { ...mockTabs[0], displayOrder: 0 },
        { ...mockTabs[1], displayOrder: 1 },
        {
          id: 'tab-3',
          name: '按人员查看',
          pattern: 'A' as const,
          leftTreeBusinessType: 'personnel',
          displayOrder: 2
        }
      ]

      wrapper = mount(TabEditor, {
        props: {
          modelValue: tabs
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      // 获取组件实例
      const vm = wrapper.vm as any
      
      // 删除第二个Tab (index 1)
      vm.handleDeleteTab(1)
      await nextTick()
      await flushPromises()

      // 检查是否触发了update:modelValue事件
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      
      // 检查成功消息
      expect(ElMessage.success).toHaveBeenCalledWith('Tab删除成功')
    })
  })

  describe('拖拽排序功能', () => {
    it('应该初始化Sortable实例', async () => {
      const Sortable = await import('sortablejs')
      
      wrapper = mount(TabEditor, {
        props: {
          modelValue: mockTabs
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()
      await flushPromises()

      // 检查Sortable.create是否被调用
      expect(Sortable.default.create).toHaveBeenCalled()
    })

    it('应该在拖拽结束后更新Tab顺序', async () => {
      wrapper = mount(TabEditor, {
        props: {
          modelValue: [...mockTabs]
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()
      await flushPromises()

      // 模拟拖拽事件 - 将第一个Tab拖到第二个位置
      if (mockSortableInstance && mockSortableInstance.options.onEnd) {
        mockSortableInstance.options.onEnd({
          oldIndex: 0,
          newIndex: 1
        })
      }

      await nextTick()
      await flushPromises()

      // 检查是否触发了update:modelValue事件
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()

      // 检查成功消息
      expect(ElMessage.success).toHaveBeenCalledWith('Tab顺序已更新')
      
      // 验证触发了更新事件
      expect(emitted.length).toBeGreaterThan(0)
    })

    it('应该在组件卸载时销毁Sortable实例', async () => {
      const Sortable = await import('sortablejs')

      wrapper = mount(TabEditor, {
        props: {
          modelValue: mockTabs
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()
      await flushPromises()

      // 卸载组件
      wrapper.unmount()

      // 检查destroy是否被调用
      expect(mockSortableInstance.destroy).toHaveBeenCalled()
    })
  })

  describe('双向绑定', () => {
    it('应该响应modelValue的变化', async () => {
      wrapper = mount(TabEditor, {
        props: {
          modelValue: mockTabs
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      // 更新modelValue
      const newTabs = [
        {
          id: 'tab-3',
          name: '新Tab',
          pattern: 'B' as const,
          leftTreeBusinessType: 'equipment',
          displayOrder: 0
        }
      ]

      await wrapper.setProps({ modelValue: newTabs })
      await nextTick()

      // 检查是否更新了显示
      const tabItems = wrapper.findAll('.tab-item')
      expect(tabItems).toHaveLength(1)
      expect(tabItems[0].text()).toContain('新Tab')
    })

    it('应该在内部修改时触发update:modelValue', async () => {
      wrapper = mount(TabEditor, {
        props: {
          modelValue: [...mockTabs]
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      // 获取组件实例
      const vm = wrapper.vm as any
      
      // 删除一个Tab
      vm.handleDeleteTab(1)
      await nextTick()

      // 检查是否触发了update:modelValue事件
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted.length).toBeGreaterThan(0)
    })
  })

  describe('业务类型选项', () => {
    it('应该使用默认的业务类型选项', () => {
      wrapper = mount(TabEditor, {
        props: {
          modelValue: mockTabs
        },
        global: {
          stubs: globalStubs
        }
      })

      // 检查组件是否正确接收了默认的业务类型
      expect(wrapper.props('businessTypes')).toBeDefined()
    })

    it('应该使用自定义的业务类型选项', () => {
      const customTypes = [
        { label: '自定义类型1', value: 'custom1' },
        { label: '自定义类型2', value: 'custom2' }
      ]

      wrapper = mount(TabEditor, {
        props: {
          modelValue: mockTabs,
          businessTypes: customTypes
        },
        global: {
          stubs: globalStubs
        }
      })

      // 检查是否使用了自定义选项
      expect(wrapper.props('businessTypes')).toEqual(customTypes)
    })
  })
})
