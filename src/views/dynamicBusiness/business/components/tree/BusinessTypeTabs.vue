<template>
  <el-tabs
    v-model="activeCode"
    type="card"
    size="small"
    class="business-type-tabs"
    @tab-change="handleChange"
  >
    <el-tab-pane label="当前业务" :name="String(currentBusinessType || '')" />
    <el-tab-pane
      v-for="rel in relatedRelations"
      :key="rel.id"
      :label="rel.targetBusinessTypeName || rel.targetBusinessTypeCode"
      :name="rel.targetBusinessTypeCode"
    />
  </el-tabs>
</template>

<script setup lang="ts">
/**
 * 业务类型切换 Tab 组件
 * 
 * 用于在左侧树上方切换当前业务和关联业务
 */
import { ref, watch } from 'vue'
import type { BusinessTypeRelationRespVO } from '@/api/system/businessType'

const props = defineProps<{
  /** 当前业务类型代码 */
  currentBusinessType: string
  /** 关联业务关系列表 */
  relatedRelations: BusinessTypeRelationRespVO[]
  /** 当前激活的业务类型代码 */
  modelValue?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', code: string): void
  (e: 'change', code: string): void
}>()

const activeCode = ref(props.modelValue || String(props.currentBusinessType || ''))

watch(() => props.modelValue, (val) => {
  if (val !== undefined) {
    activeCode.value = val
  }
})

watch(() => props.currentBusinessType, (val) => {
  if (!props.modelValue && val) {
    activeCode.value = String(val)
  }
})

const handleChange = (code: string) => {
  emit('update:modelValue', code)
  emit('change', code)
}
</script>

<style scoped lang="scss">
.business-type-tabs {
  margin-bottom: 12px;

  :deep(.el-tabs__header) {
    margin-bottom: 0;
  }

  :deep(.el-tabs__item) {
    padding: 0 12px;
    height: 28px;
    line-height: 28px;
  }
}
</style>
