import request from '@/config/axios'

// 创建业务模型
// "name": "9kg 泡沫灭火器 A 型号",
// "businessTypeCode": "equipment",
// "description": "适用于消防设备的9kg泡沫灭火器A型号",
// "status": 1
export const createBusinessModel = (data) => {
  return request.post({ url: '/system/business/models', data })
}

// 更新业务模型
export const updateBusinessModel = (id, data) => {
  return request.put({ url: `/system/business/models/${id}`, data })
}

// 删除业务模型
export const deleteBusinessModel = (id) => {
  return request.delete({ url: `/system/business/models/${id}` })
}

// 获取业务模型详情
export const getBusinessModel = (id) => {
  return request.get({ url: `/system/business/models/${id}` })
}

// 查询业务模型列表
// businessTypeCode 业务类型代码（可选）
// categoryId 分类ID（可选）
export const getBusinessModelList = (params) => {
  return request.get({ url: '/system/business/models', params })
}

// 分页查询业务模型
// businessTypeCode 业务类型代码（可选）
// keyword 关键词（可选，模糊匹配模型名称和描述）
// status 模型状态（可选，1-启用，0-禁用）
// pageNo 页码（默认1）
// pageSize 每页数量（默认10）
export const getBusinessModelPage = (params) => {
  return request.get({ url: '/system/business/models/page', params })
}

// 搜索业务模型
// keyword 关键词（必填，模糊匹配模型名称和描述）
// businessTypeCode 业务类型代码（可选）
export const searchBusinessModel = (params) => {
  return request.get({ url: '/system/business/models/search', params })
}

// 批量为模型分配字段
// modelId 模型编号
// fieldIds 字段ID列表
// fieldRules 字段规则配置（必填、默认值、验证规则等）
export const assignFieldsToModel = (modelId, data) => {
  return request.post({ url: `/system/business/models/${modelId}/fields/batch-assign`, data })
}

// 解除模型与字段的关联
// modelId 模型编号
// fieldId 字段编号
export const unassignFieldFromModel = (modelId, fieldId) => {
  return request.delete({ url: `/system/business/models/${modelId}/fields/${fieldId}/unassign` })
}

// 获取模型已分配的字段列表
// modelId 模型编号
export const getModelFields = (modelId) => {
  return request.get({ url: `/system/business/models/${modelId}/fields` })
}

// 更新字段业务规则
// modelId 模型编号
// fieldId 字段编号
// fieldRules 字段规则配置（必填、范围、默认值等）
export const updateFieldRules = (modelId, fieldId, data) => {
  return request.put({ url: `/system/business/models/${modelId}/fields/${fieldId}/rules`, data })
}