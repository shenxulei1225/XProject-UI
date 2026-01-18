<template>
  <el-dialog v-model="dialogVisible" title="完成任务" width="700px" :close-on-click-modal="false" @close="handleClose">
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
        <el-form-item label="完成说明">
          <el-input v-model="form.result" type="textarea" :rows="4" placeholder="请输入任务完成说明（选填）" />
        </el-form-item>
        <el-form-item label="及时上报记录">
          <el-input v-model="form.timelyReport" type="textarea" :rows="3" placeholder="请输入及时上报记录内容（选填）" />
        </el-form-item>
        <el-form-item label="附件上传">
          <UploadFile ref="uploadRef" v-model="form.attachments" :file-type="[
            'doc',
            'docx',
            'xls',
            'xlsx',
            'ppt',
            'pptx',
            'txt',
            'pdf',
            'jpg',
            'jpeg',
            'png',
            'gif',
            'mp4',
            'avi',
            'mov',
            'wmv'
          ]" :limit="10" />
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
import { UploadFile } from '@/components/UploadFile'
import * as TaskApi from '@/api/emergency/task'

defineOptions({ name: 'CompleteTaskDialog' })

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
const uploadRef = ref<{ hasUploading: () => boolean } | null>(null)
const loading = ref(false)

interface AttachmentItem {
  name: string
  url: string
}

const form = reactive({
  result: '',
  timelyReport: '',
  attachments: [] as AttachmentItem[]
})

const rules = reactive<FormRules>({})

watch(
  () => props.visible,
  (val) => {
    dialogVisible.value = val
    if (val && props.task) {
      // 重置表单
      form.result = ''
      form.timelyReport = ''
      form.attachments = []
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

  if (uploadRef.value?.hasUploading?.() && uploadRef.value.hasUploading()) {
    ElMessage.error('附件正在上传中，请稍候再提交')
    return
  }

  loading.value = true
  try {
    const payload: any = {}
    if (form.result?.trim()) {
      payload.comment = form.result.trim()
    }
    if (form.attachments && form.attachments.length > 0) {
      // 后端期望 List<String>，这里只传附件 URL 列表
      payload.attachments = form.attachments.map((item) => item.url)
    }
    if (form.timelyReport?.trim()) {
      payload.timelyReport = form.timelyReport.trim()
    }
    await TaskApi.completeTask(props.task.id, payload)
    ElMessage.success('任务完成成功')
    dialogVisible.value = false
    emit('success')
  } catch (error: any) {
    ElMessage.error(error?.msg || error?.message || '任务完成失败，请稍后重试')
    console.error(error)
  } finally {
    loading.value = false
  }
}
</script>

