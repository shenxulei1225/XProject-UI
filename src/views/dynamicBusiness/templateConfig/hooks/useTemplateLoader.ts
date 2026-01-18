import { ref, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { PageTemplateApi, type PageTemplate } from '@/api/system/pageTemplate'
import { CacheManager } from '../utils/cacheManager'
import { ExponentialBackoff } from '../utils/exponentialBackoff'
import { PerformanceMonitor } from '../utils/performanceMonitor'

/**
 * 模板缓存（带过期时间）
 */
const templateCache = new CacheManager<PageTemplate[]>()

/**
 * 模板加载 Hook
 * 
 * 提供模板加载、缓存和错误处理功能
 */
export function useTemplateLoader() {
  // 模板列表
  const templates = ref<PageTemplate[]>([])
  
  // 加载状态
  const loading = ref(false)
  
  // 错误信息
  const error = ref<Error | null>(null)

  // 重试次数
  const retryCount = ref(0)
  const maxRetries = 3

  /**
   * 加载模板列表（优化版：带缓存、重试、性能监控）
   */
  const loadTemplates = async (forceReload = false) => {
    return await PerformanceMonitor.measure('template-load', async () => {
      // 防止重复加载
      if (loading.value) {
        console.warn('模板正在加载中，请勿重复请求')
        return
      }

      // 检查缓存
      if (!forceReload) {
        const cached = templateCache.get('templates')
        if (cached) {
          templates.value = cached
          return
        }
      }

      loading.value = true
      error.value = null

      try {
        // 添加超时控制
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('加载超时')), 10000)
        })

        const loadPromise = PageTemplateApi.getPageTemplates()

        const response = await Promise.race([loadPromise, timeoutPromise]) as PageTemplate[]

        // 验证响应数据
        if (!response) {
          throw new Error('响应数据为空')
        }

        // 验证数据格式
        if (!Array.isArray(response)) {
          throw new Error('响应数据格式错误，期望数组')
        }

        // 过滤无效模板
        const validTemplates = response.filter((template: any) => {
          return template && 
                 template.templateId && 
                 template.templateName &&
                 template.config
        })

        if (validTemplates.length === 0) {
          console.warn('没有有效的模板数据')
        }

        // 更新缓存（1小时过期）
        templateCache.set('templates', validTemplates, 3600000)

        templates.value = validTemplates
        retryCount.value = 0 // 重置重试次数

      } catch (e: any) {
        error.value = e as Error
        const errorMessage = e?.message || '模板加载失败，请刷新页面重试'
        console.error('Template load error:', e)

        // 自动重试（指数退避）
        if (retryCount.value < maxRetries) {
          retryCount.value++
          
          const delay = ExponentialBackoff.calculateDelay(retryCount.value)
          
          ElMessage.warning(
            `加载失败，${Math.round(delay / 1000)}秒后重试 (${retryCount.value}/${maxRetries})...`
          )
          
          setTimeout(() => {
            loadTemplates(forceReload)
          }, delay)
        } else {
          ElMessage.error(errorMessage)
          retryCount.value = 0 // 重置重试次数
        }
      } finally {
        loading.value = false
      }
    })
  }

  // 定期清理过期缓存
  let intervalId: ReturnType<typeof setInterval> | null = null

  onMounted(() => {
    intervalId = setInterval(() => {
      templateCache.clearExpired()
    }, 60000) // 每分钟清理一次
  })

  onUnmounted(() => {
    if (intervalId) {
      clearInterval(intervalId)
    }
  })

  /**
   * 根据 ID 获取模板
   */
  const getTemplateById = (templateId: string): PageTemplate | undefined => {
    const cached = templateCache.get('templates')
    if (cached) {
      return cached.find((t) => t.templateId === templateId)
    }
    return templates.value.find((t) => t.templateId === templateId)
  }

  /**
   * 清除缓存
   */
  const clearCache = () => {
    templateCache.clear()
  }

  /**
   * 重新加载模板
   */
  const reload = async () => {
    clearCache()
    await loadTemplates()
  }

  return {
    templates,
    loading,
    error,
    loadTemplates,
    getTemplateById,
    clearCache,
    reload
  }
}
