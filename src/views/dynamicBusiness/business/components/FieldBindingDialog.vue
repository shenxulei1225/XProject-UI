<template>
  <el-dialog
    v-model="dialogVisible"
    title="字段绑定"
    width="1200px"
    :close-on-click-modal="false"
    @closed="handleClosed"
  >
    <div class="field-binding-dialog-content">
      <div class="field-binding-section">
        <div class="field-binding-content">
          <!-- 左侧：字段绑定区域 -->
          <BoundFieldsPanel
            :bound-fields="boundFields"
            :bound-fields-form-data="boundFieldsFormData"
            :view-mode="boundFieldsViewMode"
            :is-drag-over="isBindingDragOver"
            :dragged-field="draggedField"
            :dragged-template="props.draggedTemplate"
            :dragged-model="props.draggedModel"
            @update:bound-fields="handleUpdateBoundFields"
            @update:bound-fields-form-data="handleUpdateBoundFieldsFormData"
            @update:view-mode="handleUpdateViewMode"
            @unbind-field="handleUnbindField"
            @focus-field="handleFocusFieldFromBound"
            @drag-over="handleBindingDragOver"
            @drag-leave="handleBindingDragLeave"
            @drop="handleBindingDrop"
          />
        </div>
      </div>

      <!-- 右侧：字段池 -->
      <div class="template-model-field-pool">
        <el-card shadow="never" class="panel-card" ref="fieldPoolCardRef">
          <template #header>
            <div class="card-header">
              <div class="card-title">字段池
                <span style="font-size: 12px; color: #909399; margin-left: 10px;">可拖动字段至左侧进行绑定</span>
              </div>
              <div class="card-actions">
                <el-button type="primary" size="small" @click="handleCreateField">
                  创建字段
                </el-button>
                <div
                  class="model-search-wrapper"
                  :class="{ 'is-expanded': fieldSearchExpanded }"
                >
                  <el-input
                    v-model="fieldSearchKeyword"
                    placeholder="搜索字段"
                    clearable
                    size="small"
                    class="model-search-input"
                    @input="handleFieldSearch"
                    @keyup.enter="handleFieldSearch"
                    @blur="handleFieldSearchBlur"
                    style="max-width: 150px"
                  >
                    <template #prefix>
                      <el-icon><Search /></el-icon>
                    </template>
                  </el-input>
                  <el-button
                    class="model-search-toggle"
                    circle
                    size="small"
                    @click="toggleFieldSearch"
                  >
                    <el-icon><Search /></el-icon>
                  </el-button>
                </div>
              </div>
            </div>
          </template>

          <div
            class="field-pool-container"
            @dragover="handleFieldPoolDragOver"
          >
            <!-- 分组列表 -->
            <div
              v-for="group in fieldGroupList"
              :key="group.id"
              class="field-item group-item"
              :class="{ 'is-drag-over': draggedOverGroupId === group.id }"
              @dragover.prevent="handleGroupDragOver(group.id, $event)"
              @dragleave="handleGroupDragLeave(group.id, $event)"
              @drop="handleGroupDrop(group.id, $event)"
            >
              <div
                class="field-info"
                @dragover.prevent="handleGroupDragOver(group.id, $event)"
                @dragleave="handleGroupDragLeave(group.id, $event)"
                @drop="handleGroupDrop(group.id, $event)"
              >
                <div class="field-header">
                  📁
                  <div class="field-name">{{ group.name }}</div>
                  <span v-if="fieldGroupFieldsMap[group.id]?.length" class="field-count">
                    ({{ fieldGroupFieldsMap[group.id].length }})
                  </span>
                </div>
              </div>
              <!-- 分组下的字段列表 -->
              <div
                v-if="fieldGroupFieldsMap[group.id]?.length"
                class="group-fields"
                @dragover.prevent="handleGroupDragOver(group.id, $event)"
                @dragleave="handleGroupDragLeave(group.id, $event)"
                @drop="handleGroupDrop(group.id, $event)"
              >
                <div
                  v-for="field in fieldGroupFieldsMap[group.id]"
                  :key="field.id"
                  class="field-item group-field-item field-item-wrapper"
                  :class="{ 'is-focused': focusedFieldId === field.id }"
                  :data-field-id="field.id"
                  :draggable="true"
                  @dragstart.stop="handleFieldDragStart(field, $event)"
                  @dragend="handleFieldDragEnd"
                  @click="handleEditFieldFromPool(field)"
                  @dragover="handleGroupFieldDragOver(group.id, $event)"
                  @drop="handleGroupFieldDrop(group.id, $event)"
                >
                  
                  <div class="field-info">
                    <div class="field-header">
                      <div class="field-name">
                        {{ field.name || field.fieldName }}
                      </div>
                      <div class="field-preview">
                        <DynamicFieldRenderer
                          v-model="field.previewValue"
                          :field="field"
                          :disabled="false"
                          size="small"
                          mode="preview"
                          @click.stop
                        />
                      </div>
                    </div>
                    <div class="field-desc" v-if="field.description">
                      {{ field.description }}
                    </div>
                  </div>
                  <el-button
                    type="danger"
                    link
                    size="small"
                    :icon="Delete"
                    class="field-delete-btn"
                    title="从分组中移除"
                    circle
                    @click.stop="handleRemoveFieldFromGroup(field.id, group.id)"
                  />
                </div>
              </div>
            </div>

            <!-- 添加分组块 -->
            <div class="field-item add-group-item" @click="handleAddFieldGroup">
              <div class="field-info">
                <div class="field-header">
                  <el-icon class="folder-icon"><Plus /></el-icon>
                  <div class="field-name">添加分组
                    <span style="font-size: 12px; color: #909399; margin-left: 10px;">可拖动字段进行分组</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- 分割线 -->
            <el-divider>未分组</el-divider>

            <div
              v-for="field in filteredFields"
              :key="field.id"
              class="field-item field-item-wrapper"
              :class="{ 'is-focused': focusedFieldId === field.id }"
              :data-field-id="field.id"
              :draggable="true"
              @dragstart="handleFieldDragStart(field, $event)"
              @dragend="handleFieldDragEnd"
              @click="handleEditFieldFromPool(field)"
              @dragover="handleFieldPoolDragOver"
            >
             
              <div class="field-info">
                <div class="field-header">
                  <div class="field-name">
                    {{ field.name || field.fieldName }}
                  </div>
                  <div class="field-preview">
                    <DynamicFieldRenderer
                      v-model="field.previewValue"
                      :field="field"
                      :disabled="false"
                      size="small"
                      mode="preview"
                      @click.stop
                    />
                  </div>
                </div>
                <div class="field-desc" v-if="field.description">
                  {{ field.description }}
                </div>
              </div>
              <el-button
                type="danger"
                link
                size="small"
                :icon="Delete"
                class="field-delete-btn"
                title="删除字段"
                circle
                @click.stop="handleDeleteFieldFromPool(field)"
              >删除</el-button>
            </div>

            <el-empty v-if="filteredFields.length === 0" description="暂无字段数据" />
          </div>
        </el-card>
      </div>
    </div>

    <!-- 字段创建/编辑对话框 -->
    <FieldDialog ref="fieldDialogRef" @success="handleFieldCreated" />

    <!-- 底部按钮区域 -->
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">关闭</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </div>
    </template>
  </el-dialog>

  <!-- 添加分组弹窗 -->
  <el-dialog
    v-model="fieldGroupDialogVisible"
    title="添加分组"
    width="500px"
    @closed="handleFieldGroupDialogClosed"
  >
    <el-form
      ref="fieldGroupFormRef"
      :model="fieldGroupFormData"
      :rules="fieldGroupFormRules"
      label-width="80px"
    >
      <el-form-item label="分组名称" prop="name">
        <el-input
          v-model="fieldGroupFormData.name"
          placeholder="请输入分组名称"
          clearable
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="fieldGroupDialogVisible = false">取消</el-button>
      <el-button type="primary" :loading="fieldGroupSubmitting" @click="handleCreateFieldGroup">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Delete, Search } from '@element-plus/icons-vue'
