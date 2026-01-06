<template>
  <div class="model-selector">
    <!-- 已有类型 -->
    <div v-if="existingModels.length > 0" class="type-section">
      <h4>── 已有类型（系统内置或已创建的 Model）──</h4>
      <div class="type-cards">
        <div
          v-for="model in existingModels"
          :key="model.id"
          class="type-card existing"
          @click="emit('select-existing', model)"
        >
          <span class="type-icon">📋</span>
          <span class="type-name">{{ model.name }}</span>
        </div>
      </div>
    </div>

    <!-- 创建新类型（过滤掉已存在的模板） -->
    <div class="type-section">
      <h4>── 创建新类型 ──</h4>
      <div class="type-cards">
        <div 
          v-for="template in availableTemplates" 
          :key="template.type"
          class="type-card" 
          @click="emit('select-template', template.type)"
        >
          <span class="type-icon">{{ template.icon }}</span>
          <span class="type-name">{{ template.name }}</span>
        </div>
        <div class="type-card custom" @click="openCustomDialog">
          <span class="type-icon">✏️</span>
          <span class="type-name">自定义</span>
        </div>
      </div>
    </div>

    <div class="mt-4">
      <el-button @click="emit('back')">返回管理界面</el-button>
    </div>

    <!-- 自定义模型对话框 -->
    <el-dialog v-model="showCustomDialog" title="创建自定义模型" width="800px" :close-on-click-modal="false">
      <el-form :model="localModelForm" label-width="100px">
        <el-form-item label="模型名称" required>
          <el-input v-model="localModelForm.name" placeholder="例如：灭火器" style="width: 300px" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="localModelForm.description" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      
      <el-divider>配置字段</el-divider>
      
      <div class="field-editor">
        <!-- 左侧：字段库 -->
        <div class="field-library">
          <div class="library-header">
            <span>字段库</span>
            <el-button type="primary" text size="small" @click="emit('show-field-dialog')">
              <el-icon><Plus /></el-icon> 新建
            </el-button>
          </div>
          <div class="library-list">
            <div
              v-for="field in unselectedFields"
              :key="field.id"
              class="field-item"
              draggable="true"
              @dragstart="onDragStart($event, field)"
              @click="addField(field)"
            >
              <span class="field-type-icon">{{ getFieldTypeIcon(field.type) }}</span>
              <span class="field-name">{{ field.name }}</span>
              <el-icon class="add-icon"><Plus /></el-icon>
            </div>
            <el-empty v-if="unselectedFields.length === 0" description="暂无可用字段" :image-size="60" />
          </div>
        </div>

        <!-- 中间：箭头指示 -->
        <div class="arrow-indicator">
          <el-icon><ArrowRight /></el-icon>
        </div>

        <!-- 右侧：已选字段（支持排序） -->
        <div 
          class="selected-fields"
          @dragover.prevent
          @drop="onDrop"
        >
          <div class="selected-header">
            <span>已选字段</span>
            <span class="field-count">{{ selectedFields.length }} 个</span>
          </div>
          <div class="selected-list">
            <div
              v-for="(field, index) in selectedFields"
              :key="field.id"
              class="selected-field-item"
              draggable="true"
              @dragstart="onSortDragStart($event, index)"
              @dragover.prevent
              @drop.stop="onSortDrop($event, index)"
            >
              <el-icon class="drag-handle"><Rank /></el-icon>
              <span class="field-type-icon">{{ getFieldTypeIcon(field.type) }}</span>
              <span class="field-name">{{ field.name }}</span>
              <el-icon class="remove-icon" @click="removeField(field)"><Close /></el-icon>
            </div>
            <div v-if="selectedFields.length === 0" class="drop-hint">
              拖拽或点击左侧字段添加到此处
            </div>
          </div>
        </div>
      </div>
      
      <template #footer>
        <el-button @click="showCustomDialog = false">取消</el-button>
        <el-button type="primary" @click="handleCreateCustom" :loading="loading">创建模型</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Plus, ArrowRight, Close, Rank } from '@element-plus/icons-vue'
import type { ModelInfo, FieldInfo, ModelForm } from './types'

const props = defineProps<{
  existingModels: ModelInfo[]
  availableFields: FieldInfo[]
  selectedFieldIds: number[]
  modelForm: ModelForm
  loading: boolean
}>()

const emit = defineEmits<{
  'select-existing': [model: ModelInfo]
  'select-template': [templateType: string]
  'create-custom': []
  'show-field-dialog': []
  'update:selected-field-ids': [ids: number[]]
  'update:model-form': [form: Partial<ModelForm>]
  'back': []
}>()

// 模板定义
const templates = [
  { type: 'equipment', name: '设备', icon: '📦' },
  { type: 'region', name: '区域', icon: '📍' },
  { type: 'task', name: '任务', icon: '📋' }
]

// 过滤掉已存在的模板
const availableTemplates = computed(() => {
  const existingNames = new Set(props.existingModels.map(m => m.name))
  return templates.filter(t => !existingNames.has(t.name))
})

const showCustomDialog = ref(false)
const localModelForm = ref<ModelForm>({ name: '', description: '' })
const localSelectedFieldIds = ref<number[]>([])

// 已选字段（保持顺序）
const selectedFields = computed(() => {
  return localSelectedFieldIds.value
    .map(id => props.availableFields.find(f => f.id === id))
    .filter((f): f is FieldInfo => f !== undefined)
})

