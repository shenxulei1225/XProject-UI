/**
 * 实体管理
 */
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import type { EntityInfo, EntityForm, ModelInfo } from '../types'
import * as DynamicTableApi from '@/api/system/dynamicTable'

export function useEntityManagement(
  currentModel: () => ModelInfo | null,
  addLog: (message: string, success: boolean) => void,
  loading: { createEntity: boolean }
) {
  // 实体列表
  const entityList = ref<EntityInfo[]>([])

  // 实体对话框
  const entityDialogVisible = ref(false)
  const entityForm = reactive<EntityForm>({
    name: '',
    customFields: {}
  })

  // 加载实体列表
  const loadEntityList = async () => {
    const model = currentModel()
    if (!model?.id) return
    try {
      const res = await DynamicTableApi.listDynamicTableData(model.id, 1, 50)
      entityList.value = res?.list || []
    } catch (error) {
      console.error('加载实体列表失败:', error)
      entityList.value = []
    }
  }

  // 显示添加实体对话框（返回是否需要先选择 Model）
  const showAddEntityDialog = (): boolean => {
    const model = currentModel()
    if (!model) {
      addLog('首次添加管理对象，请先选择对象类型', true)
      return true // 需要先选择 Model
    }

    entityForm.name = ''
    entityForm.customFields = {}
    entityDialogVisible.value = true
    return false
  }

  // 创建实体
  const createEntity = async () => {
    if (!entityForm.name) {
      ElMessage.warning('请输入名称')
      return
    }
    const model = currentModel()
    if (!model?.id) {
      ElMessage.warning('请先选择管理对象类型')
      return
    }
    loading.createEntity = true
    try {
      await DynamicTableApi.insertDynamicTableData(model.id, {
        name: entityForm.name,
        ...entityForm.customFields
      })

      addLog(`管理对象 "${entityForm.name}" 创建成功`, true)
      ElMessage.success('创建成功')

      entityDialogVisible.value = false
      await loadEntityList()
    } catch (error: any) {
      addLog(`创建实体失败: ${error.message || error}`, false)
      ElMessage.error('创建失败')
    } finally {
      loading.createEntity = false
    }
  }

  // 删除实体
  const deleteEntity = async (id: number) => {
    const model = currentModel()
    if (!model?.id) return
    try {
      await DynamicTableApi.deleteDynamicTableData(model.id, id)
      addLog(`删除实体成功`, true)
      ElMessage.success('删除成功')
      await loadEntityList()
    } catch (error: any) {
      addLog(`删除失败: ${error.message || error}`, false)
      ElMessage.error('删除失败')
    }
  }

  return {
    entityList,
    entityDialogVisible,
    entityForm,
    loadEntityList,
    showAddEntityDialog,
    createEntity,
    deleteEntity
  }
}
