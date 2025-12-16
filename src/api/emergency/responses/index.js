import request from '@/config/axios'

// 启动应急响应
export const startResponse = (data) => {
  return request.post({ url: '/emergency/responses', data })
}

// 升级-调整响应级别
export const upgradeResponse = (id,data) => {
  return request.post({ url: `/emergency/responses/${id}/upgrade`, data })
}
// 取消应急响应
export const cancelResponse = (id, data) => {
  return  request.post({ url: `/emergency/responses/${id}/cancel`, data })
}

// 获取响应时间轴
export const getResponseTimeline =  (id, params) => {
  return  request.get({ url: `/emergency/responses/${id}/timeline`, params })
}
// 应急响应分页
export const getResponsePage =  (params) => {
  return  request.get({ url: '/emergency/responses/page', params })
}

// 应急响应详情
export const getResponseById =  (id) => {
  return  request.get({ url: `/emergency/responses/get?id=${id}` })
}

