/**
 * 验证规则接口
 */
export interface ValidationRule {
  required?: boolean
  minLength?: number
  maxLength?: number
  pattern?: RegExp
  async?: boolean
  uniqueField?: string
  messages: {
    required?: string
    minLength?: string
    maxLength?: string
    pattern?: string
    notExists?: string
    duplicate?: string
    [key: string]: string | undefined
  }
}

/**
 * 验证规则配置类型
 */
export interface ValidationRules {
  pageName: ValidationRule
  businessType: ValidationRule
  tabs: ValidationRule
  tabName: ValidationRule
  fields: ValidationRule
}

/**
 * 验证规则配置（带类型）
 */
export const VALIDATION_RULES: ValidationRules = {
  // 页面名称验证规则
  pageName: {
    required: true,
    minLength: 1,
    maxLength: 50,
    pattern: /^[\u4e00-\u9fa5a-zA-Z0-9_-]+$/,
    messages: {
      required: '页面名称不能为空',
      minLength: '页面名称至少需要1个字符',
      maxLength: '页面名称不能超过50个字符',
      pattern: '页面名称只能包含中文、英文、数字、下划线和横线'
    }
  },
  
  // 业务类型验证规则
  businessType: {
    required: true,
    async: true,
    messages: {
      required: '业务类型不能为空',
      notExists: '业务类型"{value}"不存在，请选择有效的业务类型'
    }
  },
  
  // Tab 验证规则
  tabs: {
    required: true,
    minLength: 1,
    uniqueField: 'name',
    messages: {
      required: '至少需要配置1个Tab',
      minLength: '至少需要配置1个Tab',
      duplicate: 'Tab名称"{value}"重复，请使用不同的名称'
    }
  },
  
  // Tab 名称验证规则
  tabName: {
    required: true,
    minLength: 1,
    maxLength: 20,
    pattern: /^[\u4e00-\u9fa5a-zA-Z0-9_-]+$/,
    messages: {
      required: 'Tab名称不能为空',
      minLength: 'Tab名称至少需要1个字符',
      maxLength: 'Tab名称不能超过20个字符',
      pattern: 'Tab名称只能包含中文、英文、数字、下划线和横线'
    }
  },
  
  // 字段验证规则
  fields: {
    required: true,
    minLength: 1,
    messages: {
      required: '至少需要选择1个显示字段',
      minLength: '至少需要选择1个显示字段'
    }
  }
}

/**
 * 验证错误详情
 */
export interface ValidationError {
  field: string
  rule: string
  message: string
  value?: any
}

