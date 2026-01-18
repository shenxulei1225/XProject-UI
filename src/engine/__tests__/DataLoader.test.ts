/**
 * DataLoader 单元测试
 * 
 * 测试数据加载器的核心功能
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { DataLoader } from '../DataLoader'
import type { ViewConfig } from '@/types/view-config'
import type { SectionConfig } from '../types'
import type { PatternStrategy } from '../PatternStrategy'

describe('DataLoader', () => {
  let dataLoader: DataLoader

  beforeEach(() => {
    dataLoader = new DataLoader()
  })

  describe('loadViewData', () => {
    it('应该使用视图的 leftTreeBusinessType 加载数据', async () => {
      // Arrange
      const view: ViewConfig = {
        id: 'test-view',
        name: '测试视图',
        pattern: 'A',
        leftTreeBusinessType: 'region',
        isDefault: false,
        enabled: true,
        displayOrder: 1
      }
      const businessType = 'equipment'

      // Act
      const result = await dataLoader.loadViewData(view, businessType)

      // Assert
      expect(result).toHaveProperty('treeData')
      expect(result).toHaveProperty('entityList')
      expect(Array.isArray(result.treeData)).toBe(true)
      expect(result.entityList).toHaveProperty('list')
      expect(result.entityList).toHaveProperty('total')
    })

    it('应该在视图没有 leftTreeBusinessType 时使用页面业务类型', async () => {
      // Arrange
      const view: ViewConfig = {
        id: 'test-view',
        name: '测试视图',
        pattern: 'B',
        isDefault: true,
        enabled: true,
        displayOrder: 1
      }
      const businessType = 'equipment'

      // Act
      const result = await dataLoader.loadViewData(view, businessType)

      // Assert
      expect(result).toHaveProperty('treeData')
      expect(result).toHaveProperty('entityList')
    })

    it('应该根据视图的 pattern 选择正确的策略', async () => {
      // Arrange - 测试不同的 pattern
      const patterns: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D']
      
      for (const pattern of patterns) {
        const view: ViewConfig = {
          id: `test-view-${pattern}`,
          name: `测试视图${pattern}`,
          pattern,
          isDefault: false,
          enabled: true,
          displayOrder: 1
        }
        const businessType = 'equipment'

        // Act
        const result = await dataLoader.loadViewData(view, businessType)

        // Assert
        expect(result).toHaveProperty('treeData')
        expect(result).toHaveProperty('entityList')
      }
    })
  })

  describe('loadSectionData', () => {
    it('应该加载统计卡片数据', async () => {
      // Arrange
      const section: SectionConfig = {
        sectionId: 'stat-1',
        sectionName: '设备总数',
        sectionType: 'stat-card',
        position: { row: 0, col: 0, rowSpan: 1, colSpan: 1 }
      }

      // Act
      const result = await dataLoader.loadSectionData(section)

      // Assert
      expect(result.sectionId).toBe('stat-1')
      expect(result.data).toHaveProperty('title')
      expect(result.data).toHaveProperty('value')
      expect(result.data).toHaveProperty('unit')
      expect(result.data).toHaveProperty('trend')
      expect(result.data).toHaveProperty('trendType')
    })

    it('应该加载图表数据', async () => {
      // Arrange
      const section: SectionConfig = {
        sectionId: 'chart-1',
        sectionName: '设备趋势',
        sectionType: 'chart',
        position: { row: 1, col: 0, rowSpan: 2, colSpan: 2 },
        config: { chartType: 'bar' }
      }

      // Act
      const result = await dataLoader.loadSectionData(section)

      // Assert
      expect(result.sectionId).toBe('chart-1')
      expect(result.data).toHaveProperty('title')
      expect(result.data).toHaveProperty('chartType', 'bar')
      expect(result.data).toHaveProperty('xAxis')
      expect(result.data).toHaveProperty('series')
      expect(Array.isArray(result.data.xAxis)).toBe(true)
      expect(Array.isArray(result.data.series)).toBe(true)
    })

    it('应该加载列表数据', async () => {
      // Arrange
      const section: SectionConfig = {
        sectionId: 'list-1',
        sectionName: '项目列表',
        sectionType: 'list',
        position: { row: 0, col: 2, rowSpan: 3, colSpan: 1 }
      }

      // Act
      const result = await dataLoader.loadSectionData(section)

      // Assert
      expect(result.sectionId).toBe('list-1')
      expect(result.data).toHaveProperty('title')
      expect(result.data).toHaveProperty('list')
      expect(result.data).toHaveProperty('total')
      expect(Array.isArray(result.data.list)).toBe(true)
    })

    it('应该加载树数据', async () => {
      // Arrange
      const section: SectionConfig = {
        sectionId: 'tree-1',
        sectionName: '组织架构',
        sectionType: 'tree',
        position: { row: 3, col: 0, rowSpan: 2, colSpan: 1 }
      }

      // Act
      const result = await dataLoader.loadSectionData(section)

      // Assert
      expect(result.sectionId).toBe('tree-1')
      expect(result.data).toHaveProperty('title')
      expect(result.data).toHaveProperty('treeData')
      expect(Array.isArray(result.data.treeData)).toBe(true)
    })

    it('应该加载地图数据', async () => {
      // Arrange
      const section: SectionConfig = {
        sectionId: 'map-1',
        sectionName: '设备分布',
        sectionType: 'map',
        position: { row: 0, col: 0, rowSpan: 4, colSpan: 4 }
      }

      // Act
      const result = await dataLoader.loadSectionData(section)

      // Assert
      expect(result.sectionId).toBe('map-1')
      expect(result.data).toHaveProperty('title')
      expect(result.data).toHaveProperty('center')
      expect(result.data).toHaveProperty('zoom')
      expect(result.data).toHaveProperty('markers')
      expect(Array.isArray(result.data.center)).toBe(true)
      expect(Array.isArray(result.data.markers)).toBe(true)
    })

    it('应该在不支持的区域类型时抛出错误', async () => {
      // Arrange
      const section = {
        sectionId: 'unknown-1',
        sectionName: '未知区域',
        sectionType: 'unknown' as any,
        position: { row: 0, col: 0, rowSpan: 1, colSpan: 1 }
      }

      // Act & Assert
      await expect(dataLoader.loadSectionData(section)).rejects.toThrow(
        '不支持的区域类型: unknown'
      )
    })
  })

  describe('区域数据结构验证', () => {
    it('统计卡片数据应该包含完整的字段', async () => {
      const section: SectionConfig = {
        sectionId: 'stat-1',
        sectionName: '测试统计',
        sectionType: 'stat-card',
        position: { row: 0, col: 0, rowSpan: 1, colSpan: 1 }
      }

      const result = await dataLoader.loadSectionData(section)

      expect(result.data.title).toBe('测试统计')
      expect(typeof result.data.value).toBe('number')
      expect(typeof result.data.unit).toBe('string')
      expect(typeof result.data.trend).toBe('string')
      expect(['up', 'down', 'flat']).toContain(result.data.trendType)
    })

    it('图表数据应该包含默认的图表类型', async () => {
      const section: SectionConfig = {
        sectionId: 'chart-1',
        sectionName: '测试图表',
        sectionType: 'chart',
        position: { row: 0, col: 0, rowSpan: 2, colSpan: 2 }
      }

      const result = await dataLoader.loadSectionData(section)

      // 没有配置 chartType 时应该使用默认值 'line'
      expect(result.data.chartType).toBe('line')
    })

    it('地图数据应该包含有效的坐标', async () => {
      const section: SectionConfig = {
        sectionId: 'map-1',
        sectionName: '测试地图',
        sectionType: 'map',
        position: { row: 0, col: 0, rowSpan: 4, colSpan: 4 }
      }

      const result = await dataLoader.loadSectionData(section)

      expect(result.data.center).toHaveLength(2)
      expect(typeof result.data.center[0]).toBe('number')
      expect(typeof result.data.center[1]).toBe('number')
      expect(typeof result.data.zoom).toBe('number')
      
      result.data.markers.forEach((marker: any) => {
        expect(marker).toHaveProperty('id')
        expect(marker).toHaveProperty('name')
        expect(marker).toHaveProperty('position')
        expect(marker.position).toHaveLength(2)
      })
    })
  })
})
