import request from '@/config/axios'

// 分页查询保障方案
export const getGuaranteePage = (params) => {
  return request.get({ url: '/emergency/guarantees/page', params })
}

// 获取保障详情
export const getGuarantee = (idOrParams) => {
  const params = typeof idOrParams === 'object' ? idOrParams : { id: idOrParams }
  return request.get({ url: '/emergency/guarantees/get', params })
}

// 创建保障方案
export const createGuarantee = (data) => {
  return request.post({ url: '/emergency/guarantees', data })
}

// 更新保障方案
export const updateGuarantee = (data) => {
  return request.put({ url: '/emergency/guarantees', data })
}

// 删除保障方案
export const deleteGuarantee = (id) => {
  return request.delete({ url: `/emergency/guarantees/${id}` })
}

// 添加保障资源
export const addGuaranteeResource = (data) => {
  return request.post({ url: '/emergency/guarantees/resources', data })
}

// 删除保障资源
export const removeGuaranteeResource = (id) => {
  return request.delete({ url: `/emergency/guarantees/resources/${id}` })
}