import * as FieldApi from '@/api/fields'
import { TemplateModelApi } from '@/api/template'
import { getModelFields } from '@/api/businessModels'
import BoundFieldsPanel from './BoundFieldsPanel.vue'
import FieldDialog from '../FieldDialog.vue'
import { DynamicFieldRenderer } from './field'
import { useMessage } from '@/hooks/web/useMessage'

defineOptions({ name: 'FieldBindingDialog' })

interface Props {
  modelValue: boolean
  boundFields: any[]
  boundFieldsFormData: Record<string, any>
  modelId?: number
  templateId?: number
  draggedTemplate?: any | null
  draggedModel?: any | null
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  boundFields: () => [],
  boundFieldsFormData: () => ({}),
  modelId: undefined,
  templateId: undefined,
  draggedTemplate: null,
  draggedModel: null
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'update:boundFields': [fields: any[]]
  'update:boundFieldsFormData': [data: Record<string, any>]
  'confirm': []
  'closed': []
}>()

const message = useMessage()

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

// 字段池相关状态
const fieldList = ref<any[]>([])
const fieldSearchKeyword = ref('')
const fieldSearchExpanded = ref(false)
const fieldDialogRef = ref()
const fieldPoolCardRef = ref()
const focusedFieldId = ref<number | string | null>(null)

// 字段分组相关状态
const fieldGroupList = ref<any[]>([])
const fieldGroupDialogVisible = ref(false)
const fieldGroupFormRef = ref()
const fieldGroupFormData = ref({
  name: ''
})
const fieldGroupFormRules = reactive({
  name: [{ required: true, message: '分组名称不能为空', trigger: 'blur' }]
})
const fieldGroupSubmitting = ref(false)
const draggedOverGroupId = ref<number | null>(null)
const fieldGroupFieldsMap = ref<Record<number, any[]>>({})

// 字段绑定相关状态
const isBindingDragOver = ref(false)
const boundFieldsViewMode = ref<'edit' | 'preview'>('edit')
const draggedField = ref<any | null>(null)
const isDraggingField = ref(false)

