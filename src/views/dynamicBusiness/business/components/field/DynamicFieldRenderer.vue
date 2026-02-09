<template>
  <div class="field-input-wrapper" :class="{ 'has-unit': showUnit && fieldUnit }">
    <!-- 字符串和文本类型 -->
    <template v-if="fieldType === 'STRING' || fieldType === 'TEXT'">
      <el-input
        :model-value="modelValue"
        :type="fieldType === 'TEXT' ? 'textarea' : 'text'"
        :rows="fieldType === 'TEXT' ? 3 : 1"
        :placeholder="placeholder || `请输入${fieldName}`"
        :disabled="disabled"
        :size="size"
        :style="fieldUnit ? 'flex: 1' : 'width: 100%'"
        @update:model-value="handleUpdateValue"
      />
      <span v-if="fieldUnit" class="unit-text" :style="fieldType === 'TEXT' ? 'margin-top: 8px;' : ''">
        {{ fieldUnit }}
      </span>
    </template>

    <!-- 整数和数字类型 -->
    <template v-else-if="fieldType === 'INTEGER' || fieldType === 'NUMBER'">
      <el-input-number
        :model-value="modelValue"
        :precision="0"
        :placeholder="placeholder || `请输入${fieldName}`"
        :disabled="disabled"
        :size="size"
        :style="fieldUnit ? 'flex: 1' : 'width: 100%'"
        @update:model-value="handleUpdateValue"
      />
      <span v-if="fieldUnit" class="unit-text">{{ fieldUnit }}</span>
    </template>

    <!-- 浮点数类型 -->
    <template v-else-if="fieldType === 'FLOAT'">
      <el-input-number
        :model-value="modelValue"
        :precision="2"
        :placeholder="placeholder || `请输入${fieldName}`"
        :disabled="disabled"
        :size="size"
        :style="fieldUnit ? 'flex: 1' : 'width: 100%'"
        @update:model-value="handleUpdateValue"
      />
      <span v-if="fieldUnit" class="unit-text">{{ fieldUnit }}</span>
    </template>

    <!-- 布尔类型 -->
    <template v-else-if="fieldType === 'BOOLEAN'">
      <template v-if="booleanWidget === 'radio'">
        <el-radio-group
          :model-value="booleanModelValue"
          :disabled="disabled"
          @update:model-value="handleUpdateValue"
        >
          <el-radio :label="true">
            {{ booleanTrueText || '开' }}
          </el-radio>
          <el-radio :label="false">
            {{ booleanFalseText || '关' }}
          </el-radio>
        </el-radio-group>
      </template>
      <template v-else>
        <el-switch
          :model-value="booleanModelValue"
          :disabled="disabled"
          :active-text="booleanTrueText || '开'"
          :inactive-text="booleanFalseText || '关'"
          :inline-prompt="!!(booleanTrueText || booleanFalseText)"
          @update:model-value="handleUpdateValue"
        />
      </template>
      <span v-if="fieldUnit" class="unit-text">{{ fieldUnit }}</span>
    </template>

    <!-- 日期类型 -->
    <template v-else-if="fieldType === 'DATE'">
      <el-date-picker
        :model-value="modelValue"
        type="date"
        value-format="YYYY-MM-DD"
        :placeholder="placeholder || `请选择${fieldName}`"
        :disabled="disabled"
        :size="size"
        :style="fieldUnit ? 'flex: 1' : 'width: 100%'"
        @update:model-value="handleUpdateValue"
      />
      <span v-if="fieldUnit" class="unit-text">{{ fieldUnit }}</span>
    </template>

    <!-- 日期时间类型 -->
    <template v-else-if="fieldType === 'DATETIME'">
      <el-date-picker
        :model-value="modelValue"
        type="datetime"
        value-format="YYYY-MM-DD HH:mm:ss"
        :placeholder="placeholder || `请选择${fieldName}`"
        :disabled="disabled"
        :size="size"
        :style="fieldUnit ? 'flex: 1' : 'width: 100%'"
        @update:model-value="handleUpdateValue"
      />
      <span v-if="fieldUnit" class="unit-text">{{ fieldUnit }}</span>
    </template>

    <!-- 枚举类型 -->
    <template v-else-if="fieldType === 'ENUM'">
      <el-select
        :model-value="modelValue"
        :placeholder="placeholder || `请选择${fieldName}`"
        :disabled="disabled"
        :size="size"
        :style="fieldUnit ? 'flex: 1' : 'width: 100%'"
        @update:model-value="handleUpdateValue"
      >
        <el-option
          v-for="option in enumOptions"
          :key="option.value"
          :label="option.label"
          :value="option.value"
        />
      </el-select>
      <span v-if="fieldUnit" class="unit-text">{{ fieldUnit }}</span>
    </template>

    <!-- 单选关联字段类型（ENTITY_REF）
         改为与 REF_Multi 一样，打开实体选择弹窗，由上层控制具体业务类型 -->
    <template v-else-if="fieldType === 'ENTITY_REF'">
      <el-input
        :model-value="entityRefDisplayText"
        :placeholder="placeholder || '请选择实体'"
        readonly
        clearable
        :disabled="disabled"
        :size="size"
        style="width: 100%"
        @clear="handleClearRefMulti"
      >
        <template #suffix>
          <el-button
            type="primary"
            link
            size="small"
            :disabled="disabled"
            @click="handleOpenRefMultiDialog"
          >
            选择
          </el-button>
        </template>
      </el-input>
    </template>

    <!-- 多选关联字段类型（ENTITY_REF_MULTI） -->
    <template v-else-if="fieldType === 'ENTITY_REF_MULTI'">
      <el-select
        :model-value="modelValue"
        :placeholder="placeholder || `请选择${fieldName}`"
        :disabled="disabled"
        :size="size"
        multiple
        filterable
        clearable
        :loading="entityRefOptionsLoading"
        style="width: 100%"
        @focus="handleLoadEntityRefOptions"
        @update:model-value="handleUpdateValue"
      >
        <template v-if="groupedEntityRefOptions && groupedEntityRefOptions.length > 0">
          <template v-for="group in groupedEntityRefOptions" :key="group.label">
            <el-option-group :label="group.label">
              <el-option
                v-for="option in group.options"
                :key="option.id"
                :label="option.displayName || option.name"
                :value="option.id"
              />
            </el-option-group>
          </template>
        </template>
        <template v-else-if="entityRefOptions && entityRefOptions.length > 0">
          <el-option
            v-for="option in entityRefOptions"
            :key="option.id"
            :label="option.displayName || option.name"
            :value="option.id"
          />
        </template>
      </el-select>
    </template>

    <!-- 链接类型 -->
    <template v-else-if="fieldType === 'LINK'">
      <el-input
        :model-value="modelValue"
        :placeholder="placeholder || `请输入${fieldName}地址`"
        :disabled="disabled"
        :size="size"
        style="width: 100%"
        @update:model-value="handleUpdateValue"
      >
        <template #append>
          <el-button
            :disabled="disabled"
            @click="handleOpenLink"
          >
            打开
          </el-button>
        </template>
      </el-input>
    </template>

    <!-- 图片类型（单张） -->
    <template v-else-if="fieldType === 'IMAGE'">
      <UploadImg
        :model-value="modelValue || ''"
        :disabled="disabled"
        @update:model-value="handleUpdateValue"
      />
    </template>

    <!-- 文件上传类型 -->
    <template v-else-if="fieldType === 'UPLOAD'">
      <UploadFile
        :model-value="modelValue || []"
        :disabled="disabled"
        :limit="5"
        @update:model-value="handleUpdateValue"
      />
    </template>

    <!-- 文件类型（旧版，保持兼容） -->
    <template v-else-if="fieldType === 'FILE'">
      <UploadFile
        :model-value="modelValue || []"
        :disabled="disabled"
        :limit="5"
        @update:model-value="handleUpdateValue"
      />
    </template>

    <!-- 坐标位置类型 -->
    <template v-else-if="fieldType === 'COORDINATE'">
      <CoordinateInput
        :model-value="modelValue"
        :disabled="disabled"
        :size="size"
        :placeholder="placeholder || `请选择${fieldName}坐标`"
        :enable-select="props.enableCoordinateSelect"
        @update:model-value="handleUpdateValue"
      />
      <span v-if="fieldUnit" class="unit-text">{{ fieldUnit }}</span>
    </template>

    <!-- REF_Multi 类型 -->
    <template v-else-if="fieldType === 'REF_Multi'">
      <el-input
        :model-value="refMultiDisplayText || getRefMultiDisplayText"
        :placeholder="placeholder || '请选择实体'"
        readonly
        clearable
        :disabled="disabled"
        :size="size"
        style="width: 100%"
        @clear="handleClearRefMulti"
      >
        <template #suffix>
          <el-button
            type="primary"
            link
            size="small"
            :disabled="disabled"
            @click="handleOpenRefMultiDialog"
          >
            选择
          </el-button>
        </template>
      </el-input>
    </template>

    <!-- 其他类型（默认使用输入框） -->
    <template v-else>
      <el-input
        :model-value="modelValue"
        :placeholder="placeholder || `请输入${fieldName}`"
        :disabled="disabled"
        :size="size"
        :style="fieldUnit ? 'flex: 1' : 'width: 100%'"
        @update:model-value="handleUpdateValue"
      />
      <span v-if="fieldUnit" class="unit-text">{{ fieldUnit }}</span>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { getFieldUnit, getFieldType, getEnumOptions, getBooleanUiConfig } from './fieldUtils'
