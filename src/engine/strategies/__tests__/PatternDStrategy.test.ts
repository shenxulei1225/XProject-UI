/**
 * PatternDStrategy 单元测试
 * 
 * 测试 Pattern D（跨业务关联）策略的实现
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { PatternDStrategy } from '../PatternDStrategy'
import type { EntityListParams, DragData } from '../../types'

describe('PatternDStrategy', () => {
  let strategy: PatternDStrategy

  beforeEach(() => {
    strategy = new PatternDStrategy()
  })

  describe('loadTreeData', () => {
    it('应该返回空数组', async () => {
      const treeData = await strategy.loadTreeData('region')
      
      expect(Array.isArray(treeData)).toBe(true)
      expect(treeData.length).toBe(0)
    })

    it('应该对任何业务类型都返回空数组', async () => {
      const treeData1 = await strategy.loadTreeData('equipment')
      const treeData2 = await strategy.loadTreeData('personnel')
      const treeData3 = await strategy.loadTreeData('region')
      const treeData4 = await strategy.loadTreeData('unknown')
      
      expect(treeData1).toEqual([])
      expect(treeData2).toEqual([])
      expect(treeData3).toEqual([])
      expect(treeData4).toEqual([])
    })

    it('应该对空字符串业务类型返回空数组', async () => {
      const treeData = await strategy.loadTreeData('')
      
      expect(treeData).toEqual([])
    })
  })

  describe('loadEntityList', () => {
    it('应该加载跨业务关联数据', async () => {
      const params: EntityListParams = {
        businessType: 'region-equipment'
      }
      
      const result = await strategy.loadEntityList(params)
      
      expect(result).toHaveProperty('list')
      expect(result).toHaveProperty('total')
      expect(Array.isArray(result.list)).toBe(true)
    })

    it('应该返回区域-设备关联数据', async () => {
      const params: EntityListParams = {
        businessType: 'region-equipment'
      }
      
      const result = await strategy.loadEntityList(params)
      
      expect(result.list.length).toBeGreaterThan(0)
      
      // 验证关联数据包含两个业务类型的字段
      const item = result.list[0]
      expect(item).toHaveProperty('regionId')
      expect(item).toHaveProperty('regionName')
      expect(item).toHaveProperty('equipmentId')
      expect(item).toHaveProperty('equipmentName')
      expect(item).toHaveProperty('equipmentModel')
    })

    it('应该返回项目-人员关联数据', async () => {
      const params: EntityListParams = {
        businessType: 'project-personnel'
      }
      
      const result = await strategy.loadEntityList(params)
      
      expect(result.list.length).toBeGreaterThan(0)
      
      // 验证关联数据包含项目和人员字段
      const item = result.list[0]
      expect(item).toHaveProperty('projectId')
      expect(item).toHaveProperty('projectName')
      expect(item).toHaveProperty('personnelId')
      expect(item).toHaveProperty('personnelName')
      expect(item).toHaveProperty('position')
      expect(item).toHaveProperty('role')
    })

    it('应该返回区域-人员关联数据', async () => {
      const params: EntityListParams = {
        businessType: 'region-personnel'
      }
      
      const result = await strategy.loadEntityList(params)
      
      expect(result.list.length).toBeGreaterThan(0)
      
      // 验证关联数据包含区域和人员字段
      const item = result.list[0]
      expect(item).toHaveProperty('regionId')
      expect(item).toHaveProperty('regionName')
      expect(item).toHaveProperty('personnelId')
      expect(item).toHaveProperty('personnelName')
      expect(item).toHaveProperty('department')
    })

    it('应该支持分页查询', async () => {
      const params: EntityListParams = {
        businessType: 'region-equipment',
        pageNo: 1,
        pageSize: 2
      }
      
      const result = await strategy.loadEntityList(params)
      
      expect(result.list.length).toBeLessThanOrEqual(2)
      expect(result.total).toBeGreaterThanOrEqual(result.list.length)
    })

    it('应该为未知业务类型返回默认跨业务数据', async () => {
      const params: EntityListParams = {
        businessType: 'unknown-type'
      }
      
      const result = await strategy.loadEntityList(params)
      
      expect(Array.isArray(result.list)).toBe(true)
      
      if (result.list.length > 0) {
        const item = result.list[0]
        expect(item).toHaveProperty('sourceType')
        expect(item).toHaveProperty('targetType')
        expect(item).toHaveProperty('relationType')
      }
    })

    it('应该返回包含关联关系信息的数据', async () => {
      const params: EntityListParams = {
        businessType: 'region-equipment'
      }
      
      const result = await strategy.loadEntityList(params)
      const item = result.list[0]
      
      // 验证包含安装日期和位置等关联信息
      expect(item).toHaveProperty('installDate')
      expect(item).toHaveProperty('location')
    })
  })

  describe('handleDrag', () => {
    it('应该抛出不支持错误', async () => {
      const dragData: DragData = {
        entityId: 1,
        targetCategoryId: 2,
        businessType: 'region-equipment'
      }
      
      await expect(strategy.handleDrag(dragData)).rejects.toThrow()
    })

    it('应该抛出包含"不支持拖拽"的错误消息', async () => {
      const dragData: DragData = {
        entityId: 1,
        targetCategoryId: 2,
        businessType: 'region-equipment'
      }
      
      await expect(strategy.handleDrag(dragData)).rejects.toThrow(/不支持拖拽/)
    })

    it('应该抛出包含"Pattern D"的错误消息', async () => {
      const dragData: DragData = {
        entityId: 1,
        targetCategoryId: 2,
        businessType: 'region-equipment'
      }
      
      await expect(strategy.handleDrag(dragData)).rejects.toThrow(/Pattern D/)
    })

    it('应该对任何拖拽操作都抛出错误', async () => {
      const dragData1: DragData = {
        entityId: 1,
        targetCategoryId: 2,
        businessType: 'region-equipment'
      }
      
      const dragData2: DragData = {
        entityId: 5,
        targetCategoryId: 10,
        businessType: 'project-personnel'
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
      const treeDataPromise = strategy.loadTreeData('region-equipment')
      const entityListPromise = strategy.loadEntityList({ businessType: 'region-equipment' })
      
      expect(treeDataPromise).toBeInstanceOf(Promise)
      expect(entityListPromise).toBeInstanceOf(Promise)
      
      // handleDrag 会抛出错误，需要捕获
      const dragPromise = strategy.handleDrag({ entityId: 1, targetCategoryId: 2, businessType: 'region-equipment' })
      expect(dragPromise).toBeInstanceOf(Promise)
      
      // 等待Promise完成（应该被拒绝）
      await expect(dragPromise).rejects.toThrow()
    })
  })

  describe('Pattern D 特有功能', () => {
    it('应该无左侧树（返回空数组）', async () => {
      const treeData = await strategy.loadTreeData('region-equipment')
      
      expect(treeData).toEqual([])
    })

    it('应该支持跨业务类型查询', async () => {
      const result = await strategy.loadEntityList({
        businessType: 'region-equipment'
      })
      
      // 数据应该包含多个业务类型的信息
      const item = result.list[0]
      expect(item).toHaveProperty('regionId')
      expect(item).toHaveProperty('equipmentId')
    })

    it('应该返回关联关系数据', async () => {
      const result = await strategy.loadEntityList({
        businessType: 'project-personnel'
      })
      
      const item = result.list[0]
      
      // 验证包含关联关系特有字段
      expect(item).toHaveProperty('role') // 人员在项目中的角色
      expect(item).toHaveProperty('joinDate') // 加入日期
      expect(item).toHaveProperty('workload') // 工作量
    })

    it('应该支持多种跨业务关联类型', async () => {
      const regionEquipment = await strategy.loadEntityList({
        businessType: 'region-equipment'
      })
      
      const projectPersonnel = await strategy.loadEntityList({
        businessType: 'project-personnel'
      })
      
      const regionPersonnel = await strategy.loadEntityList({
        businessType: 'region-personnel'
      })
      
      // 验证不同关联类型返回不同的数据结构
      expect(regionEquipment.list[0]).not.toEqual(projectPersonnel.list[0])
      expect(projectPersonnel.list[0]).not.toEqual(regionPersonnel.list[0])
    })
  })

  describe('边界情况', () => {
    it('应该处理空字符串业务类型', async () => {
      const treeData = await strategy.loadTreeData('')
      expect(treeData).toEqual([])
      
      const result = await strategy.loadEntityList({
        businessType: ''
      })
      expect(result).toHaveProperty('list')
      expect(result).toHaveProperty('total')
    })

    it('应该处理 pageNo 为 0 的情况', async () => {
      const params: EntityListParams = {
        businessType: 'region-equipment',
        pageNo: 0,
        pageSize: 10
      }
      
      const result = await strategy.loadEntityList(params)
      expect(result).toHaveProperty('list')
      expect(result).toHaveProperty('total')
    })

    it('应该处理 pageSize 很大的情况', async () => {
      const params: EntityListParams = {
        businessType: 'region-equipment',
        pageNo: 1,
        pageSize: 1000
      }
      
      const result = await strategy.loadEntityList(params)
      expect(result.list.length).toBeLessThanOrEqual(result.total)
    })

    it('应该处理不包含连字符的业务类型', async () => {
      const result = await strategy.loadEntityList({
        businessType: 'single-type'
      })
      
      // 应该返回默认数据
      expect(result).toHaveProperty('list')
      expect(result).toHaveProperty('total')
    })
  })

  describe('分页功能', () => {
    it('应该正确处理第一页', async () => {
      const result = await strategy.loadEntityList({
        businessType: 'region-equipment',
        pageNo: 1,
        pageSize: 2
      })
      
      expect(result.list.length).toBeLessThanOrEqual(2)
    })

    it('应该正确处理第二页', async () => {
      const result = await strategy.loadEntityList({
        businessType: 'region-equipment',
        pageNo: 2,
        pageSize: 2
      })
      
      expect(result.list.length).toBeLessThanOrEqual(2)
    })

    it('应该返回正确的总数', async () => {
      const result = await strategy.loadEntityList({
        businessType: 'region-equipment',
        pageNo: 1,
        pageSize: 10
      })
      
      expect(result.total).toBeGreaterThanOrEqual(result.list.length)
    })
  })
})
