/**
 * 告警管理模块 - 告警 API 接口
 * 
 * 实现告警查询、上报、确认、处理、关闭等接口
 * 
 * @需求 FR-001, FR-002, FR-004, FR-005, FR-007, FR-009
 */
import request from '@/config/axios'
import type { 
  AlarmRespVO, 
  AlarmDetailRespVO,
  AlarmStatisticsRespVO, 
  AlarmReportReqVO,
  AlarmTriggerReqVO,
  AlarmAcknowledgeReqVO,
  AlarmHandleReqVO,
  AlarmCloseReqVO,
  AlarmPageReqVO,
  AlarmTrendReqVO,
  AlarmTrendRespVO,
  AlarmDistributionReqVO,
  AlarmDistributionRespVO,
  AlarmEfficiencyReqVO,
  AlarmEfficiencyRespVO,
  AlarmCountByLevelVO,
  TodayAlarmStatisticsVO
} from './types'

// ======================= 告警查询接口 =======================

/**
 * 获取实时告警分页列表
 * 查询当前所有未关闭的告警，按创建时间倒序排列
 * @param params 查询参数
 */
export const getRealTimeAlarmPage = (params: AlarmPageReqVO) => {
  return request.get<PageResult<AlarmRespVO>>({ url: '/alarm/alarms/real-time/page', params })
}

/**
 * 获取历史告警分页列表
 * 查询所有告警（包括已关闭），支持多条件筛选
 * @param params 查询参数
 */
export const getHistoricalAlarmPage = (params: AlarmPageReqVO) => {
  return request.get<PageResult<AlarmRespVO>>({ url: '/alarm/alarms/history/page', params })
}

/**
 * 获取告警分页列表（通用）
 * @param params 查询参数
 */
export const getAlarmPage = (params: AlarmPageReqVO) => {
  return request.get<PageResult<AlarmRespVO>>({ url: '/alarm/alarms/page', params })
}

/**
 * 获取告警详情
 * @param id 告警ID
 */
export const getAlarmDetail = (id: number) => {
  return request.get<AlarmDetailRespVO>({ url: '/alarm/alarms/get', params: { id } })
}

/**
 * 根据告警编码获取告警详情
 * @param code 告警编码
 */
export const getAlarmDetailByCode = (code: string) => {
  return request.get<AlarmDetailRespVO>({ url: '/alarm/alarms/get-by-code', params: { code } })
}

// ======================= 告警操作接口 =======================

/**
 * 人工上报告警
 * 值班员手动上报告警，支持上传附件
 * @param data 上报数据
 */
export const reportAlarm = (data: AlarmReportReqVO) => {
  return request.post<AlarmRespVO>({ url: '/alarm/alarms/report', data })
}

/**
 * 系统触发告警
 * 系统自动触发告警，用于设备监测数据超标时自动创建告警
 * @param data 触发数据
 */
export const triggerAlarm = (data: AlarmTriggerReqVO) => {
  return request.post<AlarmRespVO>({ url: '/alarm/alarms/trigger', data })
}

/**
 * 确认告警
 * 将告警状态从待确认更新为已确认
 * @param id 告警ID
 * @param data 确认数据
 */
export const acknowledgeAlarm = (id: number, data: AlarmAcknowledgeReqVO) => {
  return request.post<boolean>({ url: `/alarm/alarms/${id}/acknowledge`, data })
}

/**
 * 处理告警
 * 将告警状态从已确认更新为处理中
 * @param id 告警ID
 * @param data 处理数据
 */
export const handleAlarm = (id: number, data: AlarmHandleReqVO) => {
  return request.post<boolean>({ url: `/alarm/alarms/${id}/handle`, data })
}

/**
 * 关闭告警
 * 将告警状态从处理中更新为已关闭
 * @param id 告警ID
 * @param data 关闭数据
 */
export const closeAlarm = (id: number, data: AlarmCloseReqVO) => {
  return request.post<boolean>({ url: `/alarm/alarms/${id}/close`, data })
}

/**
 * 批量确认告警
 * @param ids 告警ID列表
 * @param data 确认数据
 */
