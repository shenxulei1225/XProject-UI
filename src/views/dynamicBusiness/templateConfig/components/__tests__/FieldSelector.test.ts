import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import FieldSelector from '../FieldSelector.vue'
import type { FieldOption } from '../FieldSelector.vue'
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
  'el-checkbox': true,
  'el-divider': true,
  'el-icon': true
}

describe('FieldSelector', () => {
  let wrapper: any

  const mockFields: string[] = ['name', 'code', 'status']

  const mockAvailableFields: FieldOption[] = [
    { label: '名称', value: 'name' },
    { label: '编号', value: 'code' },
    { label: '型号', value: 'model' },
    { label: '状态', value: 'status' },
    { label: '位置', value: 'location' }
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('组件渲染', () => {
    it('应该成功挂载组件', () => {
      wrapper = mount(FieldSelector, {
        props: {
          modelValue: mockFields
        },
        global: {
          stubs: globalStubs
        }
      })

      expect(wrapper.exists()).toBe(true)
    })

    it('应该正确渲染已选择的字段', async () => {
      wrapper = mount(FieldSelector, {
        props: {
          modelValue: mockFields,
          availableFields: mockAvailableFields
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      // 检查是否渲染了3个已选择的字段
      const fieldItems = wrapper.findAll('.field-item')
      expect(fieldItems).toHaveLength(3)
    })

    it('应该显示拖拽手柄图标', async () => {
      wrapper = mount(FieldSelector, {
        props: {
          modelValue: mockFields,
          availableFields: mockAvailableFields
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      const dragHandles = wrapper.findAll('.drag-handle')
      expect(dragHandles).toHaveLength(3)
    })

    it('应该正确渲染未选择的字段', async () => {
      wrapper = mount(FieldSelector, {
        props: {
          modelValue: mockFields,
          availableFields: mockAvailableFields
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      // 未选择的字段应该是 model 和 location
      const vm = wrapper.vm as any
      expect(vm.unselectedFields).toHaveLength(2)
      expect(vm.unselectedFields[0].value).toBe('model')
      expect(vm.unselectedFields[1].value).toBe('location')
    })
  })

  describe('字段选择功能', () => {
    it('应该支持勾选字段', async () => {
      wrapper = mount(FieldSelector, {
        props: {
          modelValue: mockFields,
          availableFields: mockAvailableFields
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      // 获取组件实例
      const vm = wrapper.vm as any
      
      // 勾选一个未选择的字段
      vm.handleToggleField('model')
      await nextTick()

      // 检查是否触发了update:modelValue事件
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted.length).toBeGreaterThan(0)
    })

    it('应该支持取消勾选字段', async () => {
      wrapper = mount(FieldSelector, {
        props: {
          modelValue: [...mockFields],
          availableFields: mockAvailableFields
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      // 获取组件实例
      const vm = wrapper.vm as any
      
      // 取消勾选一个已选择的字段
      vm.handleToggleField('code')
      await nextTick()

      // 检查是否触发了update:modelValue事件
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted.length).toBeGreaterThan(0)
    })

    it('应该保持字段顺序', async () => {
      const orderedFields = ['name', 'code', 'status']
      
      wrapper = mount(FieldSelector, {
        props: {
          modelValue: orderedFields,
          availableFields: mockAvailableFields
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      // 获取组件实例
      const vm = wrapper.vm as any
      
      // 检查字段顺序
      expect(vm.selectedFieldsWithOrder[0].value).toBe('name')
      expect(vm.selectedFieldsWithOrder[1].value).toBe('code')
      expect(vm.selectedFieldsWithOrder[2].value).toBe('status')
    })
  })

  describe('拖拽排序功能', () => {
    it('应该初始化Sortable实例', async () => {
      const Sortable = await import('sortablejs')
      
      wrapper = mount(FieldSelector, {
        props: {
          modelValue: mockFields,
          availableFields: mockAvailableFields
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

    it('应该在拖拽结束后更新字段顺序', async () => {
      wrapper = mount(FieldSelector, {
        props: {
          modelValue: [...mockFields],
          availableFields: mockAvailableFields
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()
      await flushPromises()

      // 模拟拖拽事件 - 将第一个字段拖到第三个位置
      if (mockSortableInstance && mockSortableInstance.options.onEnd) {
        mockSortableInstance.options.onEnd({
          oldIndex: 0,
          newIndex: 2
        })
      }

      await nextTick()
      await flushPromises()

      // 检查是否触发了update:modelValue事件
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()

      // 检查成功消息
      expect(ElMessage.success).toHaveBeenCalledWith('字段顺序已更新')
    })

    it('应该在相同位置拖拽时不更新', async () => {
      wrapper = mount(FieldSelector, {
        props: {
          modelValue: [...mockFields],
          availableFields: mockAvailableFields
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()
      await flushPromises()

      // 清除之前的调用记录
      vi.clearAllMocks()

      // 模拟拖拽到相同位置
      if (mockSortableInstance && mockSortableInstance.options.onEnd) {
        mockSortableInstance.options.onEnd({
          oldIndex: 1,
          newIndex: 1
        })
      }

      await nextTick()

      // 不应该显示成功消息
      expect(ElMessage.success).not.toHaveBeenCalled()
    })

    it('应该在组件卸载时销毁Sortable实例', async () => {
      const Sortable = await import('sortablejs')

      wrapper = mount(FieldSelector, {
        props: {
          modelValue: mockFields,
          availableFields: mockAvailableFields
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
      wrapper = mount(FieldSelector, {
        props: {
          modelValue: mockFields,
          availableFields: mockAvailableFields
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      // 更新modelValue
      const newFields = ['model', 'location']

      await wrapper.setProps({ modelValue: newFields })
      await nextTick()

      // 检查是否更新了显示
      const fieldItems = wrapper.findAll('.field-item')
      expect(fieldItems).toHaveLength(2)
    })

    it('应该在内部修改时触发update:modelValue', async () => {
      wrapper = mount(FieldSelector, {
        props: {
          modelValue: [...mockFields],
          availableFields: mockAvailableFields
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      // 获取组件实例
      const vm = wrapper.vm as any
      
      // 勾选一个字段
      vm.handleToggleField('model')
      await nextTick()

      // 检查是否触发了update:modelValue事件
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted.length).toBeGreaterThan(0)
    })
  })

  describe('可用字段选项', () => {
    it('应该使用默认的字段选项', () => {
      wrapper = mount(FieldSelector, {
        props: {
          modelValue: mockFields
        },
        global: {
          stubs: globalStubs
        }
      })

      // 检查组件是否正确接收了默认的字段选项
      expect(wrapper.props('availableFields')).toBeDefined()
      expect(wrapper.props('availableFields').length).toBeGreaterThan(0)
    })

    it('应该使用自定义的字段选项', () => {
      const customFields: FieldOption[] = [
        { label: '自定义字段1', value: 'custom1' },
        { label: '自定义字段2', value: 'custom2' }
      ]

      wrapper = mount(FieldSelector, {
        props: {
          modelValue: [],
          availableFields: customFields
        },
        global: {
          stubs: globalStubs
        }
      })

      // 检查是否使用了自定义选项
      expect(wrapper.props('availableFields')).toEqual(customFields)
    })
  })

  describe('计算属性', () => {
    it('selectedFieldsWithOrder应该返回正确的字段对象', async () => {
      wrapper = mount(FieldSelector, {
        props: {
          modelValue: ['name', 'code'],
          availableFields: mockAvailableFields
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      const vm = wrapper.vm as any
      expect(vm.selectedFieldsWithOrder).toHaveLength(2)
      expect(vm.selectedFieldsWithOrder[0]).toEqual({ label: '名称', value: 'name' })
      expect(vm.selectedFieldsWithOrder[1]).toEqual({ label: '编号', value: 'code' })
    })

    it('unselectedFields应该返回未选择的字段', async () => {
      wrapper = mount(FieldSelector, {
        props: {
          modelValue: ['name', 'code'],
          availableFields: mockAvailableFields
        },
        global: {
          stubs: globalStubs
        }
      })

      await nextTick()

      const vm = wrapper.vm as any
      expect(vm.unselectedFields).toHaveLength(3)
      expect(vm.unselectedFields.map((f: FieldOption) => f.value)).toEqual(['model', 'status', 'location'])
    })
  })
})