// 未选字段
const unselectedFields = computed(() => {
  const selectedSet = new Set(localSelectedFieldIds.value)
  return props.availableFields.filter(f => !selectedSet.has(f.id))
})

// 同步 props 到本地状态
watch(() => props.modelForm, (val) => {
  localModelForm.value = { ...val }
}, { immediate: true, deep: true })

watch(() => props.selectedFieldIds, (val) => {
  localSelectedFieldIds.value = [...val]
}, { immediate: true })

// 同步本地状态到父组件
watch(localModelForm, (val) => {
  emit('update:model-form', val)
}, { deep: true })

watch(localSelectedFieldIds, (val) => {
  emit('update:selected-field-ids', val)
})

// 打开自定义对话框时重置状态
const openCustomDialog = () => {
  localModelForm.value = { name: '', description: '' }
  localSelectedFieldIds.value = []
  showCustomDialog.value = true
}

// 获取字段类型图标
const getFieldTypeIcon = (type: string): string => {
  const icons: Record<string, string> = {
    TEXT: '📝',
    NUMBER: '🔢',
    DATE: '📅',
    BOOLEAN: '✅',
    SELECT: '📋',
    TEXTAREA: '📄'
  }
  return icons[type] || '📝'
}

// 添加字段
const addField = (field: FieldInfo) => {
  if (!localSelectedFieldIds.value.includes(field.id)) {
    localSelectedFieldIds.value.push(field.id)
  }
}

// 移除字段
const removeField = (field: FieldInfo) => {
  const index = localSelectedFieldIds.value.indexOf(field.id)
  if (index > -1) {
    localSelectedFieldIds.value.splice(index, 1)
  }
}

// 拖拽相关
let draggedField: FieldInfo | null = null
let draggedIndex: number | null = null

const onDragStart = (event: DragEvent, field: FieldInfo) => {
  draggedField = field
  draggedIndex = null
  event.dataTransfer?.setData('text/plain', field.id.toString())
}

const onDrop = () => {
  if (draggedField && !localSelectedFieldIds.value.includes(draggedField.id)) {
    localSelectedFieldIds.value.push(draggedField.id)
  }
  draggedField = null
}

// 排序拖拽
const onSortDragStart = (event: DragEvent, index: number) => {
  draggedIndex = index
  draggedField = null
  event.dataTransfer?.setData('text/plain', index.toString())
}

const onSortDrop = (event: DragEvent, targetIndex: number) => {
  if (draggedIndex !== null && draggedIndex !== targetIndex) {
    const ids = [...localSelectedFieldIds.value]
    const [removed] = ids.splice(draggedIndex, 1)
    ids.splice(targetIndex, 0, removed)
    localSelectedFieldIds.value = ids
  }
  draggedIndex = null
}

const handleCreateCustom = () => {
  showCustomDialog.value = false
  emit('create-custom')
}
</script>

<style scoped>
.model-selector {
  padding: 20px;
}

.type-section {
  margin-bottom: 24px;
}

.type-section h4 {
  color: #909399;
  margin-bottom: 16px;
  text-align: center;
}

.type-cards {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.type-card {
  width: 120px;
  height: 100px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s;
}

.type-card:hover {
  border-color: #409eff;
  box-shadow: 0 2px 12px rgba(64, 158, 255, 0.2);
}

.type-card.existing {
  background-color: #f0f9eb;
  border-color: #67c23a;
}

.type-card.custom {
  border-style: dashed;
}

.type-icon {
  font-size: 32px;
  margin-bottom: 8px;
}

.type-name {
  font-size: 14px;
  color: #303133;
}

/* 字段编辑器样式 */
.field-editor {
  display: flex;
  gap: 16px;
  min-height: 300px;
}

.field-library {
  flex: 1;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  overflow: hidden;
}

.library-header, .selected-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
  font-weight: 500;
}

.field-count {
  font-size: 12px;
  color: #909399;
}

.library-list, .selected-list {
  padding: 8px;
  max-height: 280px;
  overflow-y: auto;
}

.field-item {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  margin-bottom: 4px;
  background-color: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.field-item:hover {
  border-color: #409eff;
  background-color: #ecf5ff;
}

.field-item:hover .add-icon {
  opacity: 1;
}

.field-type-icon {
  margin-right: 8px;
  font-size: 16px;
}

.field-name {
  flex: 1;
  font-size: 14px;
}

.add-icon {
  opacity: 0;
  color: #409eff;
  transition: opacity 0.2s;
}

.arrow-indicator {
  display: flex;
  align-items: center;
  color: #c0c4cc;
  font-size: 24px;
}

.selected-fields {
  flex: 1;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  overflow: hidden;
  border: 2px dashed #e4e7ed;
}

.selected-fields:hover {
  border-color: #409eff;
}

.selected-field-item {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  margin-bottom: 4px;
  background-color: #f0f9eb;
  border: 1px solid #67c23a;
  border-radius: 6px;
  cursor: move;
}

.drag-handle {
  margin-right: 8px;
  color: #909399;
  cursor: move;
}

.remove-icon {
  color: #f56c6c;
  cursor: pointer;
  opacity: 0.6;
  transition: opacity 0.2s;
}

.remove-icon:hover {
  opacity: 1;
}

.drop-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100px;
  color: #909399;
  font-size: 14px;
}

.mt-4 {
  margin-top: 16px;
}
</style>
