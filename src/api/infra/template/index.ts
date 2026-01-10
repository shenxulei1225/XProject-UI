import request from '@/config/axios'

/**
 * 文件模板 VO
 */
export interface FileTemplateVO {
  id?: number // 模板编号
  name: string // 模板名称
  code?: string // 模板编码
  description?: string // 模板描述
  modelId?: number // 关联模型ID
  modelName?: string // 关联模型名称
  filePath?: string // 文件路径
  fileType?: string // 文件类型
  status?: number // 状态（0-禁用，1-启用）
  remark?: string // 备注
  createTime?: string // 创建时间
}

/**
 * 模板分页查询参数
 */
export interface FileTemplatePageReqVO {
  pageNo?: number
  pageSize?: number
  name?: string // 模板名称（模糊查询）
  modelId?: number // 模型ID
  status?: number // 状态
}

/**
 * 模板创建/更新请求参数
 */
export interface FileTemplateSaveReqVO {
  id?: number
  name: string
  code?: string
  description?: string
  modelId?: number
  filePath?: string
  fileType?: string
  status?: number
  remark?: string
}

/**
 * 查询文件模板分页列表
 */
export const getFileTemplatePage = (params: FileTemplatePageReqVO) => {
  return request.get({ url: '/infra/file-template/page', params })
}

/**
 * 查询文件模板列表（不分页）
 */
export const getFileTemplateList = (params?: { modelId?: number; status?: number }) => {
  return request.get({ url: '/infra/file-template/list', params })
}

/**
 * 查询文件模板详情
 */
export const getFileTemplate = (id: number) => {
  return request.get({ url: '/infra/file-template/get', params: { id } })
}

/**
 * 新增文件模板
 */
export const createFileTemplate = (data: FileTemplateSaveReqVO) => {
  return request.post({ url: '/infra/file-template/create', data })
}

/**
 * 修改文件模板
 */
export const updateFileTemplate = (data: FileTemplateSaveReqVO) => {
  return request.put({ url: '/infra/file-template/update', data })
}

/**
 * 删除文件模板
 */
export const deleteFileTemplate = (id: number) => {
  return request.delete({ url: '/infra/file-template/delete', params: { id } })
}

/**
 * 批量删除文件模板
 */
export const deleteFileTemplateList = (ids: number[]) => {
  return request.delete({ url: '/infra/file-template/delete-list', params: { ids } })
}




















































