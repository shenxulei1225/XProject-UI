import type { StatusType } from '@/api/infra/tunnel/types'

/**
 * 分区状态
 */
export enum SectionStatus {
  NORMAL = 0,  // 正常
  WARNING = 1, // 警告
  DANGER = 2,  // 危险
  DISABLED = 3 // 停用
}

/**
 * 分区信息
 */
export interface Section {
  id: string
  code: string
  name: string
  compartmentId?: string
  compartmentName?: string
  startPoint: string
  endPoint: string
  length: number
  temperature?: number
  humidity?: number
  o2Level?: number
  co2Level?: number
  status: StatusType
  createTime?: string
  updateTime?: string
}

/**
 * 查询参数
 */
export interface QueryParams {
  pageNo: number
  pageSize: number
  keyword?: string
  status?: StatusType
  compartmentId?: string
}

/**
 * 状态选项
 */
export interface StatusOption {
  value: StatusType
  label: string
  type: '' | 'success' | 'warning' | 'danger' | 'info'
}
