import request from '@/config/axios'

// 创建业务模型
// "name": "9kg 泡沫灭火器 A 型号",
// "businessTypeCode": "equipment",
// "description": "适用于消防设备的9kg泡沫灭火器A型号",
// "status": 1
export const createBusinessModel = (data) => {
  return request.post({ url: '/system/business/models/create', data })
}

// 更新业务模型
// data.id 模型编号（必填）
export const updateBusinessModel = (data) => {
  return request.put({ url: '/system/business/models/update', data })
}

// 删除业务模型
export const deleteBusinessModel = (id) => {
  return request.delete({ url: '/system/business/models/delete', params: { id } })
}

// 获取业务模型详情
export const getBusinessModel = (id) => {
  return request.get({ url: '/system/business/models/get', params: { id } })
}

// 查询业务模型列表
// businessTypeCode 业务类型代码（可选）
// categoryId 分类ID（可选）
export const getBusinessModelList = (params) => {
  return request.get({ url: '/system/business/models/list', params })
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
// data.modelId 模型编号（必填）
// data.fieldAssignments 字段分配数组
//   - fieldId 字段ID（必填）
//   - required 是否必填（非必填）
//   - defaultValue 默认值（非必填）
//   - validationRules 验证规则（非必填）
export const assignFieldsToModel = (data) => {
  return request.post({ url: '/system/business/models/fields/batch-assign', data })
}

// 为模型分配单个字段
// modelId: 1,	模型ID,示例值(1)
// fieldId: 1,	字段ID,示例值(1)
// required: true,	是否必填,示例值(true)
// defaultValue: "默认值",	默认值,示例值("默认值")
// validationRules: "{\"min\":0,\"max\":100}",	验证规则,示例值("{\"min\":0,\"max\":100}")
export const assignFieldToModel = (data) => {
  return request.post({ url: '/system/business/models/fields/assign', data })
}

// 解除模型与字段的关联
// data.modelId 模型编号（必填）
// data.fieldId 字段编号（必填）


export const unassignFieldFromModel = (data) => {
  return request.delete({ url: '/system/business/models/fields/unassign', data })
}

// 获取模型已分配的字段列表
// modelId 模型编号

// 返回参数实例：
// {
//   "field": {
//     "name": "长度",
//     "type": "NUMBER",
//     "unit": "米",
//     "description": "长度（米）",
//     "source": "USER",
//     "status": 1,
//     "id": 1024,
//     "createTime": ""
//   },
//   "required": true,
//   "defaultValue": "默认值",
//   "validationRules": "{\"min\":0,\"max\":100}"
// }
export const getModelFields = (modelId) => {
  return request.get({ url: '/system/business/models/fields', params: { modelId } })
}

// 更新字段业务规则
// data.modelId 模型编号（必填）
// data.fieldId 字段编号（必填）
// data.required 是否必填（非必填）
// data.isSearchable 是否可查询（非必填）
// data.isSortable 是否可排序（非必填）
// data.defaultValue 默认值（非必填）
// data.validationRules 验证规则（非必填）
// 注意：fieldGroupId 已移除，分组关联应通过 modelFieldGroupAssignment API 管理
export const updateFieldRules = (data) => {
  return request.put({ url: '/system/business/models/fields/rules', data })
}

// ========== 模型字段分组关联管理 ==========

// 将字段分配到分组
// modelId 模型ID（必填）
// fieldId 字段ID（必填）
// groupId 分组ID（必填）
export const assignFieldToGroup = (modelId, fieldId, groupId) => {
  return request.post({ 
    url: '/system/model-field-group-assignment/assign', 
    params: { modelId, fieldId, groupId } 
  })
}

// 从分组移除字段（取消分组关联）
// modelId 模型ID（必填）
// fieldId 字段ID（必填）
export const unassignFieldFromGroup = (modelId, fieldId) => {
  return request.delete({ 
    url: '/system/model-field-group-assignment/unassign', 
    params: { modelId, fieldId } 
  })
}

// 获取分组下的字段列表
// modelId 模型ID（必填）
// groupId 分组ID（必填）
export const getFieldsByGroup = (modelId, groupId) => {
  return request.get({ 
    url: '/system/model-field-group-assignment/fields', 
    params: { modelId, groupId } 
  })
}

// ========== 批量查询接口（性能优化）==========

// 批量获取业务模型详情
// ids 模型ID数组（必填）
// 返回：模型详情数组
export const getBusinessModelsBatch = (ids) => {
  return request.get({ url: '/system/business/models/batch', params: { ids: ids.join(',') } })
}

// 批量获取多个模型的字段列表
// modelIds 模型ID数组（必填）
// 返回：Map<模型ID, 字段列表>
export const getModelFieldsBatch = (modelIds) => {
  return request.get({ url: '/system/business/models/fields/batch', params: { modelIds: modelIds.join(',') } })
}

// ========== 模型字段分组相关接口 ==========

// 创建模型字段分组
// data.modelId 模型ID（必填）
// data.name 分组名称（必填）
// data.color 分组颜色（可选，默认#409eff）
// data.sort 排序顺序（可选）
export const createModelFieldGroup = (data) => {
  return request.post({ url: '/system/model-field-group/create', data })
}

// 更新模型字段分组
// data.modelId 模型ID（必填）
// data.id 分组ID（必填）
// data.name 分组名称（必填）
// data.color 分组颜色（可选）
// data.sort 排序顺序（可选）
export const updateModelFieldGroup = (data) => {
  return request.put({ url: '/system/model-field-group/update', data })
}

// 删除模型字段分组
// modelId 模型ID（必填）
// groupId 分组ID（必填）
export const deleteModelFieldGroup = (modelId, groupId) => {
  return request.delete({ url: '/system/model-field-group/delete', params: { modelId, groupId } })
}

// 获取模型字段分组详情
// modelId 模型ID（必填）
// groupId 分组ID（必填）
export const getModelFieldGroup = (modelId, groupId) => {
  return request.get({ url: '/system/model-field-group/get', params: { modelId, groupId } })
}

// 根据模型ID查询字段分组列表
// modelId 模型ID（必填）
export const listModelFieldGroups = (modelId) => {
  return request.get({ url: '/system/model-field-group/list', params: { modelId } })
}

// 将字段分配到分组
// modelId 模型ID（必填）
// fieldId 字段ID（必填）
// groupId 分组ID（必填）
export const assignFieldToGroup = (modelId, fieldId, groupId) => {
  return request.post({ url: '/system/model-field-group-assignment/assign', params: { modelId, fieldId, groupId } })
}

// 从分组移除字段
// modelId 模型ID（必填）
// fieldId 字段ID（必填）
export const unassignFieldFromGroup = (modelId, fieldId) => {
  return request.delete({ url: '/system/model-field-group-assignment/unassign', params: { modelId, fieldId } })
}

// 获取分组下的字段列表
// modelId 模型ID（必填）
// groupId 分组ID（必填）
export const getFieldsByGroup = (modelId, groupId) => {
  return request.get({ url: '/system/model-field-group-assignment/fields', params: { modelId, groupId } })
}

// 重排分组内字段顺序
// modelId 模型ID（必填）
// groupId 分组ID（必填）
// fieldIds 字段ID数组（必填），按期望顺序排列
export const reorderGroupFields = (modelId, groupId, fieldIds) => {
  return request.post({
    url: '/system/model-field-group-assignment/reorder',
    params: { modelId, groupId },
    data: fieldIds
  })
}