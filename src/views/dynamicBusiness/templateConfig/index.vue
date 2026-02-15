<template>
  <div class="template-config-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>页面模板配置</span>
          <el-button type="primary" @click="showTemplateSelector">
            创建新页面
          </el-button>
        </div>
      </template>

      <el-empty v-if="!configuratorVisible" description='点击"创建新页面"按钮开始配置' />
    </el-card>

    <!-- 模板选择器 -->
    <TemplateSelector
      v-model:visible="selectorVisible"
      @select="handleTemplateSelect"
    />

    <!-- 多视图复用：选择已有视图 -->
    <ExistingViewSelector
      v-model="existingViewSelectorVisible"
      :business-type="businessType || undefined"
      @confirm="handleExistingViewsSelected"
    />

    <!-- 模板配置器 -->
    <TemplateConfigurator
      v-model:visible="configuratorVisible"
      :template="selectedTemplate"
      :parent-menu-id="parentMenuId"
      :business-type="businessType"
      :config-id="configId"
      :menu-id="currentMenuId ?? undefined"
      :initial-views="initialViews"
      @success="handleConfigSuccess"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { PageTemplate } from '@/api/system/pageTemplate'
import TemplateSelector from './components/TemplateSelector.vue'
import TemplateConfigurator from './components/TemplateConfigurator.vue'
import ExistingViewSelector from './components/ExistingViewSelector.vue'
import { usePermissionStoreWithOut } from '@/store/modules/permission'
import { useUserStoreWithOut } from '@/store/modules/user'
import { clearPageConfigCache } from '@/engine/hooks/usePageConfigLoader'

const route = useRoute()
const router = useRouter()
const permissionStore = usePermissionStoreWithOut()
const userStore = useUserStoreWithOut()

// 从 URL 参数获取父菜单ID、业务类型和配置ID
const parentMenuId = ref<number | null>(null)
const businessType = ref<string>('')
const configId = ref<number | null>(null)
const currentMenuId = ref<number | null>(null)
const isEditMode = ref(false)

// 模板选择器显示状态
const selectorVisible = ref(false)

// 模板配置器显示状态
const configuratorVisible = ref(false)

// 复用视图选择器显示状态
const existingViewSelectorVisible = ref(false)

// 从已有页面复用的视图列表（中间步骤的输出）
const initialViews = ref<any[]>([])

// 选中的模板
const selectedTemplate = ref<PageTemplate | null>(null)

// 组件挂载时检查 URL 参数
onMounted(async () => {
  const parentMenuIdParam = route.query.parentMenuId
  const businessTypeParam = route.query.businessType
  const configIdParam = route.query.configId
  const fromParam = route.query.from

  if (parentMenuIdParam) {
    parentMenuId.value = Number(parentMenuIdParam)
  }

  if (businessTypeParam) {
    businessType.value = String(businessTypeParam)
  }

  // 编辑模式：通过 configId 加载现有配置
  if (configIdParam) {
    configId.value = Number(configIdParam)
    isEditMode.value = true
    await loadPageConfig(Number(configIdParam))
  } else if (fromParam === 'portal') {
    // 创建模式：从 portal 页面跳转过来的，自动打开模板选择器
    selectorVisible.value = true
  } else if (fromParam === 'pages' ) {
    // 创建模式：从 pages 页面跳转过来的，自动打开模板选择器
    selectorVisible.value = true
  }
  // } else if (fromParam === 'portal' && parentMenuId.value) {
  //   // 创建模式：从 portal 页面跳转过来的，自动打开模板选择器
  //   selectorVisible.value = true
  // } else if (fromParam === 'pages' && parentMenuId.value) {
  //   // 创建模式：从 pages 页面跳转过来的，自动打开模板选择器
  //   selectorVisible.value = true
  // }
})

/**
 * 加载页面配置（编辑模式）
 */
