/**
 * CacheManager 单元测试
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { CacheManager } from '../../utils/cacheManager'

describe('CacheManager', () => {
  let cache: CacheManager<string>

  beforeEach(() => {
    cache = new CacheManager()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('应该能够设置和获取缓存', () => {
    cache.set('key1', 'value1')
    expect(cache.get('key1')).toBe('value1')
  })

  it('应该返回null当缓存不存在', () => {
    expect(cache.get('nonexistent')).toBeNull()
  })

  it('应该检查缓存是否存在', () => {
    cache.set('key1', 'value1')
    expect(cache.has('key1')).toBe(true)
    expect(cache.has('nonexistent')).toBe(false)
  })

  it('应该支持TTL过期', () => {
    cache.set('key1', 'value1', 1000) // 1秒过期
    
    // 立即获取应该存在
    expect(cache.get('key1')).toBe('value1')
    
    // 快进时间
    vi.advanceTimersByTime(1000)
    
    // 应该已过期
    expect(cache.get('key1')).toBeNull()
  })

  it('应该能够清除过期缓存', () => {
    cache.set('key1', 'value1', 1000)
    cache.set('key2', 'value2', 2000)
    
    vi.advanceTimersByTime(1500)
    
    cache.clearExpired()
    
    expect(cache.get('key1')).toBeNull()
    expect(cache.get('key2')).toBe('value2')
  })

  it('应该能够清除所有缓存', () => {
    cache.set('key1', 'value1')
    cache.set('key2', 'value2')
    
    cache.clear()
    
    expect(cache.size()).toBe(0)
    expect(cache.get('key1')).toBeNull()
    expect(cache.get('key2')).toBeNull()
  })

  it('应该能够删除指定缓存', () => {
    cache.set('key1', 'value1')
    cache.set('key2', 'value2')
    
    cache.delete('key1')
    
    expect(cache.get('key1')).toBeNull()
    expect(cache.get('key2')).toBe('value2')
  })

  it('应该返回正确的缓存大小', () => {
    expect(cache.size()).toBe(0)
    
    cache.set('key1', 'value1')
    expect(cache.size()).toBe(1)
    
    cache.set('key2', 'value2')
    expect(cache.size()).toBe(2)
  })
})

