/**
 * 告警管理模块 - 类型定义
 * 
 * 定义告警、规则、联动相关的 TypeScript 类型
 */

// ======================= 告警级别枚举 =======================
export enum AlarmLevelEnum {
  INFO = 'INFO',           // 信息
  WARNING = 'WARNING',     // 警告
  CRITICAL = 'CRITICAL',   // 严重
  EMERGENCY = 'EMERGENCY'  // 紧急
}

// ======================= 告警状态枚举 =======================
export enum AlarmStatusEnum {
  PENDING = 'PENDING',           // 待确认
  ACKNOWLEDGED = 'ACKNOWLEDGED', // 已确认
  HANDLING = 'HANDLING',         // 处理中
  CLOSED = 'CLOSED'              // 已关闭
}

// ======================= 告警来源枚举 =======================
export enum AlarmSourceEnum {
  SYSTEM = 'SYSTEM',   // 系统自动
  MANUAL = 'MANUAL'    // 人工上报
}

// ======================= 联动执行状态枚举 =======================
export enum LinkageExecutionStatusEnum {
  PENDING = 'PENDING',       // 待执行
  EXECUTING = 'EXECUTING',   // 执行中
  SUCCESS = 'SUCCESS',       // 成功
  FAILED = 'FAILED',         // 失败
  RETRY = 'RETRY'            // 重试中
}

// ======================= WebSocket 消息类型常量 =======================
export const WebSocketMessageTypeConstants = {
  /** 新告警推送 */
  ALARM_NEW: 'alarm-new',
  /** 告警状态更新推送 */
  ALARM_STATUS_UPDATE: 'alarm-status-update',
  /** 告警升级推送 */
  ALARM_ESCALATION: 'alarm-escalation',
  /** 联动执行结果推送 */
  LINKAGE_EXECUTION_RESULT: 'linkage-execution-result',
  /** 联动需要人工介入推送 */
  LINKAGE_MANUAL_INTERVENTION: 'linkage-manual-intervention'
}

// ======================= 告警响应 VO =======================
export interface AlarmRespVO {
  /** 告警ID */
  id: number
  /** 告警编码 */
  alarmCode: string
  /** 告警类型ID */
  alarmTypeId: number
  /** 告警分类ID */
  alarmCategoryId: number
  /** 告警模型ID */
  alarmModelId: number
  /** 告警类型路径 */
  alarmTypePath?: string
  /** 告警级别 */
  alarmLevel: string
  /** 告警状态 */
  alarmStatus: string
  /** 告警来源 */
  alarmSource: string
  /** 告警内容 */
  alarmContent: string
  /** 关联设备ID */
  deviceId?: number
  /** 设备名称 */
  deviceName?: string
  /** 位置ID */
  locationId?: number
  /** 位置名称 */
  locationName?: string
  /** 触发值 */
  triggerValue?: string
  /** 阈值 */
  thresholdValue?: string
  /** 触发次数 */
  triggerCount?: number
  /** 升级级别 */
  escalationLevel?: number
  /** 持续时长（秒） */
  durationSeconds?: number
  /** 创建时间 */
  createTime: string
  /** 确认时间 */
  acknowledgeTime?: string
  /** 确认人姓名 */
  acknowledgeUserName?: string
  /** 处理时间 */
  handleTime?: string
  /** 处理人姓名 */
  handleUserName?: string
  /** 处理措施 */
  handleMeasure?: string
  /** 关闭时间 */
  closeTime?: string
  /** 关闭人姓名 */
  closeUserName?: string
  /** 关闭原因 */
  closeReason?: string
}

// ======================= 告警 WebSocket 消息 =======================
export interface AlarmWebSocketMessage {
  /** 告警ID */
  id: number
  /** 告警编码 */
  alarmCode: string
  /** 告警类型路径 */
  alarmTypePath?: string
  /** 告警级别 */
  alarmLevel: string
  /** 告警状态 */
  alarmStatus: string
  /** 告警来源 */
  alarmSource: string
  /** 告警内容 */
  alarmContent: string
  /** 设备名称 */
  deviceName?: string
  /** 位置名称 */
  locationName?: string
  /** 触发值 */
  triggerValue?: string
  /** 阈值 */
  thresholdValue?: string
  /** 触发次数 */
  triggerCount?: number
  /** 升级级别 */
  escalationLevel?: number
  /** 持续时长（秒） */
  durationSeconds?: number
  /** 创建时间 */
  createTime: string
  /** 更新时间 */
  updateTime?: string
  /** 操作类型 */
  operationType?: string
  /** 操作人姓名 */
  operatorName?: string
  /** 操作时间 */
  operationTime?: string
  /** 操作备注 */
  operationRemark?: string
}

