import request from '@/config/axios'

// 更新预案步骤
export const updateStep = (data) => {
  return request.put({ url: '/emergency/plan-steps/update', data })
}
// 移动预案步骤
export const moveStep = (data) => {
  return request.put({ url: '/emergency/plan-steps/move', data })
}
// 创建预案步骤
export const createStep = (data) => {
  return request.post({ url: '/emergency/plan-steps/create', data })
}
// 复制预案步骤
export const copyStep = (data) => {
  return request.post({ url: '/emergency/plan-steps/copy', data })
}
// 查询预案步骤树
export const getStepTree = (params) => {
  return request.get({ url: '/emergency/plan-steps/tree', params })
}
// 获取预案步骤
export const getStep = (id) => {
  return request.get({ url: '/emergency/plan-steps/get?id=' + id })
}
// 删除预案步骤
export const deleteStep = (params) => {
  return request.delete({ url: '/emergency/plan-steps/delete', params })
}