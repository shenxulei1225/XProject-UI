<template>
  <el-dialog
    v-model="visible"
    :title="dialogTitle"
    width="700px"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="loading"
    >
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="保障编号" prop="guaranteeCode">
            <el-input v-model="formData.guaranteeCode" placeholder="请输入保障编号" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="保障名称" prop="guaranteeName">
            <el-input v-model="formData.guaranteeName" placeholder="请输入保障名称" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="保障类型" prop="guaranteeType">
            <el-select v-model="formData.guaranteeType" placeholder="请选择保障类型">
              <el-option
                v-for="item in guaranteeTypeOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="状态" prop="status">
            <el-select v-model="formData.status" placeholder="请选择状态">
              <el-option
                v-for="item in statusOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="24">
          <el-form-item label="保障描述" prop="description">
            <el-input
              v-model="formData.description"
              type="textarea"
              :rows="2"
              placeholder="请输入保障描述"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="联系人" prop="contactPerson">
            <el-input v-model="formData.contactPerson" placeholder="请输入联系人" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="联系电话" prop="contactPhone">
            <el-input v-model="formData.contactPhone" placeholder="请输入联系电话" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="24">
          <el-form-item label="保障位置" prop="location">
            <el-input v-model="formData.location" placeholder="请输入位置（如医院/仓库地址）" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="24">
          <el-form-item label="保障能力" prop="capacity">
            <el-input
              v-model="formData.capacity"
              placeholder="请输入保障能力/容量，例如：可同时处理50名伤员"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="是否启用" prop="isEnabled">
            <el-switch
              v-model="formData.isEnabled"
              :active-value="true"
              :inactive-value="false"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <!-- <div class="resource-config-tip">
      <el-alert
        type="info"
        show-icon
        :closable="false"
        title="资源配置说明"
        description="保障方案与具体物资资源的关联目前通过单独的接口进行配置，后续可在独立的“资源配置”页面中批量添加或调整。"
      />
    </div> -->

    <template #footer>
      <span class="dialog-footer">
        <el-button @click="visible = false">取 消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">
          确 定
        </el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'
import * as GuaranteeApi from '@/api/emergency/guarantee'

interface GuaranteeFormData {
  id?: number
  guaranteeCode: string
  guaranteeName: string
  guaranteeType: string
  description?: string
  status?: string
  contactPerson?: string
  contactPhone?: string
  location?: string
  capacity?: string
  isEnabled?: boolean
}

const emit = defineEmits<{
  (e: 'success'): void
}>()

const visible = ref(false)
const loading = ref(false)
const submitLoading = ref(false)
const formType = ref<'create' | 'update'>('create')

const dialogTitle = computed(() =>
  formType.value === 'create' ? '新增保障方案' : '编辑保障方案'
)

const formRef = ref<FormInstance>()

const guaranteeTypeOptions = [
  { label: '物资保障', value: 'material' },
  { label: '医疗保障', value: 'medical' },
  { label: '运输保障', value: 'transportation' },
  { label: '通信保障', value: 'communication' },
  { label: '技术保障', value: 'technology' },
  { label: '人员保障', value: 'personnel' }
]

const statusOptions = [
  { label: '可用', value: 'available' },
  { label: '使用中', value: 'in_use' },
  { label: '维护中', value: 'maintenance' },
  { label: '已停用', value: 'disabled' }
]

const formData = reactive<GuaranteeFormData>({
  id: undefined,
  guaranteeCode: '',
  guaranteeName: '',
  guaranteeType: '',
  description: '',
  status: 'available',
  contactPerson: '',
  contactPhone: '',
  location: '',
  capacity: '',
  isEnabled: true
})

const formRules: FormRules<GuaranteeFormData> = {
  guaranteeCode: [{ required: true, message: '保障编号不能为空', trigger: 'blur' }],
  guaranteeName: [{ required: true, message: '保障名称不能为空', trigger: 'blur' }],
  guaranteeType: [{ required: true, message: '保障类型不能为空', trigger: 'change' }]
}

const resetForm = () => {
  formData.id = undefined
  formData.guaranteeCode = ''
  formData.guaranteeName = ''
  formData.guaranteeType = ''
  formData.description = ''
  formData.status = 'available'
  formData.contactPerson = ''
  formData.contactPhone = ''
  formData.location = ''
  formData.capacity = ''
  formData.isEnabled = true
}

const open = async (type: 'create' | 'update', id?: number) => {
  formType.value = type
  visible.value = true
  loading.value = false

  if (type === 'create') {
    resetForm()
    return
  }

  if (!id) return

  loading.value = true
  try {
    const data: any = await GuaranteeApi.getGuarantee(id)
    resetForm()
    formData.id = data.id
    formData.guaranteeCode = data.guaranteeCode || ''
    formData.guaranteeName = data.guaranteeName || ''
    formData.guaranteeType = data.guaranteeType || ''
    formData.description = data.description || ''
    formData.status = data.status || 'available'
    formData.contactPerson = data.contactPerson || ''
    formData.contactPhone = data.contactPhone || ''
    formData.location = data.location || ''
    formData.capacity = data.capacity || ''
    formData.isEnabled = data.isEnabled ?? true
  } finally {
    loading.value = false
  }
}

const handleSubmit = () => {
  if (!formRef.value) return
  formRef.value.validate(async (valid) => {
    if (!valid) return
    submitLoading.value = true
    try {
      const payload: any = { ...formData }
      if (formType.value === 'create') {
        await GuaranteeApi.createGuarantee(payload)
        ElMessage.success('新增成功')
      } else {
        await GuaranteeApi.updateGuarantee(payload)
        ElMessage.success('更新成功')
      }
      visible.value = false
      emit('success')
    } finally {
      submitLoading.value = false
    }
  })
}

defineExpose({
  open
})
</script>

<style scoped>
.resource-config-tip {
  margin-top: 12px;
}
</style>

