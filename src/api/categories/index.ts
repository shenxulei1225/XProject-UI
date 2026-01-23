import request from '@/config/axios'

// ==================== 分类管理 API ====================

/**
 * 创建分类
 */
export const createCategory = (data: {
  name: string
  businessTypeCode: string
  parentId?: number
  description?: string
  status?: number
  isEntity?: boolean
  entityModelId?: number
  customFields?: string  // JSON 字符串格式
}) => {
  return request.post({ url: '/system/category/create', data })
}

/**
 * 更新分类
 */
export const updateCategory = (data: {
  id: number
  name?: string
  description?: string
  status?: number
  parentId?: number
  businessTypeCode: string
  customFields?: string  // JSON 字符串格式
}) => {
  return request.put({ url: '/system/category/update', data })
}

/**
 * 删除分类
 */
export const deleteCategory = (id: number, businessTypeCode: string, cascade: boolean = false) => {
  return request.delete({ 
    url: '/system/category/delete', 
    params: { id, businessTypeCode, cascade } 
  })
}

/**
 * 获取分类详情
 */
export const getCategory = (id: number, businessTypeCode: string) => {
  return request.get({ url: '/system/category/get', params: { id, businessTypeCode } })
}

/**
 * 获取分类树
 */
export const getCategoryTree = (businessTypeCode: string, status?: number) => {
  return request.get({ url: '/system/category/tree', params: { businessTypeCode, status } })
}

/**
 * 获取分类路径
 */
export const getCategoryPath = (id: number, businessTypeCode: string) => {
  return request.get({ url: '/system/category/get-path', params: { id, businessTypeCode } })
}

/**
 * 获取子分类列表
 */
export const getCategoryChildren = (id: number, businessTypeCode: string, status?: number) => {
  return request.get({ url: '/system/category/get-children', params: { id, businessTypeCode, status } })
}

/**
 * 搜索分类
 */
export const searchCategories = (keyword: string, businessTypeCode: string) => {
  return request.get({ url: '/system/category/search', params: { keyword, businessTypeCode } })
}

/**
 * 批量创建分类
 */
export const batchCreateCategory = (categories: Array<{
  name: string
  businessTypeCode: string
  parentId?: number
  description?: string
  status?: number
  isEntity?: boolean
  entityModelId?: number
}>) => {
  return request.post({ url: '/system/category/batch-create', data: { categories } })
}

/**
 * 拖拽分类（排序/改层级）
 * 
 * @param data 拖拽请求参数
 * @param data.dragId 被拖拽的分类ID
 * @param data.targetId 目标节点ID（BEFORE/AFTER 必填）
 * @param data.targetParentId 目标父节点ID（INNER 必填；BEFORE/AFTER 可留空自动取目标父级）
 * @param data.position 拖拽位置：BEFORE（在目标节点前面）、AFTER（在目标节点后面）、INNER（拖入目标节点内部）
 * @param data.businessTypeCode 业务类型编码
 */
export const dragCategory = (data: {
  dragId: number
  targetId?: number
  targetParentId?: number
  position: 'BEFORE' | 'AFTER' | 'INNER'
  businessTypeCode: string
}) => {
  return request.post({ url: '/system/category/drag', data })
}
