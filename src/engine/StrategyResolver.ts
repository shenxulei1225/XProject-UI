/**
 * 策略解析器
 * 
 * 根据架构模式（pattern）选择对应的数据加载策略
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md 第2.7节
 */

import type { ArchitecturePattern } from '@/types/pattern-config'
import type { PatternStrategy } from './PatternStrategy'
import { PatternAStrategy } from './strategies/PatternAStrategy'
import { PatternBStrategy } from './strategies/PatternBStrategy'
import { PatternCStrategy } from './strategies/PatternCStrategy'
import { PatternDStrategy } from './strategies/PatternDStrategy'

/**
 * 策略解析器类
 * 
 * 职责：
 * - 根据pattern选择对应的PatternStrategy实现
 * - 提供统一的策略获取接口
 * 
 * 使用示例：
 * ```typescript
 * const resolver = new StrategyResolver()
 * const strategy = resolver.resolve('A')
 * const treeData = await strategy.loadTreeData('equipment')
 * ```
 */
export class StrategyResolver {
  /**
   * 解析pattern对应的策略
   * 
   * 根据架构模式返回对应的策略实现
   * 
   * @param pattern 架构模式（A/B/C/D）
   * @returns 对应的策略实现
   * @throws {Error} 不支持的pattern时抛出异常
   * 
   * 策略映射：
   * - Pattern A → PatternAStrategy（手动分类）
   * - Pattern B → PatternBStrategy（按模型分类）
   * - Pattern C → PatternCStrategy（分类详情）
   * - Pattern D → PatternDStrategy（跨业务关联）
   */
  resolve(pattern: ArchitecturePattern): PatternStrategy {
    switch (pattern) {
      case 'A':
        return new PatternAStrategy()
      
      case 'B':
        return new PatternBStrategy()
      
      case 'C':
        return new PatternCStrategy()
      
      case 'D':
        return new PatternDStrategy()
      
      default:
        throw new Error(`不支持的架构模式: ${pattern}`)
    }
  }
}
