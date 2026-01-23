/**
 * 页面配置加载器 Hook
 * 
 * 统一配置加载入口，管理缓存
 * 
 * 职责：
 * - 从后端加载原始配置
 * - 管理加载状态和错误状态
 * - 管理配置缓存
 * 
 * @see UI/配置架构分析与优化方案.md
 */

import { ref, watch } from 'vue'
import type { Ref } from 'vue'
import { PageConfigApi } from '@/api/system/pageConfig'
import type { PageConfigRespVO } from '@/api/system/pageConfig'

/**
 * 配置缓存（简单内存缓存）
 */
const configCache = new Map<number, PageConfigRespVO>()

/**
 * usePageConfigLoader Hook 返回值
 */
export interface UsePageConfigLoaderReturn {
  /** 原始配置 */
  config: Ref<PageConfigRespVO | null>
  /** 加载状态 */
  loading: Ref<boolean>
  /** 错误信息 */
  error: Ref<Error | null>
  /** 刷新配置 */
  refresh: () => Promise<void>
}

/**
 * 页面配置加载器 Hook
 * 
 * 统一配置加载入口，只负责加载，不解析
 * 
 * @param menuId 菜单ID（响应式引用）
 * @returns Hook 返回值
 */
export function usePageConfigLoader(menuId: Ref<number>): UsePageConfigLoaderReturn {
  const config = ref<PageConfigRespVO | null>(null)
  const loading = ref(false)
  const error = ref<Error | null>(null)

  /**
   * 加载配置
   */
  const load = async () => {
    // 如果 menuId 无效，不加载
    if (!menuId.value || menuId.value <= 0) {
      console.warn('[usePageConfigLoader] menuId 无效，跳过加载')
      return
    }

    // 检查缓存
    const cached = configCache.get(menuId.value)
    if (cached) {
      console.log(`[usePageConfigLoader] 使用缓存的配置，menuId: ${menuId.value}`)
      config.value = cached
      return
    }

    loading.value = true
    error.value = null

    try {
      console.log(`[usePageConfigLoader] 开始加载配置，menuId: ${menuId.value}`)
      const response = await PageConfigApi.getPageConfigByMenuId(menuId.value)
      
      if (!response) {
        throw new Error('配置不存在')
      }


      // 缓存配置
      configCache.set(menuId.value, response)
      config.value = response
      
      console.log('[usePageConfigLoader] 配置加载成功:', {
        menuId: menuId.value,
        pageType: response.pageType,
        configKeys: response.config ? Object.keys(response.config) : []
      })
    } catch (e) {
      error.value = e as Error
      console.error('[usePageConfigLoader] 配置加载失败:', e)
    } finally {
      loading.value = false
    }
  }

  /**
   * 刷新配置
   * 清除缓存并重新加载
   */
  const refresh = async () => {
    console.log('[usePageConfigLoader] 刷新配置')
    // 清除缓存
    if (menuId.value) {
      configCache.delete(menuId.value)
    }
    // 重新加载
    await load()
  }

  // 监听 menuId 变化，重新加载配置
  watch(
    menuId,
    (newMenuId, oldMenuId) => {
      // 只有当 menuId 从无效变为有效，或者从有效变为另一个有效值时才加载
      // 避免在 menuId 为 0 时触发加载
      if (newMenuId !== oldMenuId && newMenuId > 0) {
        console.log(`[usePageConfigLoader] menuId 变化: ${oldMenuId} -> ${newMenuId}`)
        load()
      } else if (newMenuId === oldMenuId && newMenuId > 0) {
        // immediate: true 时，如果初始 menuId 有效，也需要加载
        // 但需要避免重复加载（如果已经有缓存或正在加载）
        if (!configCache.has(newMenuId) && !loading.value) {
          console.log(`[usePageConfigLoader] 初始加载配置，menuId: ${newMenuId}`)
          load()
        }
      }
    },
    { immediate: true }
  )

  return {
    config,
    loading,
    error,
    refresh
  }
}

/**
 * 清除配置缓存
 * 
 * @param menuId 菜单ID，如果不提供则清除所有缓存
 */
export function clearPageConfigCache(menuId?: number): void {
  if (menuId !== undefined) {
    configCache.delete(menuId)
    console.log(`[usePageConfigLoader] 已清除缓存，menuId: ${menuId}`)
  } else {
    configCache.clear()
    console.log('[usePageConfigLoader] 已清除所有缓存')
  }
}
