<template>
  <el-tooltip v-if="customFields" placement="top" effect="dark">
    <template #content>
      <div class="tooltip-content">
        <div
          v-for="(value, fieldId) in parsedFields"
          :key="fieldId"
          class="tooltip-field-item"
        >
          <span class="tooltip-field-label">{{ getFieldNameFn(fieldId) }}：</span>
          <span class="tooltip-field-value">{{ formatFieldValueFn(value, getFieldInfoFn(fieldId)) }}</span>
          <span v-if="getFieldUnitFn(fieldId)" class="tooltip-field-unit">{{ getFieldUnitFn(fieldId) }}</span>
        </div>
      </div>
    </template>
    <div class="custom-fields-display">
      <div
        v-for="(value, fieldId) in parsedFields"
        :key="fieldId"
        class="custom-field-row"
      >
        <span class="field-text">
          <span class="field-label">{{ getFieldNameFn(fieldId) }}：</span>
          <span class="field-value">{{ formatFieldValueFn(value, getFieldInfoFn(fieldId)) }}</span>
          <span v-if="getFieldUnitFn(fieldId)" class="field-unit">{{ getFieldUnitFn(fieldId) }}</span>
        </span>
      </div>
    </div>
  </el-tooltip>
  <span v-else>-</span>
</template>

<script setup lang="ts">
/**
 * 自定义字段显示组件
 */
import { computed } from 'vue'

const props = defineProps<{
  customFields: any
  fieldMap?: Record<string, any>
  getFieldName?: (entity: any, fieldId: string | number) => string
  getFieldUnit?: (entity: any, fieldId: string | number) => string
  getFieldInfo?: (entity: any, fieldId: string | number) => any
  formatFieldValue?: (value: any, fieldInfo?: any) => string
}>()

// 解析自定义字段
const parsedFields = computed(() => {
  if (!props.customFields) return {}
  try {
    return typeof props.customFields === 'string' 
      ? JSON.parse(props.customFields) 
      : props.customFields
  } catch {
    return {}
  }
})

// 创建一个虚拟实体对象用于调用字段函数
const virtualEntity = computed(() => ({
  fieldMap: props.fieldMap
}))

// 包装函数
const getFieldNameFn = (fieldId: string | number) => {
  if (props.getFieldName) {
    return props.getFieldName(virtualEntity.value, fieldId)
  }
  return `字段${fieldId}`
}

const getFieldUnitFn = (fieldId: string | number) => {
  if (props.getFieldUnit) {
    return props.getFieldUnit(virtualEntity.value, fieldId)
  }
  return ''
}

const getFieldInfoFn = (fieldId: string | number) => {
  if (props.getFieldInfo) {
    return props.getFieldInfo(virtualEntity.value, fieldId)
  }
  return undefined
}

const formatFieldValueFn = (value: any, fieldInfo?: any) => {
  if (props.formatFieldValue) {
    return props.formatFieldValue(value, fieldInfo)
  }
  return value === null || value === undefined ? '-' : String(value)
}
</script>
