<template>
  <el-dialog
    v-model="dialogVisible"
    title="填报"
    width="800px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div v-if="task && formData.rule.length > 0">
      <form-create
        v-model="formData.formData"
        v-model:api="formApiRef"
        :rule="formData.rule"
        :option="formData.option"
      />
    </div>
    <div v-else-if="loading" style="text-align: center; padding: 40px;">
      <el-icon class="is-loading">
        <Loading />
      </el-icon>
      <div style="margin-top: 10px;">加载表单中...</div>
    </div>
    <div v-else style="text-align: center; padding: 40px; color: #909399;">
      表单加载失败
    </div>

    <template #footer>
      <el-button @click="handleClose">取 消</el-button>
      <el-button type="primary" @click="handleSubmit" :loading="loading">
        提 交
      </el-button>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup>
import { ref, reactive, watch } from 'vue'
import { ElMessage } from 'element-plus'
import type { ApiAttrs } from '@form-create/element-ui/types/config'
import { Loading } from '@element-plus/icons-vue'
import * as FormApi from '@/api/bpm/form'
import * as TaskApi from '@/api/emergency/task'
import { setConfAndFields2 } from '@/utils/formCreate'

defineOptions({ name: 'FillTaskFormDialog' })

interface TaskItem {
  id: number
  formId?: number
  title?: string
  name?: string
  taskName?: string
  status?: string
}

interface Props {
  visible: boolean
  task: TaskItem | null
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'update:visible', visible: boolean): void
  (e: 'success'): void
}>()

const dialogVisible = ref(false)
const loading = ref(false)
const formApiRef = ref<ApiAttrs>()
const formData = reactive({
  formData: {} as any,
  rule: [] as any[],
  option: {
    submitBtn: false,
    resetBtn: false,
    formData: {}
  }
})

const currentFormInfo = reactive<{ formId?: number; formName?: string }>({})

const resetFormData = () => {
  formData.formData = {}
  formData.rule = []
  formData.option = {
    submitBtn: false,
    resetBtn: false,
    formData: {}
  }
  currentFormInfo.formId = undefined
  currentFormInfo.formName = ''
}

const loadForm = async (task: TaskItem) => {
  if (!task?.id || !task?.formId) {
    ElMessage.error('缺少任务信息或表单信息')
    return
  }

  loading.value = true
  resetFormData()

  try {
    const data = await FormApi.getForm(task.formId)
    setConfAndFields2(formData as any, data.conf, data.fields)
    currentFormInfo.formId = task.formId
    currentFormInfo.formName = data.name || ''
    formData.option = {
      ...formData.option,
      submitBtn: false,
      resetBtn: false
    }
  } catch (error: any) {
    console.error('加载表单失败:', error)
    ElMessage.error(error?.msg || '加载表单失败，请稍后重试')
    // 加载失败时不自动关闭对话框，让用户看到错误信息后手动关闭
    // dialogVisible.value = false
  } finally {
    loading.value = false
  }
}

watch(
  () => props.visible,
  async (val) => {
    dialogVisible.value = val
    if (val && props.task) {
      await loadForm(props.task)
    }
  },
  { immediate: true }
)

watch(dialogVisible, (val) => {
  emit('update:visible', val)
})

const handleClose = () => {
  dialogVisible.value = false
}

const handleSubmit = async () => {
  if (!formApiRef.value || !props.task?.id) {
    ElMessage.error('缺少表单信息或任务信息')
    return
  }

  try {
    await formApiRef.value.validate()
    loading.value = true

    const data = formData.formData

    const formSubmissionData = {
      isFormSubmission: true,
      formId: currentFormInfo.formId,
      formName: currentFormInfo.formName || '',
      formData: data
    }

    const payload: any = {
      comment: JSON.stringify(formSubmissionData)
    }

    const taskId = props.task.id

    try {
      await TaskApi.startTask(taskId)
    } catch (error: any) {
      console.warn('填报提交时启动任务失败（可能任务已在处理中）:', error)
    }

    await new Promise(resolve => setTimeout(resolve, 300))

    await TaskApi.completeTask(taskId, payload)
    ElMessage.success('填报提交成功')
    dialogVisible.value = false
    emit('success')
  } catch (error: any) {
    if (error && !error.msg && !error.message) {
      return
    }
    console.error('提交填报失败:', error)
    ElMessage.error(error?.msg || error?.message || '提交填报失败，请稍后重试')
  } finally {
    loading.value = false
  }
}
</script>


