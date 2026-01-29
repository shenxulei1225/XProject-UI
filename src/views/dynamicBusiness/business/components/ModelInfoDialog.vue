<template>
  <el-dialog
    v-model="dialogVisible"
    :title="isEdit ? '编辑模型信息' : '新增模型信息'"
    width="500px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-form-item label="模型名称" prop="name">
        <el-input
          v-model="formData.name"
          placeholder="请输入模型名称"
          clearable
        />
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入描述"
          clearable
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleNext">
          下一步
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { TemplateModelApi, type ModelCreateReqVO, type ModelUpdateReqVO } from '@/api/template'

defineOptions({ name: 'ModelInfoDialog' })

interface Props {
  modelValue: boolean
  modelId?: number
  businessTypeCode?: string | number
  initialName?: string
  initialDescription?: string
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  modelId: undefined,
  businessTypeCode: '',
  initialName: '',
  initialDescription: ''
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'success': [modelId: number, modelName: string]
}>()

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const isEdit = computed(() => !!props.modelId)

const formRef = ref()
const submitting = ref(false)

const formData = ref({
  name: '',
  description: ''
})

const formRules = reactive({
  name: [{ required: true, message: '模型名称不能为空', trigger: 'blur' }]
})

// 监听弹窗打开，初始化表单数据
watch(() => props.modelValue, (newVal) => {
  if (newVal) {
    formData.value = {
      name: props.initialName || '',
      description: props.initialDescription || ''
    }
    // 重置表单验证状态
    nextTick(() => {
      formRef.value?.clearValidate()
    })
  }
})

// 处理下一步
const handleNext = async () => {
  const valid = await formRef.value?.validate()
  if (!valid) return

  submitting.value = true
  try {
    let modelId: number

    if (isEdit.value && props.modelId) {
      // 编辑模式：更新模型
      const updateData: ModelUpdateReqVO = {
        id: props.modelId,
        name: formData.value.name,
        description: formData.value.description || '',
        businessTypeCode: props.businessTypeCode ? String(props.businessTypeCode) : '',
        status: 1
      }
      await TemplateModelApi.updateModel(updateData)
      modelId = props.modelId
      ElMessage.success('更新成功')
    } else {
      // 新增模式：创建模型
      const createData: ModelCreateReqVO = {
        name: formData.value.name,
        description: formData.value.description || '',
        businessTypeCode: props.businessTypeCode ? String(props.businessTypeCode) : '',
        status: 1,
        isTemplate: false
      }
      const createResult = await TemplateModelApi.createModel(createData)
      modelId = createResult?.data || createResult
      if (!modelId) {
        throw new Error('创建模型成功，但未获取到模型ID')
      }
      ElMessage.success('创建成功')
    }

    // 关闭弹窗并触发成功事件
    dialogVisible.value = false
    emit('success', modelId, formData.value.name)
  } catch (error: any) {
    console.error('操作失败:', error)
    ElMessage.error(error?.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

// 处理关闭
const handleClose = () => {
  dialogVisible.value = false
}
</script>

<style scoped lang="scss">
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
