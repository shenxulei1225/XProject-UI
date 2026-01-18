<template>
  <el-dialog v-model="dialogVisible" title="终止任务" width="700px" :close-on-click-modal="false" @close="handleClose">
    <div v-if="task">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="任务名称">
          <el-input :value="task?.title || task?.name || task?.taskName || ''" disabled />
        </el-form-item>
        <el-form-item label="当前状态">
          <el-tag :type="getTaskStatusTagType(task.status)">
            {{ getTaskStatusLabel(task.status) }}
          </el-tag>
        </el-form-item>
        <el-form-item label="终止原因" prop="reason">
          <el-input v-model="form.reason" type="textarea" :rows="4" placeholder="请输入终止原因（必填）" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="3" placeholder="请输入备注（选填）" />
        </el-form-item>
      </el-form>
    </div>

    <template #footer>
      <el-button @click="handleClose">取 消</el-button>
      <el-button type="primary" @click="handleSubmit" :loading="loading">
        确 定
      </el-button>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup>
import { ref, reactive, watch } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import * as TaskApi from '@/api/emergency/task'

defineOptions({ name: 'TerminateTaskDialog' })

interface TaskItem {
  id: number
  title?: string
  name?: string
  taskName?: string
  status?: string
}

interface Props {
  visible: boolean
  task: TaskItem | null
  getTaskStatusLabel: (status: string | undefined) => string
  getTaskStatusTagType: (status: string | undefined) => 'success' | 'info' | 'warning' | 'danger'
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'update:visible', visible: boolean): void
  (e: 'success'): void
}>()

const dialogVisible = ref(false)
const formRef = ref<FormInstance>()
const loading = ref(false)

const form = reactive({
  reason: '',
  remark: ''
})

const rules = reactive<FormRules>({
  reason: [{ required: true, message: '终止原因不能为空', trigger: 'blur' }]
})

watch(
  () => props.visible,
  (val) => {
    dialogVisible.value = val
    if (val && props.task) {
      // 重置表单
      form.reason = ''
      form.remark = ''
      formRef.value?.clearValidate()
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
  if (!formRef.value) return

  const valid = await formRef.value.validate()
  if (!valid) return

  if (!props.task?.id) {
    ElMessage.error('缺少任务信息')
    return
  }

  if (!form.reason?.trim()) {
    ElMessage.error('终止原因不能为空')
    return
  }

  loading.value = true
  try {
    const payload: any = {
      reason: form.reason.trim()
    }
    if (form.remark?.trim()) {
      payload.remark = form.remark.trim()
    }
    await TaskApi.terminateTask(props.task.id, payload)
    ElMessage.success('终止成功，已移除任务')
    dialogVisible.value = false
    emit('success')
  } catch (error: any) {
    ElMessage.error(error?.msg || error?.message || '任务终止失败，请稍后重试')
    console.error(error)
  } finally {
    loading.value = false
  }
}
</script>

