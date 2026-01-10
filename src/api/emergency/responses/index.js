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

// 通过事件ID获取响应
export const getResponseByEventId = (eventId) => {
  return request.get({ url: `/emergency/responses/get-by-event-id?eventId=${eventId}` })
}

// 获取响应任务列表
export const getResponseTasks =  (responseId, params) => {
  return  request.get({ url: `/emergency/responses/${responseId}/tasks`, params })
}

// 获取响应任务详情
export const getResponseTaskById =  (responseId, taskId) => {
  return  request.get({ url: `/emergency/responses/${responseId}/tasks/${taskId}` })
}

// 完成任务
export const completeTask =  (responseId, taskId, data) => {
  return  request.post({ url: `/emergency/responses/${responseId}/tasks/${taskId}/complete`, data })
}

// 暂停任务
export const suspendTask =  (responseId, taskId, data) => {
  return  request.post({ url: `/emergency/responses/${responseId}/tasks/${taskId}/suspend`, data })
}

// 恢复任务
export const resumeTask =  (responseId, taskId, data) => {
  return  request.post({ url: `/emergency/responses/${responseId}/tasks/${taskId}/resume`, data })
}

// 更新任务
export const updateTask =  (responseId, taskId, data) => {
  return  request.put({ url: `/emergency/responses/${responseId}/tasks/${taskId}`, data })
}

