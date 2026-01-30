import request from '@/config/axios'

// 创建字段
export const createField = (data) => {
  return request.post({ url: '/system/field/create', data })
}

// 更新字段
// data.id 字段编号（必填）
export const updateField = (data) => {
  return request.put({ url: '/system/field/update', data })
}

// 删除字段
export const deleteField = (id) => {
  return request.delete({ url: '/system/field/delete', params: { id } })
}

// 获取字段详情
export const getField = (id) => {
  return request.get({ url: '/system/field/get', params: { id } })
}

// 搜索字段
// keyword 关键词
export const searchField = (params) => {
  return request.get({ url: '/system/field/search', params })
}

// 查询字段列表（支持分页参数）
// fieldType 字段类型
// keyword 关键词
// source 来源（SYSTEM/CUSTOM）
// status 状态（0-禁用，1-启用）
// pageNo 页码
// pageSize 每页条数
export const getFieldList = (params) => {
  return request.get({ url: '/system/field/page', params })
}

// 启用字段
export const enableField = (id) => {
  return request.put({ url: '/system/field/update-status', data: { id, status: 1 } })
}

// 禁用字段
export const disableField = (id) => {
  return request.put({ url: '/system/field/update-status', data: { id, status: 0 } })
}

// 获取预设单位列表
// unitType 单位类型
export const getUnits = (params) => {
  return request.get({ url: '/system/field/units', params })
}

// 创建自定义单位
export const createUnit = (data) => {
  return request.post({ url: '/system/field/units', data })
}

// 创建字段分组
export const createFieldGroup = (data) => {
  return request.post({ url: '/system/field-group/create', data })
}

// 获取字段分组列表
export const getFieldGroupList = (params) => {
  return request.get({ url: '/system/field-group/list', params })
}

// 更新字段分组
export const updateFieldGroup = (data) => {
  return request.put({ url: '/system/field-group/update', data })
}

// 删除字段分组
export const deleteFieldGroup = (id) => {
  return request.delete({ url: '/system/field-group/delete', params: { id } })
}

// 关联字段到分组
export const associateFieldToGroup = (fieldId, fieldGroupId) => {
  return request.post({ url: '/system/field-group/associate-field', params: { fieldId, fieldGroupId } })
}

// 取消字段与分组的关联
export const disassociateFieldFromGroup = (fieldId, fieldGroupId) => {
  return request.post({ url: '/system/field-group/disassociate-field', params: { fieldId, fieldGroupId } })
}

// 获取分组中的字段ID列表
export const getFieldIdsByGroup = (fieldGroupId) => {
  return request.get({ url: '/system/field-group/get-field-ids', params: { fieldGroupId } })
}

// ========== 模型字段分组 API（按 model 存储）==========

// 创建模型字段分组
export const createModelFieldGroup = (data) => {
  return request.post({ url: '/system/model-field-group/create', data })
}

// 更新模型字段分组
export const updateModelFieldGroup = (data) => {
  return request.put({ url: '/system/model-field-group/update', data })
}

// 删除模型字段分组
export const deleteModelFieldGroup = (modelId, groupId) => {
  return request.delete({ url: '/system/model-field-group/delete', params: { modelId, groupId } })
}

// 获取模型字段分组列表
export const getModelFieldGroupList = (modelId) => {
  return request.get({ url: '/system/model-field-group/list', params: { modelId } })
}

// 获取模型字段分组详情
export const getModelFieldGroup = (modelId, groupId) => {
  return request.get({ url: '/system/model-field-group/get', params: { modelId, groupId } })
}



// // 获取字段所属的分类列表（已废弃）
// // [已废弃] 字段不再直接关联分类，请使用 ModelFieldAssignmentController 查询字段所属的模型
// export const getFieldCategories = (fieldId) => {
//   return request.get({ url: `/system/field/fields/${fieldId}/categories` })
// }

// // 获取分类下的字段列表（已废弃）
// // [已废弃] 字段不再直接关联分类，请使用 ModelFieldAssignmentController 查询模型下的字段
// // categoryId 分类编号
// // fieldType 字段类型
// // keyword 关键词
// export const getFieldsByCategory = (categoryId, params) => {
//   return request.get({ url: `/system/field/categories/${categoryId}/fields`, params })
// }

// // 将字段关联到分类（单/批量）（已废弃）
// // [已废弃] 字段不再直接关联分类，请使用 ModelFieldAssignmentController 为模型分配字段
// // categoryId 分类编号
// // fieldIds 字段ID列表
// export const associateFieldToCategory = (categoryId, data) => {
//   return request.post({ url: `/system/field/categories/${categoryId}/fields/associate`, data })
// }

// // 批量将字段关联到分类（已废弃）
// // [已废弃] 字段不再直接关联分类，请使用 ModelFieldAssignmentController 为模型分配字段
// // categoryId 分类编号
// // fieldIds 字段ID列表
// export const batchAssociateFieldToCategory = (categoryId, data) => {
//   return request.post({ url: `/system/field/categories/${categoryId}/fields/batch-associate`, data })
// }

// // 解除字段与分类的关联（已废弃）
// // [已废弃] 字段不再直接关联分类，请使用 ModelFieldAssignmentController 解除模型与字段的关联
// // categoryId 分类编号
// // fieldId 字段编号
// export const disassociateFieldFromCategory = (categoryId, fieldId) => {
//   return request.delete({ url: `/system/field/categories/${categoryId}/fields/${fieldId}/disassociate` })
// }

// // 批量解除字段与分类的关联（已废弃）
// // [已废弃] 字段不再直接关联分类，请使用 ModelFieldAssignmentController 解除模型与字段的关联
// // categoryId 分类编号
// // fieldIds 字段ID列表
// export const batchDisassociateFieldFromCategory = (categoryId, data) => {
//   return request.delete({ url: `/system/field/categories/${categoryId}/fields/batch-disassociate`, data })
// }

