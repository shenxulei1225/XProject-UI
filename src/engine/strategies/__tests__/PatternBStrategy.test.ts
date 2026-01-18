/**
 * PatternBStrategy 单元测试
 * 
 * 测试 Pattern B（按模型分类）策略的实现
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { PatternBStrategy } from '../PatternBStrategy'
import type { EntityListParams, DragData } from '../../types'

describe('PatternBStrategy', () => {
  let strategy: PatternBStrategy

  beforeEach(() => {
    strategy = new PatternBStrategy()
  })

  describe('loadTreeData', () => {
    it('应该加载分类+模型混合树', async () => {
      const treeData = await strategy.loadTreeData('equipment')
      
      expect(Array.isArray(treeData)).toBe(true)
      expect(treeData.length).toBeGreaterThan(0)
      
      // 验证树包含分类节点
      const categoryNode = treeData[0]
      expect(categoryNode.type).toBe('category')
      expect(categoryNode).toHaveProperty('children')
    })

    it('应该在分类节点下包含模型节点', async () => {
      const treeData = await strategy.loadTreeData('equipment')
      
      // 找到有子节点的分类
      const categoryWithChildren = treeData.find(node => node.children && node.children.length > 0)
      expect(categoryWithChildren).toBeDefined()
      
      // 验证子节点是模型节点
      const modelNode = categoryWithChildren?.children?.[0]
      expect(modelNode).toBeDefined()
      expect(modelNode?.type).toBe('model')
      expect(modelNode).toHaveProperty('modelCode')
    })

    it('应该根据不同业务类型返回不同的混合树', async () => {
      const equipmentTree = await strategy.loadTreeData('equipment')
      const productTree = await strategy.loadTreeData('product')
      
      expect(equipmentTree).not.toEqual(productTree)
      
      // 验证设备树包含"生产设备"分类
      const productionEquipment = equipmentTree.find(node => node.name === '生产设备')
      expect(productionEquipment).toBeDefined()
      expect(productionEquipment?.children).toBeDefined()
      
      // 验证产品树包含"电子产品"分类
      const electronics = productTree.find(node => node.name === '电子产品')
      expect(electronics).toBeDefined()
    })

    it('应该为模型节点设置正确的 parentId', async () => {
      const treeData = await strategy.loadTreeData('equipment')
      
      const categoryNode = treeData[0]
      const modelNode = categoryNode.children?.[0]
      
      expect(modelNode?.parentId).toBe(categoryNode.id)
    })

    it('应该为未知业务类型返回默认混合树', async () => {
      const treeData = await strategy.loadTreeData('unknown-type')
      
      expect(Array.isArray(treeData)).toBe(true)
      expect(treeData.length).toBeGreaterThan(0)
      expect(treeData[0].name).toContain('默认')
      expect(treeData[0].children?.[0]?.type).toBe('model')
    })
  })

  describe('loadEntityList', () => {
    it('应该按模型ID查询实体列表', async () => {
      const params: EntityListParams = {
        businessType: 'equipment',
        modelId: 101
      }
      
      const result = await strategy.loadEntityList(params)
      
      expect(result).toHaveProperty('list')
      expect(result).toHaveProperty('total')
      expect(Array.isArray(result.list)).toBe(true)
      
      // 验证返回的实体属于指定模型
      result.list.forEach(item => {
        expect(item.modelId).toBe(101)
      })
    })

    it('应该按分类ID查询该分类下所有模型的实体', async () => {
      const params: EntityListParams = {
        businessType: 'equipment',
        categoryId: 1
      }
      
      const result = await strategy.loadEntityList(params)
      
      expect(result.list.length).toBeGreaterThan(0)
      
      // 验证返回的实体属于指定分类
      result.list.forEach(item => {
        expect(item.categoryId).toBe(1)
      })
    })

    it('应该优先使用 modelId 过滤', async () => {
      const params: EntityListParams = {
        businessType: 'equipment',
        categoryId: 1,
        modelId: 101
      }
      
      const result = await strategy.loadEntityList(params)
      
      // 当同时指定 categoryId 和 modelId 时，应该只按 modelId 过滤
      result.list.forEach(item => {
        expect(item.modelId).toBe(101)
      })
    })

    it('应该支持分页查询', async () => {
      const params: EntityListParams = {
        businessType: 'equipment',
        categoryId: 1,
        pageNo: 1,
        pageSize: 3
      }
      
      const result = await strategy.loadEntityList(params)
      
      expect(result.list.length).toBeLessThanOrEqual(3)
      expect(result.total).toBeGreaterThanOrEqual(result.list.length)
    })

    it('应该根据不同业务类型返回不同的实体结构', async () => {
      const equipmentResult = await strategy.loadEntityList({
        businessType: 'equipment',
        modelId: 101
      })
      
      const productResult = await strategy.loadEntityList({
        businessType: 'product',
        modelId: 101
      })
      
      // 验证设备实体包含 location 字段
      if (equipmentResult.list.length > 0) {
        expect(equipmentResult.list[0]).toHaveProperty('location')
      }
      
      // 验证产品实体包含 price 和 stock 字段
      if (productResult.list.length > 0) {
        expect(productResult.list[0]).toHaveProperty('price')
        expect(productResult.list[0]).toHaveProperty('stock')
      }
    })

    it('应该在没有指定 categoryId 和 modelId 时返回所有实体', async () => {
      const params: EntityListParams = {
        businessType: 'equipment'
      }
      
      const result = await strategy.loadEntityList(params)
      
      expect(result.list.length).toBeGreaterThan(0)
      expect(result.total).toBeGreaterThan(0)
    })
  })

  describe('handleDrag', () => {
    it('应该成功处理模型拖拽操作', async () => {
      const dragData: DragData = {
        entityId: 101, // 模型ID
        targetCategoryId: 2,
        businessType: 'equipment'
      }
      
      await expect(strategy.handleDrag(dragData)).resolves.toBeUndefined()
    })

    it('应该接受不同的拖拽参数', async () => {
      const dragData1: DragData = {
        entityId: 101,
        targetCategoryId: 1,
        businessType: 'equipment'
      }
      
      const dragData2: DragData = {
        entityId: 201,
        targetCategoryId: 2,
        businessType: 'product'
      }
      
      await expect(strategy.handleDrag(dragData1)).resolves.toBeUndefined()
      await expect(strategy.handleDrag(dragData2)).resolves.toBeUndefined()
    })

    it('应该模拟异步操作', async () => {
      const dragData: DragData = {
        entityId: 101,
        targetCategoryId: 2,
        businessType: 'equipment'
      }
      
      const startTime = Date.now()
      await strategy.handleDrag(dragData)
      const endTime = Date.now()
      
      // 验证有延迟（模拟API调用）
      expect(endTime - startTime).toBeGreaterThanOrEqual(200)
    })
  })

  describe('策略接口实现', () => {
    it('应该实现 PatternStrategy 接口的所有方法', () => {
      expect(typeof strategy.loadTreeData).toBe('function')
      expect(typeof strategy.loadEntityList).toBe('function')
      expect(typeof strategy.handleDrag).toBe('function')
    })

    it('所有方法应该返回 Promise', () => {
      const treeDataPromise = strategy.loadTreeData('equipment')
      const entityListPromise = strategy.loadEntityList({ businessType: 'equipment' })
      const dragPromise = strategy.handleDrag({ entityId: 101, targetCategoryId: 2, businessType: 'equipment' })
      
      expect(treeDataPromise).toBeInstanceOf(Promise)
      expect(entityListPromise).toBeInstanceOf(Promise)
      expect(dragPromise).toBeInstanceOf(Promise)
    })
  })

  describe('Pattern B 特有功能', () => {
    it('应该区分分类节点和模型节点', async () => {
      const treeData = await strategy.loadTreeData('equipment')
      
      // 分类节点
      const categoryNode = treeData[0]
      expect(categoryNode.type).toBe('category')
      expect(categoryNode).not.toHaveProperty('modelCode')
      
      // 模型节点
      const modelNode = categoryNode.children?.[0]
      expect(modelNode?.type).toBe('model')
      expect(modelNode).toHaveProperty('modelCode')
    })

    it('应该支持按模型查询实体', async () => {
      const result = await strategy.loadEntityList({
        businessType: 'equipment',
        modelId: 101
      })
      
      // 所有实体应该属于同一个模型
      const modelIds = new Set(result.list.map(item => item.modelId))
      expect(modelIds.size).toBe(1)
      expect(modelIds.has(101)).toBe(true)
    })

    it('应该支持按分类查询多个模型的实体', async () => {
      const result = await strategy.loadEntityList({
        businessType: 'equipment',
        categoryId: 1
      })
      
      // 应该包含该分类下多个模型的实体
      const modelIds = new Set(result.list.map(item => item.modelId))
      expect(modelIds.size).toBeGreaterThan(1)
    })
  })

  describe('边界情况', () => {
    it('应该处理空字符串业务类型', async () => {
      const treeData = await strategy.loadTreeData('')
      expect(Array.isArray(treeData)).toBe(true)
    })

    it('应该处理不存在的 modelId', async () => {
      const result = await strategy.loadEntityList({
        businessType: 'equipment',
        modelId: 99999
      })
      
      expect(result.list).toEqual([])
      expect(result.total).toBe(0)
    })

    it('应该处理不存在的 categoryId', async () => {
      const result = await strategy.loadEntityList({
        businessType: 'equipment',
        categoryId: 99999
      })
      
      expect(result.list).toEqual([])
      expect(result.total).toBe(0)
    })
  })
})
