/**
 * ConfigParser 单元测试
 * 
 * 测试配置解析器的各种解析逻辑
 */

import { describe, it, expect } from 'vitest'
import { ConfigParser } from '../ConfigParser'
import type { PageConfig } from '../types'

describe('ConfigParser', () => {
  let parser: ConfigParser

  beforeEach(() => {
    parser = new ConfigParser()
  })

  describe('parse()', () => {
    it('应该成功解析完整的多Tab页面配置', () => {
      const pageConfig: PageConfig = {
        pageType: 'multi-tab-data-management',
        config: {
          pageName: '设备管理',
          views: [
            {
              id: 'equipment-view',
              name: '设备视图',
              pattern: 'B',
              leftTreeBusinessType: 'equipment'
            },
            {
              id: 'region-view',
              name: '区域视图',
              pattern: 'C',
              leftTreeBusinessType: 'region'
            }
          ],
          defaultView: 'equipment-view',
          layout: {
            type: 'left-tree-right-list',
            leftWidth: '300px',
            rightWidth: 'auto'
          }
        }
      }

      const result = parser.parse(pageConfig)

      expect(result.pageType).toBe('multi-tab-data-management')
      expect(result.pageName).toBe('设备管理')
      expect(result.views).toHaveLength(2)
      expect(result.views[0].id).toBe('equipment-view')
      expect(result.views[0].pattern).toBe('B')
      expect(result.views[1].id).toBe('region-view')
      expect(result.views[1].pattern).toBe('C')
      expect(result.defaultViewId).toBe('equipment-view')
      expect(result.layout.type).toBe('left-tree-right-list')
    })

    it('应该成功解析单模式页面配置', () => {
      const pageConfig: PageConfig = {
        pageType: 'single-pattern-page',
        config: {
          pageName: '人员管理',
          views: [
            {
              id: 'personnel-view',
              name: '人员视图',
              pattern: 'A',
              leftTreeBusinessType: 'personnel'
            }
          ]
        }
      }

      const result = parser.parse(pageConfig)

      expect(result.pageType).toBe('single-pattern-page')
      expect(result.pageName).toBe('人员管理')
      expect(result.views).toHaveLength(1)
      expect(result.views[0].pattern).toBe('A')
    })

    it('应该成功解析混合模式页面配置', () => {
      const pageConfig: PageConfig = {
        pageType: 'mixed-pattern-dashboard',
        config: {
          pageName: '设备驾驶舱',
          sections: [
            {
              sectionId: 'stat-1',
              sectionName: '设备总数',
              sectionType: 'stat-card',
              position: { row: 0, col: 0, rowSpan: 1, colSpan: 1 }
            },
            {
              sectionId: 'chart-1',
              sectionName: '设备分布',
              sectionType: 'chart',
              position: { row: 0, col: 1, rowSpan: 2, colSpan: 2 }
            }
          ]
        }
      }

      const result = parser.parse(pageConfig)

      expect(result.pageType).toBe('mixed-pattern-dashboard')
      expect(result.pageName).toBe('设备驾驶舱')
      expect(result.sections).toHaveLength(2)
      expect(result.sections[0].id).toBe('stat-1')
      expect(result.sections[0].type).toBe('stat-card')
      expect(result.sections[1].id).toBe('chart-1')
      expect(result.sections[1].type).toBe('chart')
    })

    it('应该在配置为空时抛出错误', () => {
      expect(() => parser.parse(null as any)).toThrow('页面配置不能为空')
    })

    it('应该在缺少 pageType 时抛出错误', () => {
      const pageConfig = {
        config: {}
      } as any

      expect(() => parser.parse(pageConfig)).toThrow('pageType 字段必填')
    })

    it('应该在缺少 config 时抛出错误', () => {
      const pageConfig = {
        pageType: 'multi-tab-data-management'
      } as any

      expect(() => parser.parse(pageConfig)).toThrow('config 字段必填')
    })

    it('应该使用默认页面名称', () => {
      const pageConfig: PageConfig = {
        pageType: 'single-pattern-page',
        config: {}
      }

      const result = parser.parse(pageConfig)

      expect(result.pageName).toBe('未命名页面')
    })
  })

  describe('parseViews()', () => {
    it('应该成功解析视图列表', () => {
      const views = [
        {
          id: 'view-1',
          name: '视图1',
          pattern: 'A' as const,
          leftTreeBusinessType: 'personnel'
        },
        {
          id: 'view-2',
          name: '视图2',
          pattern: 'B' as const,
          leftTreeBusinessType: 'equipment'
        }
      ]

      const result = parser.parseViews(views)

      expect(result).toHaveLength(2)
      expect(result[0].id).toBe('view-1')
      expect(result[0].pattern).toBe('A')
      expect(result[1].id).toBe('view-2')
      expect(result[1].pattern).toBe('B')
    })

    it('应该过滤掉禁用的视图', () => {
      const views = [
        {
          id: 'view-1',
          name: '视图1',
          pattern: 'A' as const,
          enabled: true
        },
        {
          id: 'view-2',
          name: '视图2',
          pattern: 'B' as const,
          enabled: false
        }
      ] as any

      const result = parser.parseViews(views)

      expect(result).toHaveLength(1)
      expect(result[0].id).toBe('view-1')
    })

    it('应该按 displayOrder 排序', () => {
      const views = [
        {
          id: 'view-1',
          name: '视图1',
          pattern: 'A' as const,
          displayOrder: 2
        },
        {
          id: 'view-2',
          name: '视图2',
          pattern: 'B' as const,
          displayOrder: 1
        }
      ] as any

      const result = parser.parseViews(views)

      expect(result[0].id).toBe('view-2')
      expect(result[1].id).toBe('view-1')
    })

    it('应该标记第一个视图为默认视图', () => {
      const views = [
        {
          id: 'view-1',
          name: '视图1',
          pattern: 'A' as const
        },
        {
          id: 'view-2',
          name: '视图2',
          pattern: 'B' as const
        }
      ]

      const result = parser.parseViews(views)

      expect(result[0].isDefault).toBe(true)
      expect(result[1].isDefault).toBe(false)
    })

    it('应该使用显式标记的默认视图', () => {
      const views = [
        {
          id: 'view-1',
          name: '视图1',
          pattern: 'A' as const,
          isDefault: false
        },
        {
          id: 'view-2',
          name: '视图2',
          pattern: 'B' as const,
          isDefault: true
        }
      ] as any

      const result = parser.parseViews(views)

      expect(result[0].isDefault).toBe(false)
      expect(result[1].isDefault).toBe(true)
    })

    it('应该在视图为空时返回空数组', () => {
      expect(parser.parseViews(undefined)).toEqual([])
      expect(parser.parseViews(null as any)).toEqual([])
      expect(parser.parseViews([])).toEqual([])
    })

    it('应该为没有 pattern 的视图使用默认值', () => {
      const views = [
        {
          id: 'view-1',
          name: '视图1'
        }
      ] as any

      const result = parser.parseViews(views)

      expect(result[0].pattern).toBe('B')
    })
  })

  describe('parseLayout()', () => {
    it('应该成功解析布局配置', () => {
      const layout = {
        type: 'left-tree-right-panel',
        leftWidth: '250px',
        rightWidth: '750px'
      }

      const result = parser.parseLayout(layout)

      expect(result.type).toBe('left-tree-right-panel')
      expect(result.leftWidth).toBe('250px')
      expect(result.rightWidth).toBe('750px')
    })

    it('应该在布局为空时返回默认配置', () => {
      const result = parser.parseLayout(undefined)

      expect(result.type).toBe('left-tree-right-list')
      expect(result.leftWidth).toBe('300px')
      expect(result.rightWidth).toBe('auto')
    })

    it('应该使用默认值填充缺失的字段', () => {
      const layout = {
        type: 'grid'
      }

      const result = parser.parseLayout(layout)

      expect(result.type).toBe('grid')
      expect(result.leftWidth).toBe('300px')
      expect(result.rightWidth).toBe('auto')
    })
  })

  describe('parseSections()', () => {
    it('应该成功解析区域配置', () => {
      const sections = [
        {
          sectionId: 'section-1',
          sectionName: '区域1',
          sectionType: 'stat-card' as const,
          pattern: 'A' as const,
          position: { row: 0, col: 0, rowSpan: 1, colSpan: 1 },
          config: { title: '统计卡片' }
        },
        {
          sectionId: 'section-2',
          sectionName: '区域2',
          sectionType: 'chart' as const,
          position: { row: 0, col: 1, rowSpan: 2, colSpan: 2 }
        }
      ]

      const result = parser.parseSections(sections)

      expect(result).toHaveLength(2)
      expect(result[0].id).toBe('section-1')
      expect(result[0].name).toBe('区域1')
      expect(result[0].type).toBe('stat-card')
      expect(result[0].pattern).toBe('A')
      expect(result[0].config).toEqual({ title: '统计卡片' })
      expect(result[1].id).toBe('section-2')
      expect(result[1].type).toBe('chart')
    })

    it('应该在区域为空时返回空数组', () => {
      expect(parser.parseSections(undefined)).toEqual([])
      expect(parser.parseSections(null as any)).toEqual([])
      expect(parser.parseSections([])).toEqual([])
    })
  })

  describe('validate()', () => {
    it('应该验证通过有效的多Tab页面配置', () => {
      const config = {
        pageType: 'multi-tab-data-management' as const,
        pageName: '测试页面',
        views: [
          {
            id: 'view-1',
            name: '视图1',
            pattern: 'A' as const,
            isDefault: true
          }
        ],
        layout: {
          type: 'left-tree-right-list' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      expect(() => parser.validate(config)).not.toThrow()
    })

    it('应该在页面类型无效时抛出错误', () => {
      const config = {
        pageType: 'invalid-type' as any,
        pageName: '测试页面',
        views: [],
        layout: {
          type: 'left-tree-right-list' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      expect(() => parser.validate(config)).toThrow('不支持的页面类型')
    })

    it('应该在多Tab页面没有视图时抛出错误', () => {
      const config = {
        pageType: 'multi-tab-data-management' as const,
        pageName: '测试页面',
        views: [],
        layout: {
          type: 'left-tree-right-list' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      expect(() => parser.validate(config)).toThrow('多Tab页面必须至少包含1个视图')
    })

    it('应该在视图缺少 pattern 时抛出错误', () => {
      const config = {
        pageType: 'multi-tab-data-management' as const,
        pageName: '测试页面',
        views: [
          {
            id: 'view-1',
            name: '视图1',
            pattern: null as any,
            isDefault: true
          }
        ],
        layout: {
          type: 'left-tree-right-list' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      expect(() => parser.validate(config)).toThrow('缺少 pattern 字段')
    })

    it('应该在视图 pattern 无效时抛出错误', () => {
      const config = {
        pageType: 'multi-tab-data-management' as const,
        pageName: '测试页面',
        views: [
          {
            id: 'view-1',
            name: '视图1',
            pattern: 'X' as any,
            isDefault: true
          }
        ],
        layout: {
          type: 'left-tree-right-list' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      expect(() => parser.validate(config)).toThrow('pattern 无效')
    })

    it('应该在默认视图ID不存在时抛出错误', () => {
      const config = {
        pageType: 'multi-tab-data-management' as const,
        pageName: '测试页面',
        views: [
          {
            id: 'view-1',
            name: '视图1',
            pattern: 'A' as const,
            isDefault: true
          }
        ],
        defaultViewId: 'non-existent-view',
        layout: {
          type: 'left-tree-right-list' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      expect(() => parser.validate(config)).toThrow('默认视图ID')
    })

    it('应该在混合模式页面没有区域时抛出错误', () => {
      const config = {
        pageType: 'mixed-pattern-dashboard' as const,
        pageName: '测试页面',
        views: [],
        layout: {
          type: 'grid' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      expect(() => parser.validate(config)).toThrow('混合模式页面必须至少包含1个区域')
    })

    it('应该在区域类型无效时抛出错误', () => {
      const config = {
        pageType: 'mixed-pattern-dashboard' as const,
        pageName: '测试页面',
        views: [],
        layout: {
          type: 'grid' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: [
          {
            id: 'section-1',
            name: '区域1',
            type: 'invalid-type' as any,
            position: { row: 0, col: 0, rowSpan: 1, colSpan: 1 }
          }
        ]
      }

      expect(() => parser.validate(config)).toThrow('类型无效')
    })

    it('应该在区域缺少位置配置时抛出错误', () => {
      const config = {
        pageType: 'mixed-pattern-dashboard' as const,
        pageName: '测试页面',
        views: [],
        layout: {
          type: 'grid' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: [
          {
            id: 'section-1',
            name: '区域1',
            type: 'stat-card' as const,
            position: null as any
          }
        ]
      }

      expect(() => parser.validate(config)).toThrow('缺少位置配置')
    })

    it('应该在区域位置配置无效时抛出错误', () => {
      const config = {
        pageType: 'mixed-pattern-dashboard' as const,
        pageName: '测试页面',
        views: [],
        layout: {
          type: 'grid' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: [
          {
            id: 'section-1',
            name: '区域1',
            type: 'stat-card' as const,
            position: { row: -1, col: 0, rowSpan: 1, colSpan: 1 }
          }
        ]
      }

      expect(() => parser.validate(config)).toThrow('位置配置无效')
    })
  })

  describe('getDefaultView()', () => {
    it('应该返回指定的默认视图', () => {
      const config = {
        pageType: 'multi-tab-data-management' as const,
        pageName: '测试页面',
        views: [
          {
            id: 'view-1',
            name: '视图1',
            pattern: 'A' as const,
            isDefault: false
          },
          {
            id: 'view-2',
            name: '视图2',
            pattern: 'B' as const,
            isDefault: false
          }
        ],
        defaultViewId: 'view-2',
        layout: {
          type: 'left-tree-right-list' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      const result = parser.getDefaultView(config)

      expect(result?.id).toBe('view-2')
    })

    it('应该返回标记为默认的视图', () => {
      const config = {
        pageType: 'multi-tab-data-management' as const,
        pageName: '测试页面',
        views: [
          {
            id: 'view-1',
            name: '视图1',
            pattern: 'A' as const,
            isDefault: false
          },
          {
            id: 'view-2',
            name: '视图2',
            pattern: 'B' as const,
            isDefault: true
          }
        ],
        layout: {
          type: 'left-tree-right-list' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      const result = parser.getDefaultView(config)

      expect(result?.id).toBe('view-2')
    })

    it('应该返回第一个视图', () => {
      const config = {
        pageType: 'multi-tab-data-management' as const,
        pageName: '测试页面',
        views: [
          {
            id: 'view-1',
            name: '视图1',
            pattern: 'A' as const,
            isDefault: false
          },
          {
            id: 'view-2',
            name: '视图2',
            pattern: 'B' as const,
            isDefault: false
          }
        ],
        layout: {
          type: 'left-tree-right-list' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      const result = parser.getDefaultView(config)

      expect(result?.id).toBe('view-1')
    })

    it('应该在没有视图时返回 null', () => {
      const config = {
        pageType: 'single-pattern-page' as const,
        pageName: '测试页面',
        views: [],
        layout: {
          type: 'left-tree-right-list' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      const result = parser.getDefaultView(config)

      expect(result).toBeNull()
    })
  })

  describe('getViewById()', () => {
    it('应该根据ID返回视图', () => {
      const config = {
        pageType: 'multi-tab-data-management' as const,
        pageName: '测试页面',
        views: [
          {
            id: 'view-1',
            name: '视图1',
            pattern: 'A' as const,
            isDefault: true
          },
          {
            id: 'view-2',
            name: '视图2',
            pattern: 'B' as const,
            isDefault: false
          }
        ],
        layout: {
          type: 'left-tree-right-list' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      const result = parser.getViewById(config, 'view-2')

      expect(result?.id).toBe('view-2')
      expect(result?.name).toBe('视图2')
    })

    it('应该在视图不存在时返回 null', () => {
      const config = {
        pageType: 'multi-tab-data-management' as const,
        pageName: '测试页面',
        views: [
          {
            id: 'view-1',
            name: '视图1',
            pattern: 'A' as const,
            isDefault: true
          }
        ],
        layout: {
          type: 'left-tree-right-list' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      const result = parser.getViewById(config, 'non-existent')

      expect(result).toBeNull()
    })
  })

  describe('getSectionById()', () => {
    it('应该根据ID返回区域', () => {
      const config = {
        pageType: 'mixed-pattern-dashboard' as const,
        pageName: '测试页面',
        views: [],
        layout: {
          type: 'grid' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: [
          {
            id: 'section-1',
            name: '区域1',
            type: 'stat-card' as const,
            position: { row: 0, col: 0, rowSpan: 1, colSpan: 1 }
          },
          {
            id: 'section-2',
            name: '区域2',
            type: 'chart' as const,
            position: { row: 0, col: 1, rowSpan: 2, colSpan: 2 }
          }
        ]
      }

      const result = parser.getSectionById(config, 'section-2')

      expect(result?.id).toBe('section-2')
      expect(result?.name).toBe('区域2')
    })

    it('应该在区域不存在时返回 null', () => {
      const config = {
        pageType: 'mixed-pattern-dashboard' as const,
        pageName: '测试页面',
        views: [],
        layout: {
          type: 'grid' as const,
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: [
          {
            id: 'section-1',
            name: '区域1',
            type: 'stat-card' as const,
            position: { row: 0, col: 0, rowSpan: 1, colSpan: 1 }
          }
        ]
      }

      const result = parser.getSectionById(config, 'non-existent')

      expect(result).toBeNull()
    })
  })
})
