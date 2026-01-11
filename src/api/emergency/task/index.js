import request from '@/config/axios'

// 通过事件ID获取任务列表
export const getTasksByEventId = (params) => {
  return request.get({ url: '/emergency/tasks/by-event', params })
}

// 启动任务
export const startTask = (taskId) => {
  return request.post({ url: `/emergency/tasks/${taskId}/start` })
}

// 完成任务
export const completeTask = (taskId, data) => {
  return request.post({ url: `/emergency/tasks/${taskId}/complete`, data })
}

// 终止任务
export const terminateTask = (taskId, data) => {
  return request.post({ url: `/emergency/tasks/${taskId}/terminate`, data })
}

// 获取子任务列表
export const getSubTasks = (taskId) => {
  return request.get({ url: `/emergency/tasks/${taskId}/sub-tasks` })
}

