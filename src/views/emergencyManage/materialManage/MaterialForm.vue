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
          <el-form-item label="资源名称" prop="name">
            <el-input v-model="formData.name" placeholder="请输入资源名称" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="资源类型" prop="type">
            <el-select v-model="formData.type" placeholder="请选择资源类型">
              <el-option
                v-for="item in resourceTypeOptions"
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
          <el-form-item label="描述" prop="description">
            <el-input
              v-model="formData.description"
              type="textarea"
              :rows="2"
              placeholder="请输入资源描述"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="容量/数量" prop="capacity">
            <el-input-number
              v-model="formData.capacity"
              :min="0"
              :step="1"
              style="width: 100%"
              placeholder="请输入数量"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="单位" prop="unit">
            <el-input v-model="formData.unit" placeholder="例如：件、台、套、人" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="所属组织ID" prop="organizationId">
            <el-input-number
              v-model="formData.organizationId"
              :min="0"
              :step="1"
              style="width: 100%"
              placeholder="请输入组织ID（后续可替换为树选择）"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-divider>位置信息</el-divider>
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="经度">
            <el-input-number
              v-model="formData.location.longitude"
              :step="0.000001"
              style="width: 100%"
              placeholder="经度"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="纬度">
            <el-input-number
              v-model="formData.location.latitude"
              :step="0.000001"
              style="width: 100%"
              placeholder="纬度"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="16">
        <el-col :span="24">
          <el-form-item label="地址">
            <el-input
              v-model="formData.location.address"
              placeholder="请输入详细地址（例如仓库位置）"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-divider>联系信息</el-divider>
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="联系人">
            <el-input v-model="formData.contactInfo.name" placeholder="联系人姓名" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="联系电话">
            <el-input v-model="formData.contactInfo.phone" placeholder="联系电话" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="16">
        <el-col :span="24">
          <el-form-item label="邮箱">
            <el-input v-model="formData.contactInfo.email" placeholder="联系邮箱（可选）" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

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
import * as ResourceApi from '@/api/emergency/resources'

interface LocationForm {
  longitude?: number | null
  latitude?: number | null
  address?: string | null
}

interface ContactInfoForm {
  name?: string | null
  phone?: string | null
  email?: string | null
}

interface ResourceFormData {
  id?: number
  name: string
  type: string
  description?: string
  capacity?: number | null
  unit?: string
  organizationId?: number | null
  location: LocationForm
  contactInfo: ContactInfoForm
}

const emit = defineEmits<{
  (e: 'success'): void
}>()

const visible = ref(false)
const loading = ref(false)
const submitLoading = ref(false)
const formType = ref<'create' | 'update'>('create')
const dialogTitle = computed(() =>
  formType.value === 'create' ? '新增物资资源' : '编辑物资资源'
)

const formRef = ref<FormInstance>()

const resourceTypeOptions = [
  { label: '物资', value: 'material' },
  { label: '设备', value: 'equipment' },
  { label: '车辆', value: 'vehicle' },
  { label: '人员', value: 'personnel' }
]

const formData = reactive<ResourceFormData>({
  id: undefined,
  name: '',
  type: 'material',
  description: '',
  capacity: null,
  unit: '',
  organizationId: null,
  location: {
    longitude: null,
    latitude: null,
    address: ''
  },
  contactInfo: {
    name: '',
    phone: '',
    email: ''
  }
})

const formRules: FormRules<ResourceFormData> = {
  name: [{ required: true, message: '资源名称不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '资源类型不能为空', trigger: 'change' }],
  capacity: [{ required: true, message: '容量/数量不能为空', trigger: 'blur' }]
}

const resetForm = () => {
  formData.id = undefined
  formData.name = ''
  formData.type = 'material'
  formData.description = ''
  formData.capacity = null
  formData.unit = ''
  formData.organizationId = null
  formData.location = {
    longitude: null,
    latitude: null,
    address: ''
  }
  formData.contactInfo = {
    name: '',
    phone: '',
    email: ''
  }
}

const safeParseJSON = (value?: string | null) => {
  if (!value) return {}
  try {
    const obj = JSON.parse(value)
    return typeof obj === 'object' && obj !== null ? obj : {}
  } catch {
    return {}
  }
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
    const data: any = await ResourceApi.getResource(id)
    resetForm()
    formData.id = data.id
    formData.name = data.name
    formData.type = data.type || 'material'
    formData.description = data.description || ''
    formData.capacity = data.capacity ?? null
    formData.unit = data.unit || ''
    formData.organizationId = data.organizationId ?? null

    const location = safeParseJSON(data.location)
    formData.location.longitude = location.longitude ?? null
    formData.location.latitude = location.latitude ?? null
    formData.location.address = location.address ?? ''

    const contactInfo = safeParseJSON(data.contactInfo)
    formData.contactInfo.name = contactInfo.name ?? ''
    formData.contactInfo.phone = contactInfo.phone ?? ''
    formData.contactInfo.email = contactInfo.email ?? ''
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
      const payload: any = {
        id: formData.id,
        name: formData.name,
        type: formData.type,
        description: formData.description,
        capacity: formData.capacity,
        unit: formData.unit,
        organizationId: formData.organizationId,
        location: JSON.stringify(formData.location),
        contactInfo: JSON.stringify(formData.contactInfo)
      }

      if (formType.value === 'create') {
        await ResourceApi.createResource(payload)
        ElMessage.success('新增成功')
      } else {
        await ResourceApi.updateResource(payload)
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

