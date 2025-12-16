import request from '@/config/axios'

// 查询预案列表
export const getPlanById = (params) => {
  return request.get({ url: '/emergency/plan/get', params })
}

// 查询预案分页
export const getPlanPage = async (params) => {
  return await request.get({ url: '/emergency/plan/page', params })
}
// 根据响应级别推荐应急预案
export const getPlanRecommend = async (params) => {
  return await request.get({ url: '/emergency/plan/recommend', params })
}

// 创建预案
export const createPlan = (data) => {
  return request.post({ url: '/emergency/plan/create', data })
}

// 更新预案
export const updatePlan = (data) => {
  return request.put({ url: '/emergency/plan/update', data })
}

// 删除预案
export const deletePlan = (id) => {
  return request.delete({ url: '/emergency/plan/delete?id=' + id })
}