async function loadPageConfig(id: number) {
  try {
    const { PageConfigApi } = await import('@/api/system/pageConfig')
    const { useTemplateLoader } = await import('./hooks/useTemplateLoader')
    
    // 1. 加载配置数据
    const config = await PageConfigApi.getPageConfig(id)
    console.log('[templateConfig] 加载页面配置:', config)
    
    // 2. 根据 pageType 查找对应的模板
    // pageType 映射关系：data_management -> 多Tab数据管理页面模板
    const pageTypeToTemplateType: Record<string, string> = {
      'data_management': 'multi-tab-data-management',
      'multi-tab-data-management': 'multi-tab-data-management',
      'single-pattern-page': 'single-pattern-page',
      'mixed-pattern-dashboard': 'mixed-pattern-dashboard'
    }
    
    const templateType = pageTypeToTemplateType[config.pageType] || config.pageType
    
    // 3. 加载模板列表并查找匹配的模板
    const templateLoader = useTemplateLoader()
    await templateLoader.loadTemplates()
    
    const matchedTemplate = templateLoader.templates.value.find(
      (t: any) => t.pageType === templateType || t.templateId === templateType
    )
    
    if (!matchedTemplate) {
      ElMessage.error(`未找到页面类型 "${config.pageType}" 对应的模板`)
      return
    }
    
    // 4. 设置模板、配置ID和菜单ID
    selectedTemplate.value = matchedTemplate
    configId.value = config.id
    currentMenuId.value = config.menuId
    
    // 5. 编辑模式下，从菜单信息中获取parentMenuId
    if (config.menuId) {
      try {
        const { getMenu } = await import('@/api/system/menu')
        const menuInfo = await getMenu(config.menuId)
        if (menuInfo && menuInfo.parentId) {
          parentMenuId.value = menuInfo.parentId
          console.log('[templateConfig] 编辑模式 - 从菜单信息获取parentMenuId:', menuInfo.parentId)
        }
      } catch (error) {
        console.warn('[templateConfig] 获取菜单信息失败，无法获取parentMenuId:', error)
      }
    }
    
    // 6. 打开配置器
    configuratorVisible.value = true
    
    ElMessage.success('配置加载成功')
  } catch (error: any) {
    console.error('[templateConfig] 加载页面配置失败:', error)
    ElMessage.error(error.message || '加载页面配置失败')
  }
}

/**
 * 显示模板选择器
 */
const showTemplateSelector = () => {
  selectorVisible.value = true
}

/**
 * 处理模板选择
 */
const handleTemplateSelect = (template: PageTemplate) => {
  selectedTemplate.value = template
  selectorVisible.value = false
  // 选择新模板时，清空上一次“复用视图”的中间产物，避免残留影响本次配置
  initialViews.value = []

  // 任何模板选择后：直接进入页面配置页（TemplateConfigurator）
  existingViewSelectorVisible.value = false
  configuratorVisible.value = true
}

/**
 * 处理“选择已有视图”对话框的确认
 */
const handleExistingViewsSelected = (views: any[]) => {
  initialViews.value = views || []
  configuratorVisible.value = true
}

/**
 * 验证路由是否存在
 */
const checkRouteExists = (targetPath: string): boolean => {
  const allRoutes = router.getRoutes()
  // 移除路径中的查询参数
  let pathWithoutQuery = targetPath.split('?')[0]
  
  // 如果路径不是以 /dynamicBusiness 开头，添加前缀（用于匹配）
  if (!pathWithoutQuery.startsWith('/dynamicBusiness')) {
    if (pathWithoutQuery.startsWith('/')) {
      pathWithoutQuery = '/dynamicBusiness' + pathWithoutQuery
    } else {
      pathWithoutQuery = '/dynamicBusiness/' + pathWithoutQuery
    }
  }
  
  // 查找匹配的路由
  const targetRoute = allRoutes.find(r => {
    const routePath = typeof r.path === 'string' ? r.path : ''
    // 精确匹配或路径包含目标路径
    // 对于动态路由 /dynamicBusiness/:code，需要检查路径是否匹配模式
    if (routePath.includes(':code')) {
      // 动态路由匹配：检查路径是否以路由前缀开头
      const routePrefix = routePath.replace(':code', '').replace(/\/$/, '')
      return pathWithoutQuery.startsWith(routePrefix)
    }
    return routePath === pathWithoutQuery || 
           routePath === targetPath ||
           (routePath && pathWithoutQuery.startsWith(routePath))
  })
  
  return !!targetRoute
}

/**
 * 处理配置成功
 */
