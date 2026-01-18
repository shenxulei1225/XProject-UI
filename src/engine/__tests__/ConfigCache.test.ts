/**
 * ConfigCache 单元测试
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ConfigCache } from '../ConfigCache'
import type { ParsedPageConfig } from '../types'

describe('ConfigCache', () => {
  let cache: ConfigCache
  let mockConfig: ParsedPageConfig

  beforeEach(() => {
    // 创建缓存实例（使用较短的 TTL 便于测试）
    cache = new ConfigCache(1000) // 1秒 TTL
    
    // 创建模拟配置
    mockConfig = {
      pageType: 'multi-tab-data-management',
      pageName: '测试页面',
      views: [
        {
          id: 'view-1',
          name: '视图1',
          pattern: 'B',
          isDefault: true
        }
      ],
      layout: {
        type: 'left-tree-right-list',
        leftWidth: '300px',
        rightWidth: 'auto'
      },
      sections: []
    }
  })

  describe('构造函数', () => {
    it('应该使用默认 TTL（5分钟）', () => {
      const defaultCache = new ConfigCache()
      expect(defaultCache).toBeDefined()
    })

    it('应该使用自定义 TTL', () => {
      const customCache = new ConfigCache(2000)
      expect(customCache).toBeDefined()
    })
  })

  describe('set() 和 get()', () => {
    it('应该成功设置和获取缓存', () => {
      cache.set(1, mockConfig)
      const result = cache.get(1)
      
      expect(result).toEqual(mockConfig)
    })

    it('应该在缓存不存在时返回 null', () => {
      const result = cache.get(999)
      expect(result).toBeNull()
    })

    it('应该在缓存过期后返回 null', async () => {
      cache.set(1, mockConfig)
      
      // 等待缓存过期（1秒 + 100ms 余量）
      await new Promise(resolve => setTimeout(resolve, 1100))
      
      const result = cache.get(1)
      expect(result).toBeNull()
    })

    it('应该自动清理过期的缓存', async () => {
      cache.set(1, mockConfig)
      expect(cache.size()).toBe(1)
      
      // 等待缓存过期
      await new Promise(resolve => setTimeout(resolve, 1100))
      
      // 尝试获取过期缓存，应该自动清理
      cache.get(1)
      expect(cache.size()).toBe(0)
    })

    it('应该支持多个缓存项', () => {
      const config2 = { ...mockConfig, pageName: '页面2' }
      const config3 = { ...mockConfig, pageName: '页面3' }
      
      cache.set(1, mockConfig)
      cache.set(2, config2)
      cache.set(3, config3)
      
      expect(cache.get(1)).toEqual(mockConfig)
      expect(cache.get(2)).toEqual(config2)
      expect(cache.get(3)).toEqual(config3)
    })

    it('应该支持覆盖已有的缓存', () => {
      cache.set(1, mockConfig)
      
      const newConfig = { ...mockConfig, pageName: '新页面' }
      cache.set(1, newConfig)
      
      const result = cache.get(1)
      expect(result?.pageName).toBe('新页面')
    })
  })

  describe('clear()', () => {
    beforeEach(() => {
      cache.set(1, mockConfig)
      cache.set(2, { ...mockConfig, pageName: '页面2' })
      cache.set(3, { ...mockConfig, pageName: '页面3' })
    })

    it('应该清除指定的缓存', () => {
      cache.clear(1)
      
      expect(cache.get(1)).toBeNull()
      expect(cache.get(2)).not.toBeNull()
      expect(cache.get(3)).not.toBeNull()
    })

    it('应该清除所有缓存', () => {
      cache.clear()
      
      expect(cache.get(1)).toBeNull()
      expect(cache.get(2)).toBeNull()
      expect(cache.get(3)).toBeNull()
      expect(cache.size()).toBe(0)
    })
  })

  describe('size()', () => {
    it('应该返回缓存项数量', () => {
      expect(cache.size()).toBe(0)
      
      cache.set(1, mockConfig)
      expect(cache.size()).toBe(1)
      
      cache.set(2, mockConfig)
      expect(cache.size()).toBe(2)
      
      cache.clear(1)
      expect(cache.size()).toBe(1)
    })
  })

  describe('has()', () => {
    it('应该检查缓存是否存在', () => {
      expect(cache.has(1)).toBe(false)
      
      cache.set(1, mockConfig)
      expect(cache.has(1)).toBe(true)
      
      cache.clear(1)
      expect(cache.has(1)).toBe(false)
    })

    it('应该不检查缓存是否过期', async () => {
      cache.set(1, mockConfig)
      expect(cache.has(1)).toBe(true)
      
      // 等待缓存过期
      await new Promise(resolve => setTimeout(resolve, 1100))
      
      // has() 不检查过期，仍然返回 true
      expect(cache.has(1)).toBe(true)
      
      // 但 get() 会返回 null 并清理缓存
      expect(cache.get(1)).toBeNull()
      expect(cache.has(1)).toBe(false)
    })
  })

  describe('cleanExpired()', () => {
    it('应该清理所有过期的缓存', async () => {
      // 设置多个缓存项
      cache.set(1, mockConfig)
      cache.set(2, mockConfig)
      cache.set(3, mockConfig)
      
      expect(cache.size()).toBe(3)
      
      // 等待缓存过期
      await new Promise(resolve => setTimeout(resolve, 1100))
      
      // 清理过期缓存
      const cleanedCount = cache.cleanExpired()
      
      expect(cleanedCount).toBe(3)
      expect(cache.size()).toBe(0)
    })

    it('应该只清理过期的缓存，保留有效的缓存', async () => {
      // 设置第一批缓存
      cache.set(1, mockConfig)
      cache.set(2, mockConfig)
      
      // 等待 600ms（未过期）
      await new Promise(resolve => setTimeout(resolve, 600))
      
      // 设置第二批缓存（这些不会过期）
      cache.set(3, mockConfig)
      cache.set(4, mockConfig)
      
      // 再等待 600ms（第一批过期，第二批未过期）
      await new Promise(resolve => setTimeout(resolve, 600))
      
      // 清理过期缓存
      const cleanedCount = cache.cleanExpired()
      
      expect(cleanedCount).toBe(2) // 只清理了第一批
      expect(cache.size()).toBe(2) // 第二批仍然存在
      expect(cache.get(1)).toBeNull()
      expect(cache.get(2)).toBeNull()
      expect(cache.get(3)).not.toBeNull()
      expect(cache.get(4)).not.toBeNull()
    })

    it('应该在没有过期缓存时返回 0', () => {
      cache.set(1, mockConfig)
      cache.set(2, mockConfig)
      
      const cleanedCount = cache.cleanExpired()
      
      expect(cleanedCount).toBe(0)
      expect(cache.size()).toBe(2)
    })
  })

  describe('getStats()', () => {
    it('应该返回缓存统计信息', () => {
      const stats = cache.getStats()
      
      expect(stats).toEqual({
        total: 0,
        expired: 0,
        valid: 0
      })
    })

    it('应该正确统计有效和过期的缓存', async () => {
      // 设置第一批缓存
      cache.set(1, mockConfig)
      cache.set(2, mockConfig)
      
      // 等待 600ms
      await new Promise(resolve => setTimeout(resolve, 600))
      
      // 设置第二批缓存
      cache.set(3, mockConfig)
      cache.set(4, mockConfig)
      
      // 再等待 600ms（第一批过期，第二批未过期）
      await new Promise(resolve => setTimeout(resolve, 600))
      
      const stats = cache.getStats()
      
      expect(stats.total).toBe(4)
      expect(stats.expired).toBe(2)
      expect(stats.valid).toBe(2)
    })
  })

  describe('边界情况', () => {
    it('应该处理 menuId 为 0 的情况', () => {
      cache.set(0, mockConfig)
      expect(cache.get(0)).toEqual(mockConfig)
    })

    it('应该处理负数 menuId', () => {
      cache.set(-1, mockConfig)
      expect(cache.get(-1)).toEqual(mockConfig)
    })

    it('应该处理大数字 menuId', () => {
      const largeId = Number.MAX_SAFE_INTEGER
      cache.set(largeId, mockConfig)
      expect(cache.get(largeId)).toEqual(mockConfig)
    })

    it('应该处理 TTL 为 0 的情况', async () => {
      const zeroTTLCache = new ConfigCache(0)
      zeroTTLCache.set(1, mockConfig)
      
      // 立即过期
      await new Promise(resolve => setTimeout(resolve, 10))
      
      expect(zeroTTLCache.get(1)).toBeNull()
    })

    it('应该处理非常长的 TTL', () => {
      const longTTLCache = new ConfigCache(Number.MAX_SAFE_INTEGER)
      longTTLCache.set(1, mockConfig)
      
      expect(longTTLCache.get(1)).toEqual(mockConfig)
    })
  })
})
