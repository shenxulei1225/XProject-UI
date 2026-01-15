<template>
  <el-dialog v-model="dialogVisible" title="取消应急响应" width="500px" :close-on-click-modal="false">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
      <el-form-item label="响应编号">
        <el-tag type="info">{{ responseNo || '-' }}</el-tag>
      </el-form-item>
      <el-form-item label="取消原因" prop="reason">
        <el-input v-model="form.reason" type="textarea" :rows="4" placeholder="请输入取消原因" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="handleCancel">取 消</el-button>
      <el-button type="danger" @click="handleSubmit" :loading="loading">确 定</el-button>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup>
import { ref, reactive, watch, computed } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import * as ResponseApi from '@/api/emergency/responses'

defineOptions({ name: 'CancelResponseDialog' })

interface Props {
  visible: boolean
  responseNo: string
  onSuccess?: () => void
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'success'): void
}>()

const dialogVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

const formRef = ref<FormInstance>()
const loading = ref(false)
const form = reactive<{
  reason: string
}>({
  reason: ''
})

const rules = reactive<FormRules>({
  reason: [{ required: true, message: '请输入取消原因', trigger: 'blur' }]
})

watch(
  () => props.visible,
  (val) => {
    if (val) {
      resetForm()
    }
  }
)

const resetForm = () => {
  form.reason = ''
  formRef.value?.clearValidate()
}

const handleCancel = () => {
  dialogVisible.value = false
}

const handleSubmit = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return
  if (!props.responseNo) {
    ElMessage.error('缺少响应编号，无法取消响应')
    return
  }

  loading.value = true
  try {
    await ResponseApi.cancelResponse(props.responseNo, {
      reason: form.reason
    })
    ElMessage.success('响应取消成功')
    dialogVisible.value = false
    resetForm()
    emit('success')
    props.onSuccess?.()
  } catch (error: any) {
    ElMessage.error(error?.msg || '响应取消失败，请稍后重试')
    console.error(error)
  } finally {
    loading.value = false
  }
}
</script>

