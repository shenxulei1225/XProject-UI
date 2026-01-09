import request from '@/config/axios'

// 业务类型响应 VO
export interface BusinessTypeRespVO {
  id: number // 业务类型ID
  sort: number // 显示顺序
  label: string // 业务类型名称
  value: string // 业务类型编码
  status: number // 状态（1-启用，0-禁用）
  remark?: string // 备注
  createTime?: string // 创建时间
}

// 业务类型创建请求 VO
export interface BusinessTypeCreateReqVO {
  sort: number // 显示顺序（必填）
  label: string // 业务类型名称（必填，最大长度100）
  value: string // 业务类型编码（必填，最大长度100）
  status: number // 状态（必填，1-启用，0-禁用）
  remark?: string // 备注（可选）
}

// 业务类型 API
export const BusinessTypeApi = {
  // 获取业务类型列表
  getList: async (): Promise<BusinessTypeRespVO[]> => {
    return await request.get({ url: '/system/business/types' })
  },

  // 获取业务类型详情
  get: async (id: number): Promise<BusinessTypeRespVO> => {
    return await request.get({ url: `/system/business/types/${id}` })
  },

  // 创建业务类型
  create: async (data: BusinessTypeCreateReqVO): Promise<number> => {
    return await request.post({ url: '/system/business/types', data })
  },

  // 更新业务类型
  update: async (id: number, data: BusinessTypeCreateReqVO): Promise<boolean> => {
    return await request.put({ url: `/system/business/types/${id}`, data })
  },

  // 删除业务类型
  delete: async (id: number): Promise<boolean> => {
    return await request.delete({ url: `/system/business/types/${id}` })
  }
}

// 业务类型关联关系响应 VO
export interface BusinessTypeRelationRespVO {
  id: number // 关联ID
  sourceBusinessTypeCode: string // 源业务类型编码
  sourceBusinessTypeName?: string // 源业务类型名称
  targetBusinessTypeCode: string // 目标业务类型编码
  targetBusinessTypeName?: string // 目标业务类型名称
  relationName: string // 关联名称
  autoCreateField?: boolean // 是否自动创建关联字段
  defaultFieldName?: string // 默认关联字段名称
  modelRelationCount?: number // 展开的 Model 关联数量
  createTime?: string // 创建时间
}

// 业务类型关联关系创建请求 VO
export interface BusinessTypeRelationCreateReqVO {
  sourceBusinessTypeCode: string // 源业务类型编码（必填）
  targetBusinessTypeCode: string // 目标业务类型编码（必填）
  relationName?: string // 关联名称（可选，默认自动生成）
  autoCreateField?: boolean // 是否自动创建关联字段，默认 true
  defaultFieldName?: string // 默认关联字段名称（可选）
}

// 可关联的目标业务类型
export interface AvailableTarget {
  businessTypeCode: string // 业务类型编码
  businessTypeName: string // 业务类型名称
  modelCount: number // Model 数量
}

// 业务类型关联关系 API
export const BusinessTypeRelationApi = {
  // 创建业务类型关联
  create: async (data: BusinessTypeRelationCreateReqVO): Promise<number> => {
    return await request.post({ url: '/system/business-type-relation/create', data })
  },

  // 删除业务类型关联
  delete: async (id: number): Promise<boolean> => {
    return await request.delete({ url: '/system/business-type-relation/delete', params: { id } })
  },

  // 获取业务类型关联详情
  get: async (id: number): Promise<BusinessTypeRelationRespVO> => {
    return await request.get({ url: '/system/business-type-relation/get', params: { id } })
  },

  // 获取所有业务类型关联列表
  getAllRelations: async (): Promise<BusinessTypeRelationRespVO[]> => {
    return await request.get({ url: '/system/business-type-relation/list' })
  },

  // 根据源业务类型编码获取关联列表
  getRelationsBySourceCode: async (sourceBusinessTypeCode: string): Promise<BusinessTypeRelationRespVO[]> => {
    return await request.get({ 
      url: '/system/business-type-relation/list-by-source', 
      params: { sourceBusinessTypeCode } 
    })
  },

  // 根据目标业务类型编码获取关联列表
  getRelationsByTargetCode: async (targetBusinessTypeCode: string): Promise<BusinessTypeRelationRespVO[]> => {
    return await request.get({ 
      url: '/system/business-type-relation/list-by-target', 
      params: { targetBusinessTypeCode } 
    })
  },

  // 获取可关联的目标业务类型列表
  getAvailableTargets: async (sourceBusinessTypeCode: string): Promise<AvailableTarget[]> => {
    return await request.get({ 
      url: '/system/business-type-relation/available-targets', 
      params: { sourceBusinessTypeCode } 
    })
  },

  // 检查业务类型关联是否存在
  exists: async (sourceBusinessTypeCode: string, targetBusinessTypeCode: string): Promise<boolean> => {
    return await request.get({ 
      url: '/system/business-type-relation/exists', 
      params: { sourceBusinessTypeCode, targetBusinessTypeCode } 
    })
  }
}