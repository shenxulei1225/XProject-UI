/**
 * 检查区域视图配置工具函数
 * 
 * 使用方法：
 * const { checkRegionViewConfig } = await import('/src/utils/checkRegionViewConfig.ts')
 * await checkRegionViewConfig()
 */

import { PageConfigApi } from '@/api/system/pageConfig'
import * as CategoryApi from '@/api/system/category'
import { getBusinessList } from '@/api/system/businessPortal'
import { ElMessage } from 'element-plus'

/**
 * 检查区域视图配置
 * 
 * @param menuId 菜单ID（可选，如果不提供会尝试自动获取）
 */
export async function checkRegionViewConfig(menuId?: number): Promise<void> {
  try {
    // 1. 获取 menuId
    let currentMenuId = menuId
    if (!currentMenuId) {
      console.log('🔍 尝试自动获取 menuId...')
      
      // 方法1: 尝试从 Vue Router 获取
      try {
        const router = (window as any).__VUE_ROUTER__
        if (router?.currentRoute?.value) {
          const route = router.currentRoute.value
          const metaId = (route.meta as any)?.id
          if (metaId) {
            currentMenuId = Number(metaId)
            console.log('✅ 从路由 meta.id 获取到 menuId:', currentMenuId)
          }
        }
      } catch (e) {
        console.warn('从路由获取 menuId 失败:', e)
      }

      // 方法2: 从 URL 参数获取
      if (!currentMenuId) {
        const urlParams = new URLSearchParams(window.location.search)
        const menuIdParam = urlParams.get('menuId')
        if (menuIdParam) {
          currentMenuId = Number(menuIdParam)
          console.log('✅ 从 URL 参数获取到 menuId:', currentMenuId)
        }
      }

      // 方法3: 从 URL 路径获取业务类型代码，然后查找 menuId
      if (!currentMenuId) {
        const pathMatch = window.location.pathname.match(/\/dynamicBusiness\/([^\/\?]+)/)
        if (pathMatch && pathMatch[1]) {
          const businessTypeCode = pathMatch[1]
          console.log('从 URL 路径提取到业务类型代码:', businessTypeCode)
          
          // 方法3.1: 先尝试从业务列表获取
          try {
            const businessList = await getBusinessList()
            const business = businessList.find((b: any) => b.code === businessTypeCode)
            if (business?.menuId) {
              currentMenuId = Number(business.menuId)
              console.log('✅ 通过业务列表获取到 menuId:', currentMenuId)
            }
          } catch (e) {
            console.warn('通过业务列表查找 menuId 失败:', e)
          }

          // 方法3.2: 如果业务列表中没有 menuId，通过页面配置列表查找
          if (!currentMenuId) {
            try {
              console.log('尝试通过页面配置列表查找 menuId...')
              const pageConfigs = await PageConfigApi.getPageConfigListByPageType('data_management')
              const targetConfig = pageConfigs.find((config: any) => {
                const configData = config.config || {}
                return configData.businessType === businessTypeCode
              })
              
              if (targetConfig?.menuId) {
                currentMenuId = Number(targetConfig.menuId)
                console.log('✅ 通过页面配置列表获取到 menuId:', currentMenuId)
              } else {
                console.log('未在页面配置列表中找到对应的 menuId')
                console.log('可用的页面配置:')
                pageConfigs.forEach((config: any) => {
                  const configData = config.config || {}
                  console.log(`  - ${configData.pageName || '未命名'} (businessType: ${configData.businessType}, menuId: ${config.menuId})`)
                })
              }
            } catch (e) {
              console.warn('通过页面配置列表查找 menuId 失败:', e)
            }
          }
        }
      }
    }

    if (!currentMenuId) {
      console.error('❌ 无法自动获取 menuId')
      console.log('\n请使用以下方法之一：')
      console.log('1. 手动传入 menuId:')
      console.log('   await checkRegionViewConfig(123)  // 替换为实际的菜单ID')
      console.log('\n2. 先获取所有业务列表，找到对应的 menuId:')
      console.log('   const { getBusinessList } = await import("@/api/system/businessPortal")')
      console.log('   const list = await getBusinessList()')
      console.log('   console.table(list.map(b => ({ code: b.code, name: b.name, menuId: b.menuId })))')
      console.log('   然后使用找到的 menuId 调用: await checkRegionViewConfig(menuId)')
      throw new Error('无法获取 menuId，请手动传入：await checkRegionViewConfig(菜单ID)')
    }

    console.log('='.repeat(60))
    console.log('🔍 开始检查区域视图配置')
    console.log('='.repeat(60))
    console.log('菜单ID:', currentMenuId)

    // 2. 获取页面配置
    const pageConfig = await PageConfigApi.getPageConfigByMenuId(currentMenuId)
    if (!pageConfig) {
      throw new Error(`未找到菜单ID ${currentMenuId} 的页面配置`)
    }

    const config = pageConfig.config as any
    const views = config.views || []

    console.log('\n📄 页面配置信息:')
    console.log('- 页面名称:', config.pageName || '未设置')
    console.log('- 业务类型:', config.businessType || '未设置')
    console.log('- 视图数量:', views.length)

    // 3. 查找区域视图
    const regionView = views.find((v: any) => 
      v.leftTreeBusinessType === 'region' || v.name === '区域视图'
    )

    if (!regionView) {
      console.warn('\n⚠️  未找到区域视图')
      console.log('当前视图列表:')
      views.forEach((v: any, index: number) => {
        console.log(`  ${index + 1}. ${v.name || '未命名'} (ID: ${v.id})`)
        console.log(`     - leftTreeBusinessType: ${v.leftTreeBusinessType || '未设置'}`)
        console.log(`     - pattern: ${v.pattern || '未设置'}`)
      })
      ElMessage.warning('未找到区域视图')
      return
    }

    console.log('\n✅ 找到区域视图:')
    console.log('- 视图ID:', regionView.id)
    console.log('- 视图名称:', regionView.name)
    console.log('- leftTreeBusinessType:', regionView.leftTreeBusinessType)
    console.log('- pattern:', regionView.pattern || '未设置')
    console.log('- topLevelCategoryId:', regionView.topLevelCategoryId || '❌ 未设置')
    console.log('- categorySystemName:', regionView.categorySystemName || '未设置')
    console.log('- rightContentBusinessType:', regionView.rightContentBusinessType || '未设置')

    // 4. 检查 topLevelCategoryId
    if (!regionView.topLevelCategoryId) {
      console.warn('\n⚠️  区域视图未配置 topLevelCategoryId')
      ElMessage.warning('区域视图未配置 topLevelCategoryId')
    } else {
      console.log('\n✅ 区域视图已配置 topLevelCategoryId:', regionView.topLevelCategoryId)
      
      // 5. 验证分类是否存在
      try {
        const category = await CategoryApi.getCategoryById({ id: regionView.topLevelCategoryId })
        if (category) {
          console.log('✅ 根分类存在:')
          console.log('  - 分类ID:', category.id)
          console.log('  - 分类名称:', category.name)
          console.log('  - 业务类型:', category.businessTypeCode)
          console.log('  - 父分类ID:', category.parentId || '根分类')
        } else {
          console.warn('⚠️  根分类不存在（ID:', regionView.topLevelCategoryId, '）')
        }
      } catch (error: any) {
        console.error('❌ 验证根分类失败:', error?.msg || error?.message || error)
      }
    }

    // 6. 检查分类树数据
    console.log('\n🌳 检查分类树数据:')
    try {
      const categoryList = await CategoryApi.getCategoryList({ 
        businessTypeCode: 'region'
      })

      const allCategories = Array.isArray(categoryList) 
        ? categoryList
        : (categoryList as any)?.list || []

      console.log('- 总分类数:', allCategories.length)

      // 查找根分类
      const rootCategories = allCategories.filter((c: any) => 
        !c.parentId || c.parentId === 0 || c.parentId === null
      )

      console.log('- 根分类数:', rootCategories.length)
      if (rootCategories.length > 0) {
        console.log('根分类列表:')
        rootCategories.forEach((c: any) => {
          console.log(`  - ${c.name} (ID: ${c.id}, 业务类型: ${c.businessTypeCode})`)
        })
      }

      // 如果配置了 topLevelCategoryId，检查该分类的子分类
      if (regionView.topLevelCategoryId) {
        const childCategories = allCategories.filter((c: any) => 
          String(c.parentId) === String(regionView.topLevelCategoryId)
        )
        console.log(`- 根分类 (ID: ${regionView.topLevelCategoryId}) 的子分类数:`, childCategories.length)
        if (childCategories.length > 0) {
          console.log('子分类列表:')
          childCategories.forEach((c: any) => {
            console.log(`  - ${c.name} (ID: ${c.id})`)
          })
        }
      }
    } catch (error: any) {
      console.error('❌ 获取分类列表失败:', error?.msg || error?.message || error)
    }

    // 7. 总结
    console.log('\n' + '='.repeat(60))
    console.log('📊 配置检查总结:')
    console.log('='.repeat(60))
    
    const issues: string[] = []
    const good: string[] = []

    if (!regionView.topLevelCategoryId) {
      issues.push('❌ 区域视图未配置 topLevelCategoryId')
    } else {
      good.push('✅ 区域视图已配置 topLevelCategoryId')
    }

    if (regionView.leftTreeBusinessType !== 'region') {
      issues.push(`⚠️  leftTreeBusinessType 不是 'region'，当前值: ${regionView.leftTreeBusinessType}`)
    } else {
      good.push('✅ leftTreeBusinessType 正确设置为 "region"')
    }

    if (!regionView.pattern) {
      issues.push('⚠️  未设置 pattern（建议设置为 "C"）')
    } else if (regionView.pattern !== 'C') {
      issues.push(`⚠️  pattern 不是 "C"，当前值: ${regionView.pattern}`)
    } else {
      good.push('✅ pattern 正确设置为 "C"')
    }

    good.forEach(item => console.log(item))
    issues.forEach(item => console.log(item))

    if (issues.length === 0) {
      console.log('\n🎉 配置检查通过！区域视图配置完整且正确。')
      ElMessage.success('配置检查通过！区域视图配置完整且正确。')
    } else {
      console.log(`\n⚠️  发现 ${issues.length} 个问题，请检查上述配置。`)
      ElMessage.warning(`发现 ${issues.length} 个配置问题`)
    }

    console.log('='.repeat(60))

  } catch (error: any) {
    console.error('❌ 检查配置失败:', error)
    ElMessage.error(error?.msg || error?.message || '检查配置失败')
    throw error
  }
}

