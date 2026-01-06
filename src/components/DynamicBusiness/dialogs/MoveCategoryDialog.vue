<template>
  <el-dialog
    v-model="visible"
    title="移动到..."
    width="400px"
    destroy-on-close
  >
    <el-form label-width="80px">
      <el-form-item label="目标位置">
        <el-tree-select
          v-model="localTargetId"
          :data="categoryTree"
          :props="{ label: 'name', value: 'id', children: 'children' }"
          placeholder="选择目标位置（空为顶级）"
          clearable
          check-strictly
          style="width: 100%"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="handleCancel">取消</el-button>
      <el-button type="primary" :loading="loading" @click="handleConfirm">
        确定
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { CategoryNode } from '../types'

const props = defineProps<{
  visible: boolean
  targetId: number | null
  categoryTree: CategoryNode[]
  loading: boolean
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:target-id': [value: number | null]
  'confirm': []
}>()

const visible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

const localTargetId = computed({
  get: () => props.targetId,
  set: (val) => emit('update:target-id', val)
})

const handleCancel = () => {
  visible.value = false
}

const handleConfirm = () => {
  emit('confirm')
}
</script>
