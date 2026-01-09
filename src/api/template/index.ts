import request from '@/config/axios'

// 模板和模型 VO
export interface TemplateModelVO {
  id: number // 模型ID
  code: string // 模型编码
  name: string // 模型名称
  businessTypeCode: string // 业务类型编码
  description: string // 模型描述
  status: number // 模型状态（1-启用，0-禁用）
  categoryId?: number // 分类ID
  parentModelId?: number // 父 Model ID
  parentModelName?: string // 父 Model 名称
  isTemplate: boolean // 是否为模板
  nameFieldCode?: string // 名称字段编码
  childCount?: number // 子 Model 数量（如果是模板）
  canCreateEntity?: boolean // 是否可以创建实体
  canCreateChild?: boolean // 是否可以创建子 Model
  createTime?: string // 创建时间
  updateTime?: string // 更新时间
}

// 创建模型请求 VO
export interface ModelCreateReqVO {
  name: string // 模型名称
  businessTypeCode: string // 业务类型编码
  description?: string // 模型描述
  status: number // 模型状态
  categoryId?: number // 分类ID
  parentModelId?: number // 父 Model ID
  isTemplate?: boolean // 是否为模板
  nameFieldCode?: string // 名称字段编码
  additionalRelations?: string[] // 额外的关联声明
}

// 更新模型请求 VO
export interface ModelUpdateReqVO {
  id: number // 模型ID
  name?: string // 模型名称
  businessTypeCode?: string // 业务类型编码
  description?: string // 模型描述
  status?: number // 模型状态
  categoryId?: number // 分类ID（单个添加绑定，兼容旧版）
  oldCategoryId?: number // 旧分类ID（支持两种场景：1）单个解绑：只传 oldCategoryId 不传 categoryId；2）移动：同时传 oldCategoryId 和 categoryId）
  categoryIds?: number[] // 分类ID列表（批量操作，支持多对多关系）
  replaceCategories?: boolean // 是否完全替换分类关联（默认false为增量添加，true为完全替换）
  nameFieldCode?: string // 名称字段编码
}

// 创建子模型请求 VO
export interface ChildModelCreateReqVO {
  name: string // Model 名称
  code?: string // Model 编码（可选）
  templateId: number // 模板 ID（父 Model ID）
  additionalRelations?: string[] // 额外的关联声明
  description?: string // 描述
  nameFieldCode?: string // 名称字段编码
  categoryId?: number // 分类 ID
}

// 分页查询请求 VO
export interface ModelPageReqVO {
  businessTypeCode?: string // 业务类型编码
  keyword?: string // 关键词（模糊匹配模型名称和描述）
  status?: number // 模型状态（1-启用，0-禁用）
  pageNo?: number // 页码
  pageSize?: number // 每页数量
}

// 创建模板请求 VO
export interface TemplateCreateReqVO {
  name: string // 模板名称（必填）
  businessTypeCode: string // 业务类型编码（必填）
  description?: string // 模板描述（可选）
  status: number // 模板状态（1-启用，0-禁用）（必填）
  isSystem?: boolean // 是否为系统预设模板（可选）
}

// 模板字段分配请求 VO
export interface TemplateFieldAssignmentReqVO {
  fieldId: number // 字段ID（必填）
  sortOrder?: number // 排序值（可选）
  required?: boolean // 是否必填（可选）
  defaultValue?: string // 默认值（可选）
}

// ========== 业务类型相关类型定义 ==========

