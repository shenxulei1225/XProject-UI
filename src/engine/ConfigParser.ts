/**
 * 配置解析器
 * 
 * 职责：格式转换，将后端格式转换为前端格式
 * 只负责格式转换，不包含业务逻辑
 * 
 * @see UI/配置架构分析与优化方案.md
 */

import type {
  PageConfig,
  LayoutConfig,
  SectionConfig
} from './types'
import type { ViewConfig } from '@/types/view-config'
import type { PageConfigRespVO } from '@/api/system/pageConfig'
import { getErrorMessage } from './ErrorMessages'

/**
 * 配置解析器类
 * 
 * 职责：格式转换，将后端格式转换为前端格式
 * - 将 PageConfigRespVO 转换为 PageConfig
 * - 纯格式转换，无业务逻辑
 */
export class ConfigParser {
  /**
   * 解析配置（格式转换）
   * 只负责格式转换，不包含业务逻辑
   * 
   * @param rawConfig 后端原始配置
   * @returns 前端格式的配置
   * @throws {Error} 配置格式错误时抛出异常
   */
  parse(rawConfig: PageConfigRespVO): PageConfig {
    if (!rawConfig) {
      throw new Error(getErrorMessage('CONFIG_PARSE_ERROR'))
    }

    if (!rawConfig.pageType) {
      throw new Error(getErrorMessage('PAGE_TYPE_MISSING'))
    }

    if (!rawConfig.config) {
      throw new Error(getErrorMessage('CONFIG_PARSE_ERROR'))
    }

    // 格式转换：将 PageConfigRespVO 转换为 PageConfig
    const parsed: PageConfig = {
      pageType: rawConfig.pageType as any, // 直接使用后端返回的 pageType，不进行映射
      config: {
        pageName: rawConfig.config.pageName || '未命名页面',
        views: (rawConfig.config.views || []) as ViewConfig[],
        defaultView: rawConfig.config.defaultView,
        layout: rawConfig.config.layout as LayoutConfig | undefined,
        sections: (rawConfig.config.sections || []) as SectionConfig[],
        ...rawConfig.config // 保留其他配置字段
      }
    }
    
    // 调试日志：检查原始视图配置是否包含第一级别分类字段
    if (parsed.config.views && parsed.config.views.length > 0) {
      console.log('[ConfigParser] 解析后的视图配置:', {
        viewCount: parsed.config.views.length,
        firstView: parsed.config.views[0] ? {
          id: parsed.config.views[0].id,
          name: parsed.config.views[0].name,
          topLevelCategoryId: (parsed.config.views[0] as any).topLevelCategoryId,
          categorySystemName: (parsed.config.views[0] as any).categorySystemName,
          rightContentBusinessType: (parsed.config.views[0] as any).rightContentBusinessType, // 新增
          allKeys: Object.keys(parsed.config.views[0]),
          fullView: JSON.parse(JSON.stringify(parsed.config.views[0]))
        } : null
      })
    }
    
    return parsed
  }


}
