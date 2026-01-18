/**
 * PatternCStrategy 单元测试
 * 
 * 测试 Pattern C（分类详情）策略的实现
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { PatternCStrategy } from '../PatternCStrategy'
import type { EntityListParams, DragData } from '../../types'

describe('PatternCStrategy', () => {
  let strategy: PatternCStrategy

  beforeEach(() => {
    strategy = new PatternCStrategy()
  })

  describe('loadTreeData', () => {
    it('应该加载分类树（分类即实体）', async () => {
      const treeData = await strategy.loadTreeData('region')
      
      expect(Array.isArray(treeData)).toBe(true)
      expect(treeData.length).toBeGreaterThan(0)
      
      // 验证树节点是实体类型
      const firstNode = treeData[0]
      expect(firstNode.type).toBe('entity')
      expect(firstNode).toHaveProperty('id')
      expect(firstNode).toHaveProperty('name')
    })

    it('应该在实体节点中包含完整的实体信息', async () => {
      const treeData = await strategy.loadTreeData('region')
      
      const entityNode = treeData[0]
      
      // 验证包含实体特有字段
      expect(entityNode).toHaveProperty('code')
      expect(entityNode).toHaveProperty('manager')
      expect(entityNode).toHaveProperty('phone')
      expect(entityNode).toHaveProperty('address')
    })

    it('应该支持多级实体树', async () => {
      const treeData = await strategy.loadTreeData('region')
      
      // 验证有子节点
      const nodeWithChildren = treeData.find(node => node.children && node.children.length > 0)
      expect(nodeWithChildren).toBeDefined()
      expect(nodeWithChildren?.children).toBeDefined()
      
      // 验证子节点也是实体类型
      const childNode = nodeWithChildren?.children?.[0]
      expect(childNode?.type).toBe('entity')
      expect(childNode).toHaveProperty('code')
      expect(childNode?.parentId).toBe(nodeWithChildren?.id)
    })

    it('应该根据不同业务类型返回不同的实体树', async () => {
      const regionTree = await strategy.loadTreeData('region')
      const organizationTree = await strategy.loadTreeData('organization')
      
      expect(regionTree).not.toEqual(organizationTree)
      
      // 验证区域树包含"华东区"
      const eastChina = regionTree.find(node => node.name === '华东区')
      expect(eastChina).toBeDefined()
      expect(eastChina).toHaveProperty('code')
      
      // 验证组织树包含"技术中心"
      const techCenter = organizationTree.find(node => node.name === '技术中心')
      expect(techCenter).toBeDefined()
      expect(techCenter).toHaveProperty('description')
    })

    it('应该为未知业务类型返回默认实体树', async () => {
      const treeData = await strategy.loadTreeData('unknown-type')
      
      expect(Array.isArray(treeData)).toBe(true)
      expect(treeData.length).toBeGreaterThan(0)
      expect(treeData[0].name).toContain('默认')
      expect(treeData[0].type).toBe('entity')
    })
  })

  describe('loadEntityList', () => {
    it('应该加载分类详情', async () => {
      const params: EntityListParams = {
        businessType: 'region',
        categoryId: 1
      }
      
      const result = await strategy.loadEntityList(params)
      
      expect(result).toHaveProperty('list')
      expect(result).toHaveProperty('total')
      expect(result.list.length).toBe(1) // Pattern C 返回单个详情
      expect(result.total).toBe(1)
    })

    it('应该在详情中包含基本信息', async () => {
      const params: EntityListParams = {
        businessType: 'region',
        categoryId: 1
      }
      
      const result = await strategy.loadEntityList(params)
      const detail = result.list[0]
      
      expect(detail).toHaveProperty('id')
      expect(detail).toHaveProperty('name')
      expect(detail).toHaveProperty('type')
      expect(detail).toHaveProperty('code')
      expect(detail).toHaveProperty('description')
      expect(detail).toHaveProperty('createTime')
      expect(detail).toHaveProperty('updateTime')
    })

    it('应该在详情中包含关联数据', async () => {
      const params: EntityListParams = {
        businessType: 'region',
        categoryId: 1
      }
      
      const result = await strategy.loadEntityList(params)
      const detail = result.list[0]
      
      expect(detail).toHaveProperty('relatedData')
      expect(detail.relatedData).toHaveProperty('statistics')
      expect(detail.relatedData).toHaveProperty('recentActivities')
      expect(detail.relatedData).toHaveProperty('relatedProjects')
    })

    it('应该在 categoryId 为 null 时返回空列表', async () => {
      const params: EntityListParams = {
        businessType: 'region',
        categoryId: null
      }
      
      const result = await strategy.loadEntityList(params)
      
      expect(result.list).toEqual([])
      expect(result.total).toBe(0)
    })

    it('应该在 categoryId 未定义时返回空列表', async () => {
      const params: EntityListParams = {
        businessType: 'region'
      }
      
      const result = await strategy.loadEntityList(params)
      
      expect(result.list).toEqual([])
      expect(result.total).toBe(0)
    })

    it('应该根据不同的 categoryId 返回不同的详情', async () => {
      const result1 = await strategy.loadEntityList({
        businessType: 'region',
        categoryId: 1
      })
      
      const result2 = await strategy.loadEntityList({
        businessType: 'region',
        categoryId: 2
      })
      
      expect(result1.list[0].id).toBe(1)
      expect(result2.list[0].id).toBe(2)
      expect(result1.list[0]).not.toEqual(result2.list[0])
    })
  })

  describe('handleDrag', () => {
    it('应该抛出不支持错误', async () => {
      const dragData: DragData = {
        entityId: 1,
        targetCategoryId: 2,
        businessType: 'region'
      }
      
      await expect(strategy.handleDrag(dragData)).rejects.toThrow()
    })

    it('应该抛出包含"不支持拖拽"的错误消息', async () => {
      const dragData: DragData = {
        entityId: 1,
        targetCategoryId: 2,
        businessType: 'region'
      }
      
      await expect(strategy.handleDrag(dragData)).rejects.toThrow(/不支持拖拽/)
    })

    it('应该抛出包含"Pattern C"的错误消息', async () => {
      const dragData: DragData = {
        entityId: 1,
        targetCategoryId: 2,
        businessType: 'region'
      }
      
      await expect(strategy.handleDrag(dragData)).rejects.toThrow(/Pattern C/)
    })

    it('应该对任何拖拽操作都抛出错误', async () => {
      const dragData1: DragData = {
        entityId: 1,
        targetCategoryId: 2,
        businessType: 'region'
      }
      
      const dragData2: DragData = {
        entityId: 11,
        targetCategoryId: 3,
        businessType: 'organization'
      }
      
      await expect(strategy.handleDrag(dragData1)).rejects.toThrow()
      await expect(strategy.handleDrag(dragData2)).rejects.toThrow()
    })
  })

  describe('策略接口实现', () => {
    it('应该实现 PatternStrategy 接口的所有方法', () => {
      expect(typeof strategy.loadTreeData).toBe('function')
      expect(typeof strategy.loadEntityList).toBe('function')
      expect(typeof strategy.handleDrag).toBe('function')
    })

    it('所有方法应该返回 Promise', async () => {
      const treeDataPromise = strategy.loadTreeData('region')
      const entityListPromise = strategy.loadEntityList({ businessType: 'region', categoryId: 1 })
      
      expect(treeDataPromise).toBeInstanceOf(Promise)
      expect(entityListPromise).toBeInstanceOf(Promise)
      
      // handleDrag 会抛出错误，需要捕获
      const dragPromise = strategy.handleDrag({ entityId: 1, targetCategoryId: 2, businessType: 'region' })
      expect(dragPromise).toBeInstanceOf(Promise)
      
      // 等待Promise完成（应该被拒绝）
      await expect(dragPromise).rejects.toThrow()
    })
  })

  describe('Pattern C 特有功能', () => {
    it('应该将分类作为实体展示', async () => {
      const treeData = await strategy.loadTreeData('region')
      
      // 每个节点都是实体
      treeData.forEach(node => {
        expect(node.type).toBe('entity')
        expect(node).toHaveProperty('code')
      })
    })

    it('应该返回单个分类的详情而不是列表', async () => {
      const result = await strategy.loadEntityList({
        businessType: 'region',
        categoryId: 1
      })
      
      // Pattern C 返回单个详情
      expect(result.list.length).toBe(1)
      expect(result.total).toBe(1)
    })

    it('应该在详情中包含统计信息', async () => {
      const result = await strategy.loadEntityList({
        businessType: 'region',
        categoryId: 1
      })
      
      const detail = result.list[0]
      expect(detail.relatedData.statistics).toBeDefined()
      expect(detail.relatedData.statistics).toHaveProperty('totalEmployees')
      expect(detail.relatedData.statistics).toHaveProperty('totalRevenue')
      expect(detail.relatedData.statistics).toHaveProperty('totalProjects')
    })

    it('应该在详情中包含最近活动', async () => {
      const result = await strategy.loadEntityList({
        businessType: 'region',
        categoryId: 1
      })
      
      const detail = result.list[0]
      expect(Array.isArray(detail.relatedData.recentActivities)).toBe(true)
      expect(detail.relatedData.recentActivities.length).toBeGreaterThan(0)
      
      const activity = detail.relatedData.recentActivities[0]
      expect(activity).toHaveProperty('type')
      expect(activity).toHaveProperty('content')
      expect(activity).toHaveProperty('time')
    })

    it('应该在详情中包含关联项目', async () => {
      const result = await strategy.loadEntityList({
        businessType: 'region',
        categoryId: 1
      })
      
      const detail = result.list[0]
      expect(Array.isArray(detail.relatedData.relatedProjects)).toBe(true)
      expect(detail.relatedData.relatedProjects.length).toBeGreaterThan(0)
      
      const project = detail.relatedData.relatedProjects[0]
      expect(project).toHaveProperty('name')
      expect(project).toHaveProperty('status')
      expect(project).toHaveProperty('progress')
    })
  })

  describe('边界情况', () => {
    it('应该处理空字符串业务类型', async () => {
      const treeData = await strategy.loadTreeData('')
      expect(Array.isArray(treeData)).toBe(true)
    })

    it('应该处理 categoryId 为 0', async () => {
      const result = await strategy.loadEntityList({
        businessType: 'region',
        categoryId: 0
      })
      
      // categoryId 为 0 应该被视为有效值
      expect(result.list.length).toBeGreaterThan(0)
    })

    it('应该处理 categoryId 为负数', async () => {
      const result = await strategy.loadEntityList({
        businessType: 'region',
        categoryId: -1
      })
      
      // 应该返回详情（Mock 数据会处理）
      expect(result).toHaveProperty('list')
      expect(result).toHaveProperty('total')
    })
  })
})
