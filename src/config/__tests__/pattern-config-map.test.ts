/**
 * 模式配置映射测试
 * 
 * 测试 getPatternConfig 函数的正确性
 * 
 * **Property 1: 模式配置完整性**
 * **Property 2: 默认模式回退**
 * **Validates: Requirements 2.1, 2.2**
 * 
 * @see XProject/.kiro/specs/architecture-pattern-alignment/design.md
 * @see XProject/.kiro/specs/multi-view-architecture/design.md
 */

import { describe, it, expect, vi, beforeAll } from 'vitest'
import { test } from '@fast-check/vitest'
import * as fc from 'fast-check'

// Mock PageConfigApi 以避免依赖 axios 和路由
vi.mock('@/api/system/pageConfig', () => ({
  PageConfigApi: {
    getPageConfigByMenuId: vi.fn().mockResolvedValue(null)
  },
  PAGE_TYPE_DATA_MANAGEMENT: 'data_management'
}))

import {
  getPatternConfig,
  hasPatternConfig,
  getConfiguredBusinessTypes,
  getPatternDefaults,
  normalizeConfig,
  PATTERN_CONFIG_MAP,
  DEFAULT_PATTERN_CONFIG
} from '../pattern-config-map'
import type { PatternConfig, ArchitecturePattern } from '@/types/pattern-config'

/**
 * 验证配置是否包含所有必需属性（新版 4 种模式）
 */
const isValidPatternConfig = (config: PatternConfig): boolean => {
  return (
    typeof config.pattern === 'string' &&
    ['A', 'B', 'C', 'D'].includes(config.pattern) &&
    typeof config.leftTreeType === 'string' &&
    ['category', 'category-model'].includes(config.leftTreeType) &&
    typeof config.rightContentType === 'string' &&
    ['entity-list', 'entity-list-with-detail', 'relation-list'].includes(config.rightContentType) &&
    typeof config.dragBehavior === 'string' &&
    ['model-category', 'entity-category', 'none'].includes(config.dragBehavior) &&
    typeof config.addChildBehavior === 'string' &&
    ['category', 'entity-category', 'select-model'].includes(config.addChildBehavior) &&
    typeof config.showModelManage === 'boolean' &&
    typeof config.showDeviceTypeSelect === 'boolean' &&
    typeof config.categoryDrawerEntityMode === 'boolean'
  )
}

