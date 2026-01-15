<template>
  <el-dialog v-model="dialogVisible" title="响应等级变化" width="600px" :close-on-click-modal="false">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="120px">
      <el-form-item label="当前响应级别">
        <el-tag type="info">{{ currentResponseLevel || '-' }}级</el-tag>
      </el-form-item>
      <el-form-item label="新的响应级别" prop="newResponseLevel">
        <el-select v-model="form.newResponseLevel" placeholder="请选择新的响应级别" style="width: 100%"
          clearable :loading="planDetailLoading" :disabled="availableResponseLevels.length === 0">
          <el-option v-for="level in availableResponseLevels" :key="level.value"
            :label="level.isCurrent ? `${level.label}（当前级别）` : level.label" :value="level.value"
            :disabled="level.isCurrent" />
        </el-select>
      </el-form-item>
      <el-form-item label="新预案（可选）">
        <el-select v-model="form.newPlanId" placeholder="请选择新预案（可选）" style="width: 100%" filterable
          clearable :loading="planOptionsLoading" @change="handleUpgradePlanChange">
          <el-option v-for="plan in upgradePlanOptions" :key="plan.id" :label="plan.planName" :value="plan.id" />
        </el-select>
      </el-form-item>
      <el-form-item label="调整原因">
        <el-input v-model="form.reason" type="textarea" :rows="4" placeholder="请输入调整原因（选填）" />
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
import * as PlanApi from '@/api/emergency/plan'
import { usePlanOptions } from '../../composables/usePlanOptions'

defineOptions({ name: 'UpgradeResponseDialog' })

interface Props {
  visible: boolean
  responseNo: string
  currentResponseLevel?: string
  currentPlanId?: number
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
  responseNo: string
  newResponseLevel: string
  newPlanId: number | null
  reason: string
}>({
  responseNo: '',
  newResponseLevel: '',
  newPlanId: null,
  reason: ''
})

const rules = reactive<FormRules>({
  newResponseLevel: [{ required: true, message: '请选择新的响应级别', trigger: 'change' }]
})

const { planOptions, planOptionsLoading, loadPlanOptions } = usePlanOptions()

// 罗马数字级别映射
const romanLevels = ['I', 'II', 'III', 'IV', 'V']

// 将数字级别数组转换为罗马数字选项（与 TaskOperationsCard.vue 逻辑一致）
const convertPlanLevelsToResponseOptions = (planLevels: number[] | string[] | null | undefined): Array<{ value: string; label: string }> => {
  if (!planLevels || !Array.isArray(planLevels) || planLevels.length === 0) {
    return []
  }

  const sortedLevels = [...planLevels]
    .map(level => {
      if (typeof level === 'string') {
        const index = romanLevels.indexOf(level)
        return index >= 0 ? index + 1 : null
      }
      return Number(level)
    })
    .filter((level): level is number => level !== null && !isNaN(level) && level >= 1 && level <= 5)
    .sort((a, b) => a - b)

  return sortedLevels.map(level => {
    const roman = romanLevels[level - 1]
    return {
      value: roman,
      label: `${roman}级`
    }
  })
}

const availableResponseLevels = ref<Array<{ value: string; label: string; isCurrent?: boolean }>>([])
const planDetailLoading = ref(false)

// 升级响应弹窗中可选择的新预案列表：不包含当前正在使用的预案（与 TaskOperationsCard.vue 逻辑一致）
const upgradePlanOptions = computed(() => {
  const currentPlanId = props.currentPlanId
  if (!currentPlanId) {
    return planOptions.value
  }
  return planOptions.value.filter(plan => plan.id !== currentPlanId)
})

// 根据预案加载可用的响应级别选项（与 TaskOperationsCard.vue 逻辑一致）
const loadAvailableResponseLevelsByPlanId = async (planId: number, currentLevel?: string) => {
  if (!planId) {
    availableResponseLevels.value = []
    return
  }

  planDetailLoading.value = true
  try {
    const result: any = await PlanApi.getPlanById({ id: planId })

    let planLevels: number[] | string[] = []
    if (Array.isArray(result?.planLevels)) {
      planLevels = result.planLevels
    } else if (typeof result?.planLevels === 'number') {
      planLevels = Array.from({ length: result.planLevels }, (_, i) => i + 1)
    }

    const allLevels = convertPlanLevelsToResponseOptions(planLevels)

    availableResponseLevels.value = allLevels.map(level => ({
      ...level,
      isCurrent: currentLevel ? level.value === currentLevel : false
    }))

    if (availableResponseLevels.value.length === 0) {
      ElMessage.warning('该预案中没有可用的响应级别')
    }
  } catch (error) {
    console.error('获取预案详情失败:', error)
    ElMessage.error('获取预案详情失败，请稍后重试')
    availableResponseLevels.value = []
  } finally {
    planDetailLoading.value = false
  }
}

// 选择新预案时：1）清空新的响应级别；2）按所选预案加载响应级别选项（与 TaskOperationsCard.vue 逻辑一致）
const handleUpgradePlanChange = async (planId: number | null) => {
  form.newResponseLevel = ''

  if (!planId) {
    // 未选择新预案时，恢复为当前预案的级别选项
    if (props.currentPlanId) {
      await loadAvailableResponseLevelsByPlanId(props.currentPlanId, props.currentResponseLevel)
    } else {
      availableResponseLevels.value = []
    }
    return
  }

  await loadAvailableResponseLevelsByPlanId(planId)
}

watch(
  () => props.visible,
  async (val) => {
    if (val) {
      resetForm()
      form.responseNo = props.responseNo

      // 加载预案选项（与 TaskOperationsCard.vue 逻辑一致）
      await loadPlanOptions()

      const planId = props.currentPlanId
      if (!planId) {
        ElMessage.error('缺少预案ID，无法获取响应级别选项')
        availableResponseLevels.value = []
        return
      }

      await loadAvailableResponseLevelsByPlanId(planId, props.currentResponseLevel)
    }
  }
)

const resetForm = () => {
  form.responseNo = ''
  form.newResponseLevel = ''
  form.newPlanId = null
  form.reason = ''
  availableResponseLevels.value = []
  formRef.value?.clearValidate()
}

const handleCancel = () => {
  dialogVisible.value = false
}

const handleSubmit = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return
  if (!form.responseNo) {
    ElMessage.error('缺少响应编号，无法升级响应')
    return
  }

  loading.value = true
  try {
    const payload: {
      newResponseLevel: string
      newPlanId?: number
      reason: string
    } = {
      newResponseLevel: form.newResponseLevel,
      reason: form.reason || ''
    }

    // newPlanId 为可选字段，只有当有值时才传递
    if (form.newPlanId) {
      payload.newPlanId = form.newPlanId
    }

    await ResponseApi.upgradeResponse(form.responseNo, payload)
    ElMessage.success('响应等级变化成功')
    dialogVisible.value = false
    resetForm()
    emit('success')
    props.onSuccess?.()
  } catch (error: any) {
    ElMessage.error(error?.msg || '响应升级失败，请稍后重试')
    console.error(error)
  } finally {
    loading.value = false
  }
}
</script>

