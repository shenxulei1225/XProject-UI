import request from '@/config/axios'



  // "name": "生产设备",
  // "parentId": 0,
  // "businessTypeCode": "equipment",
  // "sort": 1,
  // "description": "生产相关设备分类",
  // "status": 1

// 修改分类
export const updateCategory = (data) => {
  return request.put({ url: '/system/category/update', data })
}


// 创建分类
export const createCategory = (data) => {
  return request.post({ url: '/system/category/create', data })
}
// 获取分类树
export const getCategoryTree = (params) => {
  return request.get({ url: '/system/category/tree', params })
}


// 删除分类
export const deleteCategory = (params) => {
  return request.delete({ url: '/system/category/delete', params })
}

// 获取分类列表
export const getCategoryList = (params) => {
  return request.get({ url: '/system/category/list', params })
}

// 获取分类详情
export const getCategoryById = (params) => {
  return request.get({ url: '/system/category/get', params })
}

