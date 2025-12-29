<template>
  <el-drawer
    v-model="visible"
    title="新增模型"
    direction="rtl"
    size="480px"
    class="custom-drawer"
  >
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      style="padding: 12px 20px 0"
    >
      <el-form-item label="模型名称" prop="name" required>
        <el-input v-model="formData.name" placeholder="请输入模型名称" />
      </el-form-item>
<!-- 
      <el-form-item label="业务类型" prop="businessTypeCode" required>
        <el-select
          v-model="formData.businessTypeCode"
          placeholder="请选择业务类型"
          class="w-100"
          disabled
        >
          <el-option
            v-for="item in businessTypeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item> -->

      <el-form-item label="描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          maxlength="200"
          show-word-limit
          placeholder="请输入描述"
        />
      </el-form-item>

      <!-- <el-form-item label="状态" prop="status">
        <el-switch
          v-model="formData.status"
          :active-value="1"
          :inactive-value="0"
          active-text="启用"
          inactive-text="停用"
        />
      </el-form-item> -->
    </el-form>

    <template #footer>
      <div style="padding: 10px 20px">
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="visible = false">取 消</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed } from 'vue'
import type { FormRules } from 'element-plus'
import { useMessage } from '@/hooks/web/useMessage'
import { useI18n } from '@/hooks/web/useI18n'
import * as BusinessModelApi from '@/api/businessModels'

defineOptions({ name: 'BusinessModelDrawer' })

interface BusinessTypeOption {
  value: string | number
  label: string
}

const props = defineProps<{
  businessTypeOptions?: BusinessTypeOption[]
  defaultBusinessTypeCode?: string | number
}>()

const message = useMessage()
const { t } = useI18n()

interface BusinessModelFormModel {
  name: string
  businessTypeCode: string | number
  description: string
  status: number
}

const visible = ref(false)
const formLoading = ref(false)
const formRef = ref()

const formData = ref<BusinessModelFormModel>({
  name: '',
  businessTypeCode: props.defaultBusinessTypeCode || '',
  description: '',
  status: 1
})

const formRules = reactive<FormRules>({
  name: [{ required: true, message: '模型名称不能为空', trigger: 'blur' }],
  businessTypeCode: [{ required: true, message: '业务类型不能为空', trigger: 'change' }]
})

const businessTypeOptions = computed(() => props.businessTypeOptions || [])

const resetForm = () => {
  formData.value = {
    name: '',
    businessTypeCode: props.defaultBusinessTypeCode || '',
    description: '',
    status: 1
  }
  formRef.value?.resetFields?.()
}

const open = (businessTypeCode?: string | number) => {
  visible.value = true
  resetForm()
  if (businessTypeCode !== undefined && businessTypeCode !== null) {
    formData.value.businessTypeCode = businessTypeCode
  } else if (props.defaultBusinessTypeCode) {
    formData.value.businessTypeCode = props.defaultBusinessTypeCode
  }
}

defineExpose({ open })

watch(
  () => props.defaultBusinessTypeCode,
  (val) => {
    if (val !== undefined && val !== null) {
      formData.value.businessTypeCode = val
    }
  }
)

const emit = defineEmits<{
  (e: 'success'): void
}>()

const submitForm = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return

  formLoading.value = true
  try {
    await BusinessModelApi.createBusinessModel(formData.value)
    message.success(t('common.createSuccess'))
    visible.value = false
    emit('success')
  } catch (error) {
    console.error('创建业务模型失败', error)
  } finally {
    formLoading.value = false
  }
}
</script>

<style scoped>
.w-100 {
  width: 100%;
}

.custom-drawer :deep(.el-drawer__header) {
  margin-bottom: 8px;
}
</style>

