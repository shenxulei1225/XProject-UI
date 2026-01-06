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
