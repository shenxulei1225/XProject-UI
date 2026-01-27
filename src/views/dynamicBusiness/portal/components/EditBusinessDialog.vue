<template>
  <Dialog v-model="visible" title="编辑业务" width="35%" @close="handleClose">
    <el-form
      ref="formRef"
      :model="formData"
      label-width="120px"
    >
      <el-form-item label="业务名称">
        <span>{{ business?.name }}</span>
      </el-form-item>

      <el-form-item label="业务图标" prop="icon">
        <IconSelect v-model="formData.icon" clearable />
      </el-form-item>

      <el-form-item label="业务描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入业务描述"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="visible = false">取 消</el-button>
      <el-button type="primary" @click="handleSubmit" :loading="loading">
        确 定
      </el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed } from 'vue'
import { ElForm } from 'element-plus'
import { Dialog } from '@/components/Dialog'
import { IconSelect } from '@/components/Icon'
import type { BusinessPortalUpdateReqVO, BusinessPortalRespVO } from '@/api/system/businessPortal'

const props = defineProps<{
  visible: boolean
  business?: BusinessPortalRespVO | null
}>()

const emit = defineEmits<{
  (e: 'update:visible', visible: boolean): void
  (e: 'success', data: BusinessPortalUpdateReqVO): void
  (e: 'cancel'): void
}>()

const visible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

const formRef = ref<InstanceType<typeof ElForm>>()
const loading = ref(false)

interface EditFormData {
  icon?: string
  description?: string
}

const formData = reactive<EditFormData>({
  icon: '',
  description: ''
})

const handleSubmit = async () => {
  if (!props.business) return

  loading.value = true
  const payload: BusinessPortalUpdateReqVO = {
    name: props.business.name,
    icon: formData.icon,
    description: formData.description
  }
  emit('success', payload)
  // 实际的更新逻辑在父组件中处理，loading 状态由父组件控制 / 弹窗关闭时重置
}

const handleClose = () => {
  formRef.value?.resetFields()
  formData.icon = ''
  formData.description = ''
  emit('cancel')
}

watch(() => props.visible, (val) => {
  if (val && props.business) {
    // 填充表单数据（名称只读展示，这里只同步图标和描述）
    formData.icon = props.business.icon || ''
    formData.description = props.business.description || ''
  } else {
    formData.icon = ''
    formData.description = ''
    loading.value = false // 关闭弹窗时重置 loading
  }
})
</script>

<style scoped lang="scss">
.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}
</style>