// 自动滚动相关
let autoScrollInterval: NodeJS.Timeout | null = null
const autoScrollSpeed = 10
const autoScrollThreshold = 50
const lastDragMouseY = ref<number | null>(null)

// 原始数据（用于判断是否有改动）
const originalBoundFields = ref<any[]>([])
const originalBoundFieldsFormData = ref<Record<string, any>>({})

// 字段搜索结果
const filteredFields = computed(() => {
  let fields = fieldList.value || []

  // 获取所有已分组的字段ID
  const groupedFieldIds = new Set<number>()
  Object.values(fieldGroupFieldsMap.value).forEach((groupFields: any[]) => {
    groupFields.forEach((field: any) => {
      if (field.id) {
        groupedFieldIds.add(field.id)
      }
    })
  })

  // 过滤掉已分组的字段
  fields = fields.filter((field: any) => !groupedFieldIds.has(field.id))

  if (fieldSearchKeyword.value) {
    const keyword = fieldSearchKeyword.value.toLowerCase()
    fields = fields.filter((field: any) =>
      field.name?.toLowerCase().includes(keyword) ||
      field.fieldName?.toLowerCase().includes(keyword) ||
      field.description?.toLowerCase().includes(keyword)
    )
  }

  return fields.map((field: any) => {
    if (field.previewValue === undefined) {
      return initFieldPreviewValue(field)
    }
    return field
  })
})

// 获取枚举选项
const getEnumOptions = (field: any) => {
  if (field.type !== 'ENUM') return []

  if (field.options && Array.isArray(field.options)) {
    return field.options
  }

  if (typeof field.options === 'string') {
    try {
      return JSON.parse(field.options)
    } catch (e) {
      console.error('解析枚举选项失败', e)
    }
  }

  return []
}

// 初始化字段预览值
const initFieldPreviewValue = (field: any) => {
  if (field.previewValue !== undefined) return field

  const fieldType = field.type
  let defaultValue: any = null

  switch (fieldType) {
    case 'BOOLEAN':
      defaultValue = false
      break
    case 'INTEGER':
    case 'FLOAT':
    case 'NUMBER':
      defaultValue = null
      break
    case 'STRING':
    case 'TEXT':
      defaultValue = ''
      break
    case 'DATE':
    case 'DATETIME':
      defaultValue = null
      break
    case 'ENUM': {
      const enumOptions = getEnumOptions(field)
      defaultValue = enumOptions.length > 0 ? enumOptions[0].value : ''
      break
    }
    default:
      defaultValue = ''
  }

  return {
    ...field,
    previewValue: defaultValue
  }
}

// 加载字段列表
const loadFieldList = async () => {
  try {
    const params = {
      pageNo: 1,
      pageSize: 200,
      status: 1
    }
    const res: any = await FieldApi.getFieldList(params)
    const list =
      (Array.isArray(res) && res) ||
      res?.list ||
      res?.records ||
      res?.data ||
      []
    fieldList.value = list.map((item: any) => initFieldPreviewValue(item))
  } catch (error) {
    console.error('获取字段列表失败', error)
    fieldList.value = []
  }
}

// 加载字段分组列表
const loadFieldGroupList = async () => {
  try {
    const res: any = await FieldApi.getFieldGroupList({})
    const list =
      (Array.isArray(res) && res) ||
      res?.list ||
      res?.records ||
      res?.data ||
      []
    fieldGroupList.value = list
    // 加载每个分组的字段
    for (const group of list) {
      await loadFieldsByGroup(group.id)
    }
  } catch (error) {
    console.error('获取字段分组列表失败', error)
    fieldGroupList.value = []
  }
}

// 加载分组下的字段
const loadFieldsByGroup = async (groupId: number) => {
  try {
    const fieldIdsRes: any = await FieldApi.getFieldIdsByGroup(groupId)
    const fieldIds = Array.isArray(fieldIdsRes) ? fieldIdsRes : (fieldIdsRes?.data || fieldIdsRes?.list || [])
    
    if (fieldIds.length === 0) {
      fieldGroupFieldsMap.value[groupId] = []
      return
    }
    
    // 根据字段ID从fieldList中获取字段详情
    let fields = fieldList.value.filter((field: any) => fieldIds.includes(field.id))
    
    // 如果fieldList中没有某些字段，需要单独获取
    const missingFieldIds = fieldIds.filter((id: number) => !fields.find((f: any) => f.id === id))
    if (missingFieldIds.length > 0) {
      for (const fieldId of missingFieldIds) {
        try {
          const fieldDetail = await FieldApi.getField(fieldId)
          const field = Array.isArray(fieldDetail) ? fieldDetail[0] : (fieldDetail?.data || fieldDetail)
          if (field) {
            fields.push(initFieldPreviewValue(field))
          }
        } catch (error) {
          console.error(`获取字段 ${fieldId} 详情失败`, error)
        }
      }
    }
    
    // 为字段初始化预览值
    fieldGroupFieldsMap.value[groupId] = fields.map((field: any) => initFieldPreviewValue(field))
  } catch (error) {
    console.error(`获取分组 ${groupId} 的字段失败`, error)
    fieldGroupFieldsMap.value[groupId] = []
  }
}

