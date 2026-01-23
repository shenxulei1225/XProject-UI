import request from '@/config/axios'

// ==================== API 定义 ====================

/**
 * 模型-分类关联 API
 * 
 * 提供 Model-Category 多对多关联的所有操作接口
 */
export const ModelCategoryRelationApi = {
  /**
   * 关联单个模型到单个分类
   * @param modelId 模型ID
   * @param categoryId 分类ID
   */
  associate: async (modelId: number, categoryId: number): Promise<boolean> => {
    return await request.post({
      url: `/system/model-category-relation/associate`,
      params: { modelId, categoryId }
    })
  },

  /**
   * 批量关联单个模型到多个分类
   * @param modelId 模型ID
   * @param categoryIds 分类ID列表
   */
  batchAssociateModelToCategories: async (
    modelId: number,
    categoryIds: number[]
  ): Promise<boolean> => {
    return await request.post({
      url: `/system/model-category-relation/model/${modelId}/categories`,
      data: categoryIds
    })
  },

  /**
   * 获取模型关联的分类ID列表
   * @param modelId 模型ID
   */
  getModelCategoryIds: async (modelId: number): Promise<number[]> => {
    return await request.get({
      url: `/system/model-category-relation/model/${modelId}/category-ids`
    })
  }
}
