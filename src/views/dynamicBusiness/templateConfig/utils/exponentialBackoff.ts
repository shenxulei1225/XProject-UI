/**
 * 指数退避重试策略
 */
export class ExponentialBackoff {
  /**
   * 计算延迟时间
   * @param retryCount 重试次数（从1开始）
   * @param baseDelay 基础延迟时间（毫秒），默认1000ms
   * @param maxDelay 最大延迟时间（毫秒），默认30000ms
   * @returns 延迟时间（毫秒）
   */
  static calculateDelay(
    retryCount: number,
    baseDelay: number = 1000,
    maxDelay: number = 30000
  ): number {
    // 指数退避：baseDelay * 2^retryCount
    const delay = baseDelay * Math.pow(2, retryCount - 1)
    
    // 添加随机抖动（±20%）
    const jitter = delay * 0.2 * (Math.random() * 2 - 1)
    
    // 限制最大延迟
    const finalDelay = Math.min(delay + jitter, maxDelay)
    
    // 确保至少返回基础延迟
    return Math.max(finalDelay, baseDelay)
  }

  /**
   * 创建重试函数
   * @param fn 要重试的函数
   * @param maxRetries 最大重试次数
   * @param baseDelay 基础延迟时间（毫秒）
   * @param maxDelay 最大延迟时间（毫秒）
   * @returns 包装后的函数
   */
  static createRetryFunction<T>(
    fn: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000,
    maxDelay: number = 30000
  ): () => Promise<T> {
    return async (): Promise<T> => {
      let lastError: any
      
      for (let retryCount = 1; retryCount <= maxRetries; retryCount++) {
        try {
          return await fn()
        } catch (error) {
          lastError = error
          
          if (retryCount < maxRetries) {
            const delay = this.calculateDelay(retryCount, baseDelay, maxDelay)
            await new Promise(resolve => setTimeout(resolve, delay))
          }
        }
      }
      
      throw lastError
    }
  }
}




















