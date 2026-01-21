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

// 计算当前应该激活的 tab name
const getActiveCode = (): string => {
  console.log('[BusinessTypeTabs] props.modelValu:',props.modelValue)
  if (props.modelValue !== undefined && props.modelValue !== null && props.modelValue !== '') {
    return String(props.modelValue)
  }
  if (props.currentBusinessType) {
    return String(props.currentBusinessType)
  }
  return ''
}

const activeCode = ref(getActiveCode())

watch(() => props.modelValue, (val) => {
  // 始终同步 modelValue
  // 如果 modelValue 有值，直接使用它；否则使用 currentBusinessType
  const newCode = val !== undefined && val !== null && val !== '' 
    ? String(val) 
    : (props.currentBusinessType ? String(props.currentBusinessType) : '')
  
  if (newCode !== activeCode.value) {
    console.log('[BusinessTypeTabs] modelValue 变化，更新 activeCode:', {
      old: activeCode.value,
      new: newCode,
      modelValue: val,
      currentBusinessType: props.currentBusinessType,
      tabNames: [
        String(props.currentBusinessType || ''),
        ...props.relatedRelations.map(r => r.targetBusinessTypeCode)
      ]
    })
    activeCode.value = newCode
  }
}, { immediate: true })

watch(() => props.currentBusinessType, (val) => {
  // 只有当 modelValue 未定义、null 或空字符串时，才使用 currentBusinessType
  if ((props.modelValue === undefined || props.modelValue === null || props.modelValue === '') && val) {
    const newCode = String(val)
    if (newCode !== activeCode.value) {
      console.log('[BusinessTypeTabs] currentBusinessType 变化，更新 activeCode:', {
        old: activeCode.value,
        new: newCode,
        currentBusinessType: val,
        modelValue: props.modelValue
      })
      activeCode.value = newCode
    }
  }
})

const handleChange = (code: string) => {
  console.log('[BusinessTypeTabs] tab 切换:', {
    code,
    currentActiveCode: activeCode.value,
    modelValue: props.modelValue,
    currentBusinessType: props.currentBusinessType,
    tabNames: [
      String(props.currentBusinessType || ''),
      ...props.relatedRelations.map(r => r.targetBusinessTypeCode)
    ]
  })
  // el-tabs 已经通过 v-model 自动更新了 activeCode，这里只需要同步到父组件
  // 注意：不要手动设置 activeCode.value，因为 el-tabs 已经更新了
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
