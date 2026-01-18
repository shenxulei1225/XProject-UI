/**
 * 数据缓存管理器
 * 
 * 提供数据缓存功能：
 * - 支持 TTL（Time To Live）过期机制
 * - 自动清理过期缓存
 * - 支持手动清除缓存
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/CODE_REVIEW_REPORT.md
 */

/**
 * 缓存项接口
 */
interface CacheItem<T> {
  /** 缓存数据 */
  data: T
  /** 缓存时间戳 */
  timestamp: number
}

/**
 * 数据缓存管理器
 * 
 * 使用示例：
 * ```typescript
 * const cache = new DataCache(5 * 60 * 1000) // 5分钟过期
 * 
 * // 设置缓存
 * cache.set('view-data-1', viewData)
 * 
 * // 获取缓存
 * const cached = cache.get('view-data-1')
 * 
 * // 清除缓存
 * cache.clear('view-data-1') // 清除指定缓存
 * cache.clear() // 清除所有缓存
 * ```
 */
export class DataCache {
  /** 缓存存储 */
  private cache = new Map<string, CacheItem<any>>()
  
  /** 默认 TTL（毫秒） */
  private defaultTTL: number
  
  /** 定时器存储（用于管理自定义TTL的定时器） */
  private timers = new Map<string, NodeJS.Timeout>()
  
  /**
   * 构造函数
   * @param defaultTTL 默认过期时间（毫秒），默认 5 分钟
   */
  constructor(defaultTTL: number = 5 * 60 * 1000) {
    this.defaultTTL = defaultTTL
  }
  
  /**
   * 获取缓存
   * @param key 缓存键
   * @returns 缓存数据，如果不存在或已过期则返回 null
   */
  get<T>(key: string): T | null {
    const cached = this.cache.get(key)
    if (!cached) {
      return null
    }
    
    // 检查是否过期
    const now = Date.now()
    if (now - cached.timestamp > this.defaultTTL) {
      // 已过期，删除缓存
      this.cache.delete(key)
      return null
    }
    
    return cached.data as T
  }
  
  /**
   * 设置缓存
   * @param key 缓存键
   * @param data 缓存数据
   * @param ttl 可选的自定义过期时间（毫秒），如果不提供则使用默认 TTL
   */
  set<T>(key: string, data: T, ttl?: number): void {
    // 清除旧的定时器（如果存在）
    const oldTimer = this.timers.get(key)
    if (oldTimer) {
      clearTimeout(oldTimer)
      this.timers.delete(key)
    }
    
    const timestamp = Date.now()
    const item: CacheItem<T> = {
      data,
      timestamp
    }
    
    this.cache.set(key, item)
    
    // 如果提供了自定义 TTL，设置定时器自动删除
    if (ttl && ttl !== this.defaultTTL) {
      const timer = setTimeout(() => {
        this.cache.delete(key)
        this.timers.delete(key)
      }, ttl)
      this.timers.set(key, timer)
    }
  }
  
  /**
   * 检查缓存是否存在且未过期
   * @param key 缓存键
   * @returns 是否存在且未过期
   */
  has(key: string): boolean {
    const cached = this.cache.get(key)
    if (!cached) {
      return false
    }
    
    // 检查是否过期
    const now = Date.now()
    if (now - cached.timestamp > this.defaultTTL) {
      // 已过期，删除缓存
      this.cache.delete(key)
      return false
    }
    
    return true
  }
  
  /**
   * 删除缓存
   * @param key 缓存键，如果不提供则清除所有缓存
   */
  clear(key?: string): void {
    if (key) {
      // 清除定时器
      const timer = this.timers.get(key)
      if (timer) {
        clearTimeout(timer)
        this.timers.delete(key)
      }
      this.cache.delete(key)
    } else {
      // 清除所有定时器
      this.timers.forEach(timer => clearTimeout(timer))
      this.timers.clear()
      this.cache.clear()
    }
  }
  
  /**
   * 清除所有过期的缓存
   */
  clearExpired(): void {
    const now = Date.now()
    const keysToDelete: string[] = []
    
    this.cache.forEach((item, key) => {
      if (now - item.timestamp > this.defaultTTL) {
        keysToDelete.push(key)
      }
    })
    
    keysToDelete.forEach(key => {
      // 清理定时器
      const timer = this.timers.get(key)
      if (timer) {
        clearTimeout(timer)
        this.timers.delete(key)
      }
      // 删除缓存
      this.cache.delete(key)
    })
  }
  
  /**
   * 获取缓存大小
   * @returns 缓存项数量
   */
  size(): number {
    return this.cache.size
  }
  
  /**
   * 获取所有缓存键
   * @returns 缓存键数组
   */
  keys(): string[] {
    return Array.from(this.cache.keys())
  }
}

