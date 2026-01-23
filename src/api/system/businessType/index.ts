import request from '@/config/axios'

// ==================== 类型定义 ====================

/**
 * 业务类型响应 VO
 */
export interface BusinessTypeRespVO {
  id: number
  label: string
  value: string
  sort: number
  status: number
  remark?: string
}

/**
 * 业务类型关系响应 VO
 */
export interface BusinessTypeRelationRespVO {
  id: number
  sourceBusinessTypeCode: string
  targetBusinessTypeCode: string
  relationType: string
  createTime?: string
}

/**
 * 业务类型关系创建请求 VO
 */
export interface BusinessTypeRelationCreateReqVO {
  sourceBusinessTypeCode: string
  targetBusinessTypeCode: string
  relationType?: string
  relationName?: string
  defaultFieldName?: string
  autoCreateField?: boolean
}

/**
 * 可用目标业务类型
 */
export interface AvailableTarget {
  value: string
  label: string
}

// ==================== API 函数 ====================

/**
 * 检查业务类型是否存在
 * @param businessType 业务类型代码
 * @returns 是否存在
 * 
 * 注意：如果后端没有此接口，可能需要通过列表接口检查
 */
export function checkBusinessTypeExists(businessType: string) {
  return request.get({
    url: '/system/business-type/check',
    params: { businessType }
  }).catch(() => {
    // 如果接口不存在，通过列表接口检查
    return request.get({
      url: '/system/business/types'
    }).then((list: BusinessTypeRespVO[]) => {
      return list.some(item => item.value === businessType)
    })
  })
}

/**
 * 获取所有业务类型列表
 * @returns 业务类型列表
 * 
 * 注意：实际接口路径是 /system/business/types
 */
export function getBusinessTypeList() {
  return request.get({
    url: '/system/business/types'
  })
}

// ==================== BusinessTypeApi ====================

/**
 * 业务类型 API
 * 
 * 注意：实际接口路径是 /system/business/types，与 TemplateModelApi 中的业务类型接口一致
 */
export const BusinessTypeApi = {
  /**
   * 获取业务类型列表
   */
  getList: async (): Promise<BusinessTypeRespVO[]> => {
    return await request.get({
      url: '/system/business/types'
    })
  },

  /**
   * 删除业务类型
   * @param id 业务类型ID
   */
  delete: async (id: number): Promise<boolean> => {
    return await request.delete({
      url: `/system/business/types/${id}`
    })
  }
}

// ==================== BusinessTypeRelationApi ====================

/**
 * 业务类型关系 API
 */
export const BusinessTypeRelationApi = {
  /**
   * 获取所有业务类型关系列表
   */
  getAllRelations: async (): Promise<BusinessTypeRelationRespVO[]> => {
    return await request.get({
      url: '/system/business-type-relation/list'
    })
  },

  /**
   * 根据源业务类型代码获取关系列表
   * @param sourceCode 源业务类型代码
   */
  getRelationsBySourceCode: async (sourceCode: string): Promise<BusinessTypeRelationRespVO[]> => {
    return await request.get({
      url: '/system/business-type-relation/list-by-source',
      params: { sourceBusinessTypeCode: sourceCode }
    })
  },

  /**
   * 根据目标业务类型代码获取关系列表
   * @param targetCode 目标业务类型代码
   */
  getRelationsByTargetCode: async (targetCode: string): Promise<BusinessTypeRelationRespVO[]> => {
    return await request.get({
      url: '/system/business-type-relation/list-by-target',
      params: { targetBusinessTypeCode: targetCode }
    })
  },

  /**
   * 获取可用的目标业务类型列表
   * @param sourceCode 源业务类型代码
   */
  getAvailableTargets: async (sourceCode: string): Promise<AvailableTarget[]> => {
    return await request.get({
      url: '/system/business-type-relation/available-targets',
      params: { sourceBusinessTypeCode: sourceCode }
    })
  },

  /**
   * 创建业务类型关系
   * @param data 创建请求
   */
  create: async (data: BusinessTypeRelationCreateReqVO): Promise<number> => {
    return await request.post({
      url: '/system/business-type-relation/create',
      data
    })
  },

  /**
   * 删除业务类型关系
   * @param id 关系ID
   */
  delete: async (id: number): Promise<boolean> => {
    return await request.delete({
      url: '/system/business-type-relation/delete',
      params: { id }
    })
  }
}
