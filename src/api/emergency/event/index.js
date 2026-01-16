import request from '@/config/axios'

// 创建事件
export const createEvent = (data) => {
  return request.post({ url: '/emergency/events', data })
}
// 追加事件
export const appendEventReportById = (id, data) => {
  return request.post({ url: `/emergency/events/${id}/reports`, data })
}
// 追加外部事件上报
export const appendExternalEventReportById = (id, data) => {
  return request.post({ url: `/emergency/events/${id}/external-reports`, data })
}
// 确认事件
export const confirmEventById = (id, data) => {
  return request.post({ url: `/emergency/events/${id}/confirm`, data })
}
// 事件研判
// responseLevel	建议的响应级别 I~V
// recommendedPlanLevel	建议的预案
// comment	研判意见
export const assessEventById = (id, data) => {
  return request.post({ url: `/emergency/events/${id}/assess`, data })
}
// 事件分页列表
export const getEventPage = (params) => {
  return request.get({ url: '/emergency/events/page', params })
}
// 事件详情
export const getEventById = (params) => {
  return request.get({ url: `/emergency/events/get`, params})
}
// 获取事件时间轴
export const getEventTimeline = (id, params) => {
  return request.get({ url: `/emergency/events/${id}/timeline`, params })
}
// 关闭事件
export const closeEventById = (id, data) => {
  return request.post({ url: `/emergency/events/${id}/close`, data })
}
// 更新事件状态
export const updateEventStatus = (id, data) => {
  return request.post({ url: `/emergency/events/${id}/status`, data })
}
// 获取事件状态变更历史
export const getEventStatusHistory = (id, params) => {
  return request.get({ url: `/emergency/events/${id}/status-history`, params })
}
// 获取事件研判记录列表
export const getEventAssessments = (eventId, params) => {
  return request.get({ url: `/emergency/events/assessments`, params: { eventId, ...params } })
}
