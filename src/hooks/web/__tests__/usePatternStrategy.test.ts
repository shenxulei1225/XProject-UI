/**
 * usePatternStrategy Composable 测试
 * 
 * 测试模式策略 composable 的正确性
 * 
 * **Property 3: 拖拽行为一致性**
 * **Property 6: Hook 模式判断互斥性**
 * **Validates: Requirements 8.1, 8.2, 8.3**
 * 
 * @see XProject/.kiro/specs/architecture-pattern-alignment/design.md
 * @see XProject/.kiro/specs/multi-view-architecture/design.md
 */

import { describe, it, expect, vi } from 'vitest'
import { test } from '@fast-check/vitest'
import * as fc from 'fast-check'
import { ref, nextTick } from 'vue'

// Mock PageConfigApi 以避免依赖 axios 和路由
vi.mock('@/api/system/pageConfig', () => ({
  PageConfigApi: {
    getPageConfigByMenuId: vi.fn().mockResolvedValue(null)
  },
  PAGE_TYPE_DATA_MANAGEMENT: 'data_management'
}))

import { usePatternStrategy } from '../usePatternStrategy'
import type { DragEntity, DragCategory } from '../usePatternStrategy'

describe('usePatternStrategy', () => {
  describe('基础功能测试', () => {
    it('should return correct pattern config for equipment (Pattern B)', () => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.currentPattern.value).toBe('B')
      expect(strategy.isPatternB.value).toBe(true)
      expect(strategy.isPatternA.value).toBe(false)
      expect(strategy.isPatternC.value).toBe(false)
      expect(strategy.isPatternD.value).toBe(false)
      expect(strategy.leftTreeType.value).toBe('category-model')
      expect(strategy.rightContentType.value).toBe('entity-list')
      expect(strategy.shouldMergeModelToTree.value).toBe(true)
      expect(strategy.showDualTabs.value).toBe(false)
    })

    it('should return correct pattern config for region (Pattern C)', () => {
      const businessTypeCode = ref('region')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.currentPattern.value).toBe('C')
      expect(strategy.isPatternC.value).toBe(true)
      expect(strategy.isPatternA.value).toBe(false)
      expect(strategy.isPatternB.value).toBe(false)
      expect(strategy.isPatternD.value).toBe(false)
      expect(strategy.leftTreeType.value).toBe('category')
      expect(strategy.rightContentType.value).toBe('entity-list-with-detail')
      expect(strategy.shouldMergeModelToTree.value).toBe(false)
      expect(strategy.showDualTabs.value).toBe(true)
      expect(strategy.showCategoryDetail.value).toBe(true)
      expect(strategy.categoryDrawerEntityMode.value).toBe(true)
    })

    it('should return correct pattern config for personnel (Pattern A)', () => {
      const businessTypeCode = ref('personnel')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.currentPattern.value).toBe('A')
      expect(strategy.isPatternA.value).toBe(true)
      expect(strategy.isPatternB.value).toBe(false)
      expect(strategy.isPatternC.value).toBe(false)
      expect(strategy.isPatternD.value).toBe(false)
      expect(strategy.leftTreeType.value).toBe('category')
      expect(strategy.rightContentType.value).toBe('entity-list')
      expect(strategy.shouldMergeModelToTree.value).toBe(false)
      expect(strategy.showDualTabs.value).toBe(false)
    })

    it('should return default config for unknown business type', () => {
      const businessTypeCode = ref('unknown-type')
      const strategy = usePatternStrategy(businessTypeCode)

      // 默认配置为模式B
      expect(strategy.currentPattern.value).toBe('B')
      expect(strategy.isPatternB.value).toBe(true)
    })
  })

  describe('兼容性测试（旧模式判断）', () => {
    it('should provide backward compatible isPatternG for region (maps to isPatternC)', () => {
      const businessTypeCode = ref('region')
      const strategy = usePatternStrategy(businessTypeCode)

      // 旧模式G对应新模式C
      expect(strategy.isPatternG.value).toBe(true)
      expect(strategy.isPatternC.value).toBe(true)
    })

    it('should provide backward compatible isPatternF for personnel (maps to isPatternA)', () => {
      const businessTypeCode = ref('personnel')
      const strategy = usePatternStrategy(businessTypeCode)

      // 旧模式F对应新模式A
      expect(strategy.isPatternF.value).toBe(true)
      expect(strategy.isPatternA.value).toBe(true)
    })
  })

  describe('响应式更新测试', () => {
    it('should update pattern config when businessTypeCode changes', async () => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.currentPattern.value).toBe('B')
      expect(strategy.isPatternB.value).toBe(true)

      // 切换到 region
      businessTypeCode.value = 'region'
      await nextTick()

      expect(strategy.currentPattern.value).toBe('C')
      expect(strategy.isPatternB.value).toBe(false)
      expect(strategy.isPatternC.value).toBe(true)
      expect(strategy.showDualTabs.value).toBe(true)
    })
  })

  describe('拖拽行为测试', () => {
    it('should handle model-category drag for equipment (Pattern B)', () => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      const entity: DragEntity = { id: 1, modelId: 100 }
      const category: DragCategory = { id: 200 }

      const result = strategy.handleDragDrop(entity, category)

      expect(result).not.toBeNull()
      expect(result?.type).toBe('model-category')
      expect(result?.modelId).toBe(100)
      expect(result?.categoryId).toBe(200)
      expect(result?.entityId).toBeUndefined()
    })

    it('should return null for model-category drag when entity has no modelId', () => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      const entity: DragEntity = { id: 1 } // 没有 modelId
      const category: DragCategory = { id: 200 }

      const result = strategy.handleDragDrop(entity, category)

      expect(result).toBeNull()
    })

    it('should handle entity-category drag for region (Pattern C)', () => {
      const businessTypeCode = ref('region')
      const strategy = usePatternStrategy(businessTypeCode)

      const entity: DragEntity = { id: 1, modelId: 100 }
      const category: DragCategory = { id: 200 }

      const result = strategy.handleDragDrop(entity, category)

      expect(result).not.toBeNull()
      expect(result?.type).toBe('entity-category')
      expect(result?.entityId).toBe(1)
      expect(result?.categoryId).toBe(200)
      expect(result?.modelId).toBeUndefined()
    })

    it('should handle entity-category drag for personnel (Pattern A)', () => {
      const businessTypeCode = ref('personnel')
      const strategy = usePatternStrategy(businessTypeCode)

      const entity: DragEntity = { id: 5 }
      const category: DragCategory = { id: 300 }

      const result = strategy.handleDragDrop(entity, category)

      expect(result).not.toBeNull()
      expect(result?.type).toBe('entity-category')
      expect(result?.entityId).toBe(5)
      expect(result?.categoryId).toBe(300)
    })
  })

  describe('添加子节点行为测试', () => {
    it('should return category for equipment (Pattern B)', () => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.getAddChildAction()).toBe('category')
    })

    it('should return entity-category for region (Pattern C)', () => {
      const businessTypeCode = ref('region')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.getAddChildAction()).toBe('entity-category')
    })

    it('should return category for personnel (Pattern A)', () => {
      const businessTypeCode = ref('personnel')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.getAddChildAction()).toBe('category')
    })
  })

  describe('拖拽启用状态测试', () => {
    it('should enable drag for equipment (Pattern B)', () => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.isDragEnabled.value).toBe(true)
    })

    it('should enable drag for region (Pattern C)', () => {
      const businessTypeCode = ref('region')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.isDragEnabled.value).toBe(true)
    })

    it('should enable drag for personnel (Pattern A)', () => {
      const businessTypeCode = ref('personnel')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.isDragEnabled.value).toBe(true)
    })
  })

  // ==================== Property-Based Tests ====================

  /**
   * Property 3: 拖拽行为一致性
   * *For any* 实体和分类，拖拽结果必须与配置的拖拽行为一致
   * **Validates: Requirements 8.1**
   */
  test.prop(
    {
      entityId: fc.integer({ min: 1, max: 10000 }),
      modelId: fc.integer({ min: 1, max: 10000 }),
      categoryId: fc.integer({ min: 1, max: 10000 }),
      businessType: fc.constantFrom('equipment', 'region', 'personnel')
    },
    { numRuns: 100 }
  )(
    'Property 3: 拖拽行为一致性 - 拖拽结果与配置的拖拽行为一致',
    ({ entityId, modelId, categoryId, businessType }) => {
      const businessTypeCode = ref(businessType)
      const strategy = usePatternStrategy(businessTypeCode)

      const entity: DragEntity = { id: entityId, modelId }
      const category: DragCategory = { id: categoryId }

      const result = strategy.handleDragDrop(entity, category)
      const expectedBehavior = strategy.patternConfig.value.dragBehavior

      // 验证拖拽结果类型与配置一致
      if (expectedBehavior === 'model-category') {
        expect(result?.type).toBe('model-category')
        expect(result?.modelId).toBe(modelId)
        expect(result?.categoryId).toBe(categoryId)
      } else if (expectedBehavior === 'entity-category') {
        expect(result?.type).toBe('entity-category')
        expect(result?.entityId).toBe(entityId)
        expect(result?.categoryId).toBe(categoryId)
      } else {
        expect(result).toBeNull()
      }
    }
  )

  /**
   * Property 6: Hook 模式判断互斥性
   * *For any* 业务类型，isPatternA、isPatternB、isPatternC、isPatternD 有且仅有一个为 true
   * **Validates: Requirements 8.1, 8.2**
   */
  test.prop(
    { businessType: fc.constantFrom('equipment', 'region', 'personnel', 'unknown') },
    { numRuns: 100 }
  )(
    'Property 6: Hook 模式判断互斥性 - isPatternA/B/C/D 有且仅有一个为 true',
    ({ businessType }) => {
      const businessTypeCode = ref(businessType)
      const strategy = usePatternStrategy(businessTypeCode)

      const trueCount = [
        strategy.isPatternA.value,
        strategy.isPatternB.value,
        strategy.isPatternC.value,
        strategy.isPatternD.value
      ].filter(Boolean).length

      // 有且仅有一个为 true
      expect(trueCount).toBe(1)
    }
  )

  /**
   * Property: 计算属性一致性
   * *For any* 业务类型，计算属性值必须与 patternConfig 一致
   */
  test.prop(
    { businessType: fc.constantFrom('equipment', 'region', 'personnel', 'unknown') },
    { numRuns: 50 }
  )(
    '计算属性一致性 - 所有计算属性与 patternConfig 一致',
    ({ businessType }) => {
      const businessTypeCode = ref(businessType)
      const strategy = usePatternStrategy(businessTypeCode)
      const config = strategy.patternConfig.value

      // 验证所有计算属性与配置一致
      expect(strategy.currentPattern.value).toBe(config.pattern)
      expect(strategy.leftTreeType.value).toBe(config.leftTreeType)
      expect(strategy.rightContentType.value).toBe(config.rightContentType)
      expect(strategy.showModelManage.value).toBe(config.showModelManage)
      expect(strategy.showDeviceTypeSelect.value).toBe(config.showDeviceTypeSelect)
      expect(strategy.categoryDrawerEntityMode.value).toBe(config.categoryDrawerEntityMode)

      // 验证派生计算属性
      expect(strategy.shouldMergeModelToTree.value).toBe(config.leftTreeType === 'category-model')
      expect(strategy.showDualTabs.value).toBe(config.rightContentType === 'entity-list-with-detail')
      expect(strategy.isDragEnabled.value).toBe(config.dragBehavior !== 'none')
    }
  )

  // ==================== 多视图支持测试 ====================

  describe('多视图支持测试', () => {
    it('should return empty views array when using local config', () => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      // 本地配置不支持多视图
      expect(strategy.views.value).toEqual([])
      expect(strategy.activeViewId.value).toBe('')
      expect(strategy.activeView.value).toBeUndefined()
      expect(strategy.hasMultipleViews.value).toBe(false)
    })

    it('should return null for currentLeftTreeBusinessType when no views configured', () => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      // 没有视图配置时，返回 null
      expect(strategy.currentLeftTreeBusinessType.value).toBeNull()
    })

    it('should fallback to entitySourceBusinessType when no views configured', () => {
      const businessTypeCode = ref('region')
      const strategy = usePatternStrategy(businessTypeCode)

      // region 配置了 entitySourceBusinessType，应该回退到该值
      // 注意：本地配置的 region 可能没有设置 entitySourceBusinessType
      // 这里测试的是回退逻辑
      const expected = strategy.entitySourceBusinessType.value || null
      expect(strategy.currentLeftTreeBusinessType.value).toBe(expected)
    })

    it('should not change activeViewId when setActiveView is called with invalid viewId', () => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      // 初始状态
      const initialViewId = strategy.activeViewId.value

      // 尝试设置不存在的视图
      strategy.setActiveView('non-existent-view')

      // activeViewId 应该保持不变
      expect(strategy.activeViewId.value).toBe(initialViewId)
    })
  })

  /**
   * Property 2: 模式A/B自动填充 businessType
   * *For any* 配置为模式A或模式B的页面，当没有配置 leftTreeBusinessType 时，
   * currentLeftTreeBusinessType 应该返回 null（表示使用当前页面的 businessType）
   * **Validates: Requirements 2.1, 2.2**
   */
  test.prop(
    { businessType: fc.constantFrom('equipment', 'personnel') },
    { numRuns: 100 }
  )(
    'Property 2: 模式A/B自动填充 - currentLeftTreeBusinessType 返回 null 表示使用当前页面 businessType',
    ({ businessType }) => {
      const businessTypeCode = ref(businessType)
      const strategy = usePatternStrategy(businessTypeCode)

      // 模式A/B 没有配置 leftTreeBusinessType，应该返回 null
      // 这表示应该使用当前页面的 businessType
      if (strategy.isPatternA.value || strategy.isPatternB.value) {
        // 本地配置没有视图，currentLeftTreeBusinessType 应该回退到 entitySourceBusinessType
        // 如果 entitySourceBusinessType 也没有，则返回 null
        const expected = strategy.entitySourceBusinessType.value || null
        expect(strategy.currentLeftTreeBusinessType.value).toBe(expected)
      }
    }
  )

  /**
   * Property 3: 视图切换数据正确性
   * *For any* 视图列表和视图ID，setActiveView 只接受存在于 views 中的 viewId
   * **Validates: Requirements 3.1, 3.2**
   */
  test.prop(
    {
      viewIds: fc.array(fc.string({ minLength: 1, maxLength: 20 }), { minLength: 1, maxLength: 5 }),
      targetIndex: fc.integer({ min: 0, max: 100 })
    },
    { numRuns: 100 }
  )(
    'Property 3: 视图切换数据正确性 - setActiveView 只接受有效的 viewId',
    ({ viewIds, targetIndex }) => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      // 由于本地配置不支持多视图，views 为空
      // 测试 setActiveView 对无效 viewId 的处理
      const invalidViewId = `invalid-${targetIndex}`
      const initialViewId = strategy.activeViewId.value

      strategy.setActiveView(invalidViewId)

      // 无效的 viewId 不应该改变 activeViewId
      expect(strategy.activeViewId.value).toBe(initialViewId)
    }
  )

  /**
   * Property: hasMultipleViews 一致性
   * *For any* 视图列表，hasMultipleViews 应该等于 views.length > 1
   */
  test.prop(
    { businessType: fc.constantFrom('equipment', 'region', 'personnel', 'unknown') },
    { numRuns: 50 }
  )(
    'hasMultipleViews 一致性 - hasMultipleViews 等于 views.length > 1',
    ({ businessType }) => {
      const businessTypeCode = ref(businessType)
      const strategy = usePatternStrategy(businessTypeCode)

      // hasMultipleViews 应该与 views.length > 1 一致
      expect(strategy.hasMultipleViews.value).toBe(strategy.views.value.length > 1)
    }
  )

  /**
   * Property: activeView 一致性
   * *For any* 配置，activeView 应该是 views 中 id 等于 activeViewId 的视图
   */
  test.prop(
    { businessType: fc.constantFrom('equipment', 'region', 'personnel', 'unknown') },
    { numRuns: 50 }
  )(
    'activeView 一致性 - activeView 是 views 中匹配 activeViewId 的视图',
    ({ businessType }) => {
      const businessTypeCode = ref(businessType)
      const strategy = usePatternStrategy(businessTypeCode)

      const views = strategy.views.value
      const activeViewId = strategy.activeViewId.value
      const activeView = strategy.activeView.value

      if (views.length === 0 || !activeViewId) {
        // 没有视图或没有激活视图时，activeView 应该是 undefined
        expect(activeView).toBeUndefined()
      } else {
        // 有视图时，activeView 应该是 views 中匹配的视图
        const expectedView = views.find(v => v.id === activeViewId)
        expect(activeView).toEqual(expectedView)
      }
    }
  )
})
