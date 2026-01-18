/**
 * 配置缓存类
 * 
 * 负责缓存解析后的页面配置，避免重复解析
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md
 */

import type { ParsedPageConfig } from './types'

/**
 * 缓存项
 */
interface CacheItem {
  /** 配置数据 */
  config: ParsedPageConfig
  /** 缓存时间戳 */
  timestamp: number
}

/**
 * 配置缓存类
 * 
 * 职责：
 * - 缓存解析后的页面配置
 * - 管理缓存的生命周期（TTL）
 * - 提供缓存的增删改查操作
 * 
 * 特性：
 * - TTL 过期机制（默认 5 分钟）
 * - 自动清理过期缓存
 * - 支持单个清除和全部清除
 */
export class ConfigCache {
  /** 缓存存储 */
  private cache: Map<number, CacheItem>
  
  /** 缓存过期时间（毫秒），默认 5 分钟 */
  private ttl: number

  /**
   * 构造函数
   * 
   * @param ttl 缓存过期时间（毫秒），默认 5 分钟
   */
  constructor(ttl: number = 5 * 60 * 1000) {
    this.cache = new Map()
    this.ttl = ttl
  }

  /**
   * 获取缓存的配置
   * 
   * @param menuId 菜单ID
   * @returns 缓存的配置，如果不存在或已过期返回 null
   */
  get(menuId: number): ParsedPageConfig | null {
    const cached = this.cache.get(menuId)
    
    if (!cached) {
      return null
    }

    // 检查是否过期
    if (this.isExpired(cached)) {
      // 自动清理过期缓存
      this.cache.delete(menuId)
      return null
    }

    return cached.config
  }

  /**
   * 设置缓存
   * 
   * @param menuId 菜单ID
   * @param config 解析后的配置
   */
  set(menuId: number, config: ParsedPageConfig): void {
    this.cache.set(menuId, {
      config,
      timestamp: Date.now()
    })
  }

  /**
   * 清除缓存
   * 
   * @param menuId 菜单ID，如果不提供则清除所有缓存
   */
  clear(menuId?: number): void {
    if (menuId !== undefined) {
      this.cache.delete(menuId)
    } else {
      this.cache.clear()
    }
  }

  /**
   * 检查缓存项是否过期
   * 
   * @param item 缓存项
   * @returns 是否过期
   */
  private isExpired(item: CacheItem): boolean {
    return Date.now() - item.timestamp > this.ttl
  }

  /**
   * 获取缓存大小
   * 
   * @returns 缓存项数量
   */
  size(): number {
    return this.cache.size
  }

  /**
   * 检查缓存是否存在
   * 
   * @param menuId 菜单ID
   * @returns 是否存在（不检查过期）
   */
  has(menuId: number): boolean {
    return this.cache.has(menuId)
  }

  /**
   * 清理所有过期的缓存
   * 
   * 遍历所有缓存项，删除已过期的项
   * 
   * @returns 清理的缓存项数量
   */
  cleanExpired(): number {
    let cleanedCount = 0
    
    for (const [menuId, item] of this.cache.entries()) {
      if (this.isExpired(item)) {
        this.cache.delete(menuId)
        cleanedCount++
      }
    }
    
    return cleanedCount
  }

  /**
   * 获取缓存统计信息
   * 
   * @returns 缓存统计信息
   */
  getStats(): {
    total: number
    expired: number
    valid: number
  } {
    let expiredCount = 0
    
    for (const item of this.cache.values()) {
      if (this.isExpired(item)) {
        expiredCount++
      }
    }
    
    return {
      total: this.cache.size,
      expired: expiredCount,
      valid: this.cache.size - expiredCount
    }
  }
}
