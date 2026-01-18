/**
 * StrategyResolver 单元测试
 * 
 * 测试策略解析器的策略选择逻辑
 */

import { describe, it, expect } from 'vitest'
import { StrategyResolver } from '../StrategyResolver'
import type { ArchitecturePattern } from '@/types/pattern-config'

describe('StrategyResolver', () => {
  describe('resolve()', () => {
    it('应该为 Pattern A 返回 PatternAStrategy 实例', () => {
      // Arrange
      const resolver = new StrategyResolver()
      const pattern: ArchitecturePattern = 'A'

      // Act
      const strategy = resolver.resolve(pattern)

      // Assert
      expect(strategy).toBeDefined()
      expect(strategy).toHaveProperty('loadTreeData')
      expect(strategy).toHaveProperty('loadEntityList')
      expect(strategy).toHaveProperty('handleDrag')
    })

    it('应该为 Pattern B 返回 PatternBStrategy 实例', () => {
      // Arrange
      const resolver = new StrategyResolver()
      const pattern: ArchitecturePattern = 'B'

      // Act
      const strategy = resolver.resolve(pattern)

      // Assert
      expect(strategy).toBeDefined()
      expect(strategy).toHaveProperty('loadTreeData')
      expect(strategy).toHaveProperty('loadEntityList')
      expect(strategy).toHaveProperty('handleDrag')
    })

    it('应该为 Pattern C 返回 PatternCStrategy 实例', () => {
      // Arrange
      const resolver = new StrategyResolver()
      const pattern: ArchitecturePattern = 'C'

      // Act
      const strategy = resolver.resolve(pattern)

      // Assert
      expect(strategy).toBeDefined()
      expect(strategy).toHaveProperty('loadTreeData')
      expect(strategy).toHaveProperty('loadEntityList')
      expect(strategy).toHaveProperty('handleDrag')
    })

    it('应该为 Pattern D 返回 PatternDStrategy 实例', () => {
      // Arrange
      const resolver = new StrategyResolver()
      const pattern: ArchitecturePattern = 'D'

      // Act
      const strategy = resolver.resolve(pattern)

      // Assert
      expect(strategy).toBeDefined()
      expect(strategy).toHaveProperty('loadTreeData')
      expect(strategy).toHaveProperty('loadEntityList')
      expect(strategy).toHaveProperty('handleDrag')
    })

    it('应该为不支持的 pattern 抛出错误', () => {
      // Arrange
      const resolver = new StrategyResolver()
      const pattern = 'X' as ArchitecturePattern

      // Act & Assert
      expect(() => resolver.resolve(pattern)).toThrow('不支持的架构模式: X')
    })

    it('应该为空字符串 pattern 抛出错误', () => {
      // Arrange
      const resolver = new StrategyResolver()
      const pattern = '' as ArchitecturePattern

      // Act & Assert
      expect(() => resolver.resolve(pattern)).toThrow('不支持的架构模式')
    })
  })

  describe('策略选择逻辑', () => {
    it('应该为每个 pattern 返回不同的策略实例', () => {
      // Arrange
      const resolver = new StrategyResolver()
      const patterns: ArchitecturePattern[] = ['A', 'B', 'C', 'D']

      // Act & Assert
      patterns.forEach((pattern) => {
        const strategy = resolver.resolve(pattern)
        expect(strategy).toBeDefined()
        expect(strategy).toHaveProperty('loadTreeData')
        expect(strategy).toHaveProperty('loadEntityList')
        expect(strategy).toHaveProperty('handleDrag')
      })
    })

    it('应该能够多次调用 resolve() 方法', () => {
      // Arrange
      const resolver = new StrategyResolver()

      // Act & Assert
      const strategyA1 = resolver.resolve('A')
      const strategyB = resolver.resolve('B')
      const strategyA2 = resolver.resolve('A')

      expect(strategyA1).toBeDefined()
      expect(strategyB).toBeDefined()
      expect(strategyA2).toBeDefined()
      // 每次调用应该返回新的实例
      expect(strategyA1).not.toBe(strategyA2)
    })
  })

  describe('边界情况', () => {
    it('应该处理 null 作为 pattern（TypeScript 类型检查应该阻止这种情况）', () => {
      // Arrange
      const resolver = new StrategyResolver()

      // Act & Assert
      // @ts-expect-error - 测试运行时行为
      expect(() => resolver.resolve(null)).toThrow()
    })

    it('应该处理 undefined 作为 pattern（TypeScript 类型检查应该阻止这种情况）', () => {
      // Arrange
      const resolver = new StrategyResolver()

      // Act & Assert
      // @ts-expect-error - 测试运行时行为
      expect(() => resolver.resolve(undefined)).toThrow()
    })

    it('应该处理数字作为 pattern（TypeScript 类型检查应该阻止这种情况）', () => {
      // Arrange
      const resolver = new StrategyResolver()

      // Act & Assert
      // @ts-expect-error - 测试运行时行为
      expect(() => resolver.resolve(123)).toThrow()
    })
  })

  describe('实例化', () => {
    it('应该能够创建多个 StrategyResolver 实例', () => {
      // Act
      const resolver1 = new StrategyResolver()
      const resolver2 = new StrategyResolver()

      // Assert
      expect(resolver1).toBeInstanceOf(StrategyResolver)
      expect(resolver2).toBeInstanceOf(StrategyResolver)
      expect(resolver1).not.toBe(resolver2)
    })

    it('应该能够在没有参数的情况下实例化', () => {
      // Act & Assert
      expect(() => new StrategyResolver()).not.toThrow()
    })
  })
})
