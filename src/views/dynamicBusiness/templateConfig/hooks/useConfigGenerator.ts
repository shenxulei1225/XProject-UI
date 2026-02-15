import { v4 as uuidv4 } from 'uuid'
import type { ConfigFormData } from './useTemplatePreview'
import type { AliasOption } from '@/types/view-config'
import { DataSanitizer } from '../utils/dataSanitizer'

/**
 * PageConfig 接口（与后端对应）
 */
export interface PageConfig {
  menuId?: number
  pageName: string
  businessType: string
  pattern: string
  views: ViewConfig[]
  createTime?: string
  updateTime?: string
}

/**
 * 视图配置接口
 */
export interface ViewConfig {
  id: string
  name: string
  pattern: 'A' | 'B' | 'C' | 'D'

  leftTreeCategoryTypeCode?: string
  /** 右侧内容业务类型（实体列表的业务类型），如果未设置则使用页面级别的businessType */
  rightContentBusinessType?: string
  displayOrder: number
  isDefault: boolean
  enabled: boolean
  fields: string[]
  /** 默认显示的字段列表（字段code数组），用于列表初始化时显示 */
  defaultDisplayFields?: string[]
  /** 分类体系名称（用户友好的名称，如："设备类型分类"、"区域分类"） */
  categorySystemName?: string
  /** 视图分类体系的根分类ID（见 ViewConfig.topLevelCategoryId 的语义说明） */
  topLevelCategoryId?: number | string | null
  /** 列别名配置 */
  aliasOption?: AliasOption[]
}

/**
 * 配置生成器 Hook
 * 
 * 功能：
 * 1. 根据表单数据生成完整的 PageConfig JSON
 * 2. 自动生成视图 ID（UUID）
 * 3. 设置默认值（第一个 Tab 为默认视图，所有视图默认启用）
 * 
 * @returns 配置生成函数
 */