// 业务类型响应 VO
export interface BusinessTypeRespVO {
  id: number // 字典数据ID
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

// 模板和模型 API
export const TemplateModelApi = {
  // 创建业务模型
  createModel: async (data: ModelCreateReqVO) => {
    return await request.post({ url: '/system/business/models/create', data })
  },

  // 更新业务模型
  updateModel: async (data: ModelUpdateReqVO) => {
    return await request.put({ url: '/system/business/models/update', data })
  },

  // 删除业务模型
  deleteModel: async (id: number) => {
    return await request.delete({ url: '/system/business/models/delete', params: { id } })
  },

  // 获取业务模型详情
  getModel: async (id: number) => {
    return await request.get({ url: '/system/business/models/get', params: { id } })
  },

  // 查询业务模型列表（不分页）
  listModels: async (params?: { businessTypeCode?: string; categoryId?: number }) => {
    return await request.get({ url: '/system/business/models/list', params })
  },

  // 分页查询业务模型
  pageModel: async (params: ModelPageReqVO) => {
    return await request.get({ url: '/system/business/models/page', params })
  },

  // 搜索业务模型
  searchModels: async (params: { keyword: string; businessTypeCode?: string }) => {
    return await request.get({ url: '/system/business/models/search', params })
  },

  // 按业务类型获取模型列表（已废弃，使用 listModelsByBusinessType 代替）
  // 保留此方法以便兼容，但内部调用新的接口
  getModelTree: async (businessTypeCode: string) => {
    return await request.get({
      url: '/system/business/models/list-by-business-type',
      params: { businessTypeCode }
    })
  },

  // 按业务类型获取模型列表（新接口，返回扁平列表）
  listModelsByBusinessType: async (businessTypeCode: string) => {
    return await request.get({
      url: '/system/business/models/list-by-business-type',
      params: { businessTypeCode }
    })
  },

  // ========== 模板继承相关接口 ==========

  // 创建子 Model（基于模板）
  createChildModel: async (data: ChildModelCreateReqVO) => {
    return await request.post({ url: '/system/model/inheritance/create-child', data })
  },

  // 获取 Model 继承信息
  getInheritanceInfo: async (modelId: number) => {
    return await request.get({ url: '/system/model/inheritance/info', params: { modelId } })
  },

  // 获取模板的所有子 Model
  getChildModels: async (templateId: number) => {
    return await request.get({ url: '/system/model/inheritance/child-models', params: { templateId } })
  },

  // 获取 Model 的父模板
  getParentTemplate: async (modelId: number) => {
    return await request.get({ url: '/system/model/inheritance/parent-template', params: { modelId } })
  },

  // 检查是否可以创建子 Model
  canCreateChild: async (modelId: number) => {
    return await request.get({ url: '/system/model/inheritance/can-create-child', params: { modelId } })
  },

  // 检查是否可以创建实体
  canCreateEntity: async (modelId: number) => {
    return await request.get({ url: '/system/model/inheritance/can-create-entity', params: { modelId } })
  },

  // 检查 Model 是否为模板
  isTemplate: async (modelId: number) => {
    return await request.get({ url: '/system/model/inheritance/is-template', params: { modelId } })
  },

  // 检查 Model 是否有父 Model
  hasParent: async (modelId: number) => {
    return await request.get({ url: '/system/model/inheritance/has-parent', params: { modelId } })
  },

  // 统计模板的子 Model 数量
  countChildModels: async (templateId: number) => {
    return await request.get({ url: '/system/model/inheritance/child-count', params: { templateId } })
  },

  // ========== 业务类型相关接口 ==========

  // 获取业务类型列表
  getBusinessTypeList: async (): Promise<BusinessTypeRespVO[]> => {
    return await request.get({ url: '/system/business/types' })
  },

  // 获取业务类型详情
  getBusinessType: async (id: number): Promise<BusinessTypeRespVO> => {
    return await request.get({ url: `/system/business/types/${id}` })
  },

  // 创建业务类型
  createBusinessType: async (data: BusinessTypeCreateReqVO): Promise<number> => {
    return await request.post({ url: '/system/business/types', data })
  },

  // 更新业务类型
  updateBusinessType: async (id: number, data: BusinessTypeCreateReqVO): Promise<boolean> => {
    return await request.put({ url: `/system/business/types/${id}`, data })
  },

  // 删除业务类型
  deleteBusinessType: async (id: number): Promise<boolean> => {
    return await request.delete({ url: `/system/business/types/${id}` })
  },

  // ========== 模板相关接口 ==========

  // 创建字段模板
  createTemplate: async (data: TemplateCreateReqVO) => {
    return await request.post({ url: '/system/business/templates/create', data })
  },

  // 获取模板列表（不分页）
  listTemplates: async (params?: { businessTypeCode?: string }) => {
    return await request.get({ url: '/system/business/templates/list', params })
  },

  // 获取模板详情
  getTemplate: async (id: number) => {
    return await request.get({ url: '/system/business/templates/get', params: { id } })
  },

  // 更新模板
  updateTemplate: async (data: any) => {
    return await request.put({ url: '/system/business/templates/update', data })
  },

  // 删除模板
  deleteTemplate: async (id: number) => {
    return await request.delete({ url: '/system/business/templates/delete', params: { id } })
  },

  // 获取模板已分配的字段列表
  getTemplateFields: async (templateId: number) => {
    return await request.get({ url: '/system/business/templates/fields/list', params: { templateId } })
  },

  // 批量为模板分配字段
  batchAssignFieldsToTemplate: async (templateId: number, fieldAssignments: TemplateFieldAssignmentReqVO[]) => {
    return await request.post({ 
      url: '/system/business/templates/fields/batch-assign', 
      data: fieldAssignments,
      params: { templateId }
    })
  }
}

