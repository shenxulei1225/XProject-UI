import request from '@/config/axios'

// 创建指令模板
export const createCommandTemplate = (data) => {
  return request.post({ url: '/emergency/command-template/create', data })
}
// 修改指令模板
export const updateCommandTemplate = (data) => {
  return request.put({ url: '/emergency/command-template/update', data })
}
// 禁用启用指令模板
export const enableCommandTemplate = (data) => {
  return request.put({ url: '/emergency/command-template/enable', data })
}
// 获取分页
export const getCommandTemplatePage = (params) => {
  return request.get({ url: '/emergency/command-template/page', params })
}
// 获取详情
export const getCommandTemplateById = (id) => {
  return request.get({ url: '/emergency/command-template/get?id=' + id })
}

// 删除
export const deleteCommandTemplate = (id) => {
  return request.delete({ url: '/emergency/command-template/delete?id=' + id })
}

// 获得指定分类的指令模板列表
export const getCommandTemplateListByCategory = (params) => {
  return request.get({ url: '/emergency/command-template/list-by-category',params })
}