const handleConfigSuccess = async (data: { menuId: number; path: string; continue?: boolean }) => {
  configuratorVisible.value = false
  
  // 清除页面配置缓存，确保返回业务页面时能读取最新数据
  if (data.menuId) {
    console.log('[templateConfig] 清除页面配置缓存，menuId:', data.menuId)
    clearPageConfigCache(data.menuId)
  }
  // 如果是在编辑模式下，也清除当前 menuId 的缓存
  if (isEditMode.value && currentMenuId.value) {
    console.log('[templateConfig] 清除当前页面配置缓存，menuId:', currentMenuId.value)
    clearPageConfigCache(currentMenuId.value)
  }
  
  if (isEditMode.value) {
    // 编辑模式：返回来源页面
    // ElMessage.success('页面配置更新成功')
    const fromParam = route.query.from
    if (fromParam === 'pages') {
      // 从 pages 页面来的，返回 pages 页面
      const businessCode = route.query.businessCode as string
      if (businessCode) {
        router.push(`/dynamicBusiness/${businessCode}/pages`)
      } else {
        router.push('/dynamicBusiness/portal')
      }
    } else {
      router.push('/dynamicBusiness/portal')
    }
  } else {
    // 创建模式
    // 如果选择继续添加，重新打开模板选择器
    if (data.continue) {
      ElMessage.success('页面创建成功，继续添加新页面')
      selectorVisible.value = true
    } else {
      const navigateToNewPage = async () => {
        // 重新拉取用户信息并生成路由，确保新菜单路由已注册
        await userStore.setUserInfoAction()
        await permissionStore.generateRoutes()
        permissionStore.getAddRouters.forEach((r) => router.addRoute(r as any))
        await nextTick()
        
        ElMessage.success('页面创建成功')
        const targetPath = data.path || ''
        if (!targetPath) {
          console.warn('[templateConfig] 新页面跳转失败：返回的 menuPath 为空，回退到门户', data)
          router.push('/dynamicBusiness/portal')
          return
        }

        const fromParam = route.query.from
        if (fromParam === 'pages') {
          // 从 pages 页面来的，返回 pages 页面
          const businessCode = route.query.businessCode as string
          if (businessCode) {
            router.push(`/dynamicBusiness/${businessCode}/pages`)
            return
          }
          router.push('/dynamicBusiness/portal')
          return
        }
        
        // 跳转到新创建的页面
        if (!data.path) {
          console.warn('[templateConfig] 菜单路径为空，无法跳转')
          ElMessage.warning('菜单路径为空，返回首页')
          router.push('/dynamicBusiness/portal')
          return
        }
        
        // 等待路由系统完全准备好
        await nextTick()
        await new Promise(resolve => setTimeout(resolve, 300))
        
        // 验证路由是否存在
        const routeExists = checkRouteExists(data.path)
        console.log('[templateConfig] 准备跳转到:', data.path, '路由是否存在:', routeExists)
        
        if (!routeExists) {
          console.warn('[templateConfig] 路由未找到，等待后重试...')
          // 再等待一段时间，可能路由还在注册中
          await new Promise(resolve => setTimeout(resolve, 500))
          const routeExistsRetry = checkRouteExists(data.path)
          
          if (!routeExistsRetry) {
            console.warn('[templateConfig] 路由仍未找到，刷新页面...')
            ElMessage.warning('路由未找到，正在刷新页面...')
            setTimeout(() => {
              location.reload()
            }, 1000)
            return
          }
        }
        
        // 执行跳转
        try {
          // 解析路径和查询参数
          const pathParts = data.path.split('?')
          let path = pathParts[0]
          const query = pathParts[1] ? Object.fromEntries(new URLSearchParams(pathParts[1])) : {}
          
          // 如果路径不是以 /dynamicBusiness 开头，添加前缀
          // 后端生成的路径格式可能是 /task/xxx-123，需要转换为 /dynamicBusiness/task/xxx-123
          if (!path.startsWith('/dynamicBusiness')) {
            // 如果路径以 / 开头，去掉第一个 /，然后拼接
            if (path.startsWith('/')) {
              path = '/dynamicBusiness' + path
            } else {
              path = '/dynamicBusiness/' + path
            }
          }
          
          console.log('[templateConfig] 跳转路径:', path, '查询参数:', query)
          
          await router.push({
            path: path,
            query: query
          })
          console.log('[templateConfig] 跳转成功')
        } catch (err: any) {
          console.error('[templateConfig] 路由跳转失败:', err)
          // 检查路由是否已经注册
          const allRoutes = router.getRoutes()
          const targetRoute = allRoutes.find(r => {
            const routePath = typeof r.path === 'string' ? r.path : ''
            return routePath === data.path || data.path.startsWith(routePath)
          })
          
          if (!targetRoute) {
            ElMessage.warning('路由未找到，正在刷新页面...')
            setTimeout(() => {
              location.reload()
            }, 1500)
          } else {
            // 路由存在，再次尝试跳转
            setTimeout(async () => {
              try {
                const pathParts = data.path.split('?')
                let path = pathParts[0]
                const query = pathParts[1] ? Object.fromEntries(new URLSearchParams(pathParts[1])) : {}
                
                // 如果路径不是以 /dynamicBusiness 开头，添加前缀
                if (!path.startsWith('/dynamicBusiness')) {
                  if (path.startsWith('/')) {
                    path = '/dynamicBusiness' + path
                  } else {
                    path = '/dynamicBusiness/' + path
                  }
                }
                
                await router.push({
                  path: path,
                  query: query
                })
              } catch (e) {
                console.error('[templateConfig] 二次跳转失败:', e)
                ElMessage.warning('跳转失败，正在刷新页面...')
                setTimeout(() => {
                  location.reload()
                }, 1000)
              }
            }, 500)
          }
        }
      }
      
      navigateToNewPage().catch((err) => {
        console.error('[templateConfig] 跳转新页面失败，尝试回退到门户', err)
        router.push('/dynamicBusiness/portal')
      })
    }
  }
}
</script>

<style scoped lang="scss">
.template-config-page {
  padding: 20px;

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
}
</style>