// 打开添加分组弹窗
const handleAddFieldGroup = () => {
  fieldGroupDialogVisible.value = true
}

// 创建字段分组
const handleCreateFieldGroup = async () => {
  const valid = await fieldGroupFormRef.value?.validate()
  if (!valid) return

  fieldGroupSubmitting.value = true
  try {
    const res: any = await FieldApi.createFieldGroup({
      name: fieldGroupFormData.value.name
    })
    const groupId = res?.data || res
    ElMessage.success('创建分组成功')
    fieldGroupDialogVisible.value = false
    await loadFieldGroupList()
    // 初始化新分组的字段列表
    if (groupId) {
      fieldGroupFieldsMap.value[groupId] = []
    }
  } catch (error: any) {
    console.error('创建分组失败', error)
    ElMessage.error(error?.message || '创建分组失败')
  } finally {
    fieldGroupSubmitting.value = false
  }
}

// 分组弹窗关闭时的处理
const handleFieldGroupDialogClosed = () => {
  fieldGroupFormRef.value?.resetFields()
  fieldGroupFormData.value.name = ''
}

// 分组拖拽悬停
const handleGroupDragOver = (groupId: number, event: DragEvent) => {
  const isDraggingFieldFromData = event.dataTransfer?.types?.includes('application/field')
  if (!draggedField.value && !isDraggingField.value && !isDraggingFieldFromData) {
    return
  }
  
  if (draggedField.value) {
    const existingFields = fieldGroupFieldsMap.value[groupId] || []
    if (existingFields.find((f: any) => f.id === draggedField.value?.id)) {
      return
    }
  }
  
  if (event.clientY !== undefined) {
    lastDragMouseY.value = event.clientY
  }
  
  event.preventDefault()
  event.stopPropagation()
  draggedOverGroupId.value = groupId
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move'
  }
}

// 分组拖拽离开
const handleGroupDragLeave = (groupId: number, event: DragEvent) => {
  const relatedTarget = event.relatedTarget as HTMLElement | null
  const currentTarget = event.currentTarget as HTMLElement | null
  if (relatedTarget && currentTarget?.contains(relatedTarget)) {
    return
  }
  if (draggedOverGroupId.value === groupId) {
    draggedOverGroupId.value = null
  }
}

// 分组拖拽放置
const handleGroupDrop = async (groupId: number, event: DragEvent) => {
  event.preventDefault()
  event.stopPropagation()
  draggedOverGroupId.value = null
  
  let field = draggedField.value
  if (!field && event.dataTransfer) {
    try {
      const fieldData = event.dataTransfer.getData('application/field')
      if (fieldData) {
        field = JSON.parse(fieldData)
      }
    } catch (e) {
      console.error('解析拖拽数据失败', e)
    }
  }
  
  if (!field) {
    console.warn('没有检测到拖拽的字段')
    return
  }
  
  const fieldId = field.id
  
  const existingFields = fieldGroupFieldsMap.value[groupId] || []
  if (existingFields.find((f: any) => f.id === fieldId)) {
    ElMessage.warning('该字段已在此分组中')
    draggedField.value = null
    isDraggingField.value = false
    return
  }
  
  try {
    await FieldApi.associateFieldToGroup(fieldId, groupId)
    ElMessage.success(`已将字段"${field.name || field.fieldName}"添加到分组`)
    
    await loadFieldsByGroup(groupId)
    await loadFieldList()
  } catch (error: any) {
    console.error('添加字段到分组失败', error)
    ElMessage.error(error?.message || '添加字段到分组失败')
  } finally {
    draggedField.value = null
    isDraggingField.value = false
  }
}

// 字段池容器的拖拽悬停处理
const handleFieldPoolDragOver = (event: DragEvent) => {
  const isDraggingFieldFromData = event.dataTransfer?.types?.includes('application/field')
  if (isDraggingFieldFromData || isDraggingField.value) {
    if (event.clientY !== undefined) {
      lastDragMouseY.value = event.clientY
    }
  }
}

// 分组内字段项的拖拽悬停处理
const handleGroupFieldDragOver = (groupId: number, event: DragEvent) => {
  if (event.clientY !== undefined) {
    lastDragMouseY.value = event.clientY
  }
  const isDraggingFieldFromData = event.dataTransfer?.types?.includes('application/field')
  if (isDraggingFieldFromData && (draggedField.value || isDraggingField.value)) {
    if (draggedField.value) {
      const existingFields = fieldGroupFieldsMap.value[groupId] || []
      const isFieldInGroup = existingFields.find((f: any) => f.id === draggedField.value?.id)
      if (!isFieldInGroup) {
        return
      }
    } else {
      return
    }
  }
  event.stopPropagation()
}

// 分组内字段项的拖拽放置处理
const handleGroupFieldDrop = (groupId: number, event: DragEvent) => {
  const isDraggingFieldFromData = event.dataTransfer?.types?.includes('application/field')
  if (isDraggingFieldFromData && (draggedField.value || isDraggingField.value)) {
    if (draggedField.value) {
      const existingFields = fieldGroupFieldsMap.value[groupId] || []
      const isFieldInGroup = existingFields.find((f: any) => f.id === draggedField.value?.id)
      if (!isFieldInGroup) {
        return
      }
    } else {
      return
    }
  }
  event.stopPropagation()
}

