<template>
  <el-dialog
    v-model="dialogVisible"
    title="添加管理对象"
    width="600px"
    destroy-on-close
  >
    <el-form :model="form" label-width="100px">
      <el-form-item label="名称" required>
        <el-input v-model="form.name" placeholder="请输入名称" />
      </el-form-item>
      <el-form-item
        v-for="field in modelFields"
        :key="field.field.id"
        :label="field.field.name"
      >
        <el-input
          v-model="form.customFields[field.field.id]"
          :placeholder="`请输入${field.field.name}`"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="handleCancel">取消</el-button>
      <el-button type="primary" :loading="loading" @click="handleConfirm">
        创建
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { EntityForm, ModelField } from '../types'

const props = defineProps<{
  visible: boolean
  form: EntityForm
  modelFields: ModelField[]
  loading: boolean
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:form': [value: Partial<EntityForm>]
  'save': []
}>()

const dialogVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

const handleCancel = () => {
  dialogVisible.value = false
}

const handleConfirm = () => {
  emit('save')
}
</script>
