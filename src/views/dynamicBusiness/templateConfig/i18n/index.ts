/**
 * 国际化配置
 * 
 * 注意：当前项目可能使用不同的i18n方案
 * 这里提供一个基础结构，需要根据项目实际情况调整
 */

import zhCN from './zh-CN'

/**
 * 语言包类型
 */
export type LocaleMessages = typeof zhCN

/**
 * 支持的语言
 */
export type SupportedLocale = 'zh-CN' | 'en-US'

/**
 * 语言包映射
 */
const messages: Record<SupportedLocale, LocaleMessages> = {
  'zh-CN': zhCN,
  'en-US': zhCN // 暂时使用中文，后续可以添加英文翻译
}

/**
 * 获取语言包
 * @param locale 语言代码
 * @returns 语言包对象
 */
export function getMessages(locale: SupportedLocale = 'zh-CN'): LocaleMessages {
  return messages[locale] || messages['zh-CN']
}

/**
 * 翻译函数（简化版）
 * 如果项目已集成vue-i18n，应该使用项目的i18n方案
 * 
 * @param key 翻译键
 * @param params 参数对象
 * @returns 翻译后的文本
 */
export function t(key: string, params?: Record<string, string>): string {
  const messages = getMessages()
  let text = (messages as any)[key] || key
  
  // 替换参数
  if (params) {
    Object.entries(params).forEach(([paramKey, value]) => {
      text = text.replace(`{${paramKey}}`, value)
    })
  }
  
  return text
}

/**
 * 导出语言包
 */
export { zhCN }
export default messages




