/**
 * 获取所有业务列表及其 menuId（辅助函数）
 * 
 * 使用方法：
 * const { getBusinessMenuIds } = await import('/src/utils/checkRegionViewConfig.ts')
 * await getBusinessMenuIds()
 */
export async function getBusinessMenuIds(): Promise<void> {
  try {
    const businessList = await getBusinessList()
    console.log('📋 业务列表及其 menuId:')
    console.table(businessList.map((b: any) => ({
      code: b.code,
      name: b.name,
      menuId: b.menuId || '未设置'
    })))
    
    // 如果当前 URL 包含业务类型代码，高亮显示
    const pathMatch = window.location.pathname.match(/\/dynamicBusiness\/([^\/\?]+)/)
    if (pathMatch && pathMatch[1]) {
      const currentCode = pathMatch[1]
      const currentBusiness = businessList.find((b: any) => b.code === currentCode)
      if (currentBusiness) {
        console.log(`\n📍 当前页面业务类型: ${currentCode}`)
        console.log(`   菜单ID: ${currentBusiness.menuId || '未设置'}`)
        if (currentBusiness.menuId) {
          console.log(`\n💡 可以使用以下命令检查配置:`)
          console.log(`   await checkRegionViewConfig(${currentBusiness.menuId})`)
        }
      }
    }
  } catch (error: any) {
    console.error('❌ 获取业务列表失败:', error)
    throw error
  }
}

