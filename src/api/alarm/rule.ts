/**
 * 告警管理模块 - 告警规则 API 接口
 * 
 * 实现告警规则 CRUD 接口
 * 
 * @需求 FR-008
 */
import request from '@/config/axios'
import type { 
  AlarmRuleRespVO, 
  AlarmRuleCreateReqVO, 
  AlarmRuleUpdateReqVO, 
  AlarmRulePageReqVO,
  AlarmRuleTestReqVO,
  AlarmRuleTestRespVO,
  MonitorFieldRespVO
} from './types'

// ======================= 告警规则 CRUD 接口 =======================

/**
 * 获取告警规则分页列表
 * 支持按规则名称、编码、类型、告警类型、级别、启用状态等条件筛选
 * @param params 查询参数
 */
export const getAlarmRulePage = (params: AlarmRulePageReqVO) => {
  return request.get<PageResult<AlarmRuleRespVO>>({ url: '/alarm/rules/page', params })
}

/**
 * 获取告警规则详情
 * @param id 规则ID
 */
export const getAlarmRule = (id: number) => {
  return request.get<AlarmRuleRespVO>({ url: '/alarm/rules/get', params: { id } })
}

/**
 * 创建告警规则
 * 创建新的告警规则，支持阈值、变化率、模式、组合四种规则类型
 * @param data 创建数据
 */
export const createAlarmRule = (data: AlarmRuleCreateReqVO) => {
  return request.post<number>({ url: '/alarm/rules/create', data })
}

/**
 * 更新告警规则
 * 更新已有的告警规则，规则编码不可修改
 * @param data 更新数据
 */
export const updateAlarmRule = (data: AlarmRuleUpdateReqVO) => {
  return request.put<boolean>({ url: '/alarm/rules/update', data })
}

/**
 * 删除告警规则
 * @param id 规则ID
 */
export const deleteAlarmRule = (id: number) => {
  return request.delete<boolean>({ url: '/alarm/rules/delete', params: { id } })
}

// ======================= 规则状态管理接口 =======================

/**
 * 启用告警规则
 * @param id 规则ID
 */
export const enableAlarmRule = (id: number) => {
  return request.put<boolean>({ url: `/alarm/rules/${id}/enable` })
}

/**
 * 禁用告警规则
 * @param id 规则ID
 */
export const disableAlarmRule = (id: number) => {
  return request.put<boolean>({ url: `/alarm/rules/${id}/disable` })
}

/**
 * 更新告警规则状态
 * @param id 规则ID
 * @param enabled 是否启用
 */
export const updateAlarmRuleStatus = (id: number, enabled: boolean) => {
  return request.put<boolean>({ url: '/alarm/rules/update-status', params: { id, enabled } })
}

// ======================= 规则查询接口 =======================

/**
 * 获取所有启用的告警规则列表
 * 获取所有启用状态的告警规则，用于规则匹配
 */
export const getEnabledAlarmRuleList = () => {
  return request.get<AlarmRuleRespVO[]>({ url: '/alarm/rules/list' })
}

/**
 * 根据设备类型获取告警规则列表
 * 获取指定设备类型的所有启用规则
 * @param deviceType 设备类型
 */
export const getAlarmRuleListByDeviceType = (deviceType: string) => {
  return request.get<AlarmRuleRespVO[]>({ url: '/alarm/rules/list-by-device-type', params: { deviceType } })
}

/**
 * 根据告警类型获取告警规则列表
 * 获取指定告警类型的所有启用规则
 * @param alarmTypeId 告警类型ID
 */
export const getAlarmRuleListByAlarmType = (alarmTypeId: number) => {
  return request.get<AlarmRuleRespVO[]>({ url: '/alarm/rules/list-by-alarm-type', params: { alarmTypeId } })
}

// ======================= 规则测试接口 =======================

/**
 * 测试告警规则
 * 使用提供的测试数据验证规则的有效性和匹配结果
 * @param data 测试数据
 */
export const testAlarmRule = (data: AlarmRuleTestReqVO) => {
  return request.post<AlarmRuleTestRespVO>({ url: '/alarm/rules/test', data })
}

// ======================= 监测字段接口 =======================

/**
 * 获取监测字段列表
 * 获取可用于告警规则配置的监测字段列表
 */
export const getMonitorFieldList = () => {
  return request.get<MonitorFieldRespVO[]>({ url: '/alarm/rules/monitor-fields' })
}

/**
 * 根据设备类型获取监测字段列表
 * 获取指定设备类型的监测字段列表
 * @param deviceType 设备类型
 */
export const getMonitorFieldListByDeviceType = (deviceType?: string) => {
  return request.get<MonitorFieldRespVO[]>({ 
    url: '/alarm/rules/monitor-fields/by-device-type', 
    params: { deviceType } 
  })
}

// 分页结果类型（框架通用类型）
interface PageResult<T> {
  list: T[]
  total: number
}