// ======================= 联动执行 WebSocket 消息 =======================
export interface LinkageExecutionWebSocketMessage {
  /** 执行记录ID */
  id: number
  /** 告警ID */
  alarmId: number
  /** 联动规则ID */
  linkageRuleId: number
  /** 动作类型 */
  actionType: string
  /** 目标设备ID */
  targetDeviceId?: number
  /** 目标设备名称 */
  targetDeviceName?: string
  /** 执行状态 */
  executionStatus: string
  /** 重试次数 */
  retryCount?: number
  /** 执行结果 */
  executionResult?: string
  /** 错误信息 */
  errorMessage?: string
  /** 是否需要人工介入 */
  manualIntervention?: boolean
  /** 开始时间 */
  startTime?: string
  /** 结束时间 */
  endTime?: string
  /** 执行耗时（毫秒） */
  durationMs?: number
}

// ======================= WebSocket 消息包装 =======================
export interface WebSocketMessageWrapper<T = unknown> {
  /** 消息类型 */
  type: string
  /** 消息数据 */
  data: T
  /** 时间戳 */
  timestamp: number
}

// ======================= 告警上报请求 VO =======================
export interface AlarmReportReqVO {
  /** 告警类型ID */
  alarmTypeId: number
  /** 告警级别 */
  alarmLevel: string
  /** 告警内容 */
  alarmContent: string
  /** 关联设备ID */
  deviceId: number
  /** 位置ID */
  locationId: number
  /** 附件列表 */
  attachments?: AlarmAttachmentVO[]
}

// ======================= 告警附件 VO =======================
export interface AlarmAttachmentVO {
  /** 文件名 */
  fileName: string
  /** 文件路径 */
  filePath: string
  /** 文件类型：IMAGE/VIDEO */
  fileType: string
  /** 文件大小（字节） */
  fileSize: number
}

// ======================= 告警统计响应 VO =======================
export interface AlarmStatisticsRespVO {
  /** 总告警数 */
  totalCount: number
  /** 待确认数 */
  pendingCount: number
  /** 已确认数 */
  acknowledgedCount: number
  /** 处理中数 */
  handlingCount: number
  /** 已关闭数 */
  closedCount: number
  /** 信息级别数 */
  infoCount: number
  /** 警告级别数 */
  warningCount: number
  /** 严重级别数 */
  criticalCount: number
  /** 紧急级别数 */
  emergencyCount: number
  /** 今日新增数 */
  todayNewCount: number
  /** 今日处理数 */
  todayHandledCount: number
}

// ======================= 告警规则类型枚举 =======================
export enum AlarmRuleTypeEnum {
  THRESHOLD = 'THRESHOLD',       // 阈值告警
  RATE = 'RATE',                 // 变化率告警
  PATTERN = 'PATTERN',           // 异常模式告警
  COMBINATION = 'COMBINATION'    // 组合条件告警
}

// ======================= 告警规则响应 VO =======================
export interface AlarmRuleRespVO {
  /** 规则ID */
  id: number
  /** 规则名称 */
  ruleName: string
  /** 规则编码 */
  ruleCode: string
  /** 规则类型 */
  ruleType: string
  /** 告警类型ID */
  alarmTypeId: number
  /** 告警分类ID */
  alarmCategoryId: number
  /** 告警模型ID */
  alarmModelId: number
  /** 告警级别 */
  alarmLevel: string
  /** 适用设备类型 */
  deviceType?: string
  /** 条件表达式（JSON格式） */
  conditionExpression: string
  /** 告警内容模板 */
  alarmContentTemplate?: string
  /** 是否启用 */
  enabled: boolean
  /** 优先级 */
  priority?: number
  /** 规则描述 */
  description?: string
  /** 创建时间 */
  createTime: string
  /** 更新时间 */
  updateTime: string
}

// ======================= 告警规则创建请求 VO =======================
export interface AlarmRuleCreateReqVO {
  /** 规则名称 */
  ruleName: string
  /** 规则编码 */
  ruleCode: string
  /** 规则类型 */
  ruleType: string
  /** 告警类型ID */
  alarmTypeId: number
  /** 告警分类ID */
  alarmCategoryId: number
  /** 告警模型ID */
  alarmModelId: number
  /** 告警级别 */
  alarmLevel: string
  /** 适用设备类型 */
  deviceType?: string
  /** 条件表达式（JSON格式） */
  conditionExpression: string
  /** 告警内容模板 */
  alarmContentTemplate?: string
  /** 是否启用 */
  enabled?: boolean
  /** 优先级 */
  priority?: number
  /** 规则描述 */
  description?: string
}

