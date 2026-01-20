/**
 * 错误类型
 */
export enum ErrorType {
  NETWORK = 'network',
  VALIDATION = 'validation',
  BUSINESS = 'business',
  SYSTEM = 'system',
  TIMEOUT = 'timeout',
  PERMISSION = 'permission'
}

/**
 * 错误消息配置
 */
export const ERROR_MESSAGES = {
  // 网络错误
  [ErrorType.NETWORK]: {
    title: '网络连接失败',
    message: '无法连接到服务器，请检查网络连接后重试',
    suggestions: [
      '检查网络连接是否正常',
      '刷新页面重试',
      '联系系统管理员'
    ],
    icon: 'network-error'
  },

  // 验证错误
  [ErrorType.VALIDATION]: {
    title: '配置验证失败',
    message: '您的配置不符合要求，请检查后重试',
    suggestions: [
      '检查必填字段是否填写',
      '检查字段格式是否正确',
      '查看详细错误提示'
    ],
    icon: 'validation-error'
  },

  // 业务错误
  [ErrorType.BUSINESS]: {
    title: '操作失败',
    message: '操作未能完成，请稍后重试',
    suggestions: [
      '检查配置是否正确',
      '稍后重试',
      '联系系统管理员'
    ],
    icon: 'business-error'
  },

  // 系统错误
  [ErrorType.SYSTEM]: {
    title: '系统错误',
    message: '系统出现异常，请稍后重试',
    suggestions: [
      '刷新页面重试',
      '清除浏览器缓存',
      '联系系统管理员'
    ],
    icon: 'system-error'
  },

  // 超时错误
  [ErrorType.TIMEOUT]: {
    title: '请求超时',
    message: '服务器响应超时，请稍后重试',
    suggestions: [
      '检查网络连接',
      '稍后重试',
      '联系系统管理员'
    ],
    icon: 'timeout-error'
  },

  // 权限错误
  [ErrorType.PERMISSION]: {
    title: '权限不足',
    message: '您没有权限执行此操作',
    suggestions: [
      '联系系统管理员申请权限',
      '使用有权限的账号登录'
    ],
    icon: 'permission-error'
  }
}

/**
 * 具体错误场景消息
 */
export const SCENARIO_ERROR_MESSAGES: Record<string, {
  type: ErrorType
  title: string
  message: string
  suggestions: string[]
}> = {
  // 模板加载失败
  'template-load-failed': {
    type: ErrorType.NETWORK,
    title: '模板加载失败',
    message: '无法加载页面模板，请刷新页面重试',
    suggestions: [
      '刷新页面',
      '检查网络连接',
      '清除浏览器缓存'
    ]
  },

  // 模板应用失败
  'template-apply-failed': {
    type: ErrorType.BUSINESS,
    title: '页面创建失败',
    message: '无法创建页面配置，请检查配置后重试',
    suggestions: [
      '检查页面名称是否重复',
      '检查业务类型是否存在',
      '检查Tab配置是否正确'
    ]
  },

  // 业务类型不存在
  'business-type-not-exists': {
    type: ErrorType.VALIDATION,
    title: '业务类型不存在',
    message: '您选择的业务类型不存在，请选择有效的业务类型',
    suggestions: [
      '从下拉列表中选择业务类型',
      '联系管理员添加新的业务类型'
    ]
  },

  // 配置验证失败
  'config-validation-failed': {
    type: ErrorType.VALIDATION,
    title: '配置验证失败',
    message: '您的配置不符合要求，请根据提示修改',
    suggestions: [
      '查看红色标记的错误字段',
      '根据错误提示修改配置',
      '参考模板示例'
    ]
  },

  // 权限不足
  'permission-denied': {
    type: ErrorType.PERMISSION,
    title: '权限不足',
    message: '您没有权限创建页面配置',
    suggestions: [
      '联系系统管理员申请权限',
      '使用管理员账号登录'
    ]
  }
}




