// 从分组中移除字段
const handleRemoveFieldFromGroup = async (fieldId: number, groupId: number) => {
  try {
    await ElMessageBox.confirm(
      '确定要从分组中移除该字段吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await FieldApi.disassociateFieldFromGroup(fieldId, groupId)
    ElMessage.success('已从分组中移除字段')
    
    await loadFieldsByGroup(groupId)
    await loadFieldList()
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('从分组移除字段失败', error)
      ElMessage.error(error?.message || '从分组移除字段失败')
    }
  }
}

// 字段搜索
const handleFieldSearch = () => {
  // 已通过 computed 自动过滤
}

// 字段搜索框展开 / 收起
const toggleFieldSearch = () => {
  fieldSearchExpanded.value = !fieldSearchExpanded.value
}

// 字段搜索框失焦时，如果没有关键字则自动收起
const handleFieldSearchBlur = () => {
  if (!fieldSearchKeyword.value) {
    fieldSearchExpanded.value = false
  }
}

// 创建字段
const handleCreateField = () => {
  if (fieldDialogRef.value) {
    fieldDialogRef.value.open()
  }
}

// 字段创建/编辑成功后刷新列表
const handleFieldCreated = async () => {
  await loadFieldList()
}

// 编辑字段池中的字段
const handleEditFieldFromPool = (field: any) => {
  if (fieldDialogRef.value) {
    fieldDialogRef.value.openForEdit(field)
  }
}

// 删除字段池中的字段
const handleDeleteFieldFromPool = async (field: any) => {
  try {
    await ElMessageBox.confirm(
      '确定要删除该字段吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    await FieldApi.deleteField(field.id)
    ElMessage.success('删除成功')
    await loadFieldList()
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除字段失败', error)
      ElMessage.error('删除失败')
    }
  }
}

// 字段拖拽开始
const handleFieldDragStart = (field: any, event: DragEvent) => {
  draggedField.value = field
  isDraggingField.value = true
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'all'
    event.dataTransfer.setData('application/field', JSON.stringify(field))
  }
  if (event.clientY !== undefined) {
    lastDragMouseY.value = event.clientY
  }
  document.addEventListener('dragover', handleGlobalDragOver)
  startAutoScroll()
}

// 全局 dragover 监听
const handleGlobalDragOver = (event: DragEvent) => {
  if (isDraggingField.value && event.clientY !== undefined) {
    lastDragMouseY.value = event.clientY
  }
}

// 字段拖拽结束
const handleFieldDragEnd = () => {
  stopAutoScroll()
  document.removeEventListener('dragover', handleGlobalDragOver)
  setTimeout(() => {
    draggedField.value = null
    isDraggingField.value = false
    lastDragMouseY.value = null
  }, 200)
}

// 启动自动滚动
const startAutoScroll = () => {
  stopAutoScroll()
  
  autoScrollInterval = setInterval(() => {
    if (!isDraggingField.value) {
      stopAutoScroll()
      return
    }
    
    const scrollContainer = getFieldPoolScrollContainer()
    if (!scrollContainer) return
    
    const rect = scrollContainer.getBoundingClientRect()
    const scrollTop = scrollContainer.scrollTop
    const scrollHeight = scrollContainer.scrollHeight
    const clientHeight = scrollContainer.clientHeight
    
    if (lastDragMouseY.value === null) return
    
    const mouseY = lastDragMouseY.value
    const relativeY = mouseY - rect.top
    
    let shouldScroll = false
    let scrollDirection = 0
    
    if (relativeY < autoScrollThreshold && scrollTop > 0) {
      shouldScroll = true
      scrollDirection = -1
    }
    else if (relativeY > rect.height - autoScrollThreshold && scrollTop < scrollHeight - clientHeight) {
      shouldScroll = true
      scrollDirection = 1
    }
    
    if (shouldScroll) {
      const distanceFromEdge = scrollDirection === -1 
        ? relativeY 
        : rect.height - relativeY
      const scrollAmount = Math.max(1, Math.floor((autoScrollThreshold - distanceFromEdge) / autoScrollThreshold * autoScrollSpeed))
      
      scrollContainer.scrollTop += scrollDirection * scrollAmount
    }
  }, 16)
}

// 停止自动滚动
const stopAutoScroll = () => {
  if (autoScrollInterval) {
    clearInterval(autoScrollInterval)
    autoScrollInterval = null
  }
  lastDragMouseY.value = null
}

// 获取字段池滚动容器
const getFieldPoolScrollContainer = (): HTMLElement | null => {
  if (!fieldPoolCardRef.value) return null
  const cardBody = fieldPoolCardRef.value.$el?.querySelector('.el-card__body')
  return cardBody || null
}

