/**
 * 告警管理模块 - 联动规则与执行记录 API 接口
 * 
 * 实现联动规则 CRUD 接口和联动执行记录查询接口
 * 
 * @需求 FR-010, FR-011
 */
import request from '@/config/axios'
import type { 
  LinkageRuleRespVO, 
  LinkageRuleCreateReqVO, 
  LinkageRuleUpdateReqVO, 
  LinkageRulePageReqVO,
  LinkageRuleTestReqVO,
  LinkageRuleTestRespVO,
  LinkageExecutionRespVO,
  LinkageExecutionPageReqVO,
  LinkageManualExecuteReqVO
} from './types'

// ======================= 联动规则 CRUD 接口 =======================

/**
 * 获取联动规则分页列表
 * 支持按规则名称、编码、告警规则、告警类型、级别、启用状态等条件筛选
 * @param params 查询参数
 */
export const getLinkageRulePage = (params: LinkageRulePageReqVO) => {
  return request.get<PageResult<LinkageRuleRespVO>>({ url: '/alarm/linkage-rules/page', params })
}

/**
 * 获取联动规则详情
 * @param id 规则ID
 */
export const getLinkageRule = (id: number) => {
  return request.get<LinkageRuleRespVO>({ url: '/alarm/linkage-rules/get', params: { id } })
}

/**
 * 创建联动规则
 * 创建新的联动规则，配置告警触发后的联动动作
 * @param data 创建数据
 */
export const createLinkageRule = (data: LinkageRuleCreateReqVO) => {
  return request.post<number>({ url: '/alarm/linkage-rules/create', data })
}

/**
 * 更新联动规则
 * 更新已有的联动规则，规则编码不可修改
 * @param data 更新数据
 */
export const updateLinkageRule = (data: LinkageRuleUpdateReqVO) => {
  return request.put<boolean>({ url: '/alarm/linkage-rules/update', data })
}

/**
 * 删除联动规则
 * @param id 规则ID
 */
export const deleteLinkageRule = (id: number) => {
  return request.delete<boolean>({ url: '/alarm/linkage-rules/delete', params: { id } })
}

// ======================= 联动规则状态管理接口 =======================

/**
 * 启用联动规则
 * @param id 规则ID
 */
export const enableLinkageRule = (id: number) => {
  return request.put<boolean>({ url: `/alarm/linkage-rules/${id}/enable` })
}

/**
 * 禁用联动规则
 * @param id 规则ID
 */
export const disableLinkageRule = (id: number) => {
  return request.put<boolean>({ url: `/alarm/linkage-rules/${id}/disable` })
}

/**
 * 更新联动规则状态
 * @param id 规则ID
 * @param enabled 是否启用
 */
export const updateLinkageRuleStatus = (id: number, enabled: boolean) => {
  return request.put<boolean>({ url: '/alarm/linkage-rules/update-status', params: { id, enabled } })
}

// ======================= 联动规则查询接口 =======================

/**
 * 获取所有启用的联动规则列表
 * 获取所有启用状态的联动规则
 */
export const getEnabledLinkageRuleList = () => {
  return request.get<LinkageRuleRespVO[]>({ url: '/alarm/linkage-rules/list' })
}

// ======================= 联动规则测试接口 =======================

/**
 * 测试联动规则
 * 测试联动规则配置的有效性，支持模拟执行（不实际控制设备）
 * @param data 测试数据
 */
export const testLinkageRule = (data: LinkageRuleTestReqVO) => {
  return request.post<LinkageRuleTestRespVO>({ url: '/alarm/linkage-rules/test', data })
}

// ======================= 联动执行记录查询接口 =======================

/**
 * 获取联动执行记录分页列表
 * 支持按告警ID、联动规则ID、动作类型、执行状态、是否需要人工介入等条件筛选
 * @param params 查询参数
 */
export const getLinkageExecutionPage = (params: LinkageExecutionPageReqVO) => {
  return request.get<PageResult<LinkageExecutionRespVO>>({ url: '/alarm/linkage-executions/page', params })
}

/**
 * 获取联动执行记录详情
 * @param id 执行记录ID
 */
export const getLinkageExecution = (id: number) => {
  return request.get<LinkageExecutionRespVO>({ url: '/alarm/linkage-executions/get', params: { id } })
}

/**
 * 根据告警ID获取联动执行记录列表
 * 获取指定告警的所有联动执行记录
 * @param alarmId 告警ID
 */
export const getLinkageExecutionsByAlarmId = (alarmId: number) => {
  return request.get<LinkageExecutionRespVO[]>({ url: '/alarm/linkage-executions/list-by-alarm', params: { alarmId } })
}

/**
 * 获取需要人工介入的联动执行记录
 * 获取所有重试3次后仍失败、需要人工介入处理的联动执行记录
 */
export const getManualInterventionExecutions = () => {
  return request.get<LinkageExecutionRespVO[]>({ url: '/alarm/linkage-executions/manual-intervention' })
}

// ======================= 联动执行操作接口 =======================

/**
 * 手动执行联动动作
 * 值班员手动触发联动控制，用于人工介入处理或补充执行联动动作
 * @param data 执行数据
 */
export const manualExecuteLinkage = (data: LinkageManualExecuteReqVO) => {
  return request.post<LinkageExecutionRespVO>({ url: '/alarm/linkage-executions/manual-execute', data })
}

/**
 * 执行指定联动规则
 * 针对指定告警执行指定的联动规则，用于手动触发联动
 * @param alarmId 告警ID
 * @param linkageRuleId 联动规则ID
 */
export const executeLinkageRule = (alarmId: number, linkageRuleId: number) => {
  return request.post<LinkageExecutionRespVO[]>({ 
    url: '/alarm/linkage-executions/execute-rule', 
    params: { alarmId, linkageRuleId } 
  })
}

/**
 * 重试失败的联动执行
 * 重试执行失败的联动动作，最多重试3次，3次后仍失败将标记需要人工介入
 * @param id 执行记录ID
 */
export const retryLinkageExecution = (id: number) => {
  return request.post<LinkageExecutionRespVO>({ url: '/alarm/linkage-executions/retry', params: { id } })
}

// 分页结果类型（框架通用类型）
interface PageResult<T> {
  list: T[]
  total: number
}
