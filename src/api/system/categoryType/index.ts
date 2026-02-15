import request from '@/config/axios'

export interface CategoryTypeRespVO {
  id: number
  code: string
  name: string
  status: number
  description?: string
}

export const CategoryTypeApi = {
  /**
   * 获取启用的分类类型列表
   */
  getEnabledList: async (): Promise<CategoryTypeRespVO[]> => {
    return await request.get({
      url: '/system/category-type/list-enabled'
    })
  }
}

