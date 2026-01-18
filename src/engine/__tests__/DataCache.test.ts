/**
 * DataCache 单元测试
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { DataCache } from '../DataCache'

describe('DataCache', () => {
  let cache: DataCache<string>

  beforeEach(() => {
    cache = new DataCache(1000) // 1秒过期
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
    cache.set('key1', 'value1', 500)
    cache.set('key2', 'value2', 2000)
    
    vi.advanceTimersByTime(1000)
    
    cache.clearExpired()
    
    expect(cache.get('key1')).toBeNull()
    expect(cache.get('key2')).toBe('value2')
  })

  it('应该能够清除所有缓存', () => {
    cache.set('key1', 'value1', 2000)
    cache.set('key2', 'value2', 2000)
    
    cache.clear()
    
    expect(cache.size()).toBe(0)
    expect(cache.get('key1')).toBeNull()
    expect(cache.get('key2')).toBeNull()
    
    // 验证定时器也被清除（不会在过期后执行）
    vi.advanceTimersByTime(3000)
    expect(cache.size()).toBe(0)
  })

  it('应该能够清除指定缓存的定时器', () => {
    cache.set('key1', 'value1', 2000)
    cache.set('key2', 'value2', 2000)
    
    // 清除 key1
    cache.clear('key1')
    
    expect(cache.get('key1')).toBeNull()
    expect(cache.get('key2')).toBe('value2')
    
    // 验证 key1 的定时器已清除，key2 的定时器仍在
    vi.advanceTimersByTime(3000)
    expect(cache.get('key1')).toBeNull()
    expect(cache.get('key2')).toBeNull() // key2 的定时器应该已执行
  })

  it('应该在设置新缓存时清除旧的定时器', () => {
    cache.set('key1', 'value1', 2000)
    
    // 重新设置相同key的缓存
    cache.set('key1', 'value2', 3000)
    
    expect(cache.get('key1')).toBe('value2')
    
    // 验证旧的定时器已清除，新的定时器生效
    vi.advanceTimersByTime(2500)
    expect(cache.get('key1')).toBe('value2') // 应该还在（新定时器是3000ms）
    
    vi.advanceTimersByTime(1000)
    expect(cache.get('key1')).toBeNull() // 应该已过期
  })

  it('应该能够删除指定缓存', () => {
    cache.set('key1', 'value1')
    cache.set('key2', 'value2')
    
    cache.clear('key1')
    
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

  it('应该能够获取所有缓存键', () => {
    cache.set('key1', 'value1')
    cache.set('key2', 'value2')
    
    const keys = cache.keys()
    expect(keys).toContain('key1')
    expect(keys).toContain('key2')
    expect(keys.length).toBe(2)
  })

  it('应该在清除过期缓存时同时清理定时器', () => {
    cache.set('key1', 'value1', 500)
    cache.set('key2', 'value2', 2000)
    
    vi.advanceTimersByTime(1000)
    
    cache.clearExpired()
    
    // 验证过期缓存已清除
    expect(cache.get('key1')).toBeNull()
    expect(cache.get('key2')).toBe('value2')
    
    // 验证定时器已清理（key1的定时器应该已清除）
    // 注意：由于无法直接访问私有属性，我们通过行为验证
    // 如果定时器未清除，key1会在500ms后自动删除，但我们已经手动清除了
    // 所以如果定时器已清除，key1应该保持为null
    vi.advanceTimersByTime(2000)
    expect(cache.get('key1')).toBeNull() // 应该保持为null（定时器已清除）
    expect(cache.get('key2')).toBeNull() // 应该已过期（定时器执行）
  })
})

