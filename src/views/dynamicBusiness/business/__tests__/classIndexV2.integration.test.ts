/**
 * classIndexV2 集成测试
 * 
 * 测试架构模式驱动的组件行为
 * 
 * **Property 3: 模式B树结构**
 * **Property 4: 模式C树结构**
 * **Validates: Requirements 2.2, 2.3, 2.5, 3.2, 3.3, 3.5**
 * 
 * @see XProject/.kiro/specs/architecture-pattern-alignment/design.md
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, nextTick } from 'vue'
import { usePatternStrategy } from '@/hooks/web/usePatternStrategy'
import { getPatternConfig, PATTERN_CONFIG_MAP } from '@/config/pattern-config-map'

/**
 * 模拟分类树数据
 */
const mockCategoryTree = [
  {
    id: 1,
    name: '分类A',
    code: 'category-a',
    children: [
      { id: 2, name: '子分类A1', code: 'category-a1', children: [] }
    ]
  },
  {
    id: 3,
    name: '分类B',
    code: 'category-b',
    children: []
  }
]

/**
 * 模拟模型数据
 */
const mockModels = [
  { id: 101, name: '模型1', code: 'model-1', categoryId: 1 },
  { id: 102, name: '模型2', code: 'model-2', categoryId: null }
]

/**
 * 模拟实体数据
 */
const mockEntities = [
  { id: 1001, name: '实体1', modelId: 101, categoryId: 1 },
  { id: 1002, name: '实体2', modelId: 102, categoryId: 3 }
]

