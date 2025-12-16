import request from '@/config/axios'

// 查询详情
export const getPlanGroupById = (id) => {
  return request.get({ url: '/emergency/plan-group/get?id=' + id })
}

// 获取列表（树形）
export const getPlanGroupTree = async (params) => {
  return await request.get({ url: '/emergency/plan-group/tree', params })
}
// 获取列表（平铺）
export const getPlanGroupList = async (params) => {
  return await request.get({ url: '/emergency/plan-group/list', params })
}

// 创建
export const createPlanGroup = (data) => {
  return request.post({ url: '/emergency/plan-group/create', data })
}

// 更新
export const updatePlanGroup = (data) => {
  return request.put({ url: '/emergency/plan-group/update', data })
}

// 删除   
export const deletePlanGroup = (id) => {
  return request.delete({ url: '/emergency/plan-group/delete?id=' + id })
}