// 根据字段 ID 滚动字段池到对应字段位置
const scrollToFieldInPool = (fieldId: number | string) => {
  const scrollContainer = getFieldPoolScrollContainer()
  if (!scrollContainer) return

  // data-field-id 在分组字段和未分组字段上都已设置
  const target = scrollContainer.querySelector<HTMLElement>(`[data-field-id="${fieldId}"]`)
  if (!target) return

  const containerRect = scrollContainer.getBoundingClientRect()
  const targetRect = target.getBoundingClientRect()

  const offset =
    targetRect.top - containerRect.top + scrollContainer.scrollTop - 20

  scrollContainer.scrollTo({
    top: offset,
    behavior: 'smooth'
  })

  // 设置高亮
  focusedFieldId.value = fieldId
  setTimeout(() => {
    if (focusedFieldId.value === fieldId) {
      focusedFieldId.value = null
    }
  }, 3000)
}

// 获取已绑定字段的类型
const getBoundFieldType = (fieldItem: any) => {
  if (!fieldItem) return 'STRING'
  return fieldItem.type || fieldItem.field?.type || 'STRING'
}

// 获取已绑定字段的属性名
const getBoundFieldProp = (fieldItem: any) => {
  if (!fieldItem) return `field_${Math.random()}`
  const fieldId = fieldItem.id || fieldItem.field?.id
  return `field_${fieldId}`
}

// 获取已绑定字段的枚举选项
const getBoundEnumOptions = (fieldItem: any) => {
  if (!fieldItem) return []
  const field = fieldItem.field || fieldItem
  if (field.type !== 'ENUM') return []

  if (field.options && Array.isArray(field.options)) {
    return field.options
  }

  if (typeof field.options === 'string') {
    try {
      return JSON.parse(field.options)
    } catch (e) {
      console.error('解析枚举选项失败', e)
    }
  }

  return []
}

// 字段绑定区域拖拽
const handleBindingDragOver = (event: DragEvent) => {
  if (!draggedField.value && !props.draggedTemplate && !props.draggedModel) return
  event.preventDefault()
  isBindingDragOver.value = true
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'copy'
  }
}

const handleBindingDragLeave = () => {
  isBindingDragOver.value = false
}

