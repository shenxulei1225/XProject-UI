/**
 * useEntityList Hook 属性测试
 * 
 * 测试模式C下的 API 调用正确性
 * 
 * **Property 4: 模式C API调用正确性**
 * **Validates: Requirements 5.1, 5.2**
 * 
 * @see XProject/.kiro/specs/multi-view-architecture/design.md
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { test } from '@fast-check/vitest'
import * as fc from 'fast-check'
import { ref, computed } from 'vue'

// Mock BusinessEntityApi
const mockGetBusinessEntityTree = vi.fn()
const mockGetEntitiesByCategoryCrossBusiness = vi.fn()

vi.mock('@/api/businessEntities', () => ({
  getBusinessEntityTree: (...args: any[]) => mockGetBusinessEntityTree(...args),
  getEntitiesByCategoryCrossBusiness: (...args: any[]) => mockGetEntitiesByCategoryCrossBusiness(...args),
  getBusinessEntityList: vi.fn().mockResolvedValue([]),
  deleteBusinessEntity: vi.fn().mockResolvedValue(undefined)
}))

// Mock BusinessModelApi
vi.mock('@/api/businessModels', () => ({
  getBusinessModelList: vi.fn().mockResolvedValue([]),
  getBusinessModelsBatch: vi.fn().mockResolvedValue([]),
  getModelFieldsBatch: vi.fn().mockResolvedValue({})
}))

// Mock Element Plus
vi.mock('element-plus', () => ({
  ElMessage: {
    success: vi.fn(),
    error: vi.fn()
  },
  ElMessageBox: {
    confirm: vi.fn().mockResolvedValue(undefined)
  }
}))

// 导入被测试的 Hook
import { useEntityList } from '../useEntityList'
import type { UsePatternStrategyReturn } from '@/hooks/web/usePatternStrategy'

/**
 * 创建模拟的 PatternStrategy
 */
function createMockPatternStrategy(options: {
  isPatternC: boolean
  currentLeftTreeBusinessType: string | null
  entitySourceBusinessType?: string
}): UsePatternStrategyReturn {
  return {
    patternConfig: computed(() => ({
      pattern: options.isPatternC ? 'C' : 'B',
      leftTreeType: 'category',
      rightContentType: options.isPatternC ? 'entity-list-with-detail' : 'entity-list',
      dragBehavior: 'entity-category',
      addChildBehavior: 'category',
      showModelManage: true,
      showDeviceTypeSelect: false,
      categoryDrawerEntityMode: options.isPatternC
    })),
    currentPattern: computed(() => options.isPatternC ? 'C' : 'B'),
    isLoading: computed(() => false),
    isPatternA: computed(() => false),
    isPatternB: computed(() => !options.isPatternC),
    isPatternC: computed(() => options.isPatternC),
    isPatternD: computed(() => false),
    isPatternG: computed(() => options.isPatternC),
    isPatternF: computed(() => false),
    leftTreeType: computed(() => 'category'),
    rightContentType: computed(() => options.isPatternC ? 'entity-list-with-detail' : 'entity-list'),
    showModelManage: computed(() => true),
    showDeviceTypeSelect: computed(() => false),
    categoryDrawerEntityMode: computed(() => options.isPatternC),
    shouldMergeModelToTree: computed(() => false),
    showCategoryDetail: computed(() => options.isPatternC),
    showDualTabs: computed(() => options.isPatternC),
    handleDragDrop: vi.fn(),
    getAddChildAction: vi.fn().mockReturnValue('category'),
    isDragEnabled: computed(() => true),
    entitySourceBusinessType: computed(() => options.entitySourceBusinessType),
    refreshConfig: vi.fn().mockResolvedValue(undefined),
    // 多视图支持
    views: computed(() => []),
    activeViewId: ref(''),
    activeView: computed(() => undefined),
    setActiveView: vi.fn(),
    currentLeftTreeBusinessType: computed(() => options.currentLeftTreeBusinessType),
    hasMultipleViews: computed(() => false)
  } as UsePatternStrategyReturn
}

/**
 * 创建 useEntityList 的测试选项
 */
function createTestOptions(patternStrategy: UsePatternStrategyReturn, businessType: string) {
  return {
    rightContentBusinessType: ref(businessType),
    viewBusinessTypeCode: ref(businessType),
    patternStrategy,
    showCategoryTree: computed(() => true),
    businessEntityDrawerRef: ref(null),
    businessEntityDetailDrawerRef: ref(null),
    deviceTypeSelectDialogRef: ref(null),
    getCategoryPath: vi.fn().mockReturnValue(''),
    selectedCategoryId: ref<string | number | null>(null),
    onCategoryRefresh: vi.fn().mockResolvedValue(undefined)
  }
}

