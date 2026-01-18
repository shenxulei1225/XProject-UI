import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import * as PlanApi from '@/api/emergency/plan'
import { DICT_TYPE, getStrDictOptions } from '@/utils/dict'

/**
 * 响应级别处理 Composable
 */
export function useResponseLevels() {
  const planDetailLoading = ref(false)
  const availableResponseLevels = ref<Array<{ value: string; label: string }>>([])

  // 罗马数字级别映射
  const romanLevels = ['I', 'II', 'III', 'IV', 'V']

  /**
   * 响应级别选项（I/II/III/IV/V）- 根据后端接口要求，使用罗马数字
   */
  const responseLevelOptions = computed(() => {
    const dictOptions = getStrDictOptions(DICT_TYPE.ROMAN_NUMBER)
    // ROMAN_NUMBER 字典返回的可能是数字值（1,2,3,4,5），需要转换为罗马数字（I,II,III,IV,V）
    const romanMap: Record<string, { value: string; label: string }> = {
      '1': { value: 'I', label: 'I级' },
      '2': { value: 'II', label: 'II级' },
      '3': { value: 'III', label: 'III级' },
      '4': { value: 'IV', label: 'IV级' },
      '5': { value: 'V', label: 'V级' },
      'I': { value: 'I', label: 'I级' },
      'II': { value: 'II', label: 'II级' },
      'III': { value: 'III', label: 'III级' },
      'IV': { value: 'IV', label: 'IV级' },
      'V': { value: 'V', label: 'V级' }
    }

    // 如果字典已经有值，尝试映射；否则直接使用罗马数字数组
    if (dictOptions && dictOptions.length > 0) {
      return dictOptions
        .map(item => {
          const numValue = String(item.value)
          // 如果映射表中有对应的罗马数字，使用映射值
          if (romanMap[numValue]) {
            return romanMap[numValue]
          }
          // 如果已经是罗马数字（I-V），直接使用
          if (['I', 'II', 'III', 'IV', 'V'].includes(numValue)) {
            return { value: numValue, label: item.label || `${numValue}级` }
          }
          return null
        })
        .filter((item): item is { value: string; label: string } => item !== null)
    }

    // 如果没有字典数据，直接返回罗马数字数组
    return [
      { value: 'I', label: 'I级' },
      { value: 'II', label: 'II级' },
      { value: 'III', label: 'III级' },
      { value: 'IV', label: 'IV级' },
      { value: 'V', label: 'V级' }
    ]
  })

  /**
   * 将数字级别数组转换为罗马数字选项
   */
  const convertPlanLevelsToResponseOptions = (planLevels: number[] | string[] | null | undefined): Array<{ value: string; label: string }> => {
    if (!planLevels || !Array.isArray(planLevels) || planLevels.length === 0) {
      return []
    }

    // 对级别进行排序，确保顺序正确
    const sortedLevels = [...planLevels]
      .map(level => {
        // 如果是字符串（罗马数字），转换为数字
        if (typeof level === 'string') {
          const index = romanLevels.indexOf(level)
          return index >= 0 ? index + 1 : null
        }
        // 如果是数字，直接使用
        return Number(level)
      })
      .filter((level): level is number => level !== null && !isNaN(level) && level >= 1 && level <= 5)
      .sort((a, b) => a - b)

    // 转换为选项格式
    return sortedLevels.map(level => {
      const roman = romanLevels[level - 1]
      return {
        value: roman,
        label: `${roman}级`
      }
    })
  }

  /**
   * 处理预案变更，获取可用的响应级别
   * @param planId 预案ID
   * @param onResponseLevelChange 响应级别变化回调，用于清空已选择的响应级别
   */
  const handlePlanChange = async (planId: number | null, onResponseLevelChange?: () => void) => {
    // 清空响应级别选择
    if (onResponseLevelChange) {
      onResponseLevelChange()
    }

    if (!planId) {
      availableResponseLevels.value = []
      return
    }

    planDetailLoading.value = true
    try {
      const result: any = await PlanApi.getPlanById({ id: planId })

      // 提取 planLevels
      let planLevels: number[] | string[] = []
      if (Array.isArray(result?.planLevels)) {
        planLevels = result.planLevels
      } else if (typeof result?.planLevels === 'number') {
        // 如果是单个数字，转换为数组（兼容旧数据）
        planLevels = Array.from({ length: result.planLevels }, (_, i) => i + 1)
      }

      // 转换为响应级别选项
      availableResponseLevels.value = convertPlanLevelsToResponseOptions(planLevels)

      if (availableResponseLevels.value.length === 0) {
        ElMessage.warning('该预案未配置响应流程，无法选择响应级别')
      }
    } catch (error) {
      console.error('获取预案详情失败:', error)
      ElMessage.error('获取预案详情失败，请稍后重试')
      availableResponseLevels.value = []
    } finally {
      planDetailLoading.value = false
    }
  }

  return {
    planDetailLoading,
    availableResponseLevels,
    responseLevelOptions,
    convertPlanLevelsToResponseOptions,
    handlePlanChange
  }
}

