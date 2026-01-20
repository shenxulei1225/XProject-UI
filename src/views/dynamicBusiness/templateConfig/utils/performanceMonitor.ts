/**
 * 性能指标
 */
interface PerformanceMetrics {
  avg: number
  min: number
  max: number
  p50: number
  p95: number
  p99: number
  count: number
}

/**
 * 性能监控工具
 */
export class PerformanceMonitor {
  private static metrics = new Map<string, number[]>()

  /**
   * 记录性能指标
   * @param name 指标名称
   * @param duration 耗时（毫秒）
   */
  static record(name: string, duration: number): void {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, [])
    }
    
    const values = this.metrics.get(name)!
    values.push(duration)
    
    // 只保留最近100次
    if (values.length > 100) {
      values.shift()
    }

    // 如果超过阈值，记录警告
    if (duration > 1000) {
      console.warn(`[Performance] ${name} took ${duration.toFixed(2)}ms`)
    }
  }

  /**
   * 获取统计信息
   * @param name 指标名称
   * @returns 统计信息
   */
  static getStats(name: string): PerformanceMetrics | null {
    const values = this.metrics.get(name)
    if (!values || values.length === 0) {
      return null
    }

    const sorted = [...values].sort((a, b) => a - b)
    const sum = sorted.reduce((a, b) => a + b, 0)

    return {
      avg: sum / sorted.length,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      p50: sorted[Math.floor(sorted.length * 0.5)],
      p95: sorted[Math.floor(sorted.length * 0.95)],
      p99: sorted[Math.floor(sorted.length * 0.99)],
      count: sorted.length
    }
  }

  /**
   * 测量函数执行时间
   * @param name 指标名称
   * @param fn 要执行的函数
   * @returns 函数执行结果
   */
  static async measure<T>(
    name: string,
    fn: () => Promise<T>
  ): Promise<T> {
    const start = performance.now()
    
    try {
      return await fn()
    } finally {
      const duration = performance.now() - start
      this.record(name, duration)
    }
  }

  /**
   * 测量同步函数执行时间
   * @param name 指标名称
   * @param fn 要执行的函数
   * @returns 函数执行结果
   */
  static measureSync<T>(
    name: string,
    fn: () => T
  ): T {
    const start = performance.now()
    
    try {
      return fn()
    } finally {
      const duration = performance.now() - start
      this.record(name, duration)
    }
  }

  /**
   * 获取所有指标名称
   * @returns 指标名称列表
   */
  static getMetricNames(): string[] {
    return Array.from(this.metrics.keys())
  }

  /**
   * 清除所有指标
   */
  static clear(): void {
    this.metrics.clear()
  }

  /**
   * 清除指定指标
   * @param name 指标名称
   */
  static clearMetric(name: string): void {
    this.metrics.delete(name)
  }
}




