/**
 * 获取所有页面配置及其 menuId（辅助函数）
 * 
 * 使用方法：
 * const { getPageConfigMenuIds } = await import('/src/utils/checkRegionViewConfig.ts')
 * await getPageConfigMenuIds()
 */
export async function getPageConfigMenuIds(): Promise<void> {
  try {
    const configs = await PageConfigApi.getPageConfigListByPageType('data_management')
    console.log('📋 页面配置列表及其 menuId:')
    console.table(configs.map((c: any) => ({
      pageName: c.config?.pageName || '未命名',
      businessType: c.config?.businessType || '未设置',
      menuId: c.menuId || '未设置',
      viewCount: c.config?.views?.length || 0
    })))
    
    // 如果当前 URL 包含业务类型代码，高亮显示
    const pathMatch = window.location.pathname.match(/\/dynamicBusiness\/([^\/\?]+)/)
    if (pathMatch && pathMatch[1]) {
      const currentCode = pathMatch[1]
      const currentConfig = configs.find((c: any) => c.config?.businessType === currentCode)
      if (currentConfig) {
        console.log(`\n📍 当前页面业务类型: ${currentCode}`)
        console.log(`   菜单ID: ${currentConfig.menuId || '未设置'}`)
        console.log(`   页面名称: ${currentConfig.config?.pageName || '未命名'}`)
        if (currentConfig.menuId) {
          console.log(`\n💡 可以使用以下命令检查配置:`)
          console.log(`   await checkRegionViewConfig(${currentConfig.menuId})`)
        }
      } else {
        console.log(`\n⚠️  未找到业务类型 "${currentCode}" 对应的页面配置`)
      }
    }
  } catch (error: any) {
    console.error('❌ 获取页面配置列表失败:', error)
    throw error
  }
}

/**
 * 在浏览器控制台使用的便捷函数
 */
if (typeof window !== 'undefined') {
  (window as any).checkRegionViewConfig = checkRegionViewConfig
  ;(window as any).getBusinessMenuIds = getBusinessMenuIds
  ;(window as any).getPageConfigMenuIds = getPageConfigMenuIds
}
