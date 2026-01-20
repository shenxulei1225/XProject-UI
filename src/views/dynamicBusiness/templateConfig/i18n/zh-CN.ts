/**
 * 页面模板可视化配置界面 - 中文语言包
 */
export default {
  // 基础信息
  'config.form.pageName': '页面名称',
  'config.form.pageName.placeholder': '请输入页面名称（1-50个字符）',
  'config.form.businessType': '业务类型',
  'config.form.businessType.placeholder': '请选择业务类型',
  
  // Tab配置
  'config.form.tabs': 'Tab列表',
  'config.form.tabs.add': '添加Tab',
  'config.form.tabs.edit': '编辑',
  'config.form.tabs.delete': '删除',
  'config.form.tabs.default': '默认Tab',
  'config.form.tabs.pattern': '模式',
  'config.form.tabs.businessType': '业务类型',
  'config.form.tabs.displayOrder': '显示顺序',
  
  // 字段配置
  'config.form.fields': '显示字段',
  
  // Tab编辑对话框
  'config.tabDialog.add': '添加Tab',
  'config.tabDialog.edit': '编辑Tab',
  'config.tabDialog.name': 'Tab名称',
  'config.tabDialog.name.placeholder': '请输入Tab名称（1-20个字符）',
  'config.tabDialog.pattern': '架构模式',
  'config.tabDialog.pattern.placeholder': '请选择架构模式',
  'config.tabDialog.leftTreeBusinessType': '业务类型',
  'config.tabDialog.leftTreeBusinessType.placeholder': '请选择业务类型（可选）',
  'config.tabDialog.leftTreeBusinessType.tip': '如果不选择，将使用页面的业务类型',
  
  // 架构模式选项
  'config.pattern.A': '模式A - 纯分类树',
  'config.pattern.B': '模式B - 分类+模型混合树',
  'config.pattern.C': '模式C - 分类即实体',
  'config.pattern.D': '模式D - 自定义模式',
  
  // 验证错误消息
  'validation.pageName.required': '页面名称不能为空',
  'validation.pageName.minLength': '页面名称至少需要1个字符',
  'validation.pageName.maxLength': '页面名称不能超过50个字符',
  'validation.pageName.pattern': '页面名称只能包含中文、英文、数字、下划线和横线',
  'validation.businessType.required': '业务类型不能为空',
  'validation.businessType.notExists': '业务类型"{value}"不存在，请选择有效的业务类型',
  'validation.tabs.required': '至少需要配置1个Tab',
  'validation.tabs.duplicate': 'Tab名称"{value}"重复，请使用不同的名称',
  'validation.tabName.required': 'Tab名称不能为空',
  'validation.tabName.minLength': 'Tab名称至少需要1个字符',
  'validation.tabName.maxLength': 'Tab名称不能超过20个字符',
  'validation.tabName.pattern': 'Tab名称只能包含中文、英文、数字、下划线和横线',
  'validation.fields.required': '至少需要选择1个显示字段',
  
  // 错误消息
  'error.network.title': '网络连接失败',
  'error.network.message': '无法连接到服务器，请检查网络连接后重试',
  'error.validation.title': '配置验证失败',
  'error.validation.message': '您的配置不符合要求，请检查后重试',
  'error.business.title': '操作失败',
  'error.business.message': '操作未能完成，请稍后重试',
  'error.system.title': '系统错误',
  'error.system.message': '系统出现异常，请稍后重试',
  'error.timeout.title': '请求超时',
  'error.timeout.message': '服务器响应超时，请稍后重试',
  'error.permission.title': '权限不足',
  'error.permission.message': '您没有权限执行此操作',
  
  // 成功消息
  'success.tab.added': 'Tab添加成功',
  'success.tab.edited': 'Tab编辑成功',
  'success.tab.deleted': 'Tab删除成功',
  'success.tab.sorted': 'Tab顺序已更新',
  'success.page.created': '页面创建成功',
  
  // 提示消息
  'message.tab.delete.warning': '没有可删除的Tab',
  'message.tab.delete.last': '至少需要保留一个Tab',
  'message.tab.index.invalid': 'Tab索引无效',
  'message.tab.edit.warning': '没有可编辑的Tab',
  
  // 预览
  'preview.title': '实时预览',
  'preview.pageName': '页面名称',
  'preview.tabs.empty': '暂无 Tab 配置',
  'preview.fields.empty': '暂无字段配置',
  'preview.tree': '分类树',
  'preview.table': '数据表格',
  
  // 按钮
  'button.cancel': '取消',
  'button.confirm': '确定',
  'button.apply': '应用模板',
  'button.retry': '重试',
  'button.refresh': '刷新',
  
  // 建议
  'suggestion.network': '检查网络连接是否正常',
  'suggestion.refresh': '刷新页面重试',
  'suggestion.contact': '联系系统管理员',
  'suggestion.checkFields': '检查必填字段是否填写',
  'suggestion.checkFormat': '检查字段格式是否正确',
  'suggestion.viewErrors': '查看详细错误提示'
}




















