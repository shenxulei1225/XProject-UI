<template>
  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="600px"
    destroy-on-close
  >
    <el-form :model="localForm" label-width="100px" @submit.prevent>
      <el-form-item :label="nameLabel" required>
        <el-input
          v-model="localForm.name"
          :placeholder="namePlaceholder"
        />
      </el-form-item>
      <el-form-item v-if="mode === 'add'" :label="parentLabel">
        <el-tree-select
          v-model="localForm.parentId"
          :data="categoryTree"
          :props="{ label: 'name', value: 'id', children: 'children' }"
          :placeholder="parentPlaceholder"
          clearable
          check-strictly
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="描述">
        <el-input v-model="localForm.description" type="textarea" :rows="2" />
      </el-form-item>
      
      <!-- 模型字段（当有模型字段时显示） -->
      <template v-if="modelFields && modelFields.length > 0">
        <el-divider content-position="left">
          <span style="font-size: 12px; color: #909399;">{{ currentModelName }} 字段</span>
        </el-divider>
        <!-- 调试信息 -->
        <div style="font-size: 10px; color: #999; margin-bottom: 10px;">
          [DEBUG] 字段列表: {{ modelFields.map(f => ({ name: f.field.name, type: f.field.type, options: f.field.options })) }}
        </div>
        <el-form-item 
          v-for="fieldAssignment in modelFields" 
          :key="fieldAssignment.field.id" 
          :label="fieldAssignment.field.name"
          :required="fieldAssignment.required"
        >
          <!-- 根据字段类型显示不同的输入控件 -->
          <template v-if="fieldAssignment.field.type === 'TEXT'">
            <el-input 
              v-model="localForm.customFields[fieldAssignment.field.id]" 
              :placeholder="'请输入' + fieldAssignment.field.name"
            />
          </template>
          <template v-else-if="fieldAssignment.field.type === 'NUMBER'">
            <div class="number-field">
              <el-input-number 
                v-model="localForm.customFields[fieldAssignment.field.id]" 
                :placeholder="'请输入' + fieldAssignment.field.name"
                style="width: 100%"
                controls-position="right"
              />
              <span v-if="fieldAssignment.field.unit" class="field-unit">{{ fieldAssignment.field.unit }}</span>
            </div>
          </template>
          <template v-else-if="fieldAssignment.field.type === 'DATE'">
            <el-date-picker 
              v-model="localForm.customFields[fieldAssignment.field.id]" 
              type="date"
              :placeholder="'选择' + fieldAssignment.field.name"
              style="width: 100%"
            />
          </template>
          <template v-else-if="fieldAssignment.field.type === 'BOOLEAN'">
            <el-switch 
              v-model="localForm.customFields[fieldAssignment.field.id]"
            />
          </template>
          <template v-else-if="fieldAssignment.field.type === 'TEXTAREA'">
            <el-input 
              v-model="localForm.customFields[fieldAssignment.field.id]" 
              type="textarea"
              :rows="3"
              :placeholder="'请输入' + fieldAssignment.field.name"
            />
          </template>
          <template v-else-if="fieldAssignment.field.type === 'ENUM' || fieldAssignment.field.type === 'SELECT'">
            <el-select 
              v-model="localForm.customFields[fieldAssignment.field.id]" 
              :placeholder="'请选择' + fieldAssignment.field.name"
              style="width: 100%"
              clearable
            >
              <el-option
                v-for="option in parseFieldOptions(fieldAssignment.field.options)"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </el-select>
          </template>
          <template v-else>
            <el-input 
              v-model="localForm.customFields[fieldAssignment.field.id]" 
              :placeholder="'请输入' + fieldAssignment.field.name"
            />
          </template>
        </el-form-item>
      </template>
    </el-form>
    <template #footer>
      <el-button native-type="button" @click="handleCancel">取消</el-button>
      <el-button
        type="primary"
        native-type="button"
        :loading="loading"
        @click="handleConfirm"
      >
        确定
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { CategoryForm, CategoryNode, CategoryDialogMode, ModelField, FieldOption } from '../types'

const props = withDefaults(defineProps<{
  visible: boolean
  mode: CategoryDialogMode
  form: CategoryForm
  categoryTree: CategoryNode[]
  loading: boolean
  categoryIsEntity: boolean
  modelFields?: ModelField[]
  currentModelName?: string
}>(), {
  modelFields: () => [],
  currentModelName: ''
})

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:form': [value: Partial<CategoryForm>]
  'save': []
}>()

const dialogVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

const localForm = computed({
  get: () => props.form,
  set: (val) => emit('update:form', val)
})

const label = computed(() => props.categoryIsEntity ? '区域' : '分类')

const dialogTitle = computed(() =>
  props.mode === 'add' ? `添加${label.value}` : `编辑${label.value}`
)

const nameLabel = computed(() => `${label.value}名称`)
const namePlaceholder = computed(() => `请输入${label.value}名称`)
const parentLabel = computed(() => `父${label.value}`)
const parentPlaceholder = computed(() => `选择父${label.value}（可选）`)

/**
 * 解析字段选项（ENUM/SELECT 类型）
 * @param optionsJson JSON 字符串格式的选项列表
 * @returns 选项数组
 */
const parseFieldOptions = (optionsJson?: string): FieldOption[] => {
  console.log('[CategoryDialog] parseFieldOptions 输入:', optionsJson)
  if (!optionsJson) return []
  try {
    const parsed = JSON.parse(optionsJson)
    console.log('[CategoryDialog] parseFieldOptions 解析结果:', parsed)
    if (Array.isArray(parsed)) {
      return parsed.map(item => ({
        label: item.label || item.name || String(item.value),
        value: String(item.value)
      }))
    }
    return []
  } catch (e) {
    console.warn('解析字段选项失败:', e)
    return []
  }
}

const handleCancel = () => {
  dialogVisible.value = false
}

const handleConfirm = () => {
  emit('save')
}
</script>

<style scoped>
.number-field {
  display: flex;
  align-items: center;
  width: 100%;
}

.field-unit {
  margin-left: 8px;
  color: #909399;
  font-size: 12px;
  white-space: nowrap;
}
</style>
