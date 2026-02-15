/**
 * 为区域视图添加 topLevelCategoryId 工具函数
 * 
 * 使用方法：
 * 1. 在浏览器控制台运行：
 *    import { addTopCategoryToRegionView } from '@/utils/addRegionViewTopCategory'
 *    await addTopCategoryToRegionView(menuId)
 * 
 * 2. 或者直接调用：
 *    const { addTopCategoryToRegionView } = await import('@/utils/addRegionViewTopCategory')
 *    await addTopCategoryToRegionView(menuId)
 */

import { PageConfigApi } from '@/api/system/pageConfig'
import { CategoryApi } from '@/api/system/category'
import { getBusinessList } from '@/api/system/businessPortal'
import { CommonStatusEnum } from '@/utils/constants'
import { pinyin } from 'pinyin-pro'
import { ElMessage } from 'element-plus'

/**
 * 为区域视图添加 topLevelCategoryId
 * 
 * @param menuId 菜单ID（可选，如果不提供会尝试从当前路由获取）
 * @returns 更新后的配置
 */
export async function addTopCategoryToRegionView(menuId?: number): Promise<any> {
  try {
    // 1. 获取页面配置
    let currentMenuId = menuId
    
    if (!currentMenuId) {
      console.log('[addTopCategoryToRegionView] 尝试自动获取 menuId...')
      
      // 方法1: 尝试从 Vue Router 获取
      try {
        const router = (globalThis as any).__VUE_ROUTER__
        if (router?.currentRoute?.value) {
          const route = router.currentRoute.value
          const metaId = (route.meta as any)?.id
          if (metaId) {
            currentMenuId = Number(metaId)
            console.log('[addTopCategoryToRegionView] ✅ 从路由 meta.id 获取到 menuId:', currentMenuId)
          } else {
            console.log('[addTopCategoryToRegionView] 路由 meta.id 不存在')
          }
        } else {
          console.log('[addTopCategoryToRegionView] 无法访问 Vue Router')
        }
      } catch (e) {
        console.warn('[addTopCategoryToRegionView] 从路由获取 menuId 失败:', e)
      }

      // 方法2: 尝试从 URL 参数获取
      if (!currentMenuId) {
        const urlParams = new URLSearchParams(globalThis.location.search)
        const menuIdParam = urlParams.get('menuId')
        if (menuIdParam) {
          currentMenuId = Number(menuIdParam)
          console.log('[addTopCategoryToRegionView] ✅ 从 URL 参数获取到 menuId:', currentMenuId)
        }
      }

      // 方法3: 尝试从 Vue 应用实例获取（通过全局属性）
      if (!currentMenuId) {
        try {
          // 尝试从 Vue 应用的全局属性获取
          const app = (globalThis as any).__VUE_APP__
          if (app?.config?.globalProperties?.$route) {
            const route = app.config.globalProperties.$route
            const metaId = route?.meta?.id
            if (metaId) {
              currentMenuId = Number(metaId)
              console.log('[addTopCategoryToRegionView] ✅ 从 Vue 应用实例获取到 menuId:', currentMenuId)
            }
          }
        } catch (e) {
          console.warn('[addTopCategoryToRegionView] 从 Vue 应用实例获取 menuId 失败:', e)
        }
      }

      // 方法4: 尝试从 DOM 中查找（某些应用可能在 DOM 中存储了 menuId）
      if (!currentMenuId) {
        try {
          // 查找可能包含 menuId 的 data 属性
          const menuIdElement = document.querySelector('[data-menu-id]')
          if (menuIdElement) {
            const dataMenuId = menuIdElement.getAttribute('data-menu-id')
            if (dataMenuId) {
              currentMenuId = Number(dataMenuId)
              console.log('[addTopCategoryToRegionView] ✅ 从 DOM 属性获取到 menuId:', currentMenuId)
            }
          }
        } catch (e) {
          console.warn('[addTopCategoryToRegionView] 从 DOM 获取 menuId 失败:', e)
        }
      }

      // 方法5: 通过业务类型代码查找 menuId（从 URL 路径获取业务类型）
      if (!currentMenuId) {
        try {
          // 从 URL 路径中提取业务类型代码
          // 例如：/dynamicBusiness/equipment -> equipment
          const pathMatch = globalThis.location.pathname.match(/\/dynamicBusiness\/([^\/\?]+)/)
          if (pathMatch && pathMatch[1]) {
            const businessTypeCode = pathMatch[1]
            console.log('[addTopCategoryToRegionView] 从 URL 路径提取到业务类型代码:', businessTypeCode)
            
            // 通过业务类型代码查找 menuId
            const businessList = await getBusinessList()
            const business = businessList.find((b: any) => b.code === businessTypeCode)
            if (business?.menuId) {
              currentMenuId = Number(business.menuId)
              console.log('[addTopCategoryToRegionView] ✅ 通过业务类型代码获取到 menuId:', currentMenuId)
            } else {
              console.log('[addTopCategoryToRegionView] 未找到业务类型代码对应的 menuId:', businessTypeCode)
            }
          }
        } catch (e) {
          console.warn('[addTopCategoryToRegionView] 通过业务类型代码查找 menuId 失败:', e)
        }
      }
    }

    if (!currentMenuId) {
      // 提供详细的帮助信息
      console.error('[addTopCategoryToRegionView] ❌ 无法自动获取 menuId')
      console.log('请使用以下方法之一：')
      console.log('1. 手动传入 menuId: await addTopCategoryToRegionView(123)')
      console.log('2. 先获取 menuId，然后传入:')
      console.log('   const route = window.__VUE_ROUTER__?.currentRoute?.value')
      console.log('   const menuId = route?.meta?.id')
      console.log('   await addTopCategoryToRegionView(menuId)')
      console.log('3. 从页面管理列表中查找 menuId')
      
      throw new Error(
        '无法自动获取 menuId。\n' +
        '请手动传入 menuId 参数：\n' +
        'await addTopCategoryToRegionView(菜单ID)\n\n' +
        '或者先获取 menuId：\n' +
        'const route = window.__VUE_ROUTER__?.currentRoute?.value\n' +
        'const menuId = route?.meta?.id\n' +
        'await addTopCategoryToRegionView(menuId)'
      )
    }

    console.log('[addTopCategoryToRegionView] 开始处理，menuId:', currentMenuId)

    // 2. 获取页面配置
    const pageConfig = await PageConfigApi.getPageConfigByMenuId(currentMenuId)
    if (!pageConfig) {
      throw new Error(`未找到菜单ID ${currentMenuId} 的页面配置`)
    }

    const config = pageConfig.config as any
    const views = config.views || []

    // 3. 查找区域视图
    const regionView = views.find((v: any) => 
      v.leftTreeBusinessType === 'region' || v.name === '区域视图'
    )

    if (!regionView) {
      throw new Error('未找到区域视图，请确保页面配置中包含 leftTreeBusinessType 为 "region" 的视图')
    }

    console.log('[addTopCategoryToRegionView] 找到区域视图:', {
      viewId: regionView.id,
      viewName: regionView.name,
      currentTopLevelCategoryId: regionView.topLevelCategoryId
    })

    // 4. 如果已经有 topLevelCategoryId，检查分类是否存在
    if (regionView.topLevelCategoryId) {
      try {
        const category = await CategoryApi.getCategoryById({ id: regionView.topLevelCategoryId })
        if (category) {
          console.log('[addTopCategoryToRegionView] 区域视图已有 topLevelCategoryId，分类存在:', {
            topLevelCategoryId: regionView.topLevelCategoryId,
            categoryName: category.name
          })
          ElMessage.success('区域视图已配置 topLevelCategoryId')
          return pageConfig
        }
      } catch (error) {
        console.warn('[addTopCategoryToRegionView] 获取 topLevelCategoryId 对应分类失败，将创建新分类', error)
      }
    }

    // 5. 获取所有 region 业务类型的分类
    const allCategoryList = await CategoryApi.getCategoryList({ 
      categoryTypeCode: 'region'
    })

    const allCategories = Array.isArray(allCategoryList) 
      ? allCategoryList
      : (allCategoryList as any)?.list || []

    // 查找所有直接挂在根上的分类（parentId 为 null、0 或 undefined）
    const rootLevelCategories = allCategories.filter((c: any) => 
      !c.parentId || c.parentId === 0 || c.parentId === null
    )

    console.log('[addTopCategoryToRegionView] 找到直接挂在根上的分类:', {
      count: rootLevelCategories.length,
      categories: rootLevelCategories.map((c: any) => ({ id: c.id, name: c.name }))
    })

    // 6. 检查是否已有名为"区域分类"的根分类
    let rootCategoryId: number | null = null
    const existingRootCategory = rootLevelCategories.find((c: any) => 
      c.name === '区域分类' || c.name === '区域'
    )

    if (existingRootCategory) {
      rootCategoryId = existingRootCategory.id
      console.log('[addTopCategoryToRegionView] 找到现有根分类:', {
        id: rootCategoryId,
        name: existingRootCategory.name
      })
    } else {
      // 7. 创建新的根分类
      console.log('[addTopCategoryToRegionView] 未找到根分类，创建新的根分类...')
      
      const categorySystemName = '区域分类'
      const categoryCode = pinyin(categorySystemName, { 
        toneType: 'none'
      }).replaceAll(/\s+/g, '_')
        .toLowerCase()

      const categoryPayload: any = {
        name: categorySystemName,
        code: categoryCode,
        businessTypeCode: 'region',
        parentId: null, // 根分类
        status: CommonStatusEnum.ENABLE,
        sort: 0,
        description: '区域分类体系根节点'
      }

      const createdCategory = await CategoryApi.createCategory(categoryPayload)
      rootCategoryId = createdCategory?.id || createdCategory?.data?.id

      if (!rootCategoryId) {
        throw new Error('创建根分类失败，未返回分类ID')
      }

      console.log('[addTopCategoryToRegionView] 根分类创建成功:', {
        id: rootCategoryId,
        name: categorySystemName
      })
    }

    // 8. 将现有的根级分类迁移到新创建的根分类下
    if (rootLevelCategories.length > 0) {
      console.log('[addTopCategoryToRegionView] 开始迁移现有分类到根分类下...')
      
      // 过滤掉新创建的根分类本身（如果它也在列表中）
      const categoriesToMigrate = rootLevelCategories.filter((c: any) => 
        c.id !== rootCategoryId
      )

      if (categoriesToMigrate.length > 0) {
        console.log(`[addTopCategoryToRegionView] 需要迁移 ${categoriesToMigrate.length} 个分类到根分类 (ID: ${rootCategoryId}) 下`)
        
        let successCount = 0
        let failCount = 0
        
        // 批量更新分类的 parentId
        for (const category of categoriesToMigrate) {
          try {
            // 构建更新数据，保留原有字段
            const updateData: any = {
              id: category.id,
              name: category.name,
              businessTypeCode: category.businessTypeCode,
              parentId: rootCategoryId, // 更新为新创建的根分类ID
              status: category.status ?? CommonStatusEnum.ENABLE,
              sort: category.sort ?? 0
            }
            
            // 可选字段
            if (category.code) updateData.code = category.code
            if (category.description) updateData.description = category.description
            
            await CategoryApi.updateCategory(updateData)
            successCount++
            console.log(`[addTopCategoryToRegionView] ✅ 分类迁移成功: ${category.name} (ID: ${category.id})`)
          } catch (error: any) {
            failCount++
            console.error(`[addTopCategoryToRegionView] ❌ 分类迁移失败: ${category.name} (ID: ${category.id})`, {
              error: error?.msg || error?.message || error,
              category: category
            })
            // 继续迁移其他分类，不中断流程
          }
        }
        
        console.log(`[addTopCategoryToRegionView] ✅ 分类迁移完成: 成功 ${successCount} 个，失败 ${failCount} 个`)
        
        if (failCount > 0) {
          ElMessage.warning(`分类迁移完成，但有 ${failCount} 个分类迁移失败，请检查控制台日志`)
        } else {
          ElMessage.success(`成功将 ${successCount} 个分类迁移到根分类下`)
        }
      } else {
        console.log('[addTopCategoryToRegionView] 无需迁移分类（只有新创建的根分类）')
      }
    } else {
      console.log('[addTopCategoryToRegionView] 没有找到需要迁移的分类')
    }

    // 9. 更新区域视图的 topLevelCategoryId
    regionView.topLevelCategoryId = rootCategoryId
    regionView.categorySystemName = regionView.categorySystemName || '区域分类'

    // 10. 更新页面配置
    await PageConfigApi.updatePageConfigContent({
      menuId: currentMenuId,
      config: config
    })

    console.log('[addTopCategoryToRegionView] ✅ 区域视图 topLevelCategoryId 更新成功:', {
      viewId: regionView.id,
      viewName: regionView.name,
      topLevelCategoryId: rootCategoryId
    })

    ElMessage.success(`区域视图 topLevelCategoryId 已设置为 ${rootCategoryId}`)

    return {
      ...pageConfig,
      config: config
    }
  } catch (error: any) {
    console.error('[addTopCategoryToRegionView] ❌ 处理失败:', error)
    ElMessage.error(error?.msg || error?.message || '处理失败')
    throw error
  }
}

