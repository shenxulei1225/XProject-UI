import request from '@/config/axios'

// 创建字段
export const createField = (data) => {
  return request.post({ url: '/system/field/fields', data })
}

// 更新字段
export const updateField = (id, data) => {
  return request.put({ url: `/system/field/fields/${id}`, data })
}

// 删除字段
export const deleteField = (id) => {
  return request.delete({ url: `/system/field/fields/${id}` })
}

// 获取字段详情
export const getField = (id) => {
  return request.get({ url: `/system/field/fields/${id}` })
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
  return request.get({ url: '/system/field/fields', params })
}

// 启用字段
export const enableField = (id) => {
  return request.put({ url: `/system/field/fields/${id}/enable` })
}

// 禁用字段
export const disableField = (id) => {
  return request.put({ url: `/system/field/fields/${id}/disable` })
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