import type { DynamicFieldRendererProps, DynamicFieldRendererEmits } from './types'
import { UploadImg } from '@/components/UploadFile'
import { UploadFile } from '@/components/UploadFile'
import CoordinateInput from './CoordinateInput.vue'

defineOptions({ name: 'DynamicFieldRenderer' })

const props = withDefaults(defineProps<DynamicFieldRendererProps>(), {
  disabled: false,
  size: 'default',
  showUnit: true,
  mode: 'form',
  enableCoordinateSelect: false,
  entityRefOptions: () => [],
  entityRefOptionsLoading: false,
  groupedEntityRefOptions: () => [],
  refMultiSelectedIds: () => [],
  refMultiDisplayText: ''
})

const emit = defineEmits<DynamicFieldRendererEmits>()

// 字段类型
const fieldType = computed(() => getFieldType(props.field))

// 字段名称
const fieldName = computed(() => {
  const fieldObj = props.field?.field || props.field
  return fieldObj?.name || '字段'
})

// 字段单位
const fieldUnit = computed(() => {
  if (!props.showUnit) return ''
  return getFieldUnit(props.field)
})

// 枚举选项
const enumOptions = computed(() => getEnumOptions(props.field))

// BOOLEAN：UI 配置
const booleanUiConfig = computed(() => getBooleanUiConfig(props.field))
const booleanWidget = computed(() => (booleanUiConfig.value?.widget || 'switch') as string)
const booleanTrueText = computed(() => (booleanUiConfig.value?.trueText || '').trim())
const booleanFalseText = computed(() => (booleanUiConfig.value?.falseText || '').trim())

