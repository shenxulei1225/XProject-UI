/**
 * 数据清洗工具
 */
export class DataSanitizer {
  /**
   * 清洗字符串
   * @param value 原始字符串
   * @returns 清洗后的字符串
   */
  static sanitizeString(value: string): string {
    if (!value) return ''
    
    return value
      .trim() // 去除首尾空格
      .replace(/\s+/g, ' ') // 多个空格替换为单个
      .replace(/[\u200B-\u200D\uFEFF]/g, '') // 去除零宽字符
  }

  /**
   * 清洗对象
   * @param obj 原始对象
   * @returns 清洗后的对象
   */
  static sanitizeObject<T extends Record<string, any>>(obj: T): T {
    const result = {} as T
    
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string') {
        result[key as keyof T] = this.sanitizeString(value) as any
      } else if (Array.isArray(value)) {
        result[key as keyof T] = value.map(item => 
          typeof item === 'object' && item !== null 
            ? this.sanitizeObject(item) 
            : (typeof item === 'string' ? this.sanitizeString(item) : item)
        ) as any
      } else if (typeof value === 'object' && value !== null) {
        result[key as keyof T] = this.sanitizeObject(value) as any
      } else {
        result[key as keyof T] = value
      }
    }
    
    return result
  }

  /**
   * 清洗数组
   * @param arr 原始数组
   * @returns 清洗后的数组
   */
  static sanitizeArray<T>(arr: T[]): T[] {
    return arr.map(item => {
      if (typeof item === 'string') {
        return this.sanitizeString(item) as any
      } else if (typeof item === 'object' && item !== null) {
        return this.sanitizeObject(item as any) as any
      }
      return item
    })
  }
}




