export function useConfigGenerator() {
  /**
   * 生成 PageConfig JSON（优化版）
   * 
   * @param formData 配置表单数据
   * @param menuId 菜单 ID（可选）
   * @returns PageConfig 对象或 null（如果生成失败）
   */
  const generatePageConfig = (
    formData: ConfigFormData,
    menuId?: number
  ): PageConfig | null => {
    try {
      // 参数验证
      if (!formData) {
        throw new Error('表单数据不能为空')
      }

      // 清洗数据
      const sanitizedData = DataSanitizer.sanitizeObject(formData)

      if (!sanitizedData.pageName || sanitizedData.pageName.trim() === '') {
        throw new Error('页面名称不能为空')
      }

      if (!sanitizedData.businessType || sanitizedData.businessType.trim() === '') {
        throw new Error('业务类型不能为空')
      }

      if (!sanitizedData.tabs || sanitizedData.tabs.length === 0) {
        throw new Error('至少需要配置一个Tab')
      }

      // if (!sanitizedData.fields || sanitizedData.fields.length === 0) {
      //   throw new Error('至少需要选择一个字段')
      // }

      // 生成视图配置列表
      const views: ViewConfig[] = sanitizedData.tabs.map((tab: any, index) => {
        // 验证 Tab 数据
        if (!tab.name || tab.name.trim() === '') {
          throw new Error(`Tab ${index + 1} 的名称不能为空`)
        }

        if (!tab.pattern || !['A', 'B', 'C', 'D'].includes(tab.pattern)) {
          throw new Error(`Tab ${index + 1} 的架构模式无效`)
        }

        return {
          id: tab.id || uuidv4(), // 使用已有ID或生成新ID
          name: tab.name.trim(),
          pattern: tab.pattern,
          leftTreeCategoryTypeCode: tab.leftTreeCategoryTypeCode || undefined, // 新增：左侧树分类类型
          rightContentBusinessType: tab.rightContentBusinessType || undefined, // 新增：右侧内容业务类型
          displayOrder: tab.displayOrder ?? index,
          isDefault: index === 0, // 第一个 Tab 为默认视图
          enabled: true, // 所有视图默认启用
          fields: sanitizedData.fields, // 所有视图共享字段列表
          defaultDisplayFields: (tab as any).defaultDisplayFields || undefined, // 默认显示的字段列表
          // 复制视图时需要保留的分类体系信息
          topLevelCategoryId: tab.topLevelCategoryId !== undefined ? tab.topLevelCategoryId : undefined,
          categorySystemName: tab.categorySystemName || undefined,
          aliasOption: Array.isArray((tab as any).aliasOption) ? (tab as any).aliasOption : undefined
        }
      })

      // 生成 PageConfig
      const pageConfig: PageConfig = {
        pageName: sanitizedData.pageName.trim(),
        businessType: sanitizedData.businessType.trim(),
        pattern: sanitizedData.tabs[0]?.pattern || 'A', // 使用第一个 Tab 的 pattern 作为页面 pattern
        views,
        createTime: new Date().toISOString(),
        updateTime: new Date().toISOString()
      }

      // 如果提供了 menuId，添加到配置中
      if (menuId !== undefined) {
        pageConfig.menuId = menuId
      }

      return pageConfig

    } catch (error: any) {
      console.error('生成 PageConfig 失败:', error)
      return null
    }
  }

  /**
   * 生成视图 ID（UUID）
   * 
   * @returns UUID 字符串
   */
  const generateViewId = (): string => {
    return uuidv4()
  }

  /**
   * 验证生成的配置是否有效（优化版）
   * 
   * @param pageConfig PageConfig 对象
   * @returns 是否有效
   */
  const validatePageConfig = (pageConfig: PageConfig | null): boolean => {
    if (!pageConfig) {
      console.error('[validatePageConfig] 配置对象为空')
      return false
    }

    try {
      // 验证必填字段
      if (!pageConfig.pageName || pageConfig.pageName.trim() === '') {
        const error = new Error('页面名称不能为空')
        console.error('[validatePageConfig]', error.message, { pageConfig })
        throw error
      }

      if (!pageConfig.businessType || pageConfig.businessType.trim() === '') {
        const error = new Error('业务类型不能为空')
        console.error('[validatePageConfig]', error.message, { pageConfig })
        throw error
      }

      if (!pageConfig.pattern) {
        const error = new Error('架构模式不能为空')
        console.error('[validatePageConfig]', error.message, { pageConfig })
        throw error
      }

      // 验证视图列表
      // 注意：根据新的统一页面逻辑，单视图页面也使用 MultiTabDataManagementPage
      // 但配置生成器应该始终生成至少一个视图（因为表单验证要求至少一个 Tab）
      if (!pageConfig.views || pageConfig.views.length === 0) {
        const error = new Error('视图列表不能为空（至少需要配置一个 Tab）')
        console.error('[validatePageConfig]', error.message, { pageConfig })
        throw error
      }

      // 验证视图配置
      pageConfig.views.forEach((view, index) => {
        if (!view.id) {
          const error = new Error(`视图 ${index + 1} 的ID不能为空`)
          console.error('[validatePageConfig]', error.message, { view, index })
          throw error
        }

        if (!view.name || view.name.trim() === '') {
          const error = new Error(`视图 ${index + 1} 的名称不能为空`)
          console.error('[validatePageConfig]', error.message, { view, index })
          throw error
        }

        if (!view.pattern) {
          const error = new Error(`视图 ${index + 1} 的架构模式不能为空`)
          console.error('[validatePageConfig]', error.message, { view, index })
          throw error
        }

        // 验证 pattern 值是否有效
        if (!['A', 'B', 'C', 'D'].includes(view.pattern)) {
          const error = new Error(`视图 ${index + 1} 的架构模式无效: ${view.pattern}，必须是 A、B、C 或 D`)
          console.error('[validatePageConfig]', error.message, { view, index })
          throw error
        }
      })

      // 验证默认视图
      const defaultViews = pageConfig.views.filter(v => v.isDefault)
      if (defaultViews.length === 0) {
        const error = new Error('必须有一个默认视图（第一个 Tab 应设置为默认视图）')
        console.error('[validatePageConfig]', error.message, { 
          views: pageConfig.views.map(v => ({ id: v.id, name: v.name, isDefault: v.isDefault }))
        })
        throw error
      }

      if (defaultViews.length > 1) {
        const error = new Error(`只能有一个默认视图，但发现 ${defaultViews.length} 个`)
        console.error('[validatePageConfig]', error.message, { 
          defaultViews: defaultViews.map(v => ({ id: v.id, name: v.name }))
        })
        throw error
      }

      console.log('[validatePageConfig] 配置验证通过', {
        pageName: pageConfig.pageName,
        businessType: pageConfig.businessType,
        pattern: pageConfig.pattern,
        viewsCount: pageConfig.views.length,
        defaultView: defaultViews[0]?.name
      })
      return true

    } catch (error: any) {
      console.error('[validatePageConfig] 配置验证失败:', error.message, error)
      // 将错误信息附加到错误对象上，方便调用方获取详细错误
      if (error instanceof Error) {
        (error as any).validationDetails = {
          pageConfig: pageConfig ? {
            pageName: pageConfig.pageName,
            businessType: pageConfig.businessType,
            pattern: pageConfig.pattern,
            viewsCount: pageConfig.views?.length || 0
          } : null
        }
      }
      // 返回 false 而不是抛出错误，保持向后兼容
      return false
    }
  }

  return {
    generatePageConfig,
    generateViewId,
    validatePageConfig
  }
}