describe('PatternConfigMap', () => {
  describe('getPatternConfig', () => {
    // 单元测试：已配置的业务类型
    it('should return correct config for equipment (Pattern B)', () => {
      const config = getPatternConfig('equipment')
      expect(config.pattern).toBe('B')
      expect(config.leftTreeType).toBe('category-model')
      expect(config.rightContentType).toBe('entity-list')
      expect(config.dragBehavior).toBe('model-category')
      expect(config.addChildBehavior).toBe('category')
      expect(config.categoryDrawerEntityMode).toBe(false)
    })

    it('should return correct config for region (Pattern C)', () => {
      const config = getPatternConfig('region')
      expect(config.pattern).toBe('C')
      expect(config.leftTreeType).toBe('category')
      expect(config.rightContentType).toBe('entity-list-with-detail')
      expect(config.dragBehavior).toBe('entity-category')
      expect(config.addChildBehavior).toBe('entity-category')
      expect(config.categoryDrawerEntityMode).toBe(true)
    })

    it('should return correct config for personnel (Pattern A)', () => {
      const config = getPatternConfig('personnel')
      expect(config.pattern).toBe('A')
      expect(config.leftTreeType).toBe('category')
      expect(config.rightContentType).toBe('entity-list')
      expect(config.dragBehavior).toBe('entity-category')
      expect(config.addChildBehavior).toBe('category')
      expect(config.categoryDrawerEntityMode).toBe(false)
    })

    // 单元测试：未配置的业务类型返回默认配置
    it('should return default config for unknown business type', () => {
      const config = getPatternConfig('unknown-type')
      expect(config).toEqual(DEFAULT_PATTERN_CONFIG)
      expect(config.pattern).toBe('B')
    })

    it('should return default config for empty string', () => {
      const config = getPatternConfig('')
      expect(config).toEqual(DEFAULT_PATTERN_CONFIG)
    })
  })

  describe('getPatternDefaults', () => {
    it('should return correct defaults for Pattern A', () => {
      const config = getPatternDefaults('A')
      expect(config.pattern).toBe('A')
      expect(config.leftTreeType).toBe('category')
      expect(config.rightContentType).toBe('entity-list')
      expect(config.dragBehavior).toBe('entity-category')
    })

    it('should return correct defaults for Pattern B', () => {
      const config = getPatternDefaults('B')
      expect(config.pattern).toBe('B')
      expect(config.leftTreeType).toBe('category-model')
      expect(config.rightContentType).toBe('entity-list')
      expect(config.dragBehavior).toBe('model-category')
    })

    it('should return correct defaults for Pattern C', () => {
      const config = getPatternDefaults('C')
      expect(config.pattern).toBe('C')
      expect(config.leftTreeType).toBe('category')
      expect(config.rightContentType).toBe('entity-list-with-detail')
      expect(config.dragBehavior).toBe('entity-category')
      expect(config.categoryDrawerEntityMode).toBe(true)
    })

    it('should return correct defaults for Pattern D', () => {
      const config = getPatternDefaults('D')
      expect(config.pattern).toBe('D')
      expect(config.leftTreeType).toBe('category')
      expect(config.rightContentType).toBe('relation-list')
      expect(config.dragBehavior).toBe('none')
    })
  })

  describe('hasPatternConfig', () => {
    it('should return true for configured business types', () => {
      expect(hasPatternConfig('equipment')).toBe(true)
      expect(hasPatternConfig('region')).toBe(true)
      expect(hasPatternConfig('personnel')).toBe(true)
    })

    it('should return false for unconfigured business types', () => {
      expect(hasPatternConfig('unknown')).toBe(false)
      expect(hasPatternConfig('')).toBe(false)
    })
  })

  describe('getConfiguredBusinessTypes', () => {
    it('should return all configured business type codes', () => {
      const types = getConfiguredBusinessTypes()
      expect(types).toContain('equipment')
      expect(types).toContain('region')
      expect(types).toContain('personnel')
      expect(types.length).toBe(Object.keys(PATTERN_CONFIG_MAP).length)
    })
  })

  // ==================== Property-Based Tests ====================

  /**
   * Property 1: 模式配置完整性
   * *For any* 业务类型代码，获取的模式配置必须包含所有必需属性
   * **Validates: Requirements 2.1, 2.2**
   */
  test.prop({ businessTypeCode: fc.string() }, { numRuns: 100 })(
    'Property 1: 模式配置完整性 - 任意业务类型返回的配置都包含所有必需属性',
    ({ businessTypeCode }) => {
      const config = getPatternConfig(businessTypeCode)
      expect(isValidPatternConfig(config)).toBe(true)
    }
  )

  /**
   * Property 2: 默认模式回退
   * *For any* 未配置的业务类型代码，系统必须返回默认模式配置（模式B）
   * **Validates: Requirements 8.4**
   */
  test.prop(
    { unknownType: fc.string().filter(s => !Object.keys(PATTERN_CONFIG_MAP).includes(s)) },
    { numRuns: 100 }
  )(
    'Property 2: 默认模式回退 - 未配置的业务类型返回默认配置（模式B）',
    ({ unknownType }) => {
      const config = getPatternConfig(unknownType)
      expect(config.pattern).toBe('B')
      expect(config).toEqual(DEFAULT_PATTERN_CONFIG)
    }
  )

  /**
   * Property: 已配置业务类型返回对应配置
   * *For any* 已配置的业务类型，返回的配置应与映射表中的配置一致
   */
  test.prop(
    { configuredType: fc.constantFrom(...Object.keys(PATTERN_CONFIG_MAP)) },
    { numRuns: 100 }
  )(
    '已配置业务类型返回映射表中的配置',
    ({ configuredType }) => {
      const config = getPatternConfig(configuredType)
      expect(config).toEqual(PATTERN_CONFIG_MAP[configuredType])
    }
  )

  /**
   * Property: 模式默认配置完整性
   * *For any* 有效模式标识 (A/B/C/D)，getPatternDefaults 返回的配置必须包含所有必需属性
   * **Validates: Requirements 2.1**
   */
  test.prop(
    { pattern: fc.constantFrom('A', 'B', 'C', 'D') as fc.Arbitrary<ArchitecturePattern> },
    { numRuns: 100 }
  )(
    'Property: 模式默认配置完整性 - 任意有效模式返回完整配置',
    ({ pattern }) => {
      const config = getPatternDefaults(pattern)
      expect(isValidPatternConfig(config)).toBe(true)
      expect(config.pattern).toBe(pattern)
    }
  )
})

