import request from '@/config/axios'
import type { BusinessTypeDetailRespVO } from '@/api/system/businessType'
import { getBusinessTypeByCode } from '@/api/system/businessType'

// ==================== 类型定义 ====================

// 说明：该模块仅作为过渡层保留 API 函数名，类型和后端模型全部收敛到 businessType/pageConfig 等模块。

/**
 * 业务管理Portal创建请求 VO
 */
/** 存储类型：GENERIC=通用存储，DEDICATED=专用表 */
export type StorageTypeEnum = 'GENERIC' | 'DEDICATED'

/** 业务状态（与后端 BusinessTypeBaseVO.status 一致：String） */
export type BusinessStatusEnum = 'active' | 'inactive'

export interface BusinessCreateReqVO {
  name: string
  code: string
  /** 显示顺序，不传时默认 0（后端 @NotNull） */
  sort?: number
  /** 存储类型，不传时默认 GENERIC（后端 @NotBlank） */
  storageType?: StorageTypeEnum
  /** 状态，不传时默认 active（后端 @NotNull，String） */
  status?: BusinessStatusEnum
  /** 父级业务类型 ID，不传时默认 null（根级） */
  parentId?: number | null
  /** 别名（仅前端使用，可映射到 description） */
  alias?: string
  icon?: string
  description?: string
}

/**
 * 业务管理Portal创建响应 VO
 */
export interface BusinessCreateRespVO {
  businessId: number
}

/**
 * 业务管理Portal更新请求 VO
 */
export interface BusinessUpdateReqVO {
  name: string
  /** 别名（仅前端使用） */
  alias?: string
  icon?: string
  description?: string
}

// ==================== API 函数 ====================

// ==================== 过渡 API：推荐直接使用 businessType/pageConfig 模块 ====================

export function getBusinessList() {
  return request.get<BusinessTypeDetailRespVO[]>({
    url: '/system/business-type/list-all'
  })
}

export function createBusiness(data: BusinessCreateReqVO) {
  const payload = {
    ...data,
    sort: data.sort ?? 0,
    storageType: data.storageType ?? 'GENERIC',
    status: data.status ?? 'active',
    parentId: data.parentId ?? null
  }
  return request.post<BusinessCreateRespVO>({
    url: '/system/business-type/create',
    data: payload
  })
}

/**
 * 根据业务代码获取业务信息（兼容旧接口）
 * @deprecated 推荐直接使用 getBusinessTypeByCode
 */
export async function getBusinessPagesByCode(code: string): Promise<BusinessTypeDetailRespVO> {
  return await getBusinessTypeByCode(code)
}

/**
 * 更新业务（兼容旧接口）
 * @deprecated 推荐直接使用 businessType 模块的 API
 */
export async function updateBusiness(businessId: number, data: BusinessUpdateReqVO): Promise<void> {
  // 先获取当前业务信息
  const { getBusinessTypeById } = await import('@/api/system/businessType')
  const current = await getBusinessTypeById(businessId)
  if (!current) {
    throw new Error('业务不存在')
  }

  // 构建更新 payload，保持其他字段不变
  const payload = {
    id: current.id,
    sort: current.sort,
    name: data.name,
    code: current.code,
    parentId: current.parentId ?? null,
    status: current.status,
    description: data.description ?? current.description,
    icon: data.icon ?? current.icon,
    associationFields: current.associationFields,
    storageType: current.storageType,
    dedicatedTableName: current.dedicatedTableName,
    physicalColumnMapping: current.physicalColumnMapping,
    enableRuleEngine: current.enableRuleEngine
  }

  return request.put({
    url: '/system/business-type/update',
    data: payload
  })
}

/**
 * 业务管理Portal更新请求 VO（兼容旧类型）
 * @deprecated 推荐使用 BusinessUpdateReqVO
 */
export type BusinessPortalUpdateReqVO = BusinessUpdateReqVO

// 其余业务类型相关操作（校验、更新、删除等），请直接使用 businessType 模块导出的 API。

