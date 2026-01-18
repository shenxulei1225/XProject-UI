import request from '@/config/axios'

// ==================== 类型定义 ====================

/**
 * 单实体关联响应 VO
 */
export interface EntityCategoryAssociationRespVO {
  entityId: number
  successCategoryIds: number[]
  failedCategoryIds: number[]
  skippedCategoryIds: number[]
}

/**
 * 批量关联请求 VO
 */
export interface BatchEntityCategoryAssociationReqVO {
  entityIds: number[]
  categoryIds: number[]
  businessTypeCode: string
}

/**
 * 批量关联响应 VO
 */
export interface BatchEntityCategoryAssociationRespVO {
  totalEntities: number
  totalCategories: number
  successCount: number
  failedCount: number
  skippedCount: number
  entityResults: EntityCategoryAssociationRespVO[]
}

// ==================== API 定义 ====================

/**
 * 实体-分类关联 API
 * 
 * 提供 Entity-Category 多对多关联的所有操作接口
 */
export const EntityCategoryRelationApi = {
  // ==================== 单实体操作 ====================

  /**
   * 批量关联单个实体到多个分类
   * @param entityId 实体ID
   * @param categoryIds 分类ID列表
   * @param businessTypeCode 业务类型编码
   */
  batchAssociateEntityToCategories: async (
    entityId: number,
    categoryIds: number[],
    businessTypeCode: string
  ): Promise<EntityCategoryAssociationRespVO> => {
    return await request.post({
      url: `/system/entity-category-relation/entity/${entityId}/categories`,
      params: { businessTypeCode },
      data: categoryIds
    })
  },

  /**
   * 批量取消单个实体与多个分类的关联
   * @param entityId 实体ID
   * @param categoryIds 分类ID列表
   */
  batchDisassociateEntityFromCategories: async (
    entityId: number,
    categoryIds: number[]
  ): Promise<boolean> => {
    return await request.delete({
      url: `/system/entity-category-relation/entity/${entityId}/categories`,
      data: categoryIds
    })
  },

  /**
   * 替换单个实体的所有分类关联
   * @param entityId 实体ID
   * @param categoryIds 新的分类ID列表
   * @param businessTypeCode 业务类型编码
   */
  replaceEntityCategories: async (
    entityId: number,
    categoryIds: number[],
    businessTypeCode: string
  ): Promise<EntityCategoryAssociationRespVO> => {
    return await request.put({
      url: `/system/entity-category-relation/entity/${entityId}/categories`,
      params: { businessTypeCode },
      data: categoryIds
    })
  },

  /**
   * 获取实体关联的分类ID列表
   * @param entityId 实体ID
   */
  getEntityCategoryIds: async (entityId: number): Promise<number[]> => {
    return await request.get({
      url: `/system/entity-category-relation/entity/${entityId}/category-ids`
    })
  },

  // ==================== 多实体操作 ====================

  /**
   * 批量关联多个实体到多个分类
   * @param reqVO 批量关联请求
   */
  batchAssociateEntitiesToCategories: async (
    reqVO: BatchEntityCategoryAssociationReqVO
  ): Promise<BatchEntityCategoryAssociationRespVO> => {
    return await request.post({
      url: '/system/entity-category-relation/batch/associate',
      data: reqVO
    })
  },

  /**
   * 批量取消多个实体与多个分类的关联
   * @param reqVO 批量取消关联请求
   */
  batchDisassociateEntitiesFromCategories: async (
    reqVO: BatchEntityCategoryAssociationReqVO
  ): Promise<BatchEntityCategoryAssociationRespVO> => {
    return await request.post({
      url: '/system/entity-category-relation/batch/disassociate',
      data: reqVO
    })
  },

  /**
   * 批量替换多个实体的分类关联
   * @param reqVO 批量替换请求
   */
  batchReplaceEntitiesCategories: async (
    reqVO: BatchEntityCategoryAssociationReqVO
  ): Promise<BatchEntityCategoryAssociationRespVO> => {
    return await request.post({
      url: '/system/entity-category-relation/batch/replace',
      data: reqVO
    })
  },

  // ==================== 单分类-多实体操作 ====================

  /**
   * 批量关联多个实体到单个分类
   * @param categoryId 分类ID
   * @param entityIds 实体ID列表
   * @param businessTypeCode 业务类型编码
   */
  batchAssociateEntitiesToCategory: async (
    categoryId: number,
    entityIds: number[],
    businessTypeCode: string
  ): Promise<BatchEntityCategoryAssociationRespVO> => {
    return await request.post({
      url: `/system/entity-category-relation/category/${categoryId}/entities`,
      params: { businessTypeCode },
      data: entityIds
    })
  },

  /**
   * 批量取消多个实体与单个分类的关联
   * @param categoryId 分类ID
   * @param entityIds 实体ID列表
   */
  batchDisassociateEntitiesFromCategory: async (
    categoryId: number,
    entityIds: number[]
  ): Promise<BatchEntityCategoryAssociationRespVO> => {
    return await request.delete({
      url: `/system/entity-category-relation/category/${categoryId}/entities`,
      data: entityIds
    })
  },

  /**
   * 获取分类关联的实体ID列表
   * @param categoryId 分类ID
   */
  getCategoryEntityIds: async (categoryId: number): Promise<number[]> => {
    return await request.get({
      url: `/system/entity-category-relation/category/${categoryId}/entity-ids`
    })
  }
}
