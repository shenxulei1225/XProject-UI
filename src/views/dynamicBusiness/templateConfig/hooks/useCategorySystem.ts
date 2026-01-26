/**
 * 分类体系处理 Hook
 * 
 * 职责：
 * 1. 加载分类树
 * 2. 验证现有分类
 * 3. 查找或创建根分类
 * 4. 确保所有视图的分类体系配置完整
 */

import * as CategoryApi from '@/api/system/category'
import { pinyin } from 'pinyin-pro'
import { CommonStatusEnum } from '@/utils/constants'
import type { PageConfig } from './useConfigGenerator'

/**
 * 需要分类体系的模式
 */
const NEEDS_CATEGORY_PATTERNS = ['A', 'B', 'C'] as const

/**
 * 分类体系处理 Hook
 */
export function useCategorySystem() {
  /**
   * 加载分类树
   * 
   * @param businessTypeCode 业务类型代码
   * @returns 分类树数组
   */
  const loadCategoryTree = async (businessTypeCode: string): Promise<any[]> => {
    console.log('[useCategorySystem] 加载分类树:', {
      businessTypeCode,
      timestamp: new Date().toISOString()
    })

    try {
      const response = await CategoryApi.getCategoryTree({ businessTypeCode })
      
      // 处理不同的响应格式
      let categoryTree: any[] = []
      if (Array.isArray(response)) {
        categoryTree = response
      } else if (response?.data && Array.isArray(response.data)) {
        categoryTree = response.data
      } else if (response?.data?.data && Array.isArray(response.data.data)) {
        categoryTree = response.data.data
      }

      console.log('[useCategorySystem] 分类树加载完成:', {
        businessTypeCode,
        treeCount: categoryTree.length,
        rootCategories: categoryTree.map(c => ({
          id: c.id,
          name: c.name,
          businessTypeCode: c.businessTypeCode
        }))
      })

      return categoryTree
    } catch (error: any) {
      console.error('[useCategorySystem] 加载分类树失败:', {
        businessTypeCode,
        error: error?.message || error
      })
      throw new Error(`加载分类树失败: ${error?.message || '未知错误'}`)
    }
  }

  /**
   * 按ID查找分类
   * 
   * @param categoryTree 分类树
   * @param categoryId 分类ID
   * @returns 分类节点或 null
   */
  const findCategoryById = (categoryTree: any[], categoryId: number | string): any | null => {
    for (const category of categoryTree) {
      if (String(category.id) === String(categoryId)) {
        return category
      }
      if (category.children && Array.isArray(category.children)) {
        const found = findCategoryById(category.children, categoryId)
        if (found) return found
      }
    }
    return null
  }

  /**
   * 按名称查找根分类
   * 
   * @param categoryTree 分类树
   * @param categoryName 分类名称
   * @returns 根分类节点或 null
   */
  const findRootCategoryByName = (categoryTree: any[], categoryName: string): any | null => {
    const normalizedName = categoryName.trim()
    return categoryTree.find(
      (category: any) => (category.name || '').trim() === normalizedName
    ) || null
  }

  /**
   * 验证现有分类
   * 
   * @param view 视图配置
   * @param categoryTree 分类树
   * @param categorySystemName 分类体系名称
   * @returns 是否验证通过
   */
  const validateExistingCategory = (
    view: any,
    categoryTree: any[],
    categorySystemName: string
  ): boolean => {
    if (!view.topLevelCategoryId) {
      return false
    }

    const existingRootCategory = findCategoryById(categoryTree, view.topLevelCategoryId)
    
    if (!existingRootCategory) {
      console.warn('[useCategorySystem] 分类ID不存在:', {
        viewId: view.id,
        topLevelCategoryId: view.topLevelCategoryId
      })
      return false
    }

    // 验证分类名称是否匹配
    const normalizedExpected = categorySystemName.trim()
    const normalizedActual = (existingRootCategory.name || '').trim()
    const nameMatches = normalizedActual === normalizedExpected
    
    if (nameMatches) {
      view.categorySystemName = categorySystemName
      return true
    }

    console.warn('[useCategorySystem] 分类名称不匹配:', {
      viewId: view.id,
      expectedName: normalizedExpected,
      actualName: normalizedActual
    })
    return false
  }

  /**
   * 创建根分类
   * 
   * @param categorySystemName 分类体系名称
   * @param businessTypeCode 业务类型代码
   * @returns 创建的分类ID
   */
  const createRootCategory = async (
    categorySystemName: string,
    businessTypeCode: string
  ): Promise<number | string> => {
    console.log('[useCategorySystem] 创建根分类:', {
      categorySystemName,
      businessTypeCode
    })

    // 生成分类代码（使用拼音）
    const categoryCode = String(pinyin(categorySystemName, { toneType: 'none' }))
      .replace(/\s+/g, '_')
      .toLowerCase()

    const categoryPayload: any = {
      name: categorySystemName,
      code: categoryCode,
      businessTypeCode: businessTypeCode,
      parentId: null,
      status: CommonStatusEnum.ENABLE,
      sort: 0,
    }

    try {
      const createdRootCategory = await CategoryApi.createCategory(categoryPayload)
      
      // 处理不同的响应格式
      let topLevelCategoryId: number | string | undefined
      if (typeof createdRootCategory === 'number') {
        topLevelCategoryId = createdRootCategory
      } else if (createdRootCategory?.id) {
        topLevelCategoryId = createdRootCategory.id
      } else if (createdRootCategory?.data?.id) {
        topLevelCategoryId = createdRootCategory.data.id
      }

      if (!topLevelCategoryId) {
        throw new Error('创建分类成功但未返回分类ID')
      }

      console.log('[useCategorySystem] 根分类创建成功:', {
        categorySystemName,
        topLevelCategoryId
      })

      return topLevelCategoryId
    } catch (error: any) {
      console.error('[useCategorySystem] 创建根分类失败:', {
        categorySystemName,
        error: error?.message || error
      })
      throw new Error(`创建分类体系根分类失败: ${error?.message || '未知错误'}`)
    }
  }

  /**
   * 查找或创建根分类
   * 
   * @param view 视图配置
   * @param categoryTree 分类树
   * @param categorySystemName 分类体系名称
   * @param businessTypeCode 业务类型代码
   * @returns 更新后的分类树
   */
  const findOrCreateRootCategory = async (
    view: any,
    categoryTree: any[],
    categorySystemName: string,
    businessTypeCode: string
  ): Promise<any[]> => {
    // 1. 查找是否已存在同名的根分类
    const existingRootCategory = findRootCategoryByName(categoryTree, categorySystemName)
    
    if (existingRootCategory) {
      view.topLevelCategoryId = existingRootCategory.id
      view.categorySystemName = categorySystemName
      console.log('[useCategorySystem] 找到已存在的根分类:', {
        viewId: view.id,
        categoryId: existingRootCategory.id,
        categoryName: categorySystemName
      })
      return categoryTree
    }

    // 2. 创建新的根分类
    const topLevelCategoryId = await createRootCategory(categorySystemName, businessTypeCode)
    view.topLevelCategoryId = topLevelCategoryId
    view.categorySystemName = categorySystemName

    // 3. 重新加载分类树以包含新创建的分类
    const updatedCategoryTree = await loadCategoryTree(businessTypeCode)
    
    console.log('[useCategorySystem] 根分类创建并设置完成:', {
      viewId: view.id,
      topLevelCategoryId,
      categoryName: categorySystemName
    })

    return updatedCategoryTree
  }

  /**
   * 确保所有视图的分类体系配置完整
   * 
   * @param pageConfig 页面配置
   * @param businessTypeCode 业务类型代码（作为默认值）
   */
  const ensureTopLevelCategories = async (
    pageConfig: PageConfig,
    businessTypeCode: string
  ): Promise<void> => {
    if (!pageConfig.views || pageConfig.views.length === 0) {
      console.log('[useCategorySystem] 没有视图需要处理')
      return
    }

    console.log('[useCategorySystem] 开始处理分类体系:', {
      businessTypeCode,
      viewsCount: pageConfig.views.length
    })

    // 处理每个需要分类的视图
    for (const view of pageConfig.views) {
      // 只处理需要分类的模式
      if (!NEEDS_CATEGORY_PATTERNS.includes(view.pattern as any)) {
        continue
      }

      const viewName = view.name.trim()
      if (!viewName) {
        console.warn('[useCategorySystem] 视图名称为空，跳过:', view.id)
        continue
      }

      // 修复：确定视图的业务类型
      // 优先使用 leftTreeBusinessType（跨业务视图），如果没有则使用页面级别的 businessType
      const viewBusinessType = (view as any).leftTreeBusinessType || businessTypeCode

      console.log('[useCategorySystem] 处理视图分类体系:', {
        viewId: view.id,
        viewName,
        viewBusinessType,
        pageBusinessType: businessTypeCode,
        leftTreeBusinessType: (view as any).leftTreeBusinessType,
        topLevelCategoryId: view.topLevelCategoryId
      })

      // 修复：为每个视图加载对应的分类树
      // 跨业务视图的分类属于 leftTreeBusinessType 业务类型，需要使用正确的业务类型来查询
      let categoryTree = await loadCategoryTree(viewBusinessType)

      // 修复：优先使用视图已有的 categorySystemName，如果没有则使用视图名称
      // 这样可以确保复制视图时使用原有的分类体系名称，而不是使用新的视图名称
      const categorySystemName = view.categorySystemName || viewName

      // 修复：如果视图已有 topLevelCategoryId，优先验证分类是否存在
      // 这样可以避免因为名称不匹配而创建新分类
      if (view.topLevelCategoryId) {
        // 优先使用视图已有的 categorySystemName，如果没有则使用视图名称
        const categorySystemNameForValidation = view.categorySystemName || viewName
        
        // 先验证名称匹配
        if (validateExistingCategory(view, categoryTree, categorySystemNameForValidation)) {
          console.log('[useCategorySystem] 视图分类验证通过（名称匹配）:', {
            viewId: view.id,
            viewName,
            topLevelCategoryId: view.topLevelCategoryId,
            viewBusinessType
          })
          continue
        }
        
        // 如果验证失败（名称不匹配），检查分类是否存在（不验证名称）
        const existingRootCategory = findCategoryById(categoryTree, view.topLevelCategoryId)
        
        if (existingRootCategory) {
          // 分类存在，使用原有的分类（即使名称不匹配）
          view.categorySystemName = view.categorySystemName || existingRootCategory.name
          console.log('[useCategorySystem] 使用视图已有的分类（名称不匹配但分类存在）:', {
            viewId: view.id,
            viewName,
            topLevelCategoryId: view.topLevelCategoryId,
            categoryName: existingRootCategory.name,
            categorySystemName: view.categorySystemName,
            viewBusinessType,
            note: '分类名称与视图名称不匹配，但分类存在，使用原有分类'
          })
          continue
        }
        
        // 分类不存在，记录警告但继续后续流程（查找或创建）
        console.warn('[useCategorySystem] 视图指定的分类ID不存在，将查找或创建新分类:', {
          viewId: view.id,
          viewName,
          topLevelCategoryId: view.topLevelCategoryId,
          categorySystemName,
          viewBusinessType,
          pageBusinessType: businessTypeCode
        })
      }

      // 查找或创建分类体系根分类
      try {
        categoryTree = await findOrCreateRootCategory(
          view,
          categoryTree,
          categorySystemName,
          viewBusinessType  // 修复：使用视图的业务类型，而不是页面级别的 businessType
        )
      } catch (error: any) {
        console.error('[useCategorySystem] 处理视图分类体系失败:', {
          viewId: view.id,
          viewName,
          viewBusinessType,
          error: error?.message || error
        })
        throw new Error(
          `无法为视图 "${viewName}" 创建分类体系根分类 "${categorySystemName}"。错误: ${error?.message}`
        )
      }
    }

    console.log('[useCategorySystem] 所有视图的分类体系处理完成')
  }

  return {
    loadCategoryTree,
    validateExistingCategory,
    findOrCreateRootCategory,
    ensureTopLevelCategories,
  }
}