describe('classIndexV2 集成测试', () => {
  describe('模式B（设备管理）行为测试', () => {
    /**
     * 测试模式B的树结构配置
     * **Property 3: 模式B树结构**
     * **Validates: Requirements 2.2**
     */
    it('模式B应该配置为 category-model 混合树', () => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      // 验证树类型配置
      expect(strategy.leftTreeType.value).toBe('category-model')
      expect(strategy.shouldMergeModelToTree.value).toBe(true)
    })

    /**
     * 测试模式B的拖拽行为
     * **Validates: Requirements 2.3**
     */
    it('模式B拖拽应该关联模型到分类', () => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      // 模拟拖拽实体到分类
      const entity = { id: 1001, modelId: 101 }
      const category = { id: 1 }

      const result = strategy.handleDragDrop(entity, category)

      expect(result).not.toBeNull()
      expect(result?.type).toBe('model-category')
      expect(result?.modelId).toBe(101)
      expect(result?.categoryId).toBe(1)
    })

    /**
     * 测试模式B的添加实体行为
     * **Validates: Requirements 2.5**
     */
    it('模式B应该显示设备类型选择对话框', () => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.showDeviceTypeSelect.value).toBe(true)
    })

    /**
     * 测试模式B不显示双Tab
     */
    it('模式B不应该显示双Tab', () => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.showDualTabs.value).toBe(false)
      expect(strategy.rightContentType.value).toBe('entity-list')
    })
  })

  describe('模式C（区域管理）行为测试', () => {
    /**
     * 测试模式C的树结构配置
     * **Property 4: 模式C树结构**
     * **Validates: Requirements 3.2**
     */
    it('模式C应该配置为纯 category 树', () => {
      const businessTypeCode = ref('region')
      const strategy = usePatternStrategy(businessTypeCode)

      // 验证树类型配置
      expect(strategy.leftTreeType.value).toBe('category')
      expect(strategy.shouldMergeModelToTree.value).toBe(false)
    })

    /**
     * 测试模式C的添加子分类行为
     * **Validates: Requirements 3.3**
     */
    it('模式C添加子分类应该打开实体模式抽屉', () => {
      const businessTypeCode = ref('region')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.getAddChildAction()).toBe('entity-category')
      expect(strategy.categoryDrawerEntityMode.value).toBe(true)
    })

    /**
     * 测试模式C的右侧双Tab
     * **Validates: Requirements 3.5**
     */
    it('模式C应该显示双Tab（实体列表 + 分类详情）', () => {
      const businessTypeCode = ref('region')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.showDualTabs.value).toBe(true)
      expect(strategy.showCategoryDetail.value).toBe(true)
      expect(strategy.rightContentType.value).toBe('entity-list-with-detail')
    })

    /**
     * 测试模式C的拖拽行为
     * **Validates: Requirements 3.3**
     */
    it('模式C拖拽应该关联实体到分类', () => {
      const businessTypeCode = ref('region')
      const strategy = usePatternStrategy(businessTypeCode)

      // 模拟拖拽实体到分类
      const entity = { id: 1001, modelId: 101 }
      const category = { id: 1 }

      const result = strategy.handleDragDrop(entity, category)

      expect(result).not.toBeNull()
      expect(result?.type).toBe('entity-category')
      expect(result?.entityId).toBe(1001)
      expect(result?.categoryId).toBe(1)
    })
  })

  describe('模式A（人员管理）行为测试', () => {
    it('模式A应该配置为纯 category 树', () => {
      const businessTypeCode = ref('personnel')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.leftTreeType.value).toBe('category')
      expect(strategy.shouldMergeModelToTree.value).toBe(false)
    })

    it('模式A添加子分类应该只添加分类', () => {
      const businessTypeCode = ref('personnel')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.getAddChildAction()).toBe('category')
      expect(strategy.categoryDrawerEntityMode.value).toBe(false)
    })

    it('模式A不应该显示双Tab', () => {
      const businessTypeCode = ref('personnel')
      const strategy = usePatternStrategy(businessTypeCode)

      expect(strategy.showDualTabs.value).toBe(false)
      expect(strategy.rightContentType.value).toBe('entity-list')
    })

    it('模式A拖拽应该关联实体到分类', () => {
      const businessTypeCode = ref('personnel')
      const strategy = usePatternStrategy(businessTypeCode)

      const entity = { id: 1001 }
      const category = { id: 1 }

      const result = strategy.handleDragDrop(entity, category)

      expect(result).not.toBeNull()
      expect(result?.type).toBe('entity-category')
      expect(result?.entityId).toBe(1001)
      expect(result?.categoryId).toBe(1)
    })
  })

  describe('模式切换测试', () => {
    /**
     * 测试业务类型切换时策略正确更新
     */
    it('切换业务类型时策略应该正确更新', async () => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      // 初始为模式B（设备管理）
      expect(strategy.currentPattern.value).toBe('B')
      expect(strategy.isPatternB.value).toBe(true)
      expect(strategy.shouldMergeModelToTree.value).toBe(true)

      // 切换到模式C（区域管理）
      businessTypeCode.value = 'region'
      await nextTick()

      expect(strategy.currentPattern.value).toBe('C')
      expect(strategy.isPatternC.value).toBe(true)
      expect(strategy.shouldMergeModelToTree.value).toBe(false)
      expect(strategy.showDualTabs.value).toBe(true)

      // 切换到模式A（人员管理）
      businessTypeCode.value = 'personnel'
      await nextTick()

      expect(strategy.currentPattern.value).toBe('A')
      expect(strategy.isPatternA.value).toBe(true)
      expect(strategy.shouldMergeModelToTree.value).toBe(false)
      expect(strategy.showDualTabs.value).toBe(false)
    })
  })

  describe('树结构合并逻辑测试', () => {
    /**
     * 模拟 loadCategoryTree 的合并逻辑
     */
    const mergeModelsToTree = (
      categories: any[],
      models: any[],
      shouldMerge: boolean
    ): any[] => {
      if (!shouldMerge) {
        return categories
      }

      // 创建分类ID到分类的映射
      const categoryMap = new Map<number, any>()
      const buildCategoryMap = (nodes: any[]) => {
        for (const node of nodes) {
          categoryMap.set(node.id, node)
          if (node.children) {
            buildCategoryMap(node.children)
          }
        }
      }
      buildCategoryMap(categories)

      // 将模型添加到对应分类下
      for (const model of models) {
        if (model.categoryId && categoryMap.has(model.categoryId)) {
          const category = categoryMap.get(model.categoryId)
          if (!category.children) {
            category.children = []
          }
          category.children.push({
            id: `model_${model.id}`,
            name: model.name,
            isModel: true,
            modelId: model.id
          })
        }
      }

      return categories
    }

    it('模式B应该合并模型到分类树', () => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      const result = mergeModelsToTree(
        JSON.parse(JSON.stringify(mockCategoryTree)),
        mockModels,
        strategy.shouldMergeModelToTree.value
      )

      // 验证模型被合并到分类A下
      const categoryA = result.find(c => c.id === 1)
      expect(categoryA).toBeDefined()
      
      const modelNode = categoryA?.children?.find((c: any) => c.isModel)
      expect(modelNode).toBeDefined()
      expect(modelNode?.name).toBe('模型1')
    })

    it('模式C不应该合并模型到分类树', () => {
      const businessTypeCode = ref('region')
      const strategy = usePatternStrategy(businessTypeCode)

      const result = mergeModelsToTree(
        JSON.parse(JSON.stringify(mockCategoryTree)),
        mockModels,
        strategy.shouldMergeModelToTree.value
      )

      // 验证没有模型节点
      const categoryA = result.find(c => c.id === 1)
      expect(categoryA).toBeDefined()
      
      const modelNode = categoryA?.children?.find((c: any) => c.isModel)
      expect(modelNode).toBeUndefined()
    })
  })

  describe('拖拽结果处理测试', () => {
    /**
     * 模拟拖拽结果处理逻辑
     */
    const processDragResult = (
      result: { type: string; modelId?: number; entityId?: number; categoryId: number } | null
    ): { apiType: string; params: any } | null => {
      if (!result) return null

      if (result.type === 'model-category') {
        return {
          apiType: 'ModelCategoryRelation',
          params: { modelId: result.modelId, categoryId: result.categoryId }
        }
      } else if (result.type === 'entity-category') {
        return {
          apiType: 'EntityCategoryRelation',
          params: { entityId: result.entityId, categoryId: result.categoryId }
        }
      }

      return null
    }

    it('模式B拖拽结果应该调用 ModelCategoryRelation API', () => {
      const businessTypeCode = ref('equipment')
      const strategy = usePatternStrategy(businessTypeCode)

      const entity = { id: 1001, modelId: 101 }
      const category = { id: 1 }

      const dragResult = strategy.handleDragDrop(entity, category)
      const apiCall = processDragResult(dragResult)

      expect(apiCall).not.toBeNull()
      expect(apiCall?.apiType).toBe('ModelCategoryRelation')
      expect(apiCall?.params.modelId).toBe(101)
      expect(apiCall?.params.categoryId).toBe(1)
    })

    it('模式C拖拽结果应该调用 EntityCategoryRelation API', () => {
      const businessTypeCode = ref('region')
      const strategy = usePatternStrategy(businessTypeCode)

      const entity = { id: 1001, modelId: 101 }
      const category = { id: 1 }

      const dragResult = strategy.handleDragDrop(entity, category)
      const apiCall = processDragResult(dragResult)

      expect(apiCall).not.toBeNull()
      expect(apiCall?.apiType).toBe('EntityCategoryRelation')
      expect(apiCall?.params.entityId).toBe(1001)
      expect(apiCall?.params.categoryId).toBe(1)
    })
  })
})