// ======================= 告警规则更新请求 VO =======================
export interface AlarmRuleUpdateReqVO extends AlarmRuleCreateReqVO {
  /** 规则ID */
  id: number
}

// ======================= 告警规则分页查询请求 VO =======================
export interface AlarmRulePageReqVO {
  /** 页码 */
  pageNo: number
  /** 每页条数 */
  pageSize: number
  /** 规则名称 */
  ruleName?: string
  /** 规则编码 */
  ruleCode?: string
  /** 规则类型 */
  ruleType?: string
  /** 告警类型ID */
  alarmTypeId?: number
  /** 告警分类ID */
  alarmCategoryId?: number
  /** 告警级别 */
  alarmLevel?: string
  /** 是否启用 */
  enabled?: boolean
}

// ======================= 告警规则测试请求 VO =======================
export interface AlarmRuleTestReqVO {
  /** 规则ID（测试已有规则时使用） */
  ruleId?: number
  /** 规则类型 */
  ruleType: string
  /** 条件表达式（JSON格式） */
  conditionExpression: string
  /** 测试数据（JSON格式） */
  testData: string
}

// ======================= 告警规则测试响应 VO =======================
export interface AlarmRuleTestRespVO {
  /** 是否匹配 */
  matched: boolean
  /** 匹配结果说明 */
  matchResult?: string
  /** 生成的告警内容 */
  generatedAlarmContent?: string
  /** 告警级别 */
  alarmLevel?: string
  /** 执行耗时（毫秒） */
  executionTimeMs?: number
  /** 错误信息（如果有） */
  errorMessage?: string
}


// ======================= 联动动作类型枚举 =======================
export enum LinkageActionTypeEnum {
  NOTIFICATION = 'NOTIFICATION',       // 发送通知
  WORK_ORDER = 'WORK_ORDER',           // 创建工单
  DEVICE_CONTROL = 'DEVICE_CONTROL',   // 设备控制
  VIDEO_LINKAGE = 'VIDEO_LINKAGE',     // 视频联动
  ACCESS_CONTROL = 'ACCESS_CONTROL',   // 门禁控制
  FIRE_CONTROL = 'FIRE_CONTROL',       // 消防控制
  SCRIPT = 'SCRIPT',                   // 执行脚本
  API_CALL = 'API_CALL'                // 调用API
}

// ======================= 联动执行模式枚举 =======================
export enum LinkageExecutionModeEnum {
  SERIAL = 'SERIAL',     // 串行执行
  PARALLEL = 'PARALLEL'  // 并行执行
}

// ======================= 联动规则响应 VO =======================
export interface LinkageRuleRespVO {
  /** 规则ID */
  id: number
  /** 规则名称 */
  ruleName: string
  /** 规则编码 */
  ruleCode: string
  /** 关联的告警规则ID */
  alarmRuleId?: number
  /** 适用的告警类型ID */
  alarmTypeId?: number
  /** 适用的告警分类ID */
  alarmCategoryId?: number
  /** 适用的告警级别 */
  alarmLevel?: string
  /** 触发条件表达式（JSON格式） */
  conditionExpression?: string
  /** 联动动作配置（JSON数组） */
  actions: string
  /** 执行模式 */
  executionMode?: string
  /** 是否启用 */
  enabled: boolean
  /** 优先级 */
  priority?: number
  /** 规则描述 */
  description?: string
  /** 创建时间 */
  createTime: string
  /** 更新时间 */
  updateTime: string
}

// ======================= 联动规则创建请求 VO =======================
export interface LinkageRuleCreateReqVO {
  /** 规则名称 */
  ruleName: string
  /** 规则编码 */
  ruleCode: string
  /** 关联的告警规则ID */
  alarmRuleId?: number
  /** 适用的告警类型ID */
  alarmTypeId?: number
  /** 适用的告警分类ID */
  alarmCategoryId?: number
  /** 适用的告警级别 */
  alarmLevel?: string
  /** 触发条件表达式（JSON格式） */
  conditionExpression?: string
  /** 联动动作配置（JSON数组） */
  actions: string
  /** 执行模式 */
  executionMode?: string
  /** 是否启用 */
  enabled?: boolean
  /** 优先级 */
  priority?: number
  /** 规则描述 */
  description?: string
}

// ======================= 联动规则更新请求 VO =======================
export interface LinkageRuleUpdateReqVO extends LinkageRuleCreateReqVO {
  /** 规则ID */
  id: number
}

