/**
 * DataSanitizer 单元测试
 */
import { describe, it, expect } from 'vitest'
import { DataSanitizer } from '../../utils/dataSanitizer'

describe('DataSanitizer', () => {
  describe('sanitizeString', () => {
    it('应该去除首尾空格', () => {
      expect(DataSanitizer.sanitizeString('  hello  ')).toBe('hello')
    })

    it('应该将多个空格替换为单个', () => {
      expect(DataSanitizer.sanitizeString('hello    world')).toBe('hello world')
    })

    it('应该去除零宽字符', () => {
      const textWithZeroWidth = 'hello\u200B\u200C\u200D\uFEFFworld'
      expect(DataSanitizer.sanitizeString(textWithZeroWidth)).toBe('hello world')
    })

    it('应该处理空字符串', () => {
      expect(DataSanitizer.sanitizeString('')).toBe('')
      expect(DataSanitizer.sanitizeString(null as any)).toBe('')
      expect(DataSanitizer.sanitizeString(undefined as any)).toBe('')
    })
  })

  describe('sanitizeObject', () => {
    it('应该清洗对象中的所有字符串', () => {
      const obj = {
        name: '  hello  ',
        description: 'test    description',
        count: 10
      }
      
      const result = DataSanitizer.sanitizeObject(obj)
      
      expect(result.name).toBe('hello')
      expect(result.description).toBe('test description')
      expect(result.count).toBe(10)
    })

    it('应该清洗嵌套对象', () => {
      const obj = {
        user: {
          name: '  john  ',
          email: '  john@example.com  '
        },
        count: 5
      }
      
      const result = DataSanitizer.sanitizeObject(obj)
      
      expect(result.user.name).toBe('john')
      expect(result.user.email).toBe('john@example.com')
      expect(result.count).toBe(5)
    })

    it('应该清洗数组中的字符串', () => {
      const obj = {
        tags: ['  tag1  ', '  tag2  ', 'tag3'],
        count: 3
      }
      
      const result = DataSanitizer.sanitizeObject(obj)
      
      expect(result.tags).toEqual(['tag1', 'tag2', 'tag3'])
      expect(result.count).toBe(3)
    })
  })

  describe('sanitizeArray', () => {
    it('应该清洗数组中的字符串', () => {
      const arr = ['  hello  ', '  world  ', 'test']
      const result = DataSanitizer.sanitizeArray(arr)
      
      expect(result).toEqual(['hello', 'world', 'test'])
    })

    it('应该清洗数组中的对象', () => {
      const arr = [
        { name: '  item1  ', value: 1 },
        { name: '  item2  ', value: 2 }
      ]
      
      const result = DataSanitizer.sanitizeArray(arr)
      
      expect(result[0].name).toBe('item1')
      expect(result[1].name).toBe('item2')
    })
  })
})




















