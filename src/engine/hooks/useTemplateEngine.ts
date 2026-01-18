/**
 * 模板引擎 Hook
 * 
 * 提供模板引擎的核心功能：
 * - 加载页面配置
 * - 解析页面配置
 * - 错误处理
 * - 刷新功能
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md
 */

import { ref, onMounted } from 'vue'
import type { Ref } from 'vue'
import { watchDebounced } from '@vueuse/core'
import { TemplateEngine } from '../TemplateEngine'
import type { ParsedPageConfig } from '../types'

/**
 * useTemplateEngine Hook 返回值
 */
export interface UseTemplateEngineReturn {
  /** 解析后的页面配置 */
  pageConfig: Ref<ParsedPageConfig | null>
  /** 加载状态 */
  loading: Ref<boolean>
  /** 错误信息 */
  error: Ref<Error | null>
  /** 刷新配置 */
  refresh: () => Promise<void>
}

/**
 * 模板引擎 Hook
 * 
 * 使用示例：
 * ```typescript
 * const { pageConfig, loading, error, refresh } = useTemplateEngine(toRef(props, 'menuId'))
 * ```
 * 
 * @param menuId 菜单ID（响应式引用）
 * @returns Hook 返回值
 */
export function useTemplateEngine(menuId: Ref<number>): UseTemplateEngineReturn {
  const pageConfig = ref<ParsedPageConfig | null>(null)
  const loading = ref(false)
  const error = ref<Error | null>(null)

  // 创建模板引擎实例
  const templateEngine = new TemplateEngine()

  /**
   * 加载配置
   */
  const loadConfig = async () => {
    // 如果 menuId 无效，不加载
    if (!menuId.value || menuId.value <= 0) {
      console.warn('[useTemplateEngine] menuId 无效，跳过加载')
      return
    }

    loading.value = true
    error.value = null

    try {
      console.log(`[useTemplateEngine] 开始加载配置，menuId: ${menuId.value}`)
      pageConfig.value = await templateEngine.parseConfig(menuId.value)
      console.log('[useTemplateEngine] 配置加载成功:', pageConfig.value)
    } catch (e) {
      error.value = e as Error
      console.error('[useTemplateEngine] 配置加载失败:', e)
    } finally {
      loading.value = false
    }
  }

  /**
   * 刷新配置
   * 清除缓存并重新加载
   */
  const refresh = async () => {
    console.log('[useTemplateEngine] 刷新配置')
    // 清除缓存
    templateEngine.clearCache(menuId.value)
    // 重新加载
    await loadConfig()
  }

  // 组件挂载时加载配置
  onMounted(() => {
    loadConfig()
  })

  // 监听 menuId 变化，重新加载配置（使用防抖，避免快速切换时多次请求）
  watchDebounced(
    menuId,
    (newMenuId, oldMenuId) => {
      if (newMenuId !== oldMenuId) {
        console.log(`[useTemplateEngine] menuId 变化: ${oldMenuId} -> ${newMenuId}`)
        loadConfig()
      }
    },
    { debounce: 300 } // 300ms 防抖
  )

  return {
    pageConfig,
    loading,
    error,
    refresh
  }
}