// ======================= 联动规则分页查询请求 VO =======================
export interface LinkageRulePageReqVO {
  /** 页码 */
  pageNo: number
  /** 每页条数 */
  pageSize: number
  /** 规则名称 */
  ruleName?: string
  /** 规则编码 */
  ruleCode?: string
  /** 关联的告警规则ID */
  alarmRuleId?: number
  /** 适用的告警类型ID */
  alarmTypeId?: number
  /** 适用的告警级别 */
  alarmLevel?: string
  /** 是否启用 */
  enabled?: boolean
}

// ======================= 联动规则测试请求 VO =======================
export interface LinkageRuleTestReqVO {
  /** 联动规则ID（测试已有规则时使用） */
  linkageRuleId?: number
  /** 触发条件表达式（JSON格式） */
  conditionExpression?: string
  /** 联动动作配置（JSON数组） */
  actions: string
  /** 执行模式 */
  executionMode?: string
  /** 是否模拟执行（不实际控制设备） */
  dryRun?: boolean
}

// ======================= 联动规则测试响应 VO =======================
export interface LinkageRuleTestRespVO {
  /** 测试是否成功 */
  success: boolean
  /** 测试结果说明 */
  message?: string
  /** 动作执行结果列表 */
  actionResults?: LinkageActionTestResult[]
  /** 总执行耗时（毫秒） */
  executionTimeMs?: number
  /** 总执行耗时（毫秒）- 别名 */
  totalExecutionTimeMs?: number
  /** 结果消息 */
  resultMessage?: string
  /** 错误信息（如果有） */
  errorMessage?: string
}

// ======================= 联动动作测试结果 =======================
export interface LinkageActionTestResult {
  /** 动作类型 */
  actionType: string
  /** 目标设备名称 */
  targetDeviceName?: string
  /** 是否成功 */
  success: boolean
  /** 执行结果/消息 */
  message?: string
  /** 执行结果详情 */
  result?: string
  /** 错误信息 */
  errorMessage?: string
  /** 执行耗时（毫秒） */
  executionTimeMs?: number
}

// ======================= 联动动作配置 =======================
export interface LinkageActionConfig {
  /** 动作类型 */
  actionType: string
  /** 动作名称 */
  actionName?: string
  /** 目标设备ID */
  targetDeviceId?: number
  /** 目标设备名称 */
  targetDeviceName?: string
  /** 动作参数（JSON格式） */
  params?: Record<string, any>
  /** 执行顺序 */
  order?: number
  /** 是否启用 */
  enabled?: boolean
}

// ======================= 联动执行记录响应 VO =======================
export interface LinkageExecutionRespVO {
  /** 执行记录ID */
  id: number
  /** 告警ID */
  alarmId: number
  /** 联动规则ID */
  linkageRuleId: number
  /** 动作类型 */
  actionType: string
  /** 动作配置（JSON） */
  actionConfig?: string
  /** 目标设备ID */
  targetDeviceId?: number
  /** 目标设备名称 */
  targetDeviceName?: string
  /** 执行状态 */
  executionStatus: string
  /** 重试次数 */
  retryCount?: number
  /** 执行结果 */
  executionResult?: string
  /** 错误信息 */
  errorMessage?: string
  /** 开始时间 */
  startTime?: string
  /** 结束时间 */
  endTime?: string
  /** 执行耗时（毫秒） */
  durationMs?: number
  /** 是否需要人工介入 */
  manualIntervention?: boolean
  /** 创建时间 */
  createTime: string
}

// ======================= 联动执行记录分页查询请求 VO =======================
export interface LinkageExecutionPageReqVO {
  /** 页码 */
  pageNo: number
  /** 每页条数 */
  pageSize: number
  /** 告警ID */
  alarmId?: number
  /** 联动规则ID */
  linkageRuleId?: number
  /** 动作类型 */
  actionType?: string
  /** 执行状态 */
  executionStatus?: string
  /** 是否需要人工介入 */
  manualIntervention?: boolean
  /** 创建时间范围 */
  createTime?: string[]
}

// ======================= 手动执行联动请求 VO =======================
export interface LinkageManualExecuteReqVO {
  /** 告警ID */
  alarmId: number
  /** 动作类型 */
  actionType: string
  /** 动作配置（JSON） */
  actionConfig?: string
}

// ======================= 告警详情响应 VO =======================
export interface AlarmDetailRespVO extends AlarmRespVO {
  /** 确认备注 */
  acknowledgeRemark?: string
  /** 处理结果 */
  handleResult?: string
  /** 关闭备注 */
  closeRemark?: string
  /** 附件列表 */
  attachments?: AlarmAttachmentVO[]
  /** 联动执行记录 */
  linkageExecutions?: LinkageExecutionRespVO[]
}

