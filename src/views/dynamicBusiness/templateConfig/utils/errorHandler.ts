import { ElMessage, ElMessageBox } from 'element-plus'
import { ERROR_MESSAGES, SCENARIO_ERROR_MESSAGES, ErrorType } from '../config/errorMessages'

/**
 * 错误信息
 */
export interface ErrorInfo {
  type: ErrorType
  title: string
  message: string
  suggestions: string[]
  icon?: string
  detail?: any
}

/**
 * 错误日志数据
 */
interface ErrorLogData {
  timestamp: string
  type: ErrorType
  title: string
  message: string
  detail?: any
  context?: any
  userAgent?: string
  url?: string
}

/**
 * 错误日志记录器
 */
export class ErrorLogger {
  /**
   * 记录错误
   */
  static log(errorInfo: ErrorInfo, context?: any): void {
    const logData: ErrorLogData = {
      timestamp: new Date().toISOString(),
      type: errorInfo.type,
      title: errorInfo.title,
      message: errorInfo.message,
      detail: errorInfo.detail,
      context,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
      url: typeof window !== 'undefined' ? window.location.href : undefined
    }

    // 控制台输出（开发环境）
    if (import.meta.env.DEV) {
      console.error('[ErrorLogger]', logData)
    }

    // 发送到日志服务
    this.sendToLogService(logData).catch(err => {
      console.error('发送错误日志失败:', err)
    })

    // 本地存储（用于离线分析）
    this.saveToLocalStorage(logData)
  }

  /**
   * 发送到日志服务
   */
  private static async sendToLogService(logData: ErrorLogData): Promise<void> {
    try {
      // 检查是否有日志服务API
      const logApiUrl = import.meta.env.VITE_LOG_API_URL || '/api/logs/error'
      
      await fetch(logApiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(logData)
      })
    } catch (error) {
      // 静默失败，避免影响用户体验
      console.error('发送错误日志失败:', error)
    }
  }

  /**
   * 保存到本地存储
   */
  private static saveToLocalStorage(logData: ErrorLogData): void {
    try {
      if (typeof localStorage === 'undefined') {
        return
      }

      const logs = JSON.parse(localStorage.getItem('error_logs') || '[]') as ErrorLogData[]
      logs.push(logData)
      
      // 只保留最近100条
      if (logs.length > 100) {
        logs.shift()
      }
      
      localStorage.setItem('error_logs', JSON.stringify(logs))
    } catch (error) {
      console.error('保存错误日志失败:', error)
    }
  }

  /**
   * 获取本地错误日志
   */
  static getLocalLogs(): ErrorLogData[] {
    try {
      if (typeof localStorage === 'undefined') {
        return []
      }
      return JSON.parse(localStorage.getItem('error_logs') || '[]') as ErrorLogData[]
    } catch (error) {
      console.error('获取错误日志失败:', error)
      return []
    }
  }

  /**
   * 清除本地错误日志
   */
  static clearLocalLogs(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('error_logs')
      }
    } catch (error) {
      console.error('清除错误日志失败:', error)
    }
  }
}

/**
 * 错误处理器
 */
export class ErrorHandler {
  /**
   * 处理错误
   */
  static handle(error: any, scenario?: string, context?: any): void {
    const errorInfo = this.parseError(error, scenario)
    
    // 记录错误日志
    ErrorLogger.log(errorInfo, context)
    
    // 显示错误
    this.showError(errorInfo)
  }

  /**
   * 解析错误
   */
  static parseError(error: any, scenario?: string): ErrorInfo {
    // 场景错误
    if (scenario && SCENARIO_ERROR_MESSAGES[scenario]) {
      const scenarioError = SCENARIO_ERROR_MESSAGES[scenario]
      return {
        type: scenarioError.type,
        title: scenarioError.title,
        message: scenarioError.message,
        suggestions: scenarioError.suggestions,
        detail: error
      }
    }

    // HTTP 错误
    if (error.response) {
      return this.parseHttpError(error.response)
    }

    // 网络错误
    if (error.message === 'Network Error' || error.message?.includes('Network')) {
      return {
        type: ErrorType.NETWORK,
        ...ERROR_MESSAGES[ErrorType.NETWORK],
        detail: error
      }
    }

    // 超时错误
    if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      return {
        type: ErrorType.TIMEOUT,
        ...ERROR_MESSAGES[ErrorType.TIMEOUT],
        detail: error
      }
    }

    // 默认系统错误
    return {
      type: ErrorType.SYSTEM,
      ...ERROR_MESSAGES[ErrorType.SYSTEM],
      detail: error
    }
  }

  /**
   * 解析 HTTP 错误
   */
  static parseHttpError(response: any): ErrorInfo {
    const status = response.status
    const data = response.data

    // 权限错误
    if (status === 403) {
      return {
        type: ErrorType.PERMISSION,
        ...ERROR_MESSAGES[ErrorType.PERMISSION],
        detail: response
      }
    }

    // 业务错误（400 或其他业务相关错误）
    if ((status === 400 || status === 500) && data && data.msg) {
      return {
        type: ErrorType.BUSINESS,
        title: '操作失败',
        message: data.msg || '操作未能完成，请稍后重试',
        suggestions: [
          data.msg?.includes('重复') ? '检查页面名称是否重复' : '检查配置是否正确',
          data.msg?.includes('业务类型') ? '检查业务类型是否存在' : '检查Tab配置是否正确',
          '查看控制台获取详细错误信息',
          '稍后重试'
        ],
        detail: response
      }
    }

    // 服务器错误
    if (status >= 500) {
      return {
        type: ErrorType.SYSTEM,
        title: '服务器错误',
        message: '服务器出现异常，请稍后重试',
        suggestions: ['稍后重试', '联系系统管理员'],
        detail: response
      }
    }

    // 默认错误
    return {
      type: ErrorType.SYSTEM,
      ...ERROR_MESSAGES[ErrorType.SYSTEM],
      detail: response
    }
  }

  /**
   * 显示错误
   */
  static showError(errorInfo: ErrorInfo): void {
    // 简单错误：使用 ElMessage
    if (errorInfo.type === ErrorType.VALIDATION) {
      ElMessage.error({
        message: errorInfo.message,
        duration: 3000
      })
      return
    }

    // 复杂错误：使用 ElMessageBox
    const suggestionHtml = errorInfo.suggestions
      .map(s => `<li>${s}</li>`)
      .join('')

    ElMessageBox.alert(
      `
        <div class="error-detail">
          <p class="error-message">${errorInfo.message}</p>
          <div class="error-suggestions">
            <p><strong>建议：</strong></p>
            <ul>${suggestionHtml}</ul>
          </div>
        </div>
      `,
      errorInfo.title,
      {
        dangerouslyUseHTMLString: true,
        type: 'error',
        confirmButtonText: '我知道了'
      }
    )
  }

  /**
   * 显示简单错误提示
   */
  static showSimpleError(message: string): void {
    ElMessage.error({
      message,
      duration: 3000
    })
  }

  /**
   * 显示成功提示
   */
  static showSuccess(message: string): void {
    ElMessage.success({
      message,
      duration: 2000
    })
  }
}

