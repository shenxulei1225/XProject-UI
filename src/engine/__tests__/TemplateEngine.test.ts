/**
 * TemplateEngine 单元测试
 * 
 * 测试模板引擎的核心逻辑
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { TemplateEngine } from '../TemplateEngine'
import { PageConfigApi } from '@/api/system/pageConfig'
import type { PageConfig, ParsedPageConfig } from '../types'

// Mock PageConfigApi
vi.mock('@/api/system/pageConfig', () => ({
  PageConfigApi: {
    getPageConfigByMenuId: vi.fn()
  }
}))

// Mock Vue的defineAsyncComponent
vi.mock('vue', () => ({
  defineAsyncComponent: vi.fn((options: any) => {
    return {
      __asyncComponentLoader: options.loader,
      __asyncComponentOptions: options
    }
  })
}))

describe('TemplateEngine', () => {
  let engine: TemplateEngine

  beforeEach(() => {
    engine = new TemplateEngine()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('loadPageConfig()', () => {
    it('应该成功加载页面配置', async () => {
      // 准备测试数据
      const mockResponse = {
        id: 1,
        menuId: 100,
        pageType: 'multi-tab-data-management',
        config: {
          pageName: '设备管理',
          views: [
            {
              id: 'equipment-view',
              name: '设备视图',
              pattern: 'B',
              leftTreeBusinessType: 'equipment'
            }
          ]
        },
        createTime: '2026-01-18',
        updateTime: '2026-01-18'
      }

      vi.mocked(PageConfigApi.getPageConfigByMenuId).mockResolvedValue(mockResponse)

      // 执行测试
      const result = await engine.loadPageConfig(100)

      // 验证结果
      expect(result).toEqual({
        pageType: 'multi-tab-data-management',
        config: mockResponse.config
      })
      expect(PageConfigApi.getPageConfigByMenuId).toHaveBeenCalledWith(100)
    })

    it('应该在配置不存在时抛出错误', async () => {
      vi.mocked(PageConfigApi.getPageConfigByMenuId).mockResolvedValue(null)

      await expect(engine.loadPageConfig(999)).rejects.toThrow('菜单ID 999 的页面配置不存在')
    })

    it('应该在API调用失败时抛出错误', async () => {
      vi.mocked(PageConfigApi.getPageConfigByMenuId).mockRejectedValue(new Error('网络错误'))

      await expect(engine.loadPageConfig(100)).rejects.toThrow()
    })

    it('应该在网络失败时自动重试', async () => {
      const mockResponse = {
        id: 1,
        menuId: 100,
        pageType: 'multi-tab-data-management',
        config: {
          pageName: '设备管理',
          views: []
        }
      }

      let callCount = 0
      vi.mocked(PageConfigApi.getPageConfigByMenuId).mockImplementation(() => {
        callCount++
        if (callCount < 3) {
          return Promise.reject(new Error('Network error'))
        }
        return Promise.resolve(mockResponse)
      })

      const config = await engine.loadPageConfig(100, 2) // 重试2次

      expect(callCount).toBe(3) // 初始1次 + 重试2次
      expect(config).toBeDefined()
      expect(config.pageType).toBe('multi-tab-data-management')
    })

    it('应该在所有重试都失败后抛出错误', async () => {
      vi.mocked(PageConfigApi.getPageConfigByMenuId).mockRejectedValue(new Error('Network error'))

      await expect(engine.loadPageConfig(100, 2)).rejects.toThrow()
      
      // 验证重试了3次（初始1次 + 重试2次）
      expect(PageConfigApi.getPageConfigByMenuId).toHaveBeenCalledTimes(3)
    })
  })

  describe('parseConfig()', () => {
    it('应该成功解析多Tab页面配置', async () => {
      // 准备测试数据
      const mockResponse = {
        id: 1,
        menuId: 100,
        pageType: 'multi-tab-data-management',
        config: {
          pageName: '设备管理',
          views: [
            {
              id: 'equipment-view',
              name: '设备视图',
              pattern: 'B',
              leftTreeBusinessType: 'equipment'
            }
          ]
        },
        createTime: '2026-01-18',
        updateTime: '2026-01-18'
      }

      vi.mocked(PageConfigApi.getPageConfigByMenuId).mockResolvedValue(mockResponse)

      // 执行测试
      const result = await engine.parseConfig(100)

      // 验证结果
      expect(result.pageType).toBe('multi-tab-data-management')
      expect(result.pageName).toBe('设备管理')
      expect(result.views).toHaveLength(1)
      expect(result.views[0].id).toBe('equipment-view')
      expect(result.views[0].pattern).toBe('B')
    })

    it('应该成功解析单模式页面配置', async () => {
      const mockResponse = {
        id: 2,
        menuId: 101,
        pageType: 'single-pattern-page',
        config: {
          pageName: '人员管理',
          layout: {
            type: 'left-tree-right-list',
            leftWidth: '300px'
          }
        },
        createTime: '2026-01-18',
        updateTime: '2026-01-18'
      }

      vi.mocked(PageConfigApi.getPageConfigByMenuId).mockResolvedValue(mockResponse)

      const result = await engine.parseConfig(101)

      expect(result.pageType).toBe('single-pattern-page')
      expect(result.pageName).toBe('人员管理')
      expect(result.layout.type).toBe('left-tree-right-list')
    })

    it('应该成功解析混合模式页面配置', async () => {
      const mockResponse = {
        id: 3,
        menuId: 102,
        pageType: 'mixed-pattern-dashboard',
        config: {
          pageName: '驾驶舱',
          sections: [
            {
              sectionId: 'stat-1',
              sectionName: '统计卡片',
              sectionType: 'stat-card',
              position: { row: 0, col: 0, rowSpan: 1, colSpan: 1 }
            }
          ]
        },
        createTime: '2026-01-18',
        updateTime: '2026-01-18'
      }

      vi.mocked(PageConfigApi.getPageConfigByMenuId).mockResolvedValue(mockResponse)

      const result = await engine.parseConfig(102)

      expect(result.pageType).toBe('mixed-pattern-dashboard')
      expect(result.pageName).toBe('驾驶舱')
      expect(result.sections).toHaveLength(1)
      expect(result.sections[0].type).toBe('stat-card')
    })

    it('应该在配置验证失败时抛出错误', async () => {
      // 准备无效配置（多Tab页面但没有视图）
      const mockResponse = {
        id: 4,
        menuId: 103,
        pageType: 'multi-tab-data-management',
        config: {
          pageName: '无效页面',
          views: []
        },
        createTime: '2026-01-18',
        updateTime: '2026-01-18'
      }

      vi.mocked(PageConfigApi.getPageConfigByMenuId).mockResolvedValue(mockResponse)

      await expect(engine.parseConfig(103)).rejects.toThrow('多Tab页面必须至少包含1个视图')
    })
  })

  describe('validateConfig()', () => {
    it('应该验证通过有效的配置', () => {
      const validConfig: ParsedPageConfig = {
        pageType: 'multi-tab-data-management',
        pageName: '设备管理',
        views: [
          {
            id: 'equipment-view',
            name: '设备视图',
            pattern: 'B',
            leftTreeBusinessType: 'equipment',
            isDefault: true
          }
        ],
        layout: {
          type: 'left-tree-right-list',
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      expect(() => engine.validateConfig(validConfig)).not.toThrow()
    })

    it('应该在配置无效时抛出错误', () => {
      const invalidConfig: ParsedPageConfig = {
        pageType: 'multi-tab-data-management',
        pageName: '无效页面',
        views: [],
        layout: {
          type: 'left-tree-right-list',
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      expect(() => engine.validateConfig(invalidConfig)).toThrow('多Tab页面必须至少包含1个视图')
    })
  })

  describe('getComponentPath()', () => {
    it('应该为多Tab页面返回组件路径', () => {
      const config: ParsedPageConfig = {
        pageType: 'multi-tab-data-management',
        pageName: '设备管理',
        views: [],
        layout: { type: 'left-tree-right-list', leftWidth: '300px', rightWidth: 'auto' },
        sections: []
      }

      const path = engine.getComponentPath(config)

      expect(path).toBe('@/views/dynamicBusiness/pages/MultiTabDataManagementPage.vue')
    })

    it('应该为单模式页面返回组件路径', () => {
      const config: ParsedPageConfig = {
        pageType: 'single-pattern-page',
        pageName: '人员管理',
        views: [],
        layout: { type: 'left-tree-right-list', leftWidth: '300px', rightWidth: 'auto' },
        sections: []
      }

      const path = engine.getComponentPath(config)

      expect(path).toBe('@/views/dynamicBusiness/pages/SinglePatternPage.vue')
    })

    it('应该为混合模式页面返回组件路径', () => {
      const config: ParsedPageConfig = {
        pageType: 'mixed-pattern-dashboard',
        pageName: '驾驶舱',
        views: [],
        layout: { type: 'grid', leftWidth: '300px', rightWidth: 'auto' },
        sections: []
      }

      const path = engine.getComponentPath(config)

      expect(path).toBe('@/views/dynamicBusiness/pages/MixedPatternDashboard.vue')
    })

    it('应该在页面类型不支持时抛出错误', () => {
      const config: ParsedPageConfig = {
        pageType: 'unknown-type' as any,
        pageName: '未知页面',
        views: [],
        layout: { type: 'left-tree-right-list', leftWidth: '300px', rightWidth: 'auto' },
        sections: []
      }

      expect(() => engine.getComponentPath(config)).toThrow('不支持的页面类型: unknown-type')
    })
  })

  describe('getDefaultView()', () => {
    it('应该返回默认视图', () => {
      const config: ParsedPageConfig = {
        pageType: 'multi-tab-data-management',
        pageName: '设备管理',
        views: [
          {
            id: 'view-1',
            name: '视图1',
            pattern: 'B',
            isDefault: false
          },
          {
            id: 'view-2',
            name: '视图2',
            pattern: 'A',
            isDefault: true
          }
        ],
        layout: { type: 'left-tree-right-list', leftWidth: '300px', rightWidth: 'auto' },
        sections: []
      }

      const defaultView = engine.getDefaultView(config)

      expect(defaultView).not.toBeNull()
      expect(defaultView?.id).toBe('view-2')
    })

    it('应该在没有视图时返回null', () => {
      const config: ParsedPageConfig = {
        pageType: 'single-pattern-page',
        pageName: '人员管理',
        views: [],
        layout: { type: 'left-tree-right-list', leftWidth: '300px', rightWidth: 'auto' },
        sections: []
      }

      const defaultView = engine.getDefaultView(config)

      expect(defaultView).toBeNull()
    })
  })

  describe('getViewById()', () => {
    it('应该根据ID返回视图', () => {
      const config: ParsedPageConfig = {
        pageType: 'multi-tab-data-management',
        pageName: '设备管理',
        views: [
          {
            id: 'view-1',
            name: '视图1',
            pattern: 'B',
            isDefault: true
          },
          {
            id: 'view-2',
            name: '视图2',
            pattern: 'A',
            isDefault: false
          }
        ],
        layout: { type: 'left-tree-right-list', leftWidth: '300px', rightWidth: 'auto' },
        sections: []
      }

      const view = engine.getViewById(config, 'view-2')

      expect(view).not.toBeNull()
      expect(view?.name).toBe('视图2')
      expect(view?.pattern).toBe('A')
    })

    it('应该在视图不存在时返回null', () => {
      const config: ParsedPageConfig = {
        pageType: 'multi-tab-data-management',
        pageName: '设备管理',
        views: [
          {
            id: 'view-1',
            name: '视图1',
            pattern: 'B',
            isDefault: true
          }
        ],
        layout: { type: 'left-tree-right-list', leftWidth: '300px', rightWidth: 'auto' },
        sections: []
      }

      const view = engine.getViewById(config, 'non-existent')

      expect(view).toBeNull()
    })
  })

  describe('getSectionById()', () => {
    it('应该根据ID返回区域', () => {
      const config: ParsedPageConfig = {
        pageType: 'mixed-pattern-dashboard',
        pageName: '驾驶舱',
        views: [],
        layout: { type: 'grid', leftWidth: '300px', rightWidth: 'auto' },
        sections: [
          {
            id: 'section-1',
            name: '统计卡片',
            type: 'stat-card',
            position: { row: 0, col: 0, rowSpan: 1, colSpan: 1 }
          },
          {
            id: 'section-2',
            name: '图表',
            type: 'chart',
            position: { row: 0, col: 1, rowSpan: 1, colSpan: 1 }
          }
        ]
      }

      const section = engine.getSectionById(config, 'section-2')

      expect(section).not.toBeNull()
      expect(section?.name).toBe('图表')
      expect(section?.type).toBe('chart')
    })

    it('应该在区域不存在时返回null', () => {
      const config: ParsedPageConfig = {
        pageType: 'mixed-pattern-dashboard',
        pageName: '驾驶舱',
        views: [],
        layout: { type: 'grid', leftWidth: '300px', rightWidth: 'auto' },
        sections: [
          {
            id: 'section-1',
            name: '统计卡片',
            type: 'stat-card',
            position: { row: 0, col: 0, rowSpan: 1, colSpan: 1 }
          }
        ]
      }

      const section = engine.getSectionById(config, 'non-existent')

      expect(section).toBeNull()
    })
  })

  describe('集成测试', () => {
    it('应该完成完整的配置加载和解析流程', async () => {
      // 准备测试数据
      const mockResponse = {
        id: 1,
        menuId: 100,
        pageType: 'multi-tab-data-management',
        config: {
          pageName: '设备管理',
          defaultView: 'equipment-view',
          views: [
            {
              id: 'equipment-view',
              name: '设备视图',
              pattern: 'B',
              leftTreeBusinessType: 'equipment',
              enabled: true,
              displayOrder: 0
            },
            {
              id: 'region-view',
              name: '区域视图',
              pattern: 'C',
              leftTreeBusinessType: 'region',
              enabled: true,
              displayOrder: 1
            }
          ],
          layout: {
            type: 'left-tree-right-list',
            leftWidth: '300px'
          }
        },
        createTime: '2026-01-18',
        updateTime: '2026-01-18'
      }

      vi.mocked(PageConfigApi.getPageConfigByMenuId).mockResolvedValue(mockResponse)

      // 执行完整流程
      const config = await engine.parseConfig(100)

      // 验证解析结果
      expect(config.pageType).toBe('multi-tab-data-management')
      expect(config.pageName).toBe('设备管理')
      expect(config.views).toHaveLength(2)
      expect(config.defaultViewId).toBe('equipment-view')

      // 验证可以获取默认视图
      const defaultView = engine.getDefaultView(config)
      expect(defaultView?.id).toBe('equipment-view')

      // 验证可以根据ID获取视图
      const regionView = engine.getViewById(config, 'region-view')
      expect(regionView?.name).toBe('区域视图')
      expect(regionView?.pattern).toBe('C')

      // 验证可以获取组件路径
      const componentPath = engine.getComponentPath(config)
      expect(componentPath).toBe('@/views/dynamicBusiness/pages/MultiTabDataManagementPage.vue')
    })
  })
})

  describe('缓存功能', () => {
    let engine: TemplateEngine

    beforeEach(() => {
      engine = new TemplateEngine()
      vi.clearAllMocks()
    })

    const mockResponse = {
      id: 1,
      menuId: 100,
      pageType: 'multi-tab-data-management',
      config: {
        pageName: '设备管理',
        views: [
          {
            id: 'equipment-view',
            name: '设备视图',
            pattern: 'B',
            leftTreeBusinessType: 'equipment'
          }
        ]
      }
    }

    it('应该在第一次调用时加载配置并缓存', async () => {
      vi.mocked(PageConfigApi.getPageConfigByMenuId).mockResolvedValue(mockResponse)

      // 第一次调用
      const config1 = await engine.parseConfig(100)
      expect(PageConfigApi.getPageConfigByMenuId).toHaveBeenCalledTimes(1)
      expect(config1.pageName).toBe('设备管理')

      // 第二次调用应该使用缓存，不再调用 API
      const config2 = await engine.parseConfig(100)
      expect(PageConfigApi.getPageConfigByMenuId).toHaveBeenCalledTimes(1) // 仍然是 1 次
      expect(config2).toEqual(config1)
    })

    it('应该为不同的 menuId 分别缓存', async () => {
      const mockResponse2 = {
        ...mockResponse,
        menuId: 200,
        config: {
          ...mockResponse.config,
          pageName: '区域管理'
        }
      }

      vi.mocked(PageConfigApi.getPageConfigByMenuId)
        .mockResolvedValueOnce(mockResponse)
        .mockResolvedValueOnce(mockResponse2)

      // 加载第一个配置
      const config1 = await engine.parseConfig(100)
      expect(config1.pageName).toBe('设备管理')

      // 加载第二个配置
      const config2 = await engine.parseConfig(200)
      expect(config2.pageName).toBe('区域管理')

      // 验证两次都调用了 API
      expect(PageConfigApi.getPageConfigByMenuId).toHaveBeenCalledTimes(2)
    })

    it('应该支持清除指定的缓存', async () => {
      vi.mocked(PageConfigApi.getPageConfigByMenuId).mockResolvedValue(mockResponse)

      // 第一次调用，加载并缓存
      await engine.parseConfig(100)
      expect(PageConfigApi.getPageConfigByMenuId).toHaveBeenCalledTimes(1)

      // 清除缓存
      engine.clearCache(100)

      // 再次调用，应该重新加载
      await engine.parseConfig(100)
      expect(PageConfigApi.getPageConfigByMenuId).toHaveBeenCalledTimes(2)
    })

    it('应该支持清除所有缓存', async () => {
      const mockResponse2 = {
        ...mockResponse,
        menuId: 200,
        config: {
          ...mockResponse.config,
          pageName: '区域管理'
        }
      }

      vi.mocked(PageConfigApi.getPageConfigByMenuId)
        .mockResolvedValueOnce(mockResponse)
        .mockResolvedValueOnce(mockResponse2)
        .mockResolvedValueOnce(mockResponse)
        .mockResolvedValueOnce(mockResponse2)

      // 加载两个配置
      await engine.parseConfig(100)
      await engine.parseConfig(200)
      expect(PageConfigApi.getPageConfigByMenuId).toHaveBeenCalledTimes(2)

      // 清除所有缓存
      engine.clearCache()

      // 再次加载，应该重新调用 API
      await engine.parseConfig(100)
      await engine.parseConfig(200)
      expect(PageConfigApi.getPageConfigByMenuId).toHaveBeenCalledTimes(4)
    })

    it('应该返回缓存统计信息', async () => {
      vi.mocked(PageConfigApi.getPageConfigByMenuId).mockResolvedValue(mockResponse)

      // 初始状态
      let stats = engine.getCacheStats()
      expect(stats.total).toBe(0)
      expect(stats.valid).toBe(0)

      // 加载一个配置
      await engine.parseConfig(100)
      stats = engine.getCacheStats()
      expect(stats.total).toBe(1)
      expect(stats.valid).toBe(1)

      // 加载另一个配置
      await engine.parseConfig(200)
      stats = engine.getCacheStats()
      expect(stats.total).toBe(2)
      expect(stats.valid).toBe(2)
    })

    it('应该支持清理过期的缓存', async () => {
      // 创建一个使用短 TTL 的引擎（用于测试）
      const shortTTLEngine = new (TemplateEngine as any)()
      // 注入一个短 TTL 的缓存（1秒）
      shortTTLEngine['configCache'] = new (await import('../ConfigCache')).ConfigCache(1000)

      vi.mocked(PageConfigApi.getPageConfigByMenuId).mockResolvedValue(mockResponse)

      // 加载配置
      await shortTTLEngine.parseConfig(100)
      expect(shortTTLEngine.getCacheStats().total).toBe(1)

      // 等待缓存过期
      await new Promise(resolve => setTimeout(resolve, 1100))

      // 清理过期缓存
      const cleanedCount = shortTTLEngine.cleanExpiredCache()
      expect(cleanedCount).toBe(1)
      expect(shortTTLEngine.getCacheStats().total).toBe(0)
    })
  })