// ==================== normalizeConfig 测试 ====================

describe('normalizeConfig', () => {
  describe('单元测试', () => {
    /**
     * 测试旧字段名 entitySourceBusinessType 转换为 leftTreeBusinessType
     * **Validates: Requirements FR-001**
     */
    it('should convert entitySourceBusinessType to leftTreeBusinessType', () => {
      const oldConfig = {
        pattern: 'C' as const,
        entitySourceBusinessType: 'region',
        leftTreeType: 'category' as const,
        rightContentType: 'entity-list-with-detail' as const,
        dragBehavior: 'entity-category' as const
      }

      const normalized = normalizeConfig(oldConfig)

      expect(normalized.leftTreeBusinessType).toBe('region')
      // 旧字段应该保留用于向后兼容
      expect(normalized.entitySourceBusinessType).toBe('region')
    })

    /**
     * 测试新字段名优先级高于旧字段名
     */
    it('should prefer leftTreeBusinessType over entitySourceBusinessType', () => {
      const config = {
        pattern: 'C' as const,
        leftTreeBusinessType: 'equipment',
        entitySourceBusinessType: 'region',
        leftTreeType: 'category' as const,
        rightContentType: 'entity-list-with-detail' as const,
        dragBehavior: 'entity-category' as const
      }

      const normalized = normalizeConfig(config)

      // 新字段名应该保持不变
      expect(normalized.leftTreeBusinessType).toBe('equipment')
    })

    /**
     * 测试自动创建默认视图
     */
    it('should create default view when views array is missing but leftTreeBusinessType exists', () => {
      const config = {
        pattern: 'C' as const,
        leftTreeBusinessType: 'region',
        leftTreeType: 'category' as const,
        rightContentType: 'entity-list-with-detail' as const,
        dragBehavior: 'entity-category' as const
      }

      const normalized = normalizeConfig(config)

      expect(normalized.views).toBeDefined()
      expect(normalized.views?.length).toBe(1)
      expect(normalized.views?.[0].id).toBe('default')
      expect(normalized.views?.[0].name).toBe('默认视图')
      expect(normalized.views?.[0].leftTreeBusinessType).toBe('region')
      expect(normalized.views?.[0].pattern).toBe('C')
      expect(normalized.defaultView).toBe('default')
    })

    /**
     * 测试已有 views 数组时不创建默认视图
     */
    it('should not create default view when views array already exists', () => {
      const config = {
        pattern: 'B' as const,
        leftTreeBusinessType: 'equipment',
        views: [
          { id: 'category', name: '分类视图', leftTreeBusinessType: null },
          { id: 'region', name: '区域视图', leftTreeBusinessType: 'region', pattern: 'C' as const }
        ],
        defaultView: 'category',
        leftTreeType: 'category-model' as const,
        rightContentType: 'entity-list' as const,
        dragBehavior: 'model-category' as const
      }

      const normalized = normalizeConfig(config)

      expect(normalized.views?.length).toBe(2)
      expect(normalized.defaultView).toBe('category')
    })

    /**
     * 测试空配置处理
     */
    it('should handle null/undefined config', () => {
      const normalized = normalizeConfig(null as any)
      expect(normalized).toEqual({})

      const normalizedUndefined = normalizeConfig(undefined as any)
      expect(normalizedUndefined).toEqual({})
    })

    /**
     * 测试没有 leftTreeBusinessType 的配置（模式A/B）
     */
    it('should not create views for config without leftTreeBusinessType', () => {
      const config = {
        pattern: 'B' as const,
        leftTreeType: 'category-model' as const,
        rightContentType: 'entity-list' as const,
        dragBehavior: 'model-category' as const
      }

      const normalized = normalizeConfig(config)

      expect(normalized.views).toBeUndefined()
      expect(normalized.defaultView).toBeUndefined()
    })
  })

  // ==================== Property-Based Tests ====================

  /**
   * Property: 配置字段命名一致性
   * *For any* 有效的旧格式配置（包含 entitySourceBusinessType），
   * 标准化后应该使用 leftTreeBusinessType 字段名
   * **Validates: Requirements FR-001 (Property 1)**
   */
  test.prop(
    {
      pattern: fc.constantFrom('A', 'B', 'C', 'D') as fc.Arbitrary<'A' | 'B' | 'C' | 'D'>,
      businessType: fc.string({ minLength: 1, maxLength: 32 }).filter(s => /^[a-z][a-z0-9_-]*$/i.test(s))
    },
    { numRuns: 100 }
  )(
    'Property 1: 配置字段命名一致性 - 旧字段名转换为新字段名',
    ({ pattern, businessType }) => {
      const oldConfig = {
        pattern,
        entitySourceBusinessType: businessType,
        leftTreeType: 'category' as const,
        rightContentType: 'entity-list' as const,
        dragBehavior: 'entity-category' as const
      }

      const normalized = normalizeConfig(oldConfig)

      // 新字段名应该包含旧字段的值
      expect(normalized.leftTreeBusinessType).toBe(businessType)
    }
  )

  /**
   * Property: 自动创建默认视图
   * *For any* 配置了 leftTreeBusinessType 但没有 views 数组的配置，
   * 标准化后应该自动创建包含一个默认视图的 views 数组
   * **Validates: Requirements FR-001**
   */
  test.prop(
    {
      pattern: fc.constantFrom('A', 'B', 'C', 'D') as fc.Arbitrary<'A' | 'B' | 'C' | 'D'>,
      businessType: fc.string({ minLength: 1, maxLength: 32 }).filter(s => /^[a-z][a-z0-9_-]*$/i.test(s))
    },
    { numRuns: 100 }
  )(
    'Property: 自动创建默认视图 - 有 leftTreeBusinessType 但无 views 时自动创建',
    ({ pattern, businessType }) => {
      const config = {
        pattern,
        leftTreeBusinessType: businessType,
        leftTreeType: 'category' as const,
        rightContentType: 'entity-list' as const,
        dragBehavior: 'entity-category' as const
      }

      const normalized = normalizeConfig(config)

      // 应该自动创建 views 数组
      expect(normalized.views).toBeDefined()
      expect(normalized.views?.length).toBe(1)
      expect(normalized.views?.[0].leftTreeBusinessType).toBe(businessType)
      expect(normalized.views?.[0].pattern).toBe(pattern)
      expect(normalized.defaultView).toBe('default')
    }
  )

  /**
   * Property: 配置不可变性
   * *For any* 配置，normalizeConfig 不应该修改原始配置对象
   */
  test.prop(
    {
      pattern: fc.constantFrom('A', 'B', 'C', 'D') as fc.Arbitrary<'A' | 'B' | 'C' | 'D'>,
      businessType: fc.string({ minLength: 1, maxLength: 32 }).filter(s => /^[a-z][a-z0-9_-]*$/i.test(s))
    },
    { numRuns: 100 }
  )(
    'Property: 配置不可变性 - normalizeConfig 不修改原始对象',
    ({ pattern, businessType }) => {
      const originalConfig = {
        pattern,
        entitySourceBusinessType: businessType,
        leftTreeType: 'category' as const,
        rightContentType: 'entity-list' as const,
        dragBehavior: 'entity-category' as const
      }

      // 深拷贝原始配置用于比较
      const originalCopy = JSON.parse(JSON.stringify(originalConfig))

      normalizeConfig(originalConfig)

      // 原始配置应该保持不变
      expect(originalConfig).toEqual(originalCopy)
    }
  )
})
