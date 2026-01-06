/**
 * 业务向导状态管理
 */
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import type { BusinessForm, LoadingState, OperationLog, WizardStep } from '../types'
import * as DynamicTableApi from '@/api/system/dynamicTable'

export function useBusinessWizard() {
  // 向导步骤
  const wizardStep = ref<number>(0)

  // 加载状态
  const loading = reactive<LoadingState>({
    createBusiness: false,
    createCategory: false,
    createModel: false,
    createField: false,
    createEntity: false,
    moveCategory: false,
    deleteCategory: false
  })

  // 业务配置表单
  const businessForm = reactive<BusinessForm>({
    name: '',
    code: '',
    needCategory: true,
    categoryIsEntity: false,
    businessTypeId: null
  })

  // 操作日志
  const operationLogs = ref<OperationLog[]>([])

  // 添加日志
  const addLog = (message: string, success: boolean) => {
    operationLogs.value.unshift({
      message,
      success,
      time: new Date().toLocaleTimeString()
    })
  }

  // 中文转拼音简码
  const chineseToCode = (chinese: string): string => {
    const map: Record<string, string> = {
      '区域': 'region',
      '设备': 'equipment',
      '任务': 'task',
      '人员': 'person',
      '物资': 'material',
      '巡检': 'inspection',
      '维修': 'maintenance',
      '告警': 'alarm',
      '消防': 'fire',
      '安全': 'safety'
    }
    if (map[chinese]) return map[chinese]
    for (const [key, value] of Object.entries(map)) {
      if (chinese.includes(key)) return value
    }
    return 'biz_' + Date.now()
  }

  // 根据名称自动生成编码
  const generateCode = () => {
    if (businessForm.name) {
      businessForm.code = chineseToCode(businessForm.name)
    }
  }

  // 步骤1 -> 步骤2
  const goToStep2 = () => {
    if (businessForm.needCategory) {
      wizardStep.value = 1
    } else {
      createBusinessType()
    }
  }

  // 创建业务类型
  const createBusinessType = async (onSuccess?: () => void) => {
    loading.createBusiness = true
    try {
      let existingConfig = null
      try {
        existingConfig = await DynamicTableApi.getBusinessTypeConfigByCode(businessForm.code)
      } catch (e) {
        // 不存在，继续创建
      }

      if (existingConfig) {
        businessForm.businessTypeId = existingConfig.id
        addLog(`业务类型 "${businessForm.code}" 已存在，继续使用现有配置`, true)
        ElMessage.info('业务类型已存在，继续使用现有配置')
      } else {
        const tableName = 'biz_' + businessForm.code + '_' + Date.now()
        const configId = await DynamicTableApi.createBusinessTypeConfig({
          businessTypeCode: businessForm.code,
          name: businessForm.name,
          storageType: 'DEDICATED_DYNAMIC',
          dedicatedTableName: tableName,
          description: businessForm.name + ' - 动态业务',
          status: 1
        })
        businessForm.businessTypeId = configId
        addLog(`业务类型 "${businessForm.name}" 创建成功`, true)
        ElMessage.success('业务创建成功')
      }

      wizardStep.value = 2
      onSuccess?.()
    } catch (error: any) {
      addLog(`创建业务类型失败: ${error.message || error}`, false)
      ElMessage.error('创建失败: ' + (error.message || error))
    } finally {
      loading.createBusiness = false
    }
  }

  // 设置向导步骤
  const setWizardStep = (step: number) => {
    wizardStep.value = step
  }

  return {
    wizardStep,
    loading,
    businessForm,
    operationLogs,
    addLog,
    generateCode,
    goToStep2,
    createBusinessType,
    setWizardStep
  }
}