// BOOLEAN：确保给组件的值是 boolean
const booleanModelValue = computed<boolean>(() => {
  const v: any = props.modelValue
  if (v === true || v === false) return v
  if (v === null || v === undefined || v === '') return false
  if (typeof v === 'string') {
    const s = v.trim().toLowerCase()
    return s === 'true' || s === '1' || s === 'yes' || s === 'y'
  }
  if (typeof v === 'number') return v === 1
  return !!v
})

// ENTITY_REF 显示文本：仅展示“已选择 X 项”，不关心具体名称
const entityRefDisplayText = computed(() => {
  const v = props.modelValue
  if (v == null || v === '' || (Array.isArray(v) && v.length === 0)) {
    return ''
  }
  if (Array.isArray(v)) {
    return `已选择 ${v.length} 项`
  }
  return '已选择 1 项'
})

// REF_Multi 显示文本
const getRefMultiDisplayText = computed(() => {
  if (props.refMultiDisplayText) {
    return props.refMultiDisplayText
  }
  const selectedIds = props.refMultiSelectedIds || []
  if (selectedIds.length === 0) {
    return ''
  }
  return `已选择 ${selectedIds.length} 项`
})

// 更新值
const handleUpdateValue = (value: any) => {
  emit('update:modelValue', value)
}

// 加载关联字段选项
const handleLoadEntityRefOptions = () => {
  emit('load-entity-ref-options', props.field)
}

// 打开 REF_Multi 弹窗
const handleOpenRefMultiDialog = () => {
  emit('open-ref-multi-dialog', props.field)
}

// 清除 REF_Multi 值
const handleClearRefMulti = () => {
  const fieldObj = props.field?.field || props.field
  const fieldId = fieldObj?.id
  if (fieldId) {
    emit('clear-ref-multi', fieldId)
  }
}

// 打开链接
const handleOpenLink = () => {
  if (props.modelValue) {
    const url = String(props.modelValue)
    // 如果链接没有协议，添加 https://
    const finalUrl = url.startsWith('http://') || url.startsWith('https://') 
      ? url 
      : `https://${url}`
    window.open(finalUrl, '_blank')
  }
}
</script>

<style scoped lang="scss">
.field-input-wrapper {
  width: 100%;
  
  &.has-unit {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  .unit-text {
    font-size: 14px;
    color: #606266;
    white-space: nowrap;
    flex-shrink: 0;
  }
}
</style>
