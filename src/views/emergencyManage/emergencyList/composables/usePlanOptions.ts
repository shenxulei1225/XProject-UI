import { ref } from 'vue'
import * as PlanApi from '@/api/emergency/plan'

export interface PlanOption {
  id: number
  planName: string
  planNo?: string
}

/**
 * 预案选项管理 Composable
 */
export function usePlanOptions() {
  const planOptions = ref<PlanOption[]>([])
  const planOptionsLoading = ref(false)

  /**
   * 加载预案选项（分页列表）
   * @param eventType 事件类型，用于过滤预案
   */
  const loadPlanOptions = async (eventType?: string | number) => {
    planOptionsLoading.value = true
    try {
      const params: any = {
        pageNo: 1,
        pageSize: 100
      }

      const data = await PlanApi.getPlanPage(params)
      const list = Array.isArray(data) ? data : (data?.list || data?.records || [])

      if (eventType) {
        // planOptions.value = list.filter((item: any) => item.planType == eventType)
        planOptions.value = list
      } else {
        planOptions.value = list
      }
    } catch (error) {
      console.error('加载预案列表失败:', error)
      planOptions.value = []
    } finally {
      planOptionsLoading.value = false
    }
  }

  return {
    planOptions,
    planOptionsLoading,
    loadPlanOptions
  }
}

