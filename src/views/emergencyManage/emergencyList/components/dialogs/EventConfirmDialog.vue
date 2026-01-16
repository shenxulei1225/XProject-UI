<template>
  <el-dialog v-model="dialogVisible" title="确认事件" width="500px" :close-on-click-modal="false">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
      <el-form-item label="确认结果" prop="result">
        <el-radio-group v-model="form.result">
          <el-radio value="real">真实事件</el-radio>
          <el-radio value="false_alarm">误报</el-radio>
          <!-- <el-radio value="ignore">忽略</el-radio> -->
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="form.result === 'real'" label="选择预案" prop="planId">
        <el-select v-model="form.planId" placeholder="选择后自动进入预警阶段" style="width: 100%" filterable clearable
          :loading="planOptionsLoading">
          <el-option v-for="plan in planOptions" :key="plan.id" :label="plan.planName" :value="plan.id" />
        </el-select>
      </el-form-item>
      <el-form-item label="确认意见">
        <el-input v-model="form.comment" type="textarea" :rows="4" placeholder="请输入确认意见（选填）" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="handleCancel">取 消</el-button>
      <el-button type="primary" @click="handleSubmit">确 定</el-button>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup>
import { ref, reactive, watch, computed } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import * as EventApi from '@/api/emergency/event'
import { usePlanOptions } from '../../composables/usePlanOptions'
import type { PlanOption } from '../../composables/usePlanOptions'

defineOptions({ name: 'EventConfirmDialog' })

interface Props {
  visible: boolean
  eventId: number | null
  eventType?: string | number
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
const form = reactive<{
  eventId: number | null
  result: 'real' | 'false_alarm' | 'ignore' | ''
  planId: number | null
  comment: string
}>({
  eventId: null,
  result: '',
  planId: null,
  comment: ''
})

const rules = reactive<FormRules>({
  result: [{ required: true, message: '请选择确认结果', trigger: 'change' }],
  planId: [
    {
      validator: (_rule, value, callback) => {
        if (form.result === 'real' && !value) {
          callback(new Error('真实事件需选择应急预案'))
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ]
})

const { planOptions, planOptionsLoading, loadPlanOptions } = usePlanOptions()

watch(
  () => form.result,
  (val) => {
    if (val !== 'real') {
      form.planId = null
    }
  }
)

watch(
  () => props.visible,
  async (val) => {
    if (val) {
      resetForm()
      if (props.eventId) {
        form.eventId = props.eventId
        // 加载预案选项（与 TaskOperationsCard.vue 逻辑一致）
        await loadPlanOptions(props.eventType)
      }
    }
  }
)

const resetForm = () => {
  form.eventId = null
  form.result = ''
  form.planId = null
  form.comment = ''
  formRef.value?.clearValidate()
}

const handleCancel = () => {
  dialogVisible.value = false
}

const handleSubmit = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return
  if (!form.eventId) {
    ElMessage.error('缺少事件ID，无法确认')
    return
  }
  if (form.result === 'real' && !form.planId) {
    ElMessage.error('真实事件必须选择应急预案')
    return
  }

  try {
    const payload: { result: string; comment?: string; planId?: number } = {
      result: form.result
    }
    // 真实事件时必须携带预案ID，供后端自动生成预警任务
    if (form.result === 'real' && form.planId) {
      payload.planId = form.planId
    }
    // comment 为可选字段，只有当有值时才传递（与后端 EventConfirmReqVO 一致）
    if (form.comment && form.comment.trim()) {
      payload.comment = form.comment.trim()
    }
    await EventApi.confirmEventById(form.eventId, payload)
    ElMessage.success('事件确认成功')
    dialogVisible.value = false
    resetForm()
    emit('success')
    props.onSuccess?.()
  } catch (error: any) {
    ElMessage.error(error?.msg || '事件确认失败，请稍后重试')
    console.error(error)
  }
}
</script>

