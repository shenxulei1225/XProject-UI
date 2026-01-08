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
