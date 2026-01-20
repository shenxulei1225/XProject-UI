/**
 * 错误消息配置
 * 
 * 提供用户友好的错误消息，替代技术化的错误提示
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/CODE_REVIEW_REPORT.md
 */

/**
 * 错误消息映射
 */
export const ERROR_MESSAGES: Record<string, string> = {
  // 配置解析错误
  CONFIG_PARSE_ERROR: '页面配置格式错误，请联系管理员',
  PAGE_TYPE_MISSING: '页面类型配置缺失，请联系管理员',
  VIEW_PATTERN_MISSING: '视图模式配置缺失，请联系管理员',
  
  // 数据加载错误
  DATA_LOAD_ERROR: '数据加载失败，请稍后重试',
  TREE_DATA_LOAD_ERROR: '分类树数据加载失败，请稍后重试',
  ENTITY_LIST_LOAD_ERROR: '实体列表加载失败，请稍后重试',
  
  // 组件渲染错误
  COMPONENT_RENDER_ERROR: '页面渲染失败，请刷新页面',
  COMPONENT_LOAD_ERROR: '组件加载失败，请刷新页面',
  
  // 视图切换错误
  VIEW_SWITCH_ERROR: '视图切换失败，请稍后重试',
  
  // 通用错误
  UNKNOWN_ERROR: '发生未知错误，请刷新页面重试',
  NETWORK_ERROR: '网络连接失败，请检查网络后重试',
  TIMEOUT_ERROR: '请求超时，请稍后重试'
}

/**
 * 获取错误消息
 * @param errorKey 错误键
 * @param defaultMessage 默认消息（如果错误键不存在）
 * @returns 错误消息
 */
export function getErrorMessage(errorKey: string, defaultMessage?: string): string {
  return ERROR_MESSAGES[errorKey] || defaultMessage || ERROR_MESSAGES.UNKNOWN_ERROR
}

/**
 * 从错误对象中提取用户友好的消息
 * @param error 错误对象
 * @returns 用户友好的错误消息
 */
export function extractUserFriendlyMessage(error: Error | unknown): string {
  if (!error) {
    return ERROR_MESSAGES.UNKNOWN_ERROR
  }
  
  if (error instanceof Error) {
    const message = error.message
    
    // 检查是否是已知的错误类型
    if (message.includes('pageType')) {
      return ERROR_MESSAGES.PAGE_TYPE_MISSING
    }
    
    if (message.includes('pattern')) {
      return ERROR_MESSAGES.VIEW_PATTERN_MISSING
    }
    
    if (message.includes('网络') || message.includes('network') || message.includes('fetch')) {
      return ERROR_MESSAGES.NETWORK_ERROR
    }
    
    if (message.includes('超时') || message.includes('timeout')) {
      return ERROR_MESSAGES.TIMEOUT_ERROR
    }
    
    if (message.includes('解析') || message.includes('parse')) {
      return ERROR_MESSAGES.CONFIG_PARSE_ERROR
    }
    
    // 如果消息已经是用户友好的，直接返回
    if (Object.values(ERROR_MESSAGES).includes(message)) {
      return message
    }
    
    // 否则返回通用错误消息
    return ERROR_MESSAGES.UNKNOWN_ERROR
  }
  
  return ERROR_MESSAGES.UNKNOWN_ERROR
}




















