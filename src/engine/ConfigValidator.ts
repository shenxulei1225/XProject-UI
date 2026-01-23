/**
 * 配置验证器
 * 
 * 职责：数据验证
 * - 验证配置格式
 * - 验证必填字段
 * - 验证业务规则
 * 
 * @see UI/配置架构分析与优化方案.md
 */

import type { ParsedPageConfig } from './types'
import type { PageConfigRespVO } from '@/api/system/pageConfig'

/**
 * 配置验证器类
 * 
 * 职责：数据验证
 */
export class ConfigValidator {
  /**
   * 验证配置
   * 验证配置格式、必填字段、业务规则
   * 
   * @param config 配置对象
   * @param rawConfig 原始配置（用于错误提示）
   * @throws {Error} 验证失败时抛出异常
   */
  validate(config: ParsedPageConfig, rawConfig?: PageConfigRespVO): void {
    // 验证页面类型（不再硬编码，支持任意字符串类型）
    if (!config.pageType) {
      throw new Error('pageType 不能为空')
    }

    // 验证多Tab页面必须有视图
    if (config.pageType === 'multi-tab-data-management') {
      if (!config.views || config.views.length === 0) {
        // 检查原始配置，给出更详细的错误信息
        const originalViews = rawConfig?.config?.views

        // 记录详细的调试信息
        const debugInfo = {
          menuId: rawConfig?.menuId || 'unknown',
          pageType: config.pageType,
          hasOriginalViews: originalViews !== undefined,
          originalViewsType: Array.isArray(originalViews) ? 'array' : typeof originalViews,
          originalViewsLength: Array.isArray(originalViews) ? originalViews.length : 'N/A',
          parsedViewsLength: config.views?.length || 0,
          configKeys: rawConfig?.config ? Object.keys(rawConfig.config) : [],
          fullConfig: rawConfig?.config
        }
        console.error('[ConfigValidator] 多Tab页面视图配置错误:', debugInfo)

        // 检查配置中是否有其他字段，判断是否应该使用其他页面类型
        const hasSections = rawConfig?.config?.sections && Array.isArray(rawConfig.config.sections) && rawConfig.config.sections.length > 0

        if (!originalViews || !Array.isArray(originalViews) || originalViews.length === 0) {
          let errorMessage = `多Tab页面必须至少包含1个视图（menuId: ${rawConfig?.menuId || 'unknown'}）。\n`
          errorMessage += '请检查页面配置：\n'
          errorMessage += '1. 配置中是否包含 views 字段\n'
          errorMessage += '2. views 是否为非空数组\n'

          // 如果配置中有 sections，可能是 mixed-pattern-dashboard 类型
          if (hasSections) {
            errorMessage += '3. 检测到配置中有 sections 字段，该页面可能应该使用 mixed-pattern-dashboard 页面类型\n'
          }

          errorMessage += '4. 如果该页面不需要多Tab功能，请考虑使用 single-pattern-page 页面类型\n'
          errorMessage += '5. 如果配置正确但仍报错，请联系管理员检查后端配置数据\n'
          errorMessage += `\n配置字段: ${debugInfo.configKeys.join(', ')}`

          throw new Error(errorMessage)
        } else {
          // 有视图但都被禁用了
          const disabledViews = originalViews.filter((v: any) => v.enabled === false)
          throw new Error(
            `多Tab页面配置了 ${originalViews.length} 个视图，但全部被禁用（enabled: false）。\n` +
            `已禁用的视图: ${disabledViews.map((v: any) => v.name || v.id).join(', ')}\n` +
            '请至少启用一个视图，或检查视图配置是否正确。'
          )
        }
      }
    }

    // 验证每个视图必须有pattern
    if (config.views && config.views.length > 0) {
      config.views.forEach(view => {
        if (!view.pattern) {
          throw new Error(`视图"${view.name}"缺少 pattern 字段`)
        }

        // 验证 pattern 的有效性
        const validPatterns = ['A', 'B', 'C', 'D']
        if (!validPatterns.includes(view.pattern)) {
          throw new Error(`视图"${view.name}"的 pattern 无效: ${view.pattern}`)
        }
      })
    }

    // 验证默认视图ID是否存在
    if (config.defaultViewId) {
      const defaultView = config.views.find(v => v.id === config.defaultViewId)
      if (!defaultView) {
        throw new Error(`默认视图ID "${config.defaultViewId}" 不存在于视图列表中`)
      }
    }

    // 验证混合模式页面必须有区域配置
    if (config.pageType === 'mixed-pattern-dashboard') {
      if (!config.sections || config.sections.length === 0) {
        throw new Error('混合模式页面必须至少包含1个区域')
      }
    }

    // 验证区域配置
    if (config.sections && config.sections.length > 0) {
      config.sections.forEach(section => {
        // 验证区域类型
        const validSectionTypes = ['stat-card', 'chart', 'list', 'tree', 'map']
        if (!validSectionTypes.includes(section.type)) {
          throw new Error(`区域"${section.name}"的类型无效: ${section.type}`)
        }

        // 验证区域位置
        if (!section.position) {
          throw new Error(`区域"${section.name}"缺少位置配置`)
        }

        const { row, col, rowSpan, colSpan } = section.position
        if (row < 0 || col < 0 || rowSpan <= 0 || colSpan <= 0) {
          throw new Error(`区域"${section.name}"的位置配置无效`)
        }
      })
    }
  }
}
