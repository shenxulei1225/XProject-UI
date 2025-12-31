import request from '@/config/axios'

// 创建业务实体
// data.businessTypeCode 业务类型编码（必填）
// data.modelId 模型ID（必填）
// data.name 名称（必填）
// data.customFields 自定义字段JSON，使用字段ID作为key（可选）
// data.status 状态（必填，0-禁用，1-启用）
export const createBusinessEntity = (data) => {
  return request.post({ url: '/system/business/entities/create', data })
}

// 更新业务实体
// data.id 实体编号（必填）
// data.businessTypeCode 业务类型编码（必填）
// data.modelId 模型ID（必填）
// data.name 名称（必填）
// data.customFields 自定义字段JSON，使用字段ID作为key（可选）
// data.status 状态（必填，0-禁用，1-启用）
export const updateBusinessEntity = (data) => {
  return request.put({ url: '/system/business/entities/update', data })
}

// 删除业务实体
export const deleteBusinessEntity = (id) => {
  return request.delete({ url: '/system/business/entities/delete', params: { id } })
}

// 获取业务实体详情
export const getBusinessEntity = (id) => {
  return request.get({ url: '/system/business/entities/get', params: { id } })
}

// 查询业务实体列表（不分页）
// businessTypeCode 业务类型编码（可选）
// modelId 模型ID（可选）
// status 状态（可选，0-禁用，1-启用）
export const getBusinessEntityList = (params) => {
  return request.get({ url: '/system/business/entities/list', params })
}

// 分页查询业务实体列表
// businessTypeCode 业务类型编码（可选）
// modelId 模型ID（可选，用于查询特定模型下的实体）
// status 状态（可选，0-禁用，1-启用）
// keyword 关键词（可选，模糊匹配实体名称）
// pageNo 页码（默认1）
// pageSize 每页数量（默认10）
export const getBusinessEntityPage = (params) => {
  return request.get({ url: '/system/business/entities/page', params })
}