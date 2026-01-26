<template>
  <TemplateRenderer
    :config="pageConfig"
    :pattern-config="patternConfig"
    :business-type="rawConfig?.config?.businessType"
    :loading="loading || menuIdInitializing"
    :error="error"
    @refresh="refresh"
  />
</template>

<script setup lang="ts">
import { computed, ref, watch, onActivated } from 'vue'
import { useRoute } from 'vue-router'
import TemplateRenderer from '@/engine/components/TemplateRenderer.vue'
import { usePageConfigLoader } from '@/engine/hooks/usePageConfigLoader'
import { useTemplateEngine } from '@/engine/hooks/useTemplateEngine'
import { TemplateEngine } from '@/engine/TemplateEngine'
import { getBusinessList } from '@/api/system/businessPortal'
import { PageConfigApi } from '@/api/system/pageConfig'

// 兼容入口：后端菜单仍可能配置 component = "dynamicBusiness/business/classIndex"
// 在此完成 menuId 解析与模板加载
const route = useRoute()

// 业务类型（用于兼容通过业务类型反查 menuId）
const businessType = computed(() => {
  if (route.params.code) return String(route.params.code)
  if (route.query.query) return String(route.query.query)
  return (route.meta as any)?.query?.query || ''
})

// menuId 解析
// 先尝试同步获取 menuId（从 route.meta.id），避免在 menuId 为 0 时立即加载
const metaId = (route.meta as any)?.id
const menuId = ref<number>(metaId ? Number(metaId) : 0)
const menuIdInitializing = ref(false)

const findMenuIdByBusinessType = async (code: string): Promise<number | undefined> => {
  if (!code) return undefined
  try {
    // 方法1：从业务列表获取 menuId
    const businessList = await getBusinessList()
    const business = businessList.find((b: any) => b.code === code)
    if (business?.menuId) {
      console.log('[classIndex] ✅ 从业务列表获取到 menuId:', {
        code,
        menuId: business.menuId
      })
      return Number(business.menuId)
    }
    
    // 方法2：如果业务列表中 menuId 为 null，尝试从页面配置列表查找
    console.log('[classIndex] ⚠️ 业务列表中 menuId 为 null，尝试从页面配置列表查找:', {
      code,
      businessName: business?.name
    })
    try {
      const pageConfigs = await PageConfigApi.getPageConfigListByPageType('data_management')
      const pageConfig = pageConfigs.find((c: any) => 
        c.config?.businessType === code
      )
      if (pageConfig?.menuId) {
        console.log('[classIndex] ✅ 从页面配置列表获取到 menuId:', {
          code,
          menuId: pageConfig.menuId,
          pageName: pageConfig.config?.pageName
        })
        return Number(pageConfig.menuId)
      }
    } catch (pageConfigError) {
      console.warn('[classIndex] 从页面配置列表查找 menuId 失败:', pageConfigError)
    }
    
    console.warn('[classIndex] ❌ 无法找到业务类型对应的 menuId:', {
      code,
      businessName: business?.name
    })
    return undefined
  } catch (error) {
    // API 调用失败是预期情况，使用 warn 而不是 error
    console.warn('[classIndex] 查找业务 menuId 失败，将使用默认值:', error)
    return undefined
  }
}

const initMenuId = async () => {
  // 如果已经有有效的 menuId，且 route.meta.id 也存在，不重复初始化
  const metaId = (route.meta as any)?.id
  if (metaId && menuId.value === Number(metaId)) {
    return
  }
  
  // 如果已经有有效的 menuId，且不是从 route.meta.id 获取的，也不重复初始化
  // 除非 route.meta.id 发生了变化
  if (menuId.value > 0 && !metaId) {
    // 检查业务类型是否变化，如果没变化就不重新查找
    return
  }
  
  menuIdInitializing.value = true
  try {
    if (metaId) {
      const newMenuId = Number(metaId)
      // 只有当 menuId 真正变化时才更新
      if (menuId.value !== newMenuId) {
        menuId.value = newMenuId
      }
      return
    }
    if (businessType.value) {
      const found = await findMenuIdByBusinessType(businessType.value)
      if (found) {
        // 只有当 menuId 真正变化时才更新
        if (menuId.value !== found) {
          menuId.value = found
        }
        return
      }
    }
    // 只有当 menuId 不是 0 时才设置为 0（避免不必要的更新）
    if (menuId.value !== 0) {
      menuId.value = 0
    }
  } finally {
    menuIdInitializing.value = false
  }
}

// 如果 route.meta.id 不存在，需要异步查找 menuId
if (!metaId) {
  watch([() => route.meta, () => route.params.code, businessType], () => {
    initMenuId()
  }, { immediate: true }) // 改为 immediate: true，立即执行一次
} else {
  // 如果已经有 metaId，仍然监听路由变化（可能切换路由）
  watch([() => route.meta, () => route.params.code, businessType], () => {
    initMenuId()
  }, { immediate: false })
}

// 统一加载配置（只调用一次 API）
const { config: rawConfig, loading, error, refresh: refreshLoader } = usePageConfigLoader(menuId)

// 添加日志追踪 businessType 传递
watch(() => rawConfig.value?.config?.businessType, (newBusinessType) => {
  console.log('[classIndex] 📋 配置中的 businessType:', {
    newBusinessType,
    rawConfigBusinessType: rawConfig.value?.config?.businessType,
    routeCode: route.params.code,
    routeQuery: route.query.query,
    menuId: menuId.value,
    willPassToTemplateRenderer: rawConfig.value?.config?.businessType
  })
}, { immediate: true })

// 添加日志追踪配置加载和 businessType
watch(() => rawConfig.value, (newConfig) => {
  if (newConfig) {
    console.log('[classIndex] 📋 配置加载完成:', {
      menuId: menuId.value,
      businessType: newConfig.config?.businessType,
      pageType: newConfig.config?.pageType,
      viewsCount: newConfig.config?.views?.length || 0,
      routeCode: route.params.code,
      routeQuery: route.query.query,
      willPassToTemplateRenderer: newConfig.config?.businessType
    })
  }
}, { immediate: true, deep: true })

// 处理配置（解析 → 标准化 → 验证 → 提取模式配置）
const templateEngine = new TemplateEngine()
const processedConfig = computed(() => {
  if (!rawConfig.value) return null
  try {
    return templateEngine.process(rawConfig.value)
  } catch (e) {
    console.error('[classIndex] 配置处理失败:', e)
    return null
  }
})

// 使用页面配置
const { pageConfig } = useTemplateEngine(processedConfig)

// 提取模式配置
const patternConfig = computed(() => processedConfig.value?.patternConfig || null)

// 刷新配置
const refresh = async () => {
  await refreshLoader()
}

// 记录上次刷新时间，避免频繁刷新
let lastRefreshTime = 0
const REFRESH_INTERVAL = 2000 // 2秒内的重复激活不刷新

// 当页面激活时（包括从配置页面返回），检查并刷新配置
// 这确保了即使页面使用了 keep-alive，也能在配置更新后获取最新数据
onActivated(async () => {
  // 如果 menuId 有效，且距离上次刷新超过间隔时间，才刷新
  if (menuId.value > 0) {
    const now = Date.now()
    // 如果距离上次刷新时间超过间隔，或者配置未加载，则刷新
    if (now - lastRefreshTime > REFRESH_INTERVAL || !rawConfig.value) {
      console.log('[classIndex] 页面激活，刷新配置，menuId:', menuId.value)
      lastRefreshTime = now
      await refreshLoader()
    }
  }
})
</script>