// ======================= 告警触发请求 VO =======================
export interface AlarmTriggerReqVO {
  /** 告警规则ID */
  alarmRuleId: number
  /** 设备ID */
  deviceId: number
  /** 触发值 */
  triggerValue?: string
  /** 告警内容（可选，不传则使用规则模板生成） */
  alarmContent?: string
}

// ======================= 告警确认请求 VO =======================
export interface AlarmAcknowledgeReqVO {
  /** 确认备注 */
  remark?: string
}

// ======================= 告警处理请求 VO =======================
export interface AlarmHandleReqVO {
  /** 处理措施 */
  handleMeasure: string
  /** 处理结果 */
  handleResult: string
}

// ======================= 告警关闭请求 VO =======================
export interface AlarmCloseReqVO {
  /** 关闭原因 */
  closeReason: string
  /** 关闭备注 */
  remark?: string
}

// ======================= 告警分页查询请求 VO =======================
export interface AlarmPageReqVO {
  /** 页码 */
  pageNo: number
  /** 每页条数 */
  pageSize: number
  /** 告警编码 */
  alarmCode?: string
  /** 告警类型ID */
  alarmTypeId?: number
  /** 告警分类ID */
  alarmCategoryId?: number
  /** 告警级别 */
  alarmLevel?: string
  /** 告警状态 */
  alarmStatus?: string
  /** 告警来源 */
  alarmSource?: string
  /** 设备ID */
  deviceId?: number
  /** 位置ID */
  locationId?: number
  /** 创建时间范围 */
  createTime?: string[]
}

// ======================= 告警趋势查询请求 VO =======================
export interface AlarmTrendReqVO {
  /** 开始日期 */
  startDate: string
  /** 结束日期 */
  endDate: string
  /** 统计维度：DAY/WEEK/MONTH */
  dimension?: string
  /** 告警类型ID */
  alarmTypeId?: number
  /** 告警级别 */
  alarmLevel?: string
}

// ======================= 告警趋势响应 VO =======================
export interface AlarmTrendRespVO {
  /** 日期 */
  date: string
  /** 新增数量 */
  newCount: number
  /** 处理数量 */
  handledCount: number
  /** 关闭数量 */
  closedCount: number
}

// ======================= 告警分布查询请求 VO =======================
export interface AlarmDistributionReqVO {
  /** 分布类型：TYPE/LEVEL/LOCATION/STATUS */
  distributionType: string
  /** 开始日期 */
  startDate?: string
  /** 结束日期 */
  endDate?: string
  /** 告警分类ID */
  alarmCategoryId?: number
}

// ======================= 告警分布响应 VO =======================
export interface AlarmDistributionRespVO {
  /** 名称 */
  name: string
  /** 数量 */
  count: number
  /** 占比 */
  percentage?: number
}

// ======================= 告警效率查询请求 VO =======================
export interface AlarmEfficiencyReqVO {
  /** 开始日期 */
  startDate?: string
  /** 结束日期 */
  endDate?: string
  /** 告警类型ID */
  alarmTypeId?: number
  /** 告警级别 */
  alarmLevel?: string
}

// ======================= 告警效率响应 VO =======================
export interface AlarmEfficiencyRespVO {
  /** 平均响应时间（秒） */
  avgResponseTime: number
  /** 平均处理时间（秒） */
  avgHandleTime: number
  /** 平均关闭时间（秒） */
  avgCloseTime: number
  /** 处理率 */
  handleRate: number
  /** 关闭率 */
  closeRate: number
}

// ======================= 按级别统计告警数量 VO =======================
export interface AlarmCountByLevelVO {
  /** 信息级别数量 */
  infoCount: number
  /** 警告级别数量 */
  warningCount: number
  /** 严重级别数量 */
  criticalCount: number
  /** 紧急级别数量 */
  emergencyCount: number
}

// ======================= 今日告警统计 VO =======================
export interface TodayAlarmStatisticsVO {
  /** 今日新增数量 */
  todayNewCount: number
  /** 今日处理数量 */
  todayHandledCount: number
}

// ======================= 监测字段响应 VO =======================
export interface MonitorFieldRespVO {
  /** 字段编码 */
  fieldCode: string
  /** 字段名称 */
  fieldName: string
  /** 单位符号 */
  unit?: string
  /** 单位名称 */
  unitName?: string
  /** 数据类型 */
  dataType?: string
  /** 字段分组 */
  groupName?: string
}
