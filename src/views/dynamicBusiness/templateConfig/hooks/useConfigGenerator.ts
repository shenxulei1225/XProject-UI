import { v4 as uuidv4 } from 'uuid'
import type { ConfigFormData } from './useTemplatePreview'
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
  leftTreeBusinessType?: string
  displayOrder: number
  isDefault: boolean
  enabled: boolean
  fields: string[]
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

      if (!sanitizedData.fields || sanitizedData.fields.length === 0) {
        throw new Error('至少需要选择一个字段')
      }

      // 生成视图配置列表
      const views: ViewConfig[] = sanitizedData.tabs.map((tab, index) => {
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
          leftTreeBusinessType: tab.leftTreeBusinessType || undefined,
          displayOrder: tab.displayOrder ?? index,
          isDefault: index === 0, // 第一个 Tab 为默认视图
          enabled: true, // 所有视图默认启用
          fields: sanitizedData.fields // 所有视图共享字段列表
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
      return false
    }

    try {
      // 验证必填字段
      if (!pageConfig.pageName || pageConfig.pageName.trim() === '') {
        throw new Error('页面名称不能为空')
      }

      if (!pageConfig.businessType || pageConfig.businessType.trim() === '') {
        throw new Error('业务类型不能为空')
      }

      if (!pageConfig.pattern) {
        throw new Error('架构模式不能为空')
      }

      // 验证视图列表
      if (!pageConfig.views || pageConfig.views.length === 0) {
        throw new Error('视图列表不能为空')
      }

      // 验证视图配置
      pageConfig.views.forEach((view, index) => {
        if (!view.id) {
          throw new Error(`视图 ${index + 1} 的ID不能为空`)
        }

        if (!view.name || view.name.trim() === '') {
          throw new Error(`视图 ${index + 1} 的名称不能为空`)
        }

        if (!view.pattern) {
          throw new Error(`视图 ${index + 1} 的架构模式不能为空`)
        }
      })

      // 验证默认视图
      const defaultViews = pageConfig.views.filter(v => v.isDefault)
      if (defaultViews.length === 0) {
        throw new Error('必须有一个默认视图')
      }

      if (defaultViews.length > 1) {
        throw new Error('只能有一个默认视图')
      }

      return true

    } catch (error: any) {
      console.error('PageConfig 验证失败:', error)
      return false
    }
  }

  return {
    generatePageConfig,
    generateViewId,
    validatePageConfig
  }
}