export const batchAcknowledgeAlarms = (ids: number[], data: AlarmAcknowledgeReqVO) => {
  return request.post<boolean>({ url: '/alarm/alarms/batch-acknowledge', params: { ids: ids.join(',') }, data })
}

/**
 * 批量关闭告警
 * @param ids 告警ID列表
 * @param data 关闭数据
 */
export const batchCloseAlarms = (ids: number[], data: AlarmCloseReqVO) => {
  return request.post<boolean>({ url: '/alarm/alarms/batch-close', params: { ids: ids.join(',') }, data })
}

// ======================= 告警统计接口 =======================

/**
 * 获取实时告警统计
 * 获取当前活跃告警数、今日新增/处理/关闭数、各级别告警数等统计数据
 */
export const getRealTimeStatistics = () => {
  return request.get<AlarmStatisticsRespVO>({ url: '/alarm/alarms/statistics' })
}

/**
 * 获取告警趋势数据
 * 按日期统计告警数量变化趋势
 * @param params 查询参数
 */
export const getAlarmTrend = (params: AlarmTrendReqVO) => {
  return request.get<AlarmTrendRespVO[]>({ url: '/alarm/alarms/statistics/trend', params })
}

/**
 * 获取告警分布统计
 * 支持按类型、级别、位置、状态等维度统计告警分布
 * @param params 查询参数
 */
export const getAlarmDistribution = (params: AlarmDistributionReqVO) => {
  return request.get<AlarmDistributionRespVO[]>({ url: '/alarm/alarms/statistics/distribution', params })
}

/**
 * 获取告警处理效率指标
 * 获取平均响应/处理/关闭时间、处理率、关闭率等效率指标
 * @param params 查询参数
 */
export const getProcessingEfficiency = (params: AlarmEfficiencyReqVO) => {
  return request.get<AlarmEfficiencyRespVO>({ url: '/alarm/alarms/statistics/efficiency', params })
}

/**
 * 获取实时告警数量统计（按级别）
 * 按告警级别统计当前未关闭的告警数量
 */
export const getRealTimeAlarmCountByLevel = () => {
  return request.get<AlarmCountByLevelVO>({ url: '/alarm/alarms/statistics/count-by-level' })
}

/**
 * 获取今日告警统计
 * 统计今日新增告警数量和已处理告警数量
 */
export const getTodayAlarmStatistics = () => {
  return request.get<TodayAlarmStatisticsVO>({ url: '/alarm/alarms/statistics/today' })
}

// ======================= 告警导出接口 =======================

/**
 * 导出告警 Excel
 * @param params 查询参数
 */
export const exportAlarmExcel = (params: AlarmPageReqVO) => {
  return request.download({ url: '/alarm/alarms/export-excel', params })
}

// ======================= 告警联动执行记录接口 =======================

/**
 * 获取告警关联的联动执行记录
 * @param alarmId 告警ID
 */
export const getAlarmLinkageExecutions = (alarmId: number) => {
  return request.get({ url: '/alarm/linkage-executions/list-by-alarm', params: { alarmId } })
}

// ======================= 告警类型接口 =======================

/**
 * 获取告警类型树
 * 获取所有启用的告警类型，以树形结构返回
 */
export const getAlarmTypeTree = () => {
  return request.get({ url: '/alarm/types/tree-enabled' })
}

/**
 * 获取告警类型路径
 * 根据实体ID获取完整的类型路径（分类 > 模型 > 实体）
 * @param entityId 实体ID
 */
export const getAlarmTypePath = (entityId: number) => {
  return request.get<string>({ url: '/alarm/types/path', params: { entityId } })
}

/**
 * 根据分类获取模型列表
 * @param categoryId 分类ID
 */
export const getModelsByCategory = (categoryId: number) => {
  return request.get({ url: '/alarm/types/models', params: { categoryId } })
}

/**
 * 根据模型获取实体列表
 * @param modelId 模型ID
 */
export const getEntitiesByModel = (modelId: number) => {
  return request.get({ url: '/alarm/types/entities', params: { modelId } })
}

// 导出类型定义
export * from './types'

// 导出告警规则 API
export * from './rule'

// 导出联动规则和执行记录 API
export * from './linkage'

// 分页结果类型（框架通用类型）
interface PageResult<T> {
  list: T[]
  total: number
}
