/**
 * PatternAStrategy 单元测试
 * 
 * 测试 Pattern A（手动分类）策略的实现
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { PatternAStrategy } from '../PatternAStrategy'
import type { EntityListParams, DragData } from '../../types'

describe('PatternAStrategy', () => {
  let strategy: PatternAStrategy

  beforeEach(() => {
    strategy = new PatternAStrategy()
  })

  describe('loadTreeData', () => {
    it('应该加载纯分类树', async () => {
      const treeData = await strategy.loadTreeData('equipment')
      
      expect(Array.isArray(treeData)).toBe(true)
      expect(treeData.length).toBeGreaterThan(0)
      
      // 验证树节点结构
      const firstNode = treeData[0]
      expect(firstNode).toHaveProperty('id')
      expect(firstNode).toHaveProperty('name')
      expect(firstNode).toHaveProperty('type')
      expect(firstNode.type).toBe('category')
    })

    it('应该根据不同业务类型返回不同的分类树', async () => {
      const personnelTree = await strategy.loadTreeData('personnel')
      const equipmentTree = await strategy.loadTreeData('equipment')
      const regionTree = await strategy.loadTreeData('region')
      
      expect(personnelTree).not.toEqual(equipmentTree)
      expect(equipmentTree).not.toEqual(regionTree)
      
      // 验证人员分类树包含"技术部"
      const techDept = personnelTree.find(node => node.name === '技术部')
      expect(techDept).toBeDefined()
      expect(techDept?.children).toBeDefined()
      expect(techDept?.children?.length).toBeGreaterThan(0)
    })

    it('应该支持多级分类树', async () => {
      const treeData = await strategy.loadTreeData('equipment')
      
      // 验证有子节点
      const nodeWithChildren = treeData.find(node => node.children && node.children.length > 0)
      expect(nodeWithChildren).toBeDefined()
      expect(nodeWithChildren?.children).toBeDefined()
      
      // 验证子节点有 parentId
      const childNode = nodeWithChildren?.children?.[0]
      expect(childNode).toHaveProperty('parentId')
      expect(childNode?.parentId).toBe(nodeWithChildren?.id)
    })

    it('应该为未知业务类型返回默认分类树', async () => {
      const treeData = await strategy.loadTreeData('unknown-type')
      
      expect(Array.isArray(treeData)).toBe(true)
      expect(treeData.length).toBeGreaterThan(0)
      expect(treeData[0].name).toContain('默认')
    })
  })

  describe('loadEntityList', () => {
    it('应该按分类查询实体列表', async () => {
      const params: EntityListParams = {
        businessType: 'personnel',
        categoryId: 11
      }
      
      const result = await strategy.loadEntityList(params)
      
      expect(result).toHaveProperty('list')
      expect(result).toHaveProperty('total')
      expect(Array.isArray(result.list)).toBe(true)
      expect(typeof result.total).toBe('number')
    })

    it('应该根据 categoryId 过滤实体', async () => {
      const params1: EntityListParams = {
        businessType: 'equipment',
        categoryId: 11
      }
      
      const params2: EntityListParams = {
        businessType: 'equipment',
        categoryId: 12
      }
      
      const result1 = await strategy.loadEntityList(params1)
      const result2 = await strategy.loadEntityList(params2)
      
      // 验证返回的实体属于对应的分类
      result1.list.forEach(item => {
        expect(item.categoryId).toBe(11)
      })
      
      result2.list.forEach(item => {
        expect(item.categoryId).toBe(12)
      })
    })

    it('应该支持分页查询', async () => {
      const params: EntityListParams = {
        businessType: 'equipment',
        categoryId: null,
        pageNo: 1,
        pageSize: 2
      }
      
      const result = await strategy.loadEntityList(params)
      
      expect(result.list.length).toBeLessThanOrEqual(2)
      expect(result.total).toBeGreaterThanOrEqual(result.list.length)
    })

    it('应该在 categoryId 为 null 时返回所有实体', async () => {
      const params: EntityListParams = {
        businessType: 'equipment',
        categoryId: null
      }
      
      const result = await strategy.loadEntityList(params)
      
      expect(result.list.length).toBeGreaterThan(0)
      expect(result.total).toBeGreaterThan(0)
    })

    it('应该根据不同业务类型返回不同的实体结构', async () => {
      const personnelResult = await strategy.loadEntityList({
        businessType: 'personnel',
        categoryId: 11
      })
      
      const equipmentResult = await strategy.loadEntityList({
        businessType: 'equipment',
        categoryId: 11
      })
      
      // 验证人员实体包含 position 字段
      if (personnelResult.list.length > 0) {
        expect(personnelResult.list[0]).toHaveProperty('position')
      }
      
      // 验证设备实体包含 model 字段
      if (equipmentResult.list.length > 0) {
        expect(equipmentResult.list[0]).toHaveProperty('model')
      }
    })
  })

  describe('handleDrag', () => {
    it('应该成功处理拖拽操作', async () => {
      const dragData: DragData = {
        entityId: 1,
        targetCategoryId: 2,
        businessType: 'equipment'
      }
      
      await expect(strategy.handleDrag(dragData)).resolves.toBeUndefined()
    })

    it('应该接受不同的拖拽参数', async () => {
      const dragData1: DragData = {
        entityId: 1,
        targetCategoryId: 11,
        businessType: 'personnel'
      }
      
      const dragData2: DragData = {
        entityId: 5,
        targetCategoryId: 22,
        businessType: 'equipment'
      }
      
      await expect(strategy.handleDrag(dragData1)).resolves.toBeUndefined()
      await expect(strategy.handleDrag(dragData2)).resolves.toBeUndefined()
    })

    it('应该模拟异步操作', async () => {
      const dragData: DragData = {
        entityId: 1,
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
      const dragPromise = strategy.handleDrag({ entityId: 1, targetCategoryId: 2, businessType: 'equipment' })
      
      expect(treeDataPromise).toBeInstanceOf(Promise)
      expect(entityListPromise).toBeInstanceOf(Promise)
      expect(dragPromise).toBeInstanceOf(Promise)
    })
  })

  describe('边界情况', () => {
    it('应该处理空字符串业务类型', async () => {
      const treeData = await strategy.loadTreeData('')
      expect(Array.isArray(treeData)).toBe(true)
    })

    it('应该处理 pageNo 为 0 的情况', async () => {
      const params: EntityListParams = {
        businessType: 'equipment',
        categoryId: null,
        pageNo: 0,
        pageSize: 10
      }
      
      const result = await strategy.loadEntityList(params)
      expect(result).toHaveProperty('list')
      expect(result).toHaveProperty('total')
    })

    it('应该处理 pageSize 很大的情况', async () => {
      const params: EntityListParams = {
        businessType: 'equipment',
        categoryId: null,
        pageNo: 1,
        pageSize: 1000
      }
      
      const result = await strategy.loadEntityList(params)
      expect(result.list.length).toBeLessThanOrEqual(result.total)
    })
  })
})
