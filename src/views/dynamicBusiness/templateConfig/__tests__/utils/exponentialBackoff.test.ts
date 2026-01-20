/**
 * ExponentialBackoff 单元测试
 */
import { describe, it, expect, vi } from 'vitest'
import { ExponentialBackoff } from '../../utils/exponentialBackoff'

describe('ExponentialBackoff', () => {
  describe('calculateDelay', () => {
    it('应该计算正确的延迟时间', () => {
      const delay1 = ExponentialBackoff.calculateDelay(1, 1000)
      expect(delay1).toBeGreaterThanOrEqual(1000)
      expect(delay1).toBeLessThanOrEqual(1200) // 基础延迟 + 20%抖动
      
      const delay2 = ExponentialBackoff.calculateDelay(2, 1000)
      expect(delay2).toBeGreaterThanOrEqual(2000)
      expect(delay2).toBeLessThanOrEqual(2400)
      
      const delay3 = ExponentialBackoff.calculateDelay(3, 1000)
      expect(delay3).toBeGreaterThanOrEqual(4000)
      expect(delay3).toBeLessThanOrEqual(4800)
    })

    it('应该限制最大延迟时间', () => {
      const delay = ExponentialBackoff.calculateDelay(10, 1000, 5000)
      expect(delay).toBeLessThanOrEqual(5000)
    })

    it('应该至少返回基础延迟', () => {
      const delay = ExponentialBackoff.calculateDelay(1, 1000)
      expect(delay).toBeGreaterThanOrEqual(1000)
    })
  })

  describe('createRetryFunction', () => {
    it('应该在成功时不重试', async () => {
      const fn = vi.fn().mockResolvedValue('success')
      const retryFn = ExponentialBackoff.createRetryFunction(fn, 3)
      
      const result = await retryFn()
      
      expect(result).toBe('success')
      expect(fn).toHaveBeenCalledTimes(1)
    })

    it('应该在失败时重试', async () => {
      const fn = vi.fn()
        .mockRejectedValueOnce(new Error('error1'))
        .mockRejectedValueOnce(new Error('error2'))
        .mockResolvedValue('success')
      
      const retryFn = ExponentialBackoff.createRetryFunction(fn, 3, 10)
      
      const result = await retryFn()
      
      expect(result).toBe('success')
      expect(fn).toHaveBeenCalledTimes(3)
    })

    it('应该在达到最大重试次数后抛出错误', async () => {
      const fn = vi.fn().mockRejectedValue(new Error('always fails'))
      const retryFn = ExponentialBackoff.createRetryFunction(fn, 2, 10)
      
      await expect(retryFn()).rejects.toThrow('always fails')
      expect(fn).toHaveBeenCalledTimes(2)
    })
  })
})




















