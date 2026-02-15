import request from '@/config/axios'

export interface CategoryRespVO {
  id: number
  name: string
  parentId: number
  categoryTypeCode: string
  sort: number
  description?: string
  status: number
  createTime?: string
  children?: CategoryRespVO[]
}

export interface CategorySaveReqVO {
  id?: number
  name: string
  parentId: number
  categoryTypeCode: string
  sort: number
  description?: string
  status: number
}

export interface CategoryListReqVO {
  categoryTypeCode?: string
  name?: string
  status?: number
  pageNo?: number
  pageSize?: number
}

export interface CategoryDeleteReqVO {
  id: number | string
  categoryTypeCode?: string
  cascade?: boolean
}

export const CategoryApi = {
  // 修改分类
  updateCategory: (data: CategorySaveReqVO) => {
    return request.put({ url: '/system/category/update', data })
  },

  // 创建分类
  createCategory: (data: CategorySaveReqVO) => {
    return request.post({ url: '/system/category/create', data })
  },

  // 获取分类树
  getCategoryTree: (params: CategoryListReqVO) => {
    return request.get<CategoryRespVO[]>({ url: '/system/category/tree', params })
  },

  // 删除分类
  deleteCategory: (params: CategoryDeleteReqVO | number) => {
    const data = typeof params === 'number' ? { id: params } : params
    return request.delete({ url: '/system/category/delete', params: data })
  },

  // 获取分类列表
  getCategoryList: (params: CategoryListReqVO) => {
    return request.get<CategoryRespVO[]>({ url: '/system/category/list', params })
  },

  // 获取分类详情
  getCategoryById: (params: number | { id: number }) => {
    const query = typeof params === 'number' ? { id: params } : params
    return request.get<CategoryRespVO>({ url: '/system/category/get', params: query })
  }
}