/**
 * 获取当前页面的 menuId（辅助函数）
 * 
 * 使用方法：
 * const menuId = await getCurrentMenuId()
 * console.log('当前菜单ID:', menuId)
 */
export async function getCurrentMenuId(): Promise<number | null> {
  let menuId: number | null = null

  // 方法1: 从 Vue Router 获取
  try {
    const router = (globalThis as any).__VUE_ROUTER__
    if (router?.currentRoute?.value) {
      const route = router.currentRoute.value
      const metaId = (route.meta as any)?.id
      if (metaId) {
        menuId = Number(metaId)
        console.log('✅ 从路由 meta.id 获取到 menuId:', menuId)
        return menuId
      }
    }
  } catch (e) {
    console.warn('从路由获取 menuId 失败:', e)
  }

  // 方法2: 从 URL 参数获取
  const urlParams = new URLSearchParams(globalThis.location.search)
  const menuIdParam = urlParams.get('menuId')
  if (menuIdParam) {
    menuId = Number(menuIdParam)
    console.log('✅ 从 URL 参数获取到 menuId:', menuId)
    return menuId
  }

  // 方法3: 从 Vue 应用实例获取
  try {
    const app = (globalThis as any).__VUE_APP__
    if (app?.config?.globalProperties?.$route) {
      const route = app.config.globalProperties.$route
      const metaId = route?.meta?.id
      if (metaId) {
        menuId = Number(metaId)
        console.log('✅ 从 Vue 应用实例获取到 menuId:', menuId)
        return menuId
      }
    }
  } catch (e) {
    console.warn('从 Vue 应用实例获取 menuId 失败:', e)
  }

  // 方法4: 通过业务类型代码查找（从 URL 路径）
  try {
    const businessTypeCode = globalThis.location.pathname.match(/\/dynamicBusiness\/([^/]+)/)?.[1]
    if (businessTypeCode) {
      console.log('从 URL 路径提取到业务类型代码:', businessTypeCode)
      
      const businessList = await getBusinessList()
      const business = businessList.find((b: any) => b.code === businessTypeCode)
      if (business?.menuId) {
        menuId = Number(business.menuId)
        console.log('✅ 通过业务类型代码获取到 menuId:', menuId)
        return menuId
      } else {
        console.log('未找到业务类型代码对应的 menuId:', businessTypeCode)
        console.log('可用的业务列表:', businessList.map((b: any) => ({ code: b.code, name: b.name, menuId: b.menuId })))
      }
    }
  } catch (e) {
    console.warn('通过业务类型代码查找 menuId 失败:', e)
  }

  console.warn('❌ 无法获取 menuId')
  console.log('请尝试：')
  console.log('1. 检查路由 meta.id 是否存在')
  console.log('2. 检查 URL 参数中是否有 menuId')
  console.log('3. 手动从页面管理列表中查找 menuId')
  console.log('4. 或者直接传入 menuId: await addTopCategoryToRegionView(菜单ID)')

  return null
}

/**
 * 在浏览器控制台使用的便捷函数
 * 可以直接在控制台调用：
 * - window.addRegionViewTopCategory(menuId)
 * - window.getCurrentMenuId()  // 获取当前菜单ID
 */
if (typeof globalThis.window !== 'undefined') {
  ;(globalThis.window as any).addRegionViewTopCategory = addTopCategoryToRegionView
  ;(globalThis.window as any).getCurrentMenuId = getCurrentMenuId
}
