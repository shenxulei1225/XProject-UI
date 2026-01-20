/**
 * 数据加载 Hook
 * 
 * 提供视图数据加载功能：
 * - 加载视图数据（树数据 + 实体列表）
 * - 错误处理
 * - 重新加载功能
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md
 */

import { ref, computed, watch } from 'vue'
import type { Ref, ComputedRef } from 'vue'
import { DataLoader } from '../DataLoader'
import type { ParsedViewConfig, ViewData } from '../types'

/**
 * useDataLoader Hook 返回值
 */
export interface UseDataLoaderReturn {
  /** 视图数据 */
  viewData: Ref<ViewData | null>
  /** 加载状态 */
  loading: Ref<boolean>
  /** 错误信息 */
  error: Ref<Error | null>
  /** 加载视图数据 */
  loadViewData: () => Promise<void>
  /** 重新加载 */
  reload: () => Promise<void>
}

/**
 * 数据加载 Hook
 * 
 * 使用示例：
 * ```typescript
 * const { viewData, loading, error, loadViewData, reload } = useDataLoader(
 *   computed(() => currentView.value),
 *   computed(() => currentBusinessType.value)
 * )
 * ```
 * 
 * @param view 当前视图配置（响应式引用）
 * @param businessType 业务类型（响应式引用）
 * @returns Hook 返回值
 */
export function useDataLoader(
  view: ComputedRef<ParsedViewConfig | undefined>,
  businessType: Ref<string>
): UseDataLoaderReturn {
  const viewData = ref<ViewData | null>(null)
  const loading = ref(false)
  const error = ref<Error | null>(null)

  // 创建数据加载器实例
  const dataLoader = new DataLoader()

  /**
   * 加载视图数据
   */
  const loadViewData = async () => {
    if (!view.value || !businessType.value) {
      console.warn('[useDataLoader] 视图配置或业务类型无效，跳过加载')
      return
    }

    loading.value = true
    error.value = null

    try {
      console.log('[useDataLoader] 开始加载视图数据:', {
        viewId: view.value.id,
        pattern: view.value.pattern,
        businessType: businessType.value
      })

      // 将 ParsedViewConfig 转换为 ViewConfig
      const viewConfig = {
        id: view.value.id,
        name: view.value.name,
        pattern: view.value.pattern,
        leftTreeBusinessType: view.value.leftTreeBusinessType
      }

      const data = await dataLoader.loadViewData(viewConfig, businessType.value)
      viewData.value = data

      console.log('[useDataLoader] 视图数据加载成功:', {
        viewId: view.value.id,
        treeDataCount: data.treeData.length,
        entityListCount: data.entityList.list.length
      })
    } catch (e) {
      error.value = e as Error
      console.error('[useDataLoader] 视图数据加载失败:', e)
    } finally {
      loading.value = false
    }
  }

  /**
   * 重新加载
   */
  const reload = async () => {
    console.log('[useDataLoader] 重新加载视图数据')
    await loadViewData()
  }

  // 监听视图或业务类型变化，自动重新加载
  watch(
    [view, businessType],
    () => {
      if (view.value && businessType.value) {
        loadViewData()
      }
    },
    { immediate: false }
  )

  return {
    viewData,
    loading,
    error,
    loadViewData,
    reload
  }
}




















