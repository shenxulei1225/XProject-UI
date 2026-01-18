<template>
  <el-dialog v-model="dialogVisible" title="启动应急响应" width="600px" :close-on-click-modal="false">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="120px">
      <el-form-item label="选择预案" prop="planId">
        <el-select v-model="form.planId" placeholder="请选择预案" style="width: 100%" filterable clearable
          :loading="planOptionsLoading" @change="handlePlanChange">
          <el-option v-for="plan in planOptions" :key="plan.id" :label="plan.planName" :value="plan.id" />
        </el-select>
      </el-form-item>
      <el-form-item label="响应级别" prop="responseLevel">
        <el-select v-model="form.responseLevel" placeholder="请先选择预案" style="width: 100%" clearable
          :disabled="!form.planId" :loading="planDetailLoading">
          <el-option v-for="level in availableResponseLevels" :key="level.value" :label="level.label"
            :value="level.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="负责人" prop="commandOrg">
        <el-select v-model="form.commandOrg" placeholder="请选择负责人" style="width: 100%" clearable
          filterable remote reserve-keyword :remote-method="searchUser" :loading="userLoading">
          <el-option v-for="user in userList" :key="user.id" :label="user.nickname || user.username"
            :value="user.nickname || user.username" />
        </el-select>
      </el-form-item>
      <el-form-item label="启动原因">
        <el-input v-model="form.reason" type="textarea" :rows="4" placeholder="请输入启动原因（选填）" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="handleCancel">取 消</el-button>
      <el-button type="primary" @click="handleSubmit" :loading="loading">确 定</el-button>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup>
import { ref, reactive, watch, computed } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import * as ResponseApi from '@/api/emergency/responses'
import { usePlanOptions } from '../../composables/usePlanOptions'
import { useUserSearch } from '../../composables/useUserSearch'
import { useResponseLevels } from '../../composables/useResponseLevels'

defineOptions({ name: 'StartResponseDialog' })

interface Props {
  visible: boolean
  eventId: number | null
  eventType?: string | number
  currentPlanId?: number | null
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
  eventId: number | null
  responseLevel: string
  planId: number | null
  reason: string
  commandOrg: string
}>({
  eventId: null,
  responseLevel: '',
  planId: null,
  reason: '',
  commandOrg: ''
})

const rules = reactive<FormRules>({
  responseLevel: [{ required: true, message: '请选择响应级别', trigger: 'change' }],
  planId: [{ required: true, message: '请选择预案', trigger: 'change' }],
  commandOrg: [{ required: true, message: '请选择负责人', trigger: 'change' }],
  reason: [{ required: false, message: '请输入启动原因', trigger: 'blur' }]
})

const { planOptions, planOptionsLoading, loadPlanOptions } = usePlanOptions()
const { userList, userLoading, searchUser } = useUserSearch()
const { planDetailLoading, availableResponseLevels, handlePlanChange: handlePlanChangeBase } = useResponseLevels()

// 初始化时加载预案选项（与 TaskOperationsCard.vue 逻辑一致）
watch(
  () => props.visible,
  async (val) => {
    if (val) {
      resetForm()
      if (props.eventId) {
        form.eventId = props.eventId
        // 并行加载预案选项和用户列表（与 TaskOperationsCard.vue 逻辑一致）
        await Promise.all([
          loadPlanOptions(props.eventType),
          searchUser()
        ])
        // 如果有当前使用的预案ID，回填到表单中
        if (props.currentPlanId) {
          form.planId = props.currentPlanId
          // 触发预案变更以加载响应级别选项
          await handlePlanChange(props.currentPlanId)
        }
      }
    }
  },
  { immediate: false }
)

const handlePlanChange = async (planId: number | null) => {
  form.responseLevel = ''
  await handlePlanChangeBase(planId, () => {
    form.responseLevel = ''
  })
}

const resetForm = () => {
  form.eventId = null
  form.responseLevel = ''
  form.planId = null
  form.reason = ''
  form.commandOrg = ''
  availableResponseLevels.value = []
  userList.value = []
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
    ElMessage.error('缺少事件ID，无法启动响应')
    return
  }

  loading.value = true
  try {
    const payload: {
      eventId: number
      responseLevel: string
      planId: number
      reason?: string
      commandOrg?: string
    } = {
      eventId: form.eventId,
      responseLevel: form.responseLevel,
      planId: form.planId!
    }
    // reason 为可选字段，只有当有值时才传递（与后端 ResponseStartReqVO 一致）
    if (form.reason && form.reason.trim()) {
      payload.reason = form.reason.trim()
    }
    // commandOrg 为必填字段，传递负责人名称
    if (form.commandOrg && form.commandOrg.trim()) {
      payload.commandOrg = form.commandOrg.trim()
    }

    await ResponseApi.startResponse(payload)
    ElMessage.success('应急响应启动成功')
    dialogVisible.value = false
    resetForm()
    emit('success')
    props.onSuccess?.()
  } catch (error: any) {
    ElMessage.error(error?.msg || '应急响应启动失败，请稍后重试')
    console.error(error)
  } finally {
    loading.value = false
  }
}
</script>