describe('useEntityList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetBusinessEntityTree.mockResolvedValue([])
    mockGetEntitiesByCategoryCrossBusiness.mockResolvedValue([])
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  describe('单元测试', () => {
    /**
     * 测试模式A/B下调用 getBusinessEntityTree
     */
    it('模式B：应该调用 getBusinessEntityTree', async () => {
      const patternStrategy = createMockPatternStrategy({
        isPatternC: false,
        currentLeftTreeBusinessType: null
      })
      const options = createTestOptions(patternStrategy, 'equipment')
      const { loadEntityList } = useEntityList(options)

      await loadEntityList()

      expect(mockGetBusinessEntityTree).toHaveBeenCalledWith({
        businessTypeCode: 'equipment'
      })
      expect(mockGetEntitiesByCategoryCrossBusiness).not.toHaveBeenCalled()
    })

    /**
     * 测试模式C下选中分类时调用 getEntitiesByCategoryCrossBusiness
     */
    it('模式C + 选中分类：应该调用 getEntitiesByCategoryCrossBusiness', async () => {
      const patternStrategy = createMockPatternStrategy({
        isPatternC: true,
        currentLeftTreeBusinessType: 'region'
      })
      const options = createTestOptions(patternStrategy, 'equipment')
      const { loadEntityList } = useEntityList(options)

      await loadEntityList(null, 123)

      expect(mockGetEntitiesByCategoryCrossBusiness).toHaveBeenCalledWith(123, 'equipment')
      expect(mockGetBusinessEntityTree).not.toHaveBeenCalled()
    })

    /**
     * 测试模式C下"查看全部"功能（categoryId 为空）
     */
    it('模式C + 查看全部：应该调用 getBusinessEntityTree', async () => {
      const patternStrategy = createMockPatternStrategy({
        isPatternC: true,
        currentLeftTreeBusinessType: 'region'
      })
      const options = createTestOptions(patternStrategy, 'equipment')
      const { loadEntityList } = useEntityList(options)

      await loadEntityList(null, null)

      expect(mockGetBusinessEntityTree).toHaveBeenCalledWith({
        businessTypeCode: 'equipment'
      })
      expect(mockGetEntitiesByCategoryCrossBusiness).not.toHaveBeenCalled()
    })

    /**
     * 测试模式A/B下带 categoryId 参数
     */
    it('模式B + categoryId：应该在参数中包含 categoryId', async () => {
      const patternStrategy = createMockPatternStrategy({
        isPatternC: false,
        currentLeftTreeBusinessType: null
      })
      const options = createTestOptions(patternStrategy, 'equipment')
      const { loadEntityList } = useEntityList(options)

      await loadEntityList(null, 456)

      expect(mockGetBusinessEntityTree).toHaveBeenCalledWith({
        businessTypeCode: 'equipment',
        categoryId: 456
      })
    })

    /**
     * 测试模式A/B下带 modelId 参数
     */
    it('模式B + modelId：应该在参数中包含 modelId', async () => {
      const patternStrategy = createMockPatternStrategy({
        isPatternC: false,
        currentLeftTreeBusinessType: null
      })
      const options = createTestOptions(patternStrategy, 'equipment')
      const { loadEntityList } = useEntityList(options)

      await loadEntityList(789, null)

      expect(mockGetBusinessEntityTree).toHaveBeenCalledWith({
        businessTypeCode: 'equipment',
        modelId: 789
      })
    })
  })

  // ==================== Property-Based Tests ====================

  /**
   * Property 4: 模式C API调用正确性
   * *For any* 配置为模式C的页面，当选择左侧分类时，系统应该调用 
   * getEntitiesByCategoryCrossBusiness API，参数为：
   * - categoryId: 选中的分类ID
   * - entitySourceBusinessType: 当前页面的 businessType
   * 
   * **Validates: Requirements 5.1**
   */
  test.prop(
    {
      categoryId: fc.integer({ min: 1, max: 1000000 }),
      businessType: fc.string({ minLength: 1, maxLength: 32 }).filter(s => /^[a-z][a-z0-9_-]*$/i.test(s)),
      leftTreeBusinessType: fc.string({ minLength: 1, maxLength: 32 }).filter(s => /^[a-z][a-z0-9_-]*$/i.test(s))
    },
    { numRuns: 100 }
  )(
    'Property 4: 模式C + 选中分类时调用正确的 API',
    async ({ categoryId, businessType, leftTreeBusinessType }) => {
      // 重置 mock
      mockGetBusinessEntityTree.mockClear()
      mockGetEntitiesByCategoryCrossBusiness.mockClear()
      mockGetEntitiesByCategoryCrossBusiness.mockResolvedValue([])

      const patternStrategy = createMockPatternStrategy({
        isPatternC: true,
        currentLeftTreeBusinessType: leftTreeBusinessType
      })
      const options = createTestOptions(patternStrategy, businessType)
      const { loadEntityList } = useEntityList(options)

      await loadEntityList(null, categoryId)

      // 验证调用了正确的 API
      expect(mockGetEntitiesByCategoryCrossBusiness).toHaveBeenCalledTimes(1)
      expect(mockGetEntitiesByCategoryCrossBusiness).toHaveBeenCalledWith(
        categoryId,
        businessType  // 右侧列表使用当前页面的 businessType
      )
      // 不应该调用 getBusinessEntityTree
      expect(mockGetBusinessEntityTree).not.toHaveBeenCalled()
    }
  )

  /**
   * Property: 模式C "查看全部"功能
   * *For any* 配置为模式C的页面，当 categoryId 为空时，
   * 系统应该调用 getBusinessEntityTree API 获取全部实体
   * 
   * **Validates: Requirements 5.2**
   */
  test.prop(
    {
      businessType: fc.string({ minLength: 1, maxLength: 32 }).filter(s => /^[a-z][a-z0-9_-]*$/i.test(s)),
      leftTreeBusinessType: fc.string({ minLength: 1, maxLength: 32 }).filter(s => /^[a-z][a-z0-9_-]*$/i.test(s))
    },
    { numRuns: 100 }
  )(
    'Property: 模式C + 查看全部时调用 getBusinessEntityTree',
    async ({ businessType, leftTreeBusinessType }) => {
      // 重置 mock
      mockGetBusinessEntityTree.mockClear()
      mockGetEntitiesByCategoryCrossBusiness.mockClear()
      mockGetBusinessEntityTree.mockResolvedValue([])

      const patternStrategy = createMockPatternStrategy({
        isPatternC: true,
        currentLeftTreeBusinessType: leftTreeBusinessType
      })
      const options = createTestOptions(patternStrategy, businessType)
      const { loadEntityList } = useEntityList(options)

      // categoryId 为 null 表示"查看全部"
      await loadEntityList(null, null)

      // 验证调用了 getBusinessEntityTree
      expect(mockGetBusinessEntityTree).toHaveBeenCalledTimes(1)
      expect(mockGetBusinessEntityTree).toHaveBeenCalledWith({
        businessTypeCode: businessType
      })
      // 不应该调用跨业务 API
      expect(mockGetEntitiesByCategoryCrossBusiness).not.toHaveBeenCalled()
    }
  )

  /**
   * Property: 模式A/B 自动使用当前页面 businessType
   * *For any* 配置为模式A或模式B的页面，加载实体列表时，
   * 系统应该自动使用当前页面的 businessType
   * 
   * **Validates: Requirements 2.1, 2.2**
   */
  test.prop(
    {
      businessType: fc.string({ minLength: 1, maxLength: 32 }).filter(s => /^[a-z][a-z0-9_-]*$/i.test(s)),
      categoryId: fc.option(fc.integer({ min: 1, max: 1000000 }), { nil: null }),
      modelId: fc.option(fc.integer({ min: 1, max: 1000000 }), { nil: null })
    },
    { numRuns: 100 }
  )(
    'Property 2: 模式A/B 自动使用当前页面 businessType',
    async ({ businessType, categoryId, modelId }) => {
      // 重置 mock
      mockGetBusinessEntityTree.mockClear()
      mockGetEntitiesByCategoryCrossBusiness.mockClear()
      mockGetBusinessEntityTree.mockResolvedValue([])

      const patternStrategy = createMockPatternStrategy({
        isPatternC: false,
        currentLeftTreeBusinessType: null
      })
      const options = createTestOptions(patternStrategy, businessType)
      const { loadEntityList } = useEntityList(options)

      await loadEntityList(modelId, categoryId)

      // 验证调用了 getBusinessEntityTree
      expect(mockGetBusinessEntityTree).toHaveBeenCalledTimes(1)
      
      // 验证参数中包含正确的 businessTypeCode
      const callArgs = mockGetBusinessEntityTree.mock.calls[0][0]
      expect(callArgs.businessTypeCode).toBe(businessType)
      
      // 验证可选参数
      if (categoryId !== null) {
        expect(callArgs.categoryId).toBe(categoryId)
      }
      if (modelId !== null) {
        expect(callArgs.modelId).toBe(modelId)
      }
      
      // 不应该调用跨业务 API
      expect(mockGetEntitiesByCategoryCrossBusiness).not.toHaveBeenCalled()
    }
  )
})
