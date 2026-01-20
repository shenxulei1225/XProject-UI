/**
 * PerformanceMonitor 单元测试
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { PerformanceMonitor } from '../../utils/performanceMonitor'

describe('PerformanceMonitor', () => {
  beforeEach(() => {
    PerformanceMonitor.clear()
  })

  it('应该能够记录性能指标', () => {
    PerformanceMonitor.record('test-metric', 100)
    PerformanceMonitor.record('test-metric', 200)
    PerformanceMonitor.record('test-metric', 150)
    
    const stats = PerformanceMonitor.getStats('test-metric')
    
    expect(stats).not.toBeNull()
    expect(stats?.avg).toBe(150)
    expect(stats?.min).toBe(100)
    expect(stats?.max).toBe(200)
    expect(stats?.count).toBe(3)
  })

  it('应该能够测量异步函数执行时间', async () => {
    const fn = vi.fn().mockImplementation(() => 
      new Promise(resolve => setTimeout(resolve, 100))
    )
    
    await PerformanceMonitor.measure('async-test', fn)
    
    const stats = PerformanceMonitor.getStats('async-test')
    expect(stats).not.toBeNull()
    expect(stats?.count).toBe(1)
    expect(stats?.avg).toBeGreaterThan(90)
    expect(stats?.avg).toBeLessThan(150)
  })

  it('应该能够测量同步函数执行时间', () => {
    const fn = vi.fn(() => {
      // 模拟一些计算
      let sum = 0
      for (let i = 0; i < 1000; i++) {
        sum += i
      }
      return sum
    })
    
    const result = PerformanceMonitor.measureSync('sync-test', fn)
    
    expect(result).toBe(499500)
    const stats = PerformanceMonitor.getStats('sync-test')
    expect(stats).not.toBeNull()
    expect(stats?.count).toBe(1)
  })

  it('应该只保留最近100次记录', () => {
    for (let i = 0; i < 150; i++) {
      PerformanceMonitor.record('test-metric', i)
    }
    
    const stats = PerformanceMonitor.getStats('test-metric')
    expect(stats?.count).toBe(100)
  })

  it('应该能够获取所有指标名称', () => {
    PerformanceMonitor.record('metric1', 100)
    PerformanceMonitor.record('metric2', 200)
    
    const names = PerformanceMonitor.getMetricNames()
    expect(names).toContain('metric1')
    expect(names).toContain('metric2')
  })

  it('应该能够清除指定指标', () => {
    PerformanceMonitor.record('metric1', 100)
    PerformanceMonitor.record('metric2', 200)
    
    PerformanceMonitor.clearMetric('metric1')
    
    expect(PerformanceMonitor.getStats('metric1')).toBeNull()
    expect(PerformanceMonitor.getStats('metric2')).not.toBeNull()
  })

  it('应该能够清除所有指标', () => {
    PerformanceMonitor.record('metric1', 100)
    PerformanceMonitor.record('metric2', 200)
    
    PerformanceMonitor.clear()
    
    expect(PerformanceMonitor.getStats('metric1')).toBeNull()
    expect(PerformanceMonitor.getStats('metric2')).toBeNull()
    expect(PerformanceMonitor.getMetricNames()).toHaveLength(0)
  })
})




















