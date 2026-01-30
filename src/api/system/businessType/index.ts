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

// ==================== 业务基础字段类型定义 ====================

export interface BusinessTypeBaseFieldRespVO {
  id: number
  businessTypeCode: string
  fieldCode: string
  fieldName: string
  dataType: string
  required?: boolean
  defaultValue?: string
  description?: string
  typeConfig?: string
  sortOrder?: number
  status: number
  createTime?: string
  updateTime?: string
  fieldSource?: string
  editable?: boolean
  deletable?: boolean
}

export interface BusinessTypeBaseFieldSaveReqVO {
  id?: number
  businessTypeCode: string
  fieldCode: string
  fieldName: string
  dataType: string
  required?: boolean
  defaultValue?: string
  description?: string
  typeConfig?: string
  sortOrder?: number
  status?: number
}

export interface BusinessTypeBaseFieldPageReqVO {
  pageNo?: number
  pageSize?: number
  businessTypeCode?: string
  keyword?: string
  dataType?: string
  status?: number
}

export interface BusinessTypeBaseFieldDataTypeOption {
  code: string
  name: string
  description: string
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
  return request
    .get({
      url: '/system/business-type/check',
      params: { businessType }
    })
    .catch(() => {
      // 如果接口不存在，通过列表接口检查
      return request.get({
        url: '/system/business/types'
      }) as Promise<BusinessTypeRespVO[]>
    })
    .then((list: BusinessTypeRespVO[]) => {
      // return list.some((item) => item.value === businessType)
      return list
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
  }) as Promise<BusinessTypeRespVO[]>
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

// ==================== BusinessTypeBaseFieldApi ====================

export const BusinessTypeBaseFieldApi = {
  /**
   * 根据业务类型获取固定列字段列表（仅启用）
   */
  listByBusinessTypeCode: async (
    businessTypeCode: string
  ): Promise<BusinessTypeBaseFieldRespVO[]> => {
    return await request.get({
      url: '/system/business-type-base-field/list',
      params: { businessTypeCode }
    })
  },

  /**
   * 分页查询固定列字段
   */
  getPage: async (
    params: BusinessTypeBaseFieldPageReqVO
  ): Promise<{
    list: BusinessTypeBaseFieldRespVO[]
    total: number
  }> => {
    return await request.get({
      url: '/system/business-type-base-field/page',
      params
    })
  },

  /**
   * 创建固定列字段
   */
  create: async (data: BusinessTypeBaseFieldSaveReqVO): Promise<number> => {
    return await request.post({
      url: '/system/business-type-base-field/create',
      data
    })
  },

  /**
   * 更新固定列字段
   */
  update: async (data: BusinessTypeBaseFieldSaveReqVO): Promise<boolean> => {
    return await request.put({
      url: '/system/business-type-base-field/update',
      data
    })
  },

  /**
   * 删除固定列字段
   */
  delete: async (id: number): Promise<boolean> => {
    return await request.delete({
      url: '/system/business-type-base-field/delete',
      params: { id }
    })
  },

  /**
   * 更新字段状态
   */
  updateStatus: async (id: number, status: number): Promise<boolean> => {
    return await request.put({
      url: '/system/business-type-base-field/update-status',
      params: { id, status }
    })
  },

  /**
   * 获取支持的数据类型列表
   */
  getDataTypes: async (): Promise<BusinessTypeBaseFieldDataTypeOption[]> => {
    return await request.get({
      url: '/system/business-type-base-field/data-types'
    })
  }
}
