import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useConfigGenerator } from '../useConfigGenerator'
import type { ConfigFormData } from '../useTemplatePreview'

// Mock uuid
vi.mock('uuid', () => ({
  v4: () => 'test-uuid-' + Math.random().toString(36).substring(7)
}))

describe('useConfigGenerator', () => {
  let generator: ReturnType<typeof useConfigGenerator>

  beforeEach(() => {
    generator = useConfigGenerator()
  })

  describe('generatePageConfig', () => {
    it('应该生成基本的 PageConfig', () => {
      const formData: ConfigFormData = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: '按分类查看',
            pattern: 'A',
            displayOrder: 1
          }
        ],
        fields: ['名称', '编号']
      }

      const pageConfig = generator.generatePageConfig(formData)

      expect(pageConfig.pageName).toBe('设备管理')
      expect(pageConfig.businessType).toBe('equipment')
      expect(pageConfig.pattern).toBe('A')
      expect(pageConfig.views).toHaveLength(1)
    })

    it('应该为每个 Tab 生成视图配置', () => {
      const formData: ConfigFormData = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: '按分类查看',
            pattern: 'A',
            displayOrder: 1
          },
          {
            id: '2',
            name: '按区域查看',
            pattern: 'C',
            leftTreeBusinessType: 'region',
            displayOrder: 2
          }
        ],
        fields: ['名称', '编号']
      }

      const pageConfig = generator.generatePageConfig(formData)

      expect(pageConfig.views).toHaveLength(2)
      expect(pageConfig.views[0].name).toBe('按分类查看')
      expect(pageConfig.views[0].pattern).toBe('A')
      expect(pageConfig.views[1].name).toBe('按区域查看')
      expect(pageConfig.views[1].pattern).toBe('C')
      expect(pageConfig.views[1].leftTreeBusinessType).toBe('region')
    })

    it('应该为每个视图生成唯一 ID', () => {
      const formData: ConfigFormData = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: '按分类查看',
            pattern: 'A',
            displayOrder: 1
          },
          {
            id: '2',
            name: '按区域查看',
            pattern: 'C',
            displayOrder: 2
          }
        ],
        fields: ['名称']
      }

      const pageConfig = generator.generatePageConfig(formData)

      expect(pageConfig.views[0].id).toBeTruthy()
      expect(pageConfig.views[1].id).toBeTruthy()
      expect(pageConfig.views[0].id).not.toBe(pageConfig.views[1].id)
    })

    it('应该将第一个 Tab 设为默认视图', () => {
      const formData: ConfigFormData = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: '按分类查看',
            pattern: 'A',
            displayOrder: 1
          },
          {
            id: '2',
            name: '按区域查看',
            pattern: 'C',
            displayOrder: 2
          }
        ],
        fields: ['名称']
      }

      const pageConfig = generator.generatePageConfig(formData)

      expect(pageConfig.views[0].isDefault).toBe(true)
      expect(pageConfig.views[1].isDefault).toBe(false)
    })

    it('应该将所有视图设为启用状态', () => {
      const formData: ConfigFormData = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: '按分类查看',
            pattern: 'A',
            displayOrder: 1
          },
          {
            id: '2',
            name: '按区域查看',
            pattern: 'C',
            displayOrder: 2
          }
        ],
        fields: ['名称']
      }

      const pageConfig = generator.generatePageConfig(formData)

      expect(pageConfig.views[0].enabled).toBe(true)
      expect(pageConfig.views[1].enabled).toBe(true)
    })

    it('应该为所有视图设置相同的字段列表', () => {
      const formData: ConfigFormData = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: '按分类查看',
            pattern: 'A',
            displayOrder: 1
          },
          {
            id: '2',
            name: '按区域查看',
            pattern: 'C',
            displayOrder: 2
          }
        ],
        fields: ['名称', '编号', '型号']
      }

      const pageConfig = generator.generatePageConfig(formData)

      expect(pageConfig.views[0].fields).toEqual(['名称', '编号', '型号'])
      expect(pageConfig.views[1].fields).toEqual(['名称', '编号', '型号'])
    })

    it('应该保留视图的 displayOrder', () => {
      const formData: ConfigFormData = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: '按分类查看',
            pattern: 'A',
            displayOrder: 1
          },
          {
            id: '2',
            name: '按区域查看',
            pattern: 'C',
            displayOrder: 2
          }
        ],
        fields: ['名称']
      }

      const pageConfig = generator.generatePageConfig(formData)

      expect(pageConfig.views[0].displayOrder).toBe(1)
      expect(pageConfig.views[1].displayOrder).toBe(2)
    })

    it('应该支持添加 menuId', () => {
      const formData: ConfigFormData = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: '按分类查看',
            pattern: 'A',
            displayOrder: 1
          }
        ],
        fields: ['名称']
      }

      const pageConfig = generator.generatePageConfig(formData, 123)

      expect(pageConfig.menuId).toBe(123)
    })

    it('应该使用第一个 Tab 的 pattern 作为页面 pattern', () => {
      const formData: ConfigFormData = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: '按分类查看',
            pattern: 'B',
            displayOrder: 1
          },
          {
            id: '2',
            name: '按区域查看',
            pattern: 'C',
            displayOrder: 2
          }
        ],
        fields: ['名称']
      }

      const pageConfig = generator.generatePageConfig(formData)

      expect(pageConfig.pattern).toBe('B')
    })
  })

  describe('generateViewId', () => {
    it('应该生成 UUID', () => {
      const id = generator.generateViewId()

      expect(id).toBeTruthy()
      expect(typeof id).toBe('string')
    })

    it('应该生成唯一的 ID', () => {
      const id1 = generator.generateViewId()
      const id2 = generator.generateViewId()

      expect(id1).not.toBe(id2)
    })
  })

  describe('validatePageConfig', () => {
    it('应该验证有效的配置', () => {
      const pageConfig = {
        pageName: '设备管理',
        businessType: 'equipment',
        pattern: 'A',
        views: [
          {
            id: 'test-id',
            name: '按分类查看',
            pattern: 'A' as const,
            displayOrder: 1,
            isDefault: true,
            enabled: true,
            fields: ['名称']
          }
        ]
      }

      const isValid = generator.validatePageConfig(pageConfig)

      expect(isValid).toBe(true)
    })

    it('应该拒绝缺少页面名称的配置', () => {
      const pageConfig = {
        pageName: '',
        businessType: 'equipment',
        pattern: 'A',
        views: [
          {
            id: 'test-id',
            name: '按分类查看',
            pattern: 'A' as const,
            displayOrder: 1,
            isDefault: true,
            enabled: true,
            fields: ['名称']
          }
        ]
      }

      const isValid = generator.validatePageConfig(pageConfig)

      expect(isValid).toBe(false)
    })

    it('应该拒绝缺少业务类型的配置', () => {
      const pageConfig = {
        pageName: '设备管理',
        businessType: '',
        pattern: 'A',
        views: [
          {
            id: 'test-id',
            name: '按分类查看',
            pattern: 'A' as const,
            displayOrder: 1,
            isDefault: true,
            enabled: true,
            fields: ['名称']
          }
        ]
      }

      const isValid = generator.validatePageConfig(pageConfig)

      expect(isValid).toBe(false)
    })

    it('应该拒绝没有视图的配置', () => {
      const pageConfig = {
        pageName: '设备管理',
        businessType: 'equipment',
        pattern: 'A',
        views: []
      }

      const isValid = generator.validatePageConfig(pageConfig)

      expect(isValid).toBe(false)
    })

    it('应该拒绝没有默认视图的配置', () => {
      const pageConfig = {
        pageName: '设备管理',
        businessType: 'equipment',
        pattern: 'A',
        views: [
          {
            id: 'test-id',
            name: '按分类查看',
            pattern: 'A' as const,
            displayOrder: 1,
            isDefault: false,
            enabled: true,
            fields: ['名称']
          }
        ]
      }

      const isValid = generator.validatePageConfig(pageConfig)

      expect(isValid).toBe(false)
    })

    it('应该拒绝视图缺少必填字段的配置', () => {
      const pageConfig = {
        pageName: '设备管理',
        businessType: 'equipment',
        pattern: 'A',
        views: [
          {
            id: '',
            name: '按分类查看',
            pattern: 'A' as const,
            displayOrder: 1,
            isDefault: true,
            enabled: true,
            fields: ['名称']
          }
        ]
      }

      const isValid = generator.validatePageConfig(pageConfig)

      expect(isValid).toBe(false)
    })
  })
})
