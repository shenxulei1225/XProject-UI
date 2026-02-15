import request from '@/config/axios'

// ==================== 类型定义 ====================

/**
 * 业务类型下拉/映射响应 VO（/system/business/types）
 */
export interface BusinessTypeRespVO {
  id: number
  name: string
  code: string
  parentId?: number
  status?: number
}

export interface BusinessTypeSimpleRespVO {
  code: string
  name: string
  description?: string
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
  businessTypeCode: string
  businessTypeName: string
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
export interface BusinessTypePageReqVO {
  pageNo?: number
  pageSize?: number
  keyword?: string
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

/**
 * 业务类型全量信息 VO（/system/business-type/* 系列）
 *
 * 对应后端 BusinessTypeRespVO & BusinessTypeBaseVO：
 * - 核心字段：id、name、code、parentId、status、description、icon、sort
 * - 存储配置：storageType、dedicatedTableName、physicalColumnMapping、enableRuleEngine
 * - 扩展字段：createTime、typeLevel、children、associationFields
 */
export interface BusinessTypeDetailRespVO {
  /** 业务类型编号 */
  id: number
  /** 显示顺序 */
  sort: number
  /** 业务类型名称 */
  name: string
  /** 业务类型编码 */
  code: string
  /** 父级业务类型编号 */
  parentId?: number | null
  /** 状态：active / inactive */
  status: string
  /** 描述 */
  description?: string
  /** 别名（业务数据是什么，如：产品、设备、人员等） */
  alias?: string
  /** 图标 */
  icon?: string
  /** 关联字段定义（JSON 格式） */
  associationFields?: string
  /** 存储类型：GENERIC / DEDICATED */
  storageType: string
  /** 专用表名 */
  dedicatedTableName?: string
  /** 物理列映射配置（JSON 格式） */
  physicalColumnMapping?: string
  /** 是否启用规则引擎 */
  enableRuleEngine?: boolean
  /** 创建时间 */
  createTime?: string
  /** 业务类型级别：SYSTEM / USER */
  typeLevel?: string
  /** 子业务类型列表（树形结构时使用） */
  children?: BusinessTypeDetailRespVO[]
  /** 关联页面列表 */
  pages?: any[]
}

// ==================== API 函数 ====================

/**
 * 检查业务类型是否存在
 * @param businessTypeCode 业务类型代码
 * @returns 是否存在
 */
export function checkBusinessTypeExists(businessTypeCode: string) {
  return request.get<boolean>({
    url: '/system/business-type/exists',
    params: { businessTypeCode }
  })
}

/**
 * 获取所有业务类型列表
 * @returns 业务类型列表
 *
 * 注意：实际接口路径是 /system/business/types
 */
export function getBusinessTypeList() {
  return request.get<BusinessTypeRespVO[]>({
    url: '/system/business/types'
  })
}

/**
 * 获取所有业务类型（扁平列表，对应 /system/business-type/list-all）
 *
 * 用途：
 * - 业务管理门户入口（业务列表）
 * - 动态业务相关功能中，以业务类型为维度的导航与配置
 */
export function getBusinessTypeAllList() {
  return request.get<BusinessTypeDetailRespVO[]>({
    url: '/system/business-type/list-all'
  })
}

export function getBusinessTypeSimpleList() {
  return request.get<BusinessTypeSimpleRespVO[]>({
    url: '/system/business-type/list-simple'
  })
}

/**
 * 根据业务类型编码获取业务类型详情
 */
export function getBusinessTypeByCode(businessTypeCode: string) {
  return request.get<BusinessTypeDetailRespVO>({
    url: '/system/business-type/get-by-code',
    params: { businessTypeCode }
  })
}

/**
 * 根据业务类型编号获取详情
 */
export function getBusinessTypeById(id: number) {
  return request.get<BusinessTypeDetailRespVO>({
    url: '/system/business-type/get',
    params: { id }
  })
}

// ==================== BusinessTypeApi ====================

/**
 * 业务类型 API
 *
 * 注意：实际接口路径是 /system/business-types，与 TemplateModelApi 中的业务类型接口一致
 */
export const BusinessTypeApi = {
  /**
   * 获取业务类型列表（用于下拉选择）
   * 使用 /system/business-type/list-all 接口，转换为 BusinessTypeRespVO 格式
   */
  getList: async (): Promise<BusinessTypeRespVO[]> => {
    const list = await getBusinessTypeAllList()
    // 转换为 BusinessTypeRespVO 格式
    return list.map(item => ({
      id: item.id,
      name: item.name,
      code: item.code,
      parentId: item.parentId ?? undefined,
      status: item.status === 'active' ? 0 : 1
    }))
  },

  getSimpleList: async (): Promise<BusinessTypeSimpleRespVO[]> => {
    return await getBusinessTypeSimpleList()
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
      params: { currentBusinessTypeCode: sourceCode }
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

