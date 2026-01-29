/**
 * 模型管理
 */
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import type { ModelInfo, ModelField, FieldInfo, ModelForm, FieldForm } from '../types'
import * as BusinessModelApi from '@/api/businessModels'
import * as FieldApi from '@/api/fields'

export function useModelManagement(
  businessCode: () => string,
  addLog: (message: string, success: boolean) => void,
  loading: { createModel: boolean; createField: boolean }
) {
  // 基础字段不需要写入 models/fields/batch-assign
  const isBaseField = (fieldItem: any) => {
    if (!fieldItem) return false
    const source = String(fieldItem.fieldSource ?? fieldItem.source ?? '').toUpperCase()
    const editable = fieldItem.editable as boolean | undefined
    const deletable = (fieldItem.removable ?? fieldItem.deletable) as boolean | undefined
    if (source === 'BASE' || source === 'SYSTEM' || source === 'BUILTIN') return true
    if (editable === false) return true
    if (deletable === false) return true
    return false
  }

  // 模型相关
  const existingModels = ref<ModelInfo[]>([])
  const currentModel = ref<ModelInfo | null>(null)
  const modelFields = ref<ModelField[]>([])

  // 模型对话框
  const modelDialogVisible = ref(false)
  const modelForm = reactive<ModelForm>({
    name: '',
    description: ''
  })

  // 字段相关
  const availableFields = ref<FieldInfo[]>([])
  const selectedFieldIds = ref<number[]>([])

  // 字段对话框
  const fieldDialogVisible = ref(false)
  const fieldForm = reactive<FieldForm>({
    name: '',
    code: '',
    type: 'TEXT',
    unit: '',
    options: []
  })

  // 加载可用字段
  const loadAvailableFields = async () => {
    try {
      const res = await FieldApi.getFieldList({ status: 1 })
      availableFields.value = res?.list || res || []
    } catch (error) {
      console.error('加载字段失败:', error)
      availableFields.value = []
    }
  }

  // 加载模型字段
  const loadModelFields = async () => {
    if (!currentModel.value?.id) return
    try {
      const res = await BusinessModelApi.getModelFields(currentModel.value.id)
      modelFields.value = res || []
    } catch (error) {
      console.error('加载模型字段失败:', error)
      modelFields.value = []
    }
  }

  // 加载已有模型列表
  const loadExistingModels = async () => {
    try {
      const res = await BusinessModelApi.getBusinessModelList({
        businessTypeCode: businessCode()
      })
      existingModels.value = res || []
    } catch (error) {
      console.error('加载模型列表失败:', error)
      existingModels.value = []
    }
  }

  // 选择已有模型
  const selectExistingModel = async (model: ModelInfo, onSuccess?: () => void) => {
    currentModel.value = model
    await loadModelFields()
    addLog(`选择已有模型 "${model.name}"`, true)
    onSuccess?.()
  }

  // 选择模板
  const selectTemplate = async (templateType: string, onSuccess?: () => void) => {
    const templateNames: Record<string, string> = {
      equipment: '设备',
      region: '区域',
      task: '任务'
    }

    const modelName = templateNames[templateType] || templateType

    try {
      const modelList = await BusinessModelApi.getBusinessModelList({
        businessTypeCode: businessCode()
      })

      const existingModel = modelList?.find((m: any) => m.name === modelName)

      if (existingModel) {
        currentModel.value = { id: existingModel.id, name: existingModel.name }
        if (!existingModels.value.find(m => m.id === existingModel.id)) {
          existingModels.value.push(currentModel.value)
        }
        addLog(`选择已有模型 "${modelName}"`, true)
        ElMessage.success(`已选择模型: ${modelName}`)
      } else {
        const modelId = await BusinessModelApi.createBusinessModel({
          name: modelName,
          businessTypeCode: businessCode(),
          description: `基于${modelName}模板创建`,
          status: 1
        })

        currentModel.value = { id: modelId, name: modelName }
        existingModels.value.push(currentModel.value)
        addLog(`创建模型 "${modelName}" 成功`, true)
        ElMessage.success('模型创建成功')
      }

      await loadModelFields()
      onSuccess?.()
    } catch (error: any) {
      addLog(`选择/创建模型失败: ${error.message || error}`, false)
      ElMessage.error('操作失败: ' + (error.message || error))
    }
  }

  // 显示自定义模型对话框
  const showCustomModelDialog = async () => {
    modelForm.name = ''
    modelForm.description = ''
    selectedFieldIds.value = []
    await loadAvailableFields()
    modelDialogVisible.value = true
  }

  // 创建自定义模型
  const createCustomModel = async (onSuccess?: () => void) => {
    if (!modelForm.name) {
      ElMessage.warning('请输入模型名称')
      return
    }
    loading.createModel = true
    try {
      const modelId = await BusinessModelApi.createBusinessModel({
        name: modelForm.name,
        businessTypeCode: businessCode(),
        description: modelForm.description,
        status: 1
      })

      if (selectedFieldIds.value.length > 0) {
        const selectedFields = selectedFieldIds.value
          .map((id) => availableFields.value.find((f: any) => f?.id === id))
          .filter(Boolean)
        const writableIds = selectedFields.filter((f: any) => !isBaseField(f)).map((f: any) => f.id)
        await BusinessModelApi.assignFieldsToModel({
          modelId,
          fieldAssignments: writableIds.map(fieldId => ({
            fieldId,
            required: false
          }))
        })
      }

      currentModel.value = { id: modelId, name: modelForm.name }
      existingModels.value.push(currentModel.value)

      addLog(`自定义模型 "${modelForm.name}" 创建成功，包含 ${selectedFieldIds.value.length} 个字段`, true)
      ElMessage.success('模型创建成功')

      modelDialogVisible.value = false
      await loadModelFields()
      onSuccess?.()
    } catch (error: any) {
      addLog(`创建模型失败: ${error.message || error}`, false)
      ElMessage.error('创建失败')
    } finally {
      loading.createModel = false
    }
  }

  // 显示添加字段对话框
  const showAddFieldDialog = () => {
    fieldForm.name = ''
    fieldForm.code = ''
    fieldForm.type = 'TEXT'
    fieldForm.unit = ''
    fieldForm.options = []
    fieldDialogVisible.value = true
  }

  // 创建字段
  const createField = async () => {
    if (!fieldForm.name || !fieldForm.code) {
      ElMessage.warning('请输入字段名称和编码')
      return
    }
    // ENUM 类型需要至少一个选项
    if (fieldForm.type === 'ENUM') {
      const validOptions = fieldForm.options.filter(opt => opt.label && opt.value)
      if (validOptions.length === 0) {
        ElMessage.warning('枚举类型至少需要一个有效选项')
        return
      }
    }
    loading.createField = true
    try {
      // 构建请求数据
      const requestData: any = {
        name: fieldForm.name,
        code: fieldForm.code,
        type: fieldForm.type,
        unit: fieldForm.unit || undefined,
        status: 1
      }
      // ENUM 类型添加 options
      if (fieldForm.type === 'ENUM' && fieldForm.options.length > 0) {
        const validOptions = fieldForm.options.filter(opt => opt.label && opt.value)
        requestData.options = JSON.stringify(validOptions)
      }

      const fieldId = await FieldApi.createField(requestData)

      addLog(`字段 "${fieldForm.name}" 创建成功`, true)
      ElMessage.success('字段创建成功')

      fieldDialogVisible.value = false
      await loadAvailableFields()
      selectedFieldIds.value.push(fieldId)
    } catch (error: any) {
      addLog(`创建字段失败: ${error.message || error}`, false)
      ElMessage.error('创建失败')
    } finally {
      loading.createField = false
    }
  }

  return {
    existingModels,
    currentModel,
    modelFields,
    modelDialogVisible,
    modelForm,
    availableFields,
    selectedFieldIds,
    fieldDialogVisible,
    fieldForm,
    loadAvailableFields,
    loadModelFields,
    loadExistingModels,
    selectExistingModel,
    selectTemplate,
    showCustomModelDialog,
    createCustomModel,
    showAddFieldDialog,
    createField
  }
}