const handleBindingDrop = async (event: DragEvent) => {
  event.preventDefault()
  isBindingDragOver.value = false
  
  // 处理模板拖拽
  if (props.draggedTemplate) {
    const template = props.draggedTemplate
    try {
      const fieldsRes = await TemplateModelApi.getTemplateFields(template.id)
      const fieldsList = Array.isArray(fieldsRes) ? fieldsRes : (fieldsRes?.data || fieldsRes?.list || [])
      
      if (!fieldsList || fieldsList.length === 0) {
        ElMessage.warning(`模板"${template.name}"没有绑定的字段`)
        return
      }
      
      let addedCount = 0
      let skippedCount = 0
      
      for (const item of fieldsList) {
        const field = item.field || item
        const fieldId = field.id
        
        const exists = props.boundFields.find((f: any) => (f.id || f.field?.id) === fieldId)
        if (exists) {
          skippedCount++
          continue
        }
        
        const fieldConfig = {
          ...field,
          id: field.id,
          required: item.required || false,
          defaultValue: item.defaultValue || null,
          sort: props.boundFields.length + 1,
          isInherited: false
        }
        
        const newBoundFields = [...props.boundFields, fieldConfig]
        emit('update:boundFields', newBoundFields)
        
        addedCount++
        
        // 初始化表单数据
        const prop = getBoundFieldProp(fieldConfig)
        const fieldType = getBoundFieldType(fieldConfig)
        const newFormData = { ...props.boundFieldsFormData }
        
        if (item.defaultValue !== undefined && item.defaultValue !== null) {
          newFormData[prop] = item.defaultValue
        } else {
          switch (fieldType) {
            case 'BOOLEAN':
              newFormData[prop] = false
              break
            case 'INTEGER':
            case 'FLOAT':
            case 'NUMBER':
              newFormData[prop] = null
              break
            case 'STRING':
            case 'TEXT':
              newFormData[prop] = ''
              break
            case 'DATE':
            case 'DATETIME':
              newFormData[prop] = null
              break
            case 'ENUM':
              const enumOptions = getBoundEnumOptions(fieldConfig)
              newFormData[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
              break
            default:
              newFormData[prop] = ''
          }
        }
        emit('update:boundFieldsFormData', newFormData)
      }
      
      if (addedCount > 0) {
        ElMessage.success(`成功添加 ${addedCount} 个字段${skippedCount > 0 ? `，跳过 ${skippedCount} 个已存在的字段` : ''}`)
      } else if (skippedCount > 0) {
        ElMessage.warning(`模板的所有字段都已存在，未添加新字段`)
      }
    } catch (error) {
      console.error('获取模板字段失败', error)
      ElMessage.error('获取模板字段失败，请稍后重试')
    }
    return
  }
  
  // 处理模型拖拽
  if (props.draggedModel) {
    const model = props.draggedModel
    try {
      const fieldsRes = await getModelFields(model.id)
      const fieldsList = Array.isArray(fieldsRes) ? fieldsRes : (fieldsRes?.data || fieldsRes?.list || [])
      
      if (!fieldsList || fieldsList.length === 0) {
        ElMessage.warning(`模型"${model.name}"没有绑定的字段`)
        return
      }
      
      let addedCount = 0
      let skippedCount = 0
      
      for (const item of fieldsList) {
        const field = item.field || item
        const fieldId = field.id
        
        const exists = props.boundFields.find((f: any) => (f.id || f.field?.id) === fieldId)
        if (exists) {
          skippedCount++
          continue
        }
        
        const fieldConfig = {
          ...field,
          id: field.id,
          required: item.required || false,
          defaultValue: item.defaultValue || null,
          sort: props.boundFields.length + 1,
          isInherited: false
        }
        
        const newBoundFields = [...props.boundFields, fieldConfig]
        emit('update:boundFields', newBoundFields)
        
        addedCount++
        
        // 初始化表单数据
        const prop = getBoundFieldProp(fieldConfig)
        const fieldType = getBoundFieldType(fieldConfig)
        const newFormData = { ...props.boundFieldsFormData }
        
        if (item.defaultValue !== undefined && item.defaultValue !== null) {
          newFormData[prop] = item.defaultValue
        } else {
          switch (fieldType) {
            case 'BOOLEAN':
              newFormData[prop] = false
              break
            case 'INTEGER':
            case 'FLOAT':
            case 'NUMBER':
              newFormData[prop] = null
              break
            case 'STRING':
            case 'TEXT':
              newFormData[prop] = ''
              break
            case 'DATE':
            case 'DATETIME':
              newFormData[prop] = null
              break
            case 'ENUM':
              const enumOptions = getBoundEnumOptions(fieldConfig)
              newFormData[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
              break
            default:
              newFormData[prop] = ''
          }
        }
        emit('update:boundFieldsFormData', newFormData)
      }
      
      if (addedCount > 0) {
        ElMessage.success(`成功添加 ${addedCount} 个字段${skippedCount > 0 ? `，跳过 ${skippedCount} 个已存在的字段` : ''}`)
      } else if (skippedCount > 0) {
        ElMessage.warning(`模型的所有字段都已存在，未添加新字段`)
      }
    } catch (error) {
      console.error('获取模型字段失败', error)
      ElMessage.error('获取模型字段失败，请稍后重试')
    }
    return
  }
  
  // 处理字段拖拽
  if (!draggedField.value) return

  const field = draggedField.value
  const fieldId = field.id

  const exists = props.boundFields.find((f: any) => (f.id || f.field?.id) === fieldId)
  if (exists) {
    ElMessage.warning('该字段已绑定')
    draggedField.value = null
    return
  }

  const fieldConfig = {
    ...field,
    required: false,
    defaultValue: null,
    sort: props.boundFields.length + 1
  }

  const newBoundFields = [...props.boundFields, fieldConfig]
  emit('update:boundFields', newBoundFields)

  const prop = getBoundFieldProp(fieldConfig)
  const fieldType = getBoundFieldType(fieldConfig)
  const newFormData = { ...props.boundFieldsFormData }
  
  switch (fieldType) {
    case 'BOOLEAN':
      newFormData[prop] = false
      break
    case 'INTEGER':
    case 'FLOAT':
    case 'NUMBER':
      newFormData[prop] = null
      break
    case 'STRING':
    case 'TEXT':
      newFormData[prop] = ''
      break
    case 'DATE':
    case 'DATETIME':
      newFormData[prop] = null
      break
    case 'ENUM':
      const enumOptions = getBoundEnumOptions(fieldConfig)
      newFormData[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
      break
    default:
      newFormData[prop] = ''
  }
  emit('update:boundFieldsFormData', newFormData)

  draggedField.value = null
}

// 更新已绑定字段
const handleUpdateBoundFields = (fields: any[]) => {
  // 更新排序
  fields.forEach((field: any, index: number) => {
    field.sort = index + 1
  })
  emit('update:boundFields', fields)
}

// 更新已绑定字段表单数据
const handleUpdateBoundFieldsFormData = (data: Record<string, any>) => {
  emit('update:boundFieldsFormData', data)
}

// 更新视图模式
const handleUpdateViewMode = (mode: 'edit' | 'preview') => {
  boundFieldsViewMode.value = mode
}

// 接收左侧已绑定字段的点击事件，滚动右侧字段池到对应字段
const handleFocusFieldFromBound = (fieldId: number | string) => {
  scrollToFieldInPool(fieldId)
}

// 解除绑定字段
const handleUnbindField = (fieldId: number | string) => {
  const fieldItem = props.boundFields.find((f: any) => (f.id || f.field?.id) === fieldId)
  if (fieldItem) {
    const prop = getBoundFieldProp(fieldItem)
    const newFormData = { ...props.boundFieldsFormData }
    delete newFormData[prop]
    emit('update:boundFieldsFormData', newFormData)
  }
  const newBoundFields = props.boundFields.filter((f: any) => (f.id || f.field?.id) !== fieldId)
  newBoundFields.forEach((field, index) => {
    field.sort = index + 1
  })
  emit('update:boundFields', newBoundFields)
}

// 判断字段绑定是否有改动
const hasFieldBindingChanges = () => {
  if (props.boundFields.length !== originalBoundFields.value.length) {
    return true
  }

  for (let i = 0; i < props.boundFields.length; i++) {
    const currentField = props.boundFields[i]
    const originalField = originalBoundFields.value[i]

    if (!currentField || !originalField) {
      return true
    }

    if (currentField.id !== originalField.id || currentField.required !== originalField.required) {
      return true
    }

    const fieldProp = getBoundFieldProp(currentField)
    const currentValue = props.boundFieldsFormData[fieldProp]
    const originalValue = originalBoundFieldsFormData.value[fieldProp]

    if (currentValue !== originalValue) {
      return true
    }
  }

  return false
}

// 处理确认
const handleConfirm = () => {
  emit('confirm')
}

// 处理关闭
const handleClose = async () => {
  if (hasFieldBindingChanges()) {
    try {
      await ElMessageBox.confirm(
        '字段绑定的修改还未保存，确定要关闭吗？',
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
      )
      // 恢复原始状态
      emit('update:boundFields', JSON.parse(JSON.stringify(originalBoundFields.value)))
      emit('update:boundFieldsFormData', JSON.parse(JSON.stringify(originalBoundFieldsFormData.value)))
      dialogVisible.value = false
    } catch {
      // 用户取消，不关闭弹窗
    }
  } else {
    dialogVisible.value = false
  }
}

// 弹窗关闭后的处理
const handleClosed = () => {
  emit('closed')
}

// 监听弹窗打开，保存原始状态
watch(() => props.modelValue, (newVal) => {
  if (newVal) {
    originalBoundFields.value = JSON.parse(JSON.stringify(props.boundFields))
    originalBoundFieldsFormData.value = JSON.parse(JSON.stringify(props.boundFieldsFormData))
    // 加载字段列表和分组列表
    loadFieldList()
    loadFieldGroupList()
  }
})

onMounted(() => {
  if (props.modelValue) {
    loadFieldList()
    loadFieldGroupList()
  }
})

onBeforeUnmount(() => {
  stopAutoScroll()
  document.removeEventListener('dragover', handleGlobalDragOver)
})

defineExpose({
  fieldDialogRef
})
</script>

<style scoped lang="scss">
.field-binding-dialog-content {
  display: flex;
  flex-direction: row;
  gap: 36px;
  height: 600px;
  min-height: 0;
}

.field-binding-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  max-width: 50%;
}

.field-binding-content {
  flex: 1;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
}

.template-model-field-pool {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  max-width: 50%;
}

.panel-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  
  :deep(.el-card__body) {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
  }
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  
  .card-title {
    font-size: 16px;
    font-weight: 500;
    color: #303133;
  }
  
  .card-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }
}

