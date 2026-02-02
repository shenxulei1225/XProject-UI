import request from '@/config/axios'

// ==================== 类型定义 ====================

/**
 * 业务管理Portal响应 VO
 */
export interface BusinessPortalRespVO {
  id: number
  name: string
  code: string
  /** 别名（非必填） */
  alias?: string
  icon?: string
  description?: string
  menuId?: number
  pages: PageInfo[]
  createTime?: string
}

/**
 * 页面信息
 */
export interface PageInfo {
  menuId: number
  name: string
  path: string
  pageConfigId?: number
}

/**
 * 业务管理Portal创建请求 VO
 */
export interface BusinessPortalCreateReqVO {
  name: string
  code?: string
  /** 别名（非必填） */
  alias?: string
  icon?: string
  description?: string
}

/**
 * 业务管理Portal创建响应 VO
 */
export interface BusinessPortalCreateRespVO {
  businessId: number
  menuId: number
  defaultPageId?: number
}

/**
 * 业务管理Portal更新请求 VO
 */
export interface BusinessPortalUpdateReqVO {
  name: string
  /** 别名（非必填） */
  alias?: string
  icon?: string
  description?: string
}

// ==================== API 函数 ====================

/**
 * 获取业务列表
 */
export function getBusinessList(): Promise<BusinessPortalRespVO[]> {
  return request.get({
    url: '/system/business/portal/list'
  })
}

/**
 * 创建业务
 */
export function createBusiness(data: BusinessPortalCreateReqVO): Promise<BusinessPortalCreateRespVO> {
  return request.post({
    url: '/system/business/portal/create',
    data
  })
}

/**
 * 获取业务的所有页面（通过业务代码）
 */

export function getBusinessPagesByCode(code: string): Promise<BusinessPortalRespVO> {
  return request.get({
    url: `/system/business/portal/code/${code}/pages`
  })
}

/**
 * 获取业务的所有页面（通过业务ID，保留兼容）
 */
export function getBusinessPages(businessId: number): Promise<PageInfo[]> {
  return request.get({
    url: `/system/business/portal/${businessId}/pages`
  })
}

/**
 * 检查业务类型代码是否存在
 */
export function checkBusinessCodeExists(code: string): Promise<boolean> {
  return request.get({
    url: '/system/business/portal/check-code',
    params: { code }
  })
}

/**
 * 检查业务名称是否存在
 */
export function checkBusinessNameExists(name: string): Promise<boolean> {
  return request.get({
    url: '/system/business/portal/check-name',
    params: { name }
  })
}

/**
 * 更新业务
 */
export function updateBusiness(businessId: number, data: BusinessPortalUpdateReqVO): Promise<void> {
  return request.put({
    url: `/system/business/portal/${businessId}`,
    data
  })
}

/**
 * 删除业务
 */
export function deleteBusiness(businessId: number): Promise<void> {
  return request.delete({
    url: `/system/business/portal/${businessId}`
  })
}

