/**
 * ComponentFactory 单元测试
 * 
 * 测试组件工厂的组件创建逻辑
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { ComponentFactory } from '../ComponentFactory'
import type { ParsedPageConfig, PageType } from '../types'

describe('ComponentFactory', () => {
  let factory: ComponentFactory

  beforeEach(() => {
    factory = new ComponentFactory()
  })

  describe('createPageComponent', () => {
    it('应该为多Tab数据管理页面创建组件配置', () => {
      // Arrange
      const config: ParsedPageConfig = {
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
          type: 'left-tree-right-list'
        },
        sections: []
      }

      // Act
      const result = factory.createPageComponent(config)

      // Assert
      expect(result).toEqual({
        path: '@/views/dynamicBusiness/pages/MultiTabDataManagementPage.vue',
        name: 'MultiTabDataManagementPage',
        type: 'multi-tab-data-management'
      })
    })

    it('应该为单模式页面创建组件配置', () => {
      // Arrange
      const config: ParsedPageConfig = {
        pageType: 'single-pattern-page',
        pageName: '区域管理',
        views: [],
        layout: {
          type: 'left-tree-right-panel'
        },
        sections: []
      }

      // Act
      const result = factory.createPageComponent(config)

      // Assert
      expect(result).toEqual({
        path: '@/views/dynamicBusiness/pages/SinglePatternPage.vue',
        name: 'SinglePatternPage',
        type: 'single-pattern-page'
      })
    })

    it('应该为混合模式页面创建组件配置', () => {
      // Arrange
      const config: ParsedPageConfig = {
        pageType: 'mixed-pattern-dashboard',
        pageName: '综合驾驶舱',
        views: [],
        layout: {
          type: 'grid'
        },
        sections: [
          {
            id: 'stat-1',
            name: '统计卡片',
            type: 'stat-card',
            position: { row: 0, col: 0, rowSpan: 1, colSpan: 1 }
          }
        ]
      }

      // Act
      const result = factory.createPageComponent(config)

      // Assert
      expect(result).toEqual({
        path: '@/views/dynamicBusiness/pages/MixedPatternDashboard.vue',
        name: 'MixedPatternDashboard',
        type: 'mixed-pattern-dashboard'
      })
    })

    it('应该在pageType不支持时抛出异常', () => {
      // Arrange
      const config = {
        pageType: 'invalid-type',
        pageName: '无效页面',
        views: [],
        layout: { type: 'left-tree-right-list' },
        sections: []
      } as any

      // Act & Assert
      expect(() => factory.createPageComponent(config)).toThrow('不支持的页面类型: invalid-type')
    })

    it('应该在pageType为空时抛出异常', () => {
      // Arrange
      const config = {
        pageType: '',
        pageName: '空类型页面',
        views: [],
        layout: { type: 'left-tree-right-list' },
        sections: []
      } as any

      // Act & Assert
      expect(() => factory.createPageComponent(config)).toThrow('不支持的页面类型: ')
    })

    it('应该在pageType为null时抛出异常', () => {
      // Arrange
      const config = {
        pageType: null,
        pageName: 'null类型页面',
        views: [],
        layout: { type: 'left-tree-right-list' },
        sections: []
      } as any

      // Act & Assert
      expect(() => factory.createPageComponent(config)).toThrow()
    })
  })

  describe('createMultiTabPage', () => {
    it('应该创建多Tab页面组件配置', () => {
      // Arrange
      const config: ParsedPageConfig = {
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
          type: 'left-tree-right-list'
        },
        sections: []
      }

      // Act
      const result = factory.createMultiTabPage(config)

      // Assert
      expect(result.path).toBe('@/views/dynamicBusiness/pages/MultiTabDataManagementPage.vue')
      expect(result.name).toBe('MultiTabDataManagementPage')
      expect(result.type).toBe('multi-tab-data-management')
    })

    it('应该为包含多个视图的配置创建组件', () => {
      // Arrange
      const config: ParsedPageConfig = {
        pageType: 'multi-tab-data-management',
        pageName: '综合管理',
        views: [
          {
            id: 'equipment-view',
            name: '设备视图',
            pattern: 'B',
            leftTreeBusinessType: 'equipment',
            isDefault: true
          },
          {
            id: 'region-view',
            name: '区域视图',
            pattern: 'C',
            leftTreeBusinessType: 'region',
            isDefault: false
          }
        ],
        layout: {
          type: 'left-tree-right-list'
        },
        sections: []
      }

      // Act
      const result = factory.createMultiTabPage(config)

      // Assert
      expect(result.type).toBe('multi-tab-data-management')
    })
  })

  describe('createSinglePatternPage', () => {
    it('应该创建单模式页面组件配置', () => {
      // Arrange
      const config: ParsedPageConfig = {
        pageType: 'single-pattern-page',
        pageName: '区域管理',
        views: [],
        layout: {
          type: 'left-tree-right-panel'
        },
        sections: []
      }

      // Act
      const result = factory.createSinglePatternPage(config)

      // Assert
      expect(result.path).toBe('@/views/dynamicBusiness/pages/SinglePatternPage.vue')
      expect(result.name).toBe('SinglePatternPage')
      expect(result.type).toBe('single-pattern-page')
    })

    it('应该为包含自定义布局的配置创建组件', () => {
      // Arrange
      const config: ParsedPageConfig = {
        pageType: 'single-pattern-page',
        pageName: '人员管理',
        views: [],
        layout: {
          type: 'left-tree-right-panel',
          leftWidth: '250px',
          rightWidth: 'auto'
        },
        sections: []
      }

      // Act
      const result = factory.createSinglePatternPage(config)

      // Assert
      expect(result.type).toBe('single-pattern-page')
    })
  })

  describe('createMixedPatternDashboard', () => {
    it('应该创建混合模式页面组件配置', () => {
      // Arrange
      const config: ParsedPageConfig = {
        pageType: 'mixed-pattern-dashboard',
        pageName: '综合驾驶舱',
        views: [],
        layout: {
          type: 'grid'
        },
        sections: [
          {
            id: 'stat-1',
            name: '统计卡片',
            type: 'stat-card',
            position: { row: 0, col: 0, rowSpan: 1, colSpan: 1 }
          }
        ]
      }

      // Act
      const result = factory.createMixedPatternDashboard(config)

      // Assert
      expect(result.path).toBe('@/views/dynamicBusiness/pages/MixedPatternDashboard.vue')
      expect(result.name).toBe('MixedPatternDashboard')
      expect(result.type).toBe('mixed-pattern-dashboard')
    })

    it('应该为包含多个区域的配置创建组件', () => {
      // Arrange
      const config: ParsedPageConfig = {
        pageType: 'mixed-pattern-dashboard',
        pageName: '数据大屏',
        views: [],
        layout: {
          type: 'grid'
        },
        sections: [
          {
            id: 'stat-1',
            name: '设备统计',
            type: 'stat-card',
            position: { row: 0, col: 0, rowSpan: 1, colSpan: 1 }
          },
          {
            id: 'chart-1',
            name: '趋势图表',
            type: 'chart',
            position: { row: 0, col: 1, rowSpan: 1, colSpan: 2 }
          },
          {
            id: 'list-1',
            name: '告警列表',
            type: 'list',
            position: { row: 1, col: 0, rowSpan: 2, colSpan: 3 }
          }
        ]
      }

      // Act
      const result = factory.createMixedPatternDashboard(config)

      // Assert
      expect(result.type).toBe('mixed-pattern-dashboard')
    })
  })

  describe('getSupportedPageTypes', () => {
    it('应该返回所有支持的页面类型', () => {
      // Act
      const types = factory.getSupportedPageTypes()

      // Assert
      expect(types).toEqual([
        'multi-tab-data-management',
        'single-pattern-page',
        'mixed-pattern-dashboard'
      ])
    })

    it('应该返回包含3个元素的数组', () => {
      // Act
      const types = factory.getSupportedPageTypes()

      // Assert
      expect(types).toHaveLength(3)
    })
  })

  describe('getComponentPath', () => {
    it('应该返回多Tab页面的组件路径', () => {
      // Act
      const path = factory.getComponentPath('multi-tab-data-management')

      // Assert
      expect(path).toBe('@/views/dynamicBusiness/pages/MultiTabDataManagementPage.vue')
    })

    it('应该返回单模式页面的组件路径', () => {
      // Act
      const path = factory.getComponentPath('single-pattern-page')

      // Assert
      expect(path).toBe('@/views/dynamicBusiness/pages/SinglePatternPage.vue')
    })

    it('应该返回混合模式页面的组件路径', () => {
      // Act
      const path = factory.getComponentPath('mixed-pattern-dashboard')

      // Assert
      expect(path).toBe('@/views/dynamicBusiness/pages/MixedPatternDashboard.vue')
    })

    it('应该在pageType不支持时抛出异常', () => {
      // Act & Assert
      expect(() => factory.getComponentPath('invalid-type' as any)).toThrow('不支持的页面类型: invalid-type')
    })
  })

  describe('getComponentName', () => {
    it('应该返回多Tab页面的组件名称', () => {
      // Act
      const name = factory.getComponentName('multi-tab-data-management')

      // Assert
      expect(name).toBe('MultiTabDataManagementPage')
    })

    it('应该返回单模式页面的组件名称', () => {
      // Act
      const name = factory.getComponentName('single-pattern-page')

      // Assert
      expect(name).toBe('SinglePatternPage')
    })

    it('应该返回混合模式页面的组件名称', () => {
      // Act
      const name = factory.getComponentName('mixed-pattern-dashboard')

      // Assert
      expect(name).toBe('MixedPatternDashboard')
    })

    it('应该在pageType不支持时抛出异常', () => {
      // Act & Assert
      expect(() => factory.getComponentName('invalid-type' as any)).toThrow('不支持的页面类型: invalid-type')
    })
  })

  describe('边界情况测试', () => {
    it('应该处理空视图列表的多Tab页面', () => {
      // Arrange
      const config: ParsedPageConfig = {
        pageType: 'multi-tab-data-management',
        pageName: '空视图页面',
        views: [],
        layout: {
          type: 'left-tree-right-list'
        },
        sections: []
      }

      // Act
      const result = factory.createPageComponent(config)

      // Assert
      expect(result.type).toBe('multi-tab-data-management')
    })

    it('应该处理空区域列表的混合模式页面', () => {
      // Arrange
      const config: ParsedPageConfig = {
        pageType: 'mixed-pattern-dashboard',
        pageName: '空区域页面',
        views: [],
        layout: {
          type: 'grid'
        },
        sections: []
      }

      // Act
      const result = factory.createPageComponent(config)

      // Assert
      expect(result.type).toBe('mixed-pattern-dashboard')
    })

    it('应该处理包含特殊字符的页面名称', () => {
      // Arrange
      const config: ParsedPageConfig = {
        pageType: 'single-pattern-page',
        pageName: '设备管理 (测试) - 2024',
        views: [],
        layout: {
          type: 'left-tree-right-panel'
        },
        sections: []
      }

      // Act
      const result = factory.createPageComponent(config)

      // Assert
      expect(result.type).toBe('single-pattern-page')
    })
  })

  describe('一致性测试', () => {
    it('createPageComponent和createMultiTabPage应该返回相同的结果', () => {
      // Arrange
      const config: ParsedPageConfig = {
        pageType: 'multi-tab-data-management',
        pageName: '测试页面',
        views: [],
        layout: {
          type: 'left-tree-right-list'
        },
        sections: []
      }

      // Act
      const result1 = factory.createPageComponent(config)
      const result2 = factory.createMultiTabPage(config)

      // Assert
      expect(result1).toEqual(result2)
    })

    it('createPageComponent和createSinglePatternPage应该返回相同的结果', () => {
      // Arrange
      const config: ParsedPageConfig = {
        pageType: 'single-pattern-page',
        pageName: '测试页面',
        views: [],
        layout: {
          type: 'left-tree-right-panel'
        },
        sections: []
      }

      // Act
      const result1 = factory.createPageComponent(config)
      const result2 = factory.createSinglePatternPage(config)

      // Assert
      expect(result1).toEqual(result2)
    })

    it('createPageComponent和createMixedPatternDashboard应该返回相同的结果', () => {
      // Arrange
      const config: ParsedPageConfig = {
        pageType: 'mixed-pattern-dashboard',
        pageName: '测试页面',
        views: [],
        layout: {
          type: 'grid'
        },
        sections: []
      }

      // Act
      const result1 = factory.createPageComponent(config)
      const result2 = factory.createMixedPatternDashboard(config)

      // Assert
      expect(result1).toEqual(result2)
    })
  })
})