.model-search-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s ease;
  
  &.is-expanded {
    .model-search-input {
      max-width: 200px;
    }
  }
  
  .model-search-toggle {
    flex-shrink: 0;
  }
}

.field-pool-container {
  min-height: 200px;
}

.field-item {
  display: flex;
  align-items: center;
  padding: 12px;
  padding-right: 45px;
  margin-bottom: 8px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  background: #fff;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    border-color: #409eff;
    background: #f5f7fa;
  }
  
  &.group-item {
    flex-direction: column;
    align-items: flex-start;
    padding: 12px;
    background: #f9fafb;
    border: 1px dashed #dcdfe6;
    
    &.is-drag-over {
      border-color: #409eff;
      background: #ecf5ff;
    }
  }
  
  &.add-group-item {
    border-style: dashed;
    border-color: #dcdfe6;
    background: #fafafa;
    justify-content: center;
    
    &:hover {
      border-color: #409eff;
      background: #ecf5ff;
    }
  }
  
  &.field-item-wrapper {
    position: relative;
    
    .field-delete-btn {
      position: absolute;
      top: 4px;
      right: 10px;
      opacity: 0;
      transition: opacity 0.2s ease;
      z-index: 10;
      margin: 0;
      padding: 4px;
      min-height: auto;
      height: auto;
    }
    
    &:hover .field-delete-btn {
      opacity: 1;
    }
  }
  
  .field-delete-btn {
    margin-left: 8px;
    flex-shrink: 0;
  }
  
  .field-info {
    flex: 1;
    min-width: 0;
    
    .field-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 4px;
      
      .field-name {
        font-size: 14px;
        color: #303133;
        font-weight: 500;
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      
      .field-count {
        font-size: 12px;
        color: #909399;
      }
      
      .field-preview {
        flex: 1;
        min-width: 0;
      }
      
      .folder-icon {
        color: #409eff;
        font-size: 18px;
      }
    }
    
    .field-desc {
      font-size: 12px;
      color: #909399;
      margin-top: 4px;
      line-height: 1.4;
    }
  }
  
  .group-fields {
    width: 100%;
    margin-top: 8px;
    padding-left: 20px;
    
    .group-field-item {
      margin-bottom: 8px;
    }
  }
}

.field-item-wrapper.is-focused {
  border-color: #409eff;
  box-shadow: 0 0 0 1px rgba(64, 158, 255, 0.4);
  background: #ecf5ff;
  animation: field-focus-blink 0.6s ease-in-out 5;
}

@keyframes field-focus-blink {
  0% {
    background-color: #ffffff;
  }
  50% {
    background-color: #ecf5ff;
  }
  100% {
    background-color: #ffffff;
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
