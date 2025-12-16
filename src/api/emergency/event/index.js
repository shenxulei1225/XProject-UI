import request from '@/config/axios'

// 创建事件
export const createEvent = (data) => {
  return request.post({ url: '/emergency/events', data })
}
// 追加事件
export const appendEventReportById = (id, data) => {
  return request.post({ url: '/emergency/events/' + id + '/reports', data })
}
// 确认事件
export const confirmEventById = (id, data) => {
  return request.post({ url: '/emergency/events/{id}/confirm', data })
}
// 事件研判
export const assessEventById = (id, data) => {
  return request.post({ url: '/emergency/events/{id}/assess', data })
}
// 事件分页列表
export const getEventPage = (data) => {
  return request.get({ url: '/emergency/events/page', data })
}
// 事件详情
export const getEventById = (id, data) => {
  return request.get({ url: '/emergency/events/get', data })
}
