import request from '@/config/axios'

// 资源池分页查询
export const getResourcePage = (params) => {
  return request.get({ url: '/emergency/resources/page', params })
}

// 获取资源详情
export const getResource = (idOrParams) => {
  const params = typeof idOrParams === 'object' ? idOrParams : { id: idOrParams }
  return request.get({ url: '/emergency/resources/get', params })
}

// 创建资源
export const createResource = (data) => {
  return request.post({ url: '/emergency/resources/create', data })
}

// 更新资源
export const updateResource = (data) => {
  return request.put({ url: '/emergency/resources/update', data })
}

// 删除资源
export const deleteResource = (id) => {
  return request.delete({ url: `/emergency/resources/delete?id=${id}` })
}

// 按类型获取可用资源列表
export const getAvailableResources = (params) => {
  return request.get({ url: '/emergency/resources/available', params })
}

// 更新资源状态
export const updateResourceStatus = (id, status) => {
  return request.put({
    url: `/emergency/resources/${id}/status`,
    params: { status }
  })
}

// 统计资源数量
export const countResources = (params) => {
  return request.get({ url: '/emergency/resources/count', params })
}

