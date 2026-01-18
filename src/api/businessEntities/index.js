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
// id 实体编号（必填）
// businessTypeCode 业务类型编码（可选，用于路由到正确的存储策略）
// forceDelete 是否强制删除（可选，同时删除所有关联关系）
export const deleteBusinessEntity = (id, businessTypeCode, forceDelete) => {
  const params = { id }
  if (businessTypeCode) params.businessTypeCode = businessTypeCode
  if (forceDelete !== undefined) params.forceDelete = forceDelete
  return request.delete({ url: '/system/business/entities/delete', params })
}

// 获取业务实体详情
export const getBusinessEntity = (params) => {
  return request.get({ url: '/system/business/entities/get', params })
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

// 获取导入模板
// modelId 模型ID（可选，用于生成带字段说明的模板）
// 返回：Excel文件（业务实体导入模板.xls）
export const getBusinessEntityImportTemplate = (modelId) => {
  const params = modelId ? { modelId } : undefined
  return request.download({ url: '/system/business/entities/get-import-template', params })
}

// 导入业务实体数据
// formData.file Excel文件（必填，MultipartFile类型）
// formData.updateSupport 是否支持更新已存在的数据（可选，默认false）
// 返回结果包含：
//   - createEntityNames: 创建成功的实体名称数组
//   - updateEntityNames: 更新成功的实体名称数组
//   - failureEntityNames: 导入失败的实体集合（key为实体名称，value为失败原因）
//   - totalCount: 导入总数
//   - successCount: 成功数量
//   - failureCount: 失败数量
export const importBusinessEntity = (formData) => {
  return request.upload({ url: '/system/business/entities/import', data: formData })
}

// 导出业务实体数据（Excel格式）
// params.businessTypeCode 业务类型编码（可选）
// params.modelId 模型ID（可选）
// params.status 状态（可选，0-禁用，1-启用）
// params.keyword 关键词（可选，模糊匹配实体名称）
// params.format 导出格式（可选，excel/csv/json，默认excel）
export const exportBusinessEntity = (params) => {
  return request.download({ url: '/system/business/entities/export-excel', params })
}

// 获取实体树形结构
// 返回：树形结构的实体列表，包含 children 字段
export const getBusinessEntityTree = (params) => {
  return request.get({ url: '/system/architecture/entity/tree', params })
}

// 【模式G】按分类查询跨业务类型的实体
// categoryId 分类ID（必填，如区域分类ID）
// entitySourceBusinessType 实体来源业务类型（必填，如 equipment）
// 返回：关联的实体列表（树形结构）
export const getEntitiesByCategoryCrossBusiness = (categoryId, entitySourceBusinessType) => {
  return request.get({ 
    url: '/system/architecture/entity/by-category-cross-business', 
    params: { categoryId, entitySourceBusinessType } 
  })
}

// 获取关联到指定实体的其他实体列表（反向查询）
// id 目标实体ID（必填）
// modelCode 过滤条件：只返回指定 Model 的关联 Entity（可选）
export const getRelatedEntities = (id, params) => {
  return request.get({ url: `/system/entity/${id}/related`, params })
}

// 统计关联到指定实体的其他实体数量
// id 目标实体ID（必填）
// modelCode 过滤条件：只统计指定 Model 的关联 Entity（可选）
// businessTypeCode 目标 Entity 的业务类型编码（可选，用于路由到正确的存储策略）
export const countRelatedEntities = (id, modelCode, businessTypeCode) => {
  const params = {}
  if (modelCode) params.modelCode = modelCode
  if (businessTypeCode) params.businessTypeCode = businessTypeCode
  return request.get({ url: `/system/entity/${id}/related/count`, params })
}