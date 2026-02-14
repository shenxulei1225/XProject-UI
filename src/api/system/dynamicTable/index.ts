import request from '@/config/axios'

// ==================== 动态表管理 API ====================

/**
 * 创建动态表
 * @param modelId 模型ID
 */
export const createDynamicTable = (modelId: number) => {
  return request.post({ url: '/system/dynamic-table/create', params: { modelId } })
}

/**
 * 删除动态表
 * @param id 动态表ID
 */
export const deleteDynamicTable = (id: number) => {
  return request.delete({ url: '/system/dynamic-table/delete', params: { id } })
}

/**
 * 获取动态表详情
 * @param id 动态表ID
 */
export const getDynamicTable = (id: number) => {
  return request.get({ url: '/system/dynamic-table/get', params: { id } })
}

/**
 * 根据模型ID获取动态表
 * @param modelId 模型ID
 */
export const getDynamicTableByModelId = (modelId: number) => {
  return request.get({ url: '/system/dynamic-table/get-by-model', params: { modelId } })
}

/**
 * 根据业务类型获取动态表列表
 * @param businessTypeCode 业务类型编码
 */
export const listDynamicTablesByBusinessType = (businessTypeCode: string) => {
  return request.get({ url: '/system/dynamic-table/list-by-business-type', params: { businessTypeCode } })
}

/**
 * 检查模型是否已创建动态表
 * @param modelId 模型ID
 */
export const hasDynamicTable = (modelId: number) => {
  return request.get({ url: '/system/dynamic-table/has-dynamic-table', params: { modelId } })
}

// ==================== 字段同步 API ====================

/**
 * 同步模型字段到动态表
 * @param modelId 模型ID
 */
export const syncModelFields = (modelId: number) => {
  return request.post({ url: '/system/dynamic-table/sync-fields', params: { modelId } })
}

/**
 * 获取动态表的字段列表
 * @param dynamicTableId 动态表ID
 */
export const listDynamicTableColumns = (dynamicTableId: number) => {
  return request.get({ url: '/system/dynamic-table/columns', params: { dynamicTableId } })
}

// ==================== 数据操作 API ====================

/**
 * 插入数据到动态表
 * @param modelId 模型ID
 * @param data 数据（key为字段ID，value为字段值）
 */
export const insertDynamicTableData = (modelId: number, data: Record<string, any>) => {
  return request.post({ url: '/system/dynamic-table/data/insert', data: { modelId, data } })
}

/**
 * 更新动态表数据
 * @param modelId 模型ID
 * @param recordId 记录ID
 * @param data 数据（key为字段ID，value为字段值）
 */
export const updateDynamicTableData = (modelId: number, recordId: number, data: Record<string, any>) => {
  return request.put({ url: '/system/dynamic-table/data/update', data: { modelId, recordId, data } })
}

/**
 * 删除动态表数据
 * @param modelId 模型ID
 * @param recordId 记录ID
 */
export const deleteDynamicTableData = (modelId: number, recordId: number) => {
  return request.delete({ url: '/system/dynamic-table/data/delete', params: { modelId, recordId } })
}

/**
 * 获取动态表单条数据
 * @param modelId 模型ID
 * @param recordId 记录ID
 */
export const getDynamicTableData = (modelId: number, recordId: number) => {
  return request.get({ url: '/system/dynamic-table/data/get', params: { modelId, recordId } })
}

/**
 * 查询动态表数据列表
 * @param modelId 模型ID
 * @param pageNo 页码
 * @param pageSize 每页数量
 */
export const listDynamicTableData = (modelId: number, pageNo: number = 1, pageSize: number = 10) => {
  return request.get({ url: '/system/dynamic-table/data/list', params: { modelId, pageNo, pageSize } })
}

// ==================== 审计日志 API ====================

/**
 * 获取动态表审计日志
 * @param dynamicTableId 动态表ID
 */
export const listDynamicTableAuditLogs = (dynamicTableId: number) => {
  return request.get({ url: '/system/dynamic-table/audit-logs', params: { dynamicTableId } })
}

// ==================== 业务类型配置 API ====================

/**
 * 获取所有存储类型选项（与后端 BusinessTypeController /config/storage-types 一致）
 */
export const getStorageTypes = () => {
  return request.get({ url: '/system/business-type/config/storage-types' })
}

/**
 * 创建业务类型配置
 */
export const createBusinessTypeConfig = (data: any) => {
  return request.post({ url: '/system/business-type-config/create', data })
}

/**
 * 获取业务类型配置列表
 */
export const listBusinessTypeConfigs = () => {
  return request.get({ url: '/system/business-type-config/list' })
}

/**
 * 根据业务类型编码获取配置
 */
export const getBusinessTypeConfigByCode = (businessTypeCode: string) => {
  return request.get({ url: '/system/business-type-config/get-by-code', params: { businessTypeCode } })
}
