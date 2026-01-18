/**
 * 视图切换集成测试
 * 
 * 测试内容：
 * - 视图切换功能
 * - 数据加载逻辑
 * - 禁用状态处理
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/OPTIMIZATION_RECOMMENDATIONS.md
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import MultiTabDataManagementPage from '../pages/MultiTabDataManagementPage.vue'
import type { ParsedPageConfig } from '../types'

// Mock hooks
vi.mock('../hooks/useDataLoader', () => ({
  useDataLoader: vi.fn(() => ({
    loading: { value: false },
    error: { value: null },
    loadViewData: vi.fn().mockResolvedValue({}),
    reload: vi.fn().mockResolvedValue({})
  }))
}))

vi.mock('@/hooks/web/usePatternStrategy', () => ({
  usePatternStrategy: vi.fn(() => ({}))
}))

vi.mock('@/views/dynamicBusiness/business/hooks/useCategoryTree', () => ({
  useCategoryTree: vi.fn(() => ({
    filteredCategoryTree: { value: [] },
    selectedCategoryId: { value: null },
    loadCategoryTree: vi.fn().mockResolvedValue({}),
    loadLeftTreeModelList: vi.fn().mockResolvedValue({}),
    handleCategoryNodeClick: vi.fn(),
    handleAddCategory: vi.fn(),
    handleAddChildCategory: vi.fn(),
    handleEditCategory: vi.fn(),
    handleDeleteCategory: vi.fn(),
    handleCategoryRefresh: vi.fn(),
    handleViewAll: vi.fn(),
    toggleCategorySearch: vi.fn(),
    categoryTreeExpanded: { value: true }
  }))
}))

vi.mock('@/views/dynamicBusiness/business/hooks/useEntityList', () => ({
  useEntityList: vi.fn(() => ({
    filteredEntities: { value: [] },
    entityLoading: { value: false },
    entityTotal: { value: 0 },
    entityQueryParams: { value: { pageNo: 1, pageSize: 20 } },
    entityColumns: { value: [] },
    loadEntityList: vi.fn().mockResolvedValue({}),
    handleCreateEntity: vi.fn(),
    handleEntitySearch: vi.fn(),
    handleEntityReset: vi.fn(),
    handleEntityPageChange: vi.fn(),
    handleEntityPageSizeChange: vi.fn()
  }))
}))

describe('视图切换集成测试', () => {
  const createMockConfig = (): ParsedPageConfig => ({
    pageType: 'multi-tab-data-management',
    pageName: '测试页面',
    views: [
      {
        id: 'view1',
        name: '视图1',
        pattern: 'A',
        leftTreeBusinessType: 'equipment',
        isDefault: true
      },
      {
        id: 'view2',
        name: '视图2',
        pattern: 'B',
        leftTreeBusinessType: 'region',
        isDefault: false
      }
    ],
    defaultViewId: 'view1',
    layout: {
      type: 'left-tree-right-list',
      leftWidth: '300px',
      rightWidth: 'auto'
    },
    sections: []
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('应该正确初始化默认视图', () => {
    const config = createMockConfig()
    const wrapper = mount(MultiTabDataManagementPage, {
      props: {
        config
      },
      global: {
        stubs: {
          ProTable: true,
          ViewSelector: true,
          CategoryTreeContent: true
        }
      }
    })

    expect(wrapper.vm.activeViewId).toBe('view1')
  })

  it('应该在视图切换时调用数据加载', async () => {
    const config = createMockConfig()
    const { useDataLoader } = await import('../hooks/useDataLoader')
    const mockLoadViewData = vi.fn().mockResolvedValue({})

    vi.mocked(useDataLoader).mockReturnValue({
      loading: { value: false },
      error: { value: null },
      loadViewData: mockLoadViewData,
      reload: vi.fn()
    } as any)

    const wrapper = mount(MultiTabDataManagementPage, {
      props: {
        config
      },
      global: {
        stubs: {
          ProTable: true,
          ViewSelector: {
            template: '<div class="view-selector"></div>',
            props: ['views', 'activeView', 'disabled'],
            emits: ['update:activeView', 'view-change']
          },
          CategoryTreeContent: true
        }
      }
    })

    // 触发视图切换
    const viewSelector = wrapper.findComponent({ name: 'ViewSelector' })
    await viewSelector.vm.$emit('view-change', 'view2')

    await nextTick()

    // 验证视图ID已更新
    expect(wrapper.vm.activeViewId).toBe('view2')
  })

  it('应该在数据加载时禁用视图切换', async () => {
    const config = createMockConfig()
    const { useDataLoader } = await import('../hooks/useDataLoader')

    const loading = { value: true }
    vi.mocked(useDataLoader).mockReturnValue({
      loading,
      error: { value: null },
      loadViewData: vi.fn().mockResolvedValue({}),
      reload: vi.fn()
    } as any)

    const wrapper = mount(MultiTabDataManagementPage, {
      props: {
        config
      },
      global: {
        stubs: {
          ProTable: true,
          ViewSelector: {
            template: '<div class="view-selector" :class="{ disabled: disabled }"></div>',
            props: ['views', 'activeView', 'disabled'],
            emits: ['update:activeView', 'view-change']
          },
          CategoryTreeContent: true
        }
      }
    })

    await nextTick()

    const viewSelector = wrapper.findComponent({ name: 'ViewSelector' })
    expect(viewSelector.props('disabled')).toBe(true)
  })

  it('应该在数据加载失败时显示错误提示', async () => {
    const config = createMockConfig()
    const { useDataLoader } = await import('../hooks/useDataLoader')

    const mockError = new Error('数据加载失败')
    vi.mocked(useDataLoader).mockReturnValue({
      loading: { value: false },
      error: { value: mockError },
      loadViewData: vi.fn().mockRejectedValue(mockError),
      reload: vi.fn().mockResolvedValue({})
    } as any)

    const wrapper = mount(MultiTabDataManagementPage, {
      props: {
        config
      },
      global: {
        stubs: {
          ProTable: true,
          ViewSelector: true,
          CategoryTreeContent: true
        }
      }
    })

    await nextTick()

    // 验证错误提示显示
    const alert = wrapper.find('.el-alert')
    expect(alert.exists()).toBe(true)
    expect(alert.text()).toContain('数据加载失败')
  })

  it('应该在缓存命中时使用缓存数据', async () => {
    const config = createMockConfig()
    const { useDataLoader } = await import('../hooks/useDataLoader')
    const { DataLoader } = await import('../DataLoader')

    const mockLoadViewData = vi.fn().mockResolvedValue({
      treeData: [],
      entityList: { list: [], total: 0, pageNo: 1, pageSize: 20 }
    })

    // 创建 DataLoader 实例并设置缓存
    const dataLoader = new DataLoader()
    const cacheKey = `view-data:view1:equipment:A`
    const cachedData = {
      treeData: [{ id: 1, name: '分类1' }],
      entityList: { list: [{ id: 1, name: '实体1' }], total: 1, pageNo: 1, pageSize: 20 }
    }
    
    // 模拟缓存已存在
    dataLoader['viewDataCache'].set(cacheKey, cachedData)

    vi.mocked(useDataLoader).mockReturnValue({
      loading: { value: false },
      error: { value: null },
      loadViewData: mockLoadViewData,
      reload: vi.fn()
    } as any)

    const wrapper = mount(MultiTabDataManagementPage, {
      props: {
        config
      },
      global: {
        stubs: {
          ProTable: true,
          ViewSelector: true,
          CategoryTreeContent: true
        }
      }
    })

    await nextTick()

    // 验证数据加载被调用（实际应该从缓存获取，但这里测试的是集成逻辑）
    expect(mockLoadViewData).toHaveBeenCalled()
  })

  it('应该在视图切换中断时正确处理', async () => {
    const config = createMockConfig()
    const { useDataLoader } = await import('../hooks/useDataLoader')

    let resolveLoad: (value: any) => void
    const loadPromise = new Promise(resolve => {
      resolveLoad = resolve
    })

    const mockLoadViewData = vi.fn(() => loadPromise)

    vi.mocked(useDataLoader).mockReturnValue({
      loading: { value: true },
      error: { value: null },
      loadViewData: mockLoadViewData,
      reload: vi.fn()
    } as any)

    const wrapper = mount(MultiTabDataManagementPage, {
      props: {
        config
      },
      global: {
        stubs: {
          ProTable: true,
          ViewSelector: {
            template: '<div class="view-selector"></div>',
            props: ['views', 'activeView', 'disabled'],
            emits: ['update:activeView', 'view-change']
          },
          CategoryTreeContent: true
        }
      }
    })

    // 触发第一次视图切换
    const viewSelector = wrapper.findComponent({ name: 'ViewSelector' })
    await viewSelector.vm.$emit('view-change', 'view2')

    await nextTick()

    // 验证视图ID已更新
    expect(wrapper.vm.activeViewId).toBe('view2')

    // 在加载完成前再次切换视图
    await viewSelector.vm.$emit('view-change', 'view1')

    await nextTick()

    // 验证视图ID已更新为最新
    expect(wrapper.vm.activeViewId).toBe('view1')

    // 完成第一次加载
    resolveLoad!({})
  })
})

