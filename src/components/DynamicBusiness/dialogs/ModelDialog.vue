<template>
  <el-dialog
    v-model="visible"
    title="创建自定义模型"
    width="600px"
    destroy-on-close
  >
    <el-form :model="form" label-width="100px">
      <el-form-item label="模型名称" required>
        <el-input v-model="form.name" placeholder="例如：灭火器" />
      </el-form-item>
      <el-form-item label="描述">
        <el-input v-model="form.description" type="textarea" />
      </el-form-item>
    </el-form>

    <el-divider>选择字段</el-divider>

    <div class="field-selector">
      <el-checkbox-group v-model="selectedIds">
        <el-checkbox
          v-for="field in availableFields"
          :key="field.id"
          :value="field.id"
          class="field-checkbox"
        >
          {{ field.name }} ({{ field.code }}) - {{ field.type }}
        </el-checkbox>
      </el-checkbox-group>

      <el-empty v-if="availableFields.length === 0" description="暂无可用字段，请先创建字段" />

      <el-button type="primary" text @click="emit('addField')" class="mt-2">
        <el-icon><Plus /></el-icon> 创建新字段
      </el-button>
    </div>

    <template #footer>
      <el-button @click="handleCancel">取消</el-button>
      <el-button type="primary" :loading="loading" @click="handleConfirm">
        创建模型
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import type { ModelForm, FieldInfo } from '../types'

const props = defineProps<{
  modelValue: boolean
  form: ModelForm
  availableFields: FieldInfo[]
  selectedFieldIds: number[]
  loading: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'update:selectedFieldIds': [value: number[]]
  'confirm': []
  'cancel': []
  'addField': []
}>()

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const selectedIds = computed({
  get: () => props.selectedFieldIds,
  set: (val) => emit('update:selectedFieldIds', val)
})

const handleCancel = () => {
  emit('cancel')
  visible.value = false
}

const handleConfirm = () => {
  emit('confirm')
}
</script>

<style scoped>
.field-selector {
  max-height: 300px;
  overflow-y: auto;
  padding: 12px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.field-checkbox {
  display: block;
  margin-bottom: 8px;
}

.mt-2 {
  margin-top: 8px;
}
</style>
