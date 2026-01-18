import request from '@/config/axios'
import type { PageTemplate, ApplyTemplateRequest, ApplyTemplateResponse } from './types'

/**
 * 页面模板 API
 */
export const PageTemplateApi = {
  /**
   * 获取页面模板列表
   */
  getPageTemplates: async (): Promise<PageTemplate[]> => {
    return await request.get({
      url: '/system/templates/page-templates'
    })
  },

  /**
   * 获取模板详情
   * @param templateId 模板ID
   */
  getTemplateDetail: async (templateId: string): Promise<PageTemplate> => {
    return await request.get({
      url: `/system/templates/page-templates/${templateId}`
    })
  },

  /**
   * 应用模板创建页面配置
   * @param data 应用模板请求
   */
  applyTemplate: async (data: ApplyTemplateRequest): Promise<ApplyTemplateResponse> => {
    return await request.post({
      url: '/system/page-config/apply-template',
      data
    })
  }
}

// 导出类型
export * from './types'

/**
 * 应用模板创建页面配置（便捷函数）
 * @param data 应用模板请求
 */
export async function applyTemplate(data: ApplyTemplateRequest): Promise<{ data: ApplyTemplateResponse }> {
  return await PageTemplateApi.applyTemplate(data).then(result => ({ data: result }))
}
