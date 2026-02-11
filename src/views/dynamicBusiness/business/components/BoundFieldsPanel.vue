<template>
  <div
    class="field-binding-left"
    :class="{ 'is-drag-over': isDragOver }"
    @dragover.prevent="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop"
  >
    <!-- 顶部标题区域：不随内容滚动 -->
    <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 10px;border-bottom: 1px solid #e4e7ed;margin-bottom: 0px;">
      <h4 class="section-subtitle" style="margin: 9px;">
        已绑定字段
        <span v-if="boundFields.length > 0" style="font-size: 12px; color: #909399; margin-left: 10px;">可拖动调整字段顺序</span>
      </h4>
      <div style="display: flex; align-items: center; gap: 8px;">
        <!-- <el-button 
          v-if="localViewMode === 'edit' && modelId" 
          type="primary" 
          size="small" 
          :icon="Plus"
          @click="handleAddGroup"
        >
          新增分组
        </el-button> -->
        <el-radio-group v-model="localViewMode" size="small">
          <el-radio-button label="preview">预览模式</el-radio-button>
          <el-radio-button label="edit">编辑模式</el-radio-button>
        </el-radio-group>
      </div>
    </div>
    <!-- 内容区域：可滚动 -->
    <div class="bound-fields-scroll" ref="scrollContainerRef">
      <el-divider>模型字段分组</el-divider>
      <!-- 仅在没有模型且无字段、无分组时显示整页空白；有 modelId 时始终显示表单，以便先创建分组再拖字段 -->
      <div
        v-if="!modelId && boundFields.length === 0 && (!fieldGroups || fieldGroups.length === 0)"
        class="field-binding-empty"
        @dragover.prevent="handleDragOver"
        @drop="handleDrop"
      >
        <el-empty description="将右侧字段拖拽到此处进行绑定" />
      </div>
      <div v-else class="bound-fields-form">
        <!-- 分组列表 -->
        <div
          v-if="displayedFieldGroups.length > 0"
          ref="fieldGroupsContainerRef"
          class="field-groups-container"
          @dragover.prevent="handleGroupsContainerDragOver"
          @drop.prevent="handleGroupsContainerDrop"
        >
          <div
            v-for="group in displayedFieldGroups"
            :key="group.id"
            class="field-group-item"
            :class="{ 'is-dragging-group': draggedGroupId === Number(group.id) }"
            @dragover.prevent="handleGroupItemDragOver(group, $event)"
            @dragleave="handleGroupItemDragLeave(group, $event)"
            @drop.prevent="handleGroupItemDrop(group, $event)"
          >
            <!-- 放置区域视觉反馈：在分组上方 -->
            <div
              v-if="localViewMode === 'edit' && hoverGroupDropTargetId === Number(group.id) && hoverGroupDropPosition === 'before'"
              class="group-drop-zone group-drop-zone--before"
            >
              <span class="group-drop-zone-line" />
            </div>
            <div class="field-group-header" @click="toggleGroupExpanded(group.id)">
              <div
                class="field-group-title"
                :draggable="localViewMode === 'edit'"
                @dragstart="handleGroupDragStart(group, $event)"
                @dragend="handleGroupDragEnd"
              >
                <el-icon class="field-group-toggle-icon">
                  <component :is="isGroupExpanded(group.id) ? ArrowUp : ArrowDown" />
                </el-icon>
                <span class="group-color-indicator" :style="{ backgroundColor: group.color || '#409eff' }"></span>
                <span class="group-name">{{ group.name }}</span>
                <span v-if="getGroupFields(group.id).length > 0" class="group-field-count">
                  ({{ getGroupFields(group.id).length }})
                </span>
              </div>
              <div v-if="localViewMode === 'edit'" class="field-group-actions" @click.stop>
                <!-- <el-button
                  link
                  type="primary"
                  size="small"
                  :icon="Top"
                  :disabled="isFirstGroup(group)"
                  @click.stop="handleMoveGroupUp(group)"
                  title="上移"
                />
                <el-button
                  link
                  type="primary"
                  size="small"
                  :icon="Bottom"
                  :disabled="isLastGroup(group)"
                  @click.stop="handleMoveGroupDown(group)"
                  title="下移"
                /> -->
                <el-button
                  link
                  type="primary"
                  size="small"
                  :icon="Edit"
                  @click.stop="handleEditGroup(group)"
                  title="编辑分组"
                />
                <el-button
                  link
                  type="danger"
                  size="small"
                  :icon="Delete"
                  @click.stop="handleDeleteGroup(group)"
                  title="删除分组"
                />
              </div>
            </div>
            <el-collapse-transition>
              <div v-show="isGroupExpanded(group.id)" class="group-fields-list">
                <div
                  class="draggable-group-fields"
                  :class="{ 'is-drop-over': draggedOverGroupId === Number(group.id) }"
                  @dragover.prevent="handleGroupDragOver(Number(group.id), $event)"
                  @dragleave="handleGroupDragLeave(Number(group.id), $event)"
                  @drop="handleGroupDrop(Number(group.id), $event)"
                >
                  <el-form-item
                    v-for="fieldItem in groupFieldsMap[Number(group.id)]"
                    :key="fieldItem.id || fieldItem.field?.id"
                    :label="fieldItem.name || fieldItem.fieldName || fieldItem.field?.name || '未命名字段'"
                    :class="['bound-field-item', 'draggable-item', 'group-field-item', getGroupFieldHoverClass(Number(group.id), fieldItem)]"
                    style="background-color: #f5f7fa;padding: 10px 0;border-radius: 5px;"
                    :draggable="localViewMode === 'edit'"
                    @dragstart.stop="handleBoundFieldDragStart(fieldItem, $event)"
                    @dragend="handleBoundFieldDragEnd"
                    @dragover.prevent="handleGroupFieldDragOver(Number(group.id), fieldItem, $event)"
                    @drop.prevent="handleGroupFieldDrop(Number(group.id), fieldItem, $event)"
                    @click="handleFocusField(fieldItem)"
                  >
                    <template #label>
                      <div class="field-label">
                        <span class="field-name">{{ fieldItem.name || fieldItem.fieldName || fieldItem.field?.name || '未命名字段' }}</span>
                      </div>
                    </template>
                    <!-- 字段内容（复用原有字段渲染逻辑） -->
                    <div style="display: flex; align-items: center; width: 100%; gap: 8px;">
                      <div style="display: flex; align-items: center; flex: 1; gap: 8px;">
                        <DynamicFieldRenderer
                          v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                          :field="fieldItem"
                          :disabled="false"
                          :mode="localViewMode"
                          :placeholder="
                            fieldItem.isInherited
                              ? ''
                              : localViewMode === 'preview'
                                ? getPreviewPlaceholder(fieldItem)
                                : getEditPlaceholder(fieldItem)
                          "
                          style="flex: 1"
                        />
                      </div>
                      <div
                        v-if="localViewMode === 'edit'"
                        style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;"
                      >
                        <template v-if="!isBaseField(fieldItem)">
                          <el-checkbox
                            v-model="fieldItem.required"
                            class="required-checkbox"
                          >
                            必填
                          </el-checkbox>
                        </template>
                        <template v-else>
                          <span class="base-field-hint" style="width: 100px; font-size: 12px;line-height: 1.2;color: #909399;">基础字段<br>无需修改</span>
                        </template>
                        <el-button
                            link
                            type="danger"
                            size="small"
                            :icon="Delete"
                            class="field-unbind-btn-circle"
                            @click.stop="handleRemoveFieldFromGroup(fieldItem, group.id)"
                            title="从分组移除"
                          >移除</el-button>
                      </div>
                    </div>
                  </el-form-item>

                  <div
                    v-if="(groupFieldsMap[Number(group.id)] || []).length === 0"
                    class="group-empty"
                    @dragover.prevent="handleGroupDragOver(Number(group.id), $event)"
                    @drop.prevent="handleGroupDrop(Number(group.id), $event)"
                  >
                    <el-empty description="将字段拖拽到此分组" :image-size="60" />
                  </div>
                </div>
              </div>
            </el-collapse-transition>
            <!-- 放置区域视觉反馈：在分组下方 -->
            <div
              v-if="localViewMode === 'edit' && hoverGroupDropTargetId === Number(group.id) && hoverGroupDropPosition === 'after'"
              class="group-drop-zone group-drop-zone--after"
            >
              <span class="group-drop-zone-line" />
            </div>
          </div>
        </div>
        
        <!-- 新增分组按钮块 -->
        <div 
          v-if="localViewMode === 'edit' && modelId" 
          class="add-group-block"
          @click="handleAddGroup"
        >
          <el-icon class="add-group-icon"><Plus /></el-icon>
          <span class="add-group-text">新增分组</span>
        </div>
        
        <!-- 未分组的字段 -->
        <div v-if="localViewMode === 'edit' || getUngroupedFields().length > 0" class="ungrouped-fields-section">
          <el-divider>未分组</el-divider>
          <el-form
            :model="boundFieldsFormData"
            label-width="auto"
            class="bound-fields-form-content"
          >
            <div
              class="draggable-bound-fields"
              @dragover.prevent="handleUngroupedDragOver($event)"
              @drop="handleUngroupedDrop($event)"
            >
            <!-- 别名字段（只读展示，不可操作） -->
            <el-form-item
              v-if="entityAlias"
              :label="`${entityAlias}名称`"
              class="bound-field-item alias-field-readonly"
              style="background-color: #f5f7fa;padding: 10px 0;border-radius: 5px;opacity: 0.7;cursor: default;"
            >
              <template #label>
                <div class="field-label">
                  <span class="field-name">{{ entityAlias }}名称</span>
                </div>
              </template>
              <div style="display: flex; align-items: center; width: 100%; gap: 8px;">
                <div style="display: flex; align-items: center; flex: 1; gap: 8px;">
                  <el-input
                    :value="boundFieldsFormData.name || ''"
                    disabled
                    :placeholder="`请输入${entityAlias}名称`"
                    style="flex: 1"
                  />
                </div>
                <div
                  v-if="localViewMode === 'edit'"
                  style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;"
                >
                  <span class="base-field-hint" style="width: 100px;">只读字段<br>不可操作</span>
                </div>
              </div>
            </el-form-item>
            
              <el-form-item
                v-for="fieldItem in ungroupedFields"
                :key="fieldItem.id || fieldItem.field?.id"
                :label="fieldItem.name || fieldItem.fieldName || fieldItem.field?.name || '未命名字段'"
                :class="['bound-field-item', 'draggable-item', 'ungrouped-field-item', getUngroupedFieldHoverClass(fieldItem)]"
                style="background-color: #f5f7fa;padding: 10px 0;border-radius: 5px;"
                :draggable="localViewMode === 'edit'"
                @dragstart.stop="handleBoundFieldDragStart(fieldItem, $event)"
                @dragend="handleBoundFieldDragEnd"
                @dragover.prevent="handleUngroupedFieldDragOver(fieldItem, $event)"
                @drop.prevent="handleUngroupedFieldDrop(fieldItem, $event)"
                @click="handleFocusField(fieldItem)"
              >
                <template #label>
                  <div class="field-label">
                    <span class="field-name">{{ fieldItem.name || fieldItem.fieldName || fieldItem.field?.name || '未命名字段' }}</span>
                  </div>
                </template>

                <!-- 统一渲染：不同类型只变“选择器/控件”，其余结构一致 -->
                <div style="display: flex; align-items: center; width: 100%; gap: 8px;">
                  <div style="display: flex; align-items: center; flex: 1; gap: 8px;">
                    <DynamicFieldRenderer
                      v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                      :field="fieldItem"
                      :disabled="false"
                      :mode="localViewMode"
                      :placeholder="
                        fieldItem.isInherited
                          ? ''
                          : localViewMode === 'preview'
                            ? getPreviewPlaceholder(fieldItem)
                            : getEditPlaceholder(fieldItem)
                      "
                      style="flex: 1"
                    />
                  </div>
                  <!-- 右侧固定区域：是否必填 + 解绑（仅编辑模式） -->
                  <div
                    v-if="localViewMode === 'edit'"
                    style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;"
                  >
                    <template v-if="!isBaseField(fieldItem)">
                      <el-checkbox
                        v-model="fieldItem.required"
                        class="required-checkbox"
                        :disabled="isBaseField(fieldItem)"
                      >
                        必填
                      </el-checkbox>
                      <el-button
                        circle
                        size="small"
                        :icon="Close"
                        class="field-unbind-btn-circle"
                        @click.stop="handleUnbindField(fieldItem.id || fieldItem.field?.id)"
                        title="解除绑定"
                        :disabled="isBaseField(fieldItem)"
                      />
                    </template>
                    <template v-else>
                      <span class="base-field-hint" style="width: 100px;">基础字段<br>无需修改</span>
                    </template>
                  </div>
                </div>

                <!-- 字段描述（仅在编辑模式下显示） -->
                <div
                  v-if="localViewMode === 'edit' && (fieldItem.description || fieldItem.field?.description)"
                  class="field-description"
                >
                  {{ fieldItem.description || fieldItem.field?.description }}
                </div>
              </el-form-item>

              <!-- <div
                v-if="getUngroupedFields().length === 0"
                class="group-empty"
                @dragover.prevent="handleUngroupedDragOver($event)"
                @drop="handleUngroupedDrop($event)"
              >
                <el-empty description="将分组内字段拖拽到此处取消分组" :image-size="60" />
              </div> -->
            </div>
        </el-form>
        </div>
      </div>
    </div>

    <!-- 分组编辑对话框 -->
    <el-dialog
      v-model="groupDialogVisible"
      :title="editingGroup ? '编辑分组' : '新增分组'"
      width="500px"
      @closed="handleGroupDialogClosed"
    >
      <el-form
        ref="groupFormRef"
        :model="groupFormData"
        :rules="groupFormRules"
        label-width="80px"
      >
        <el-form-item label="分组名称" prop="name">
          <el-input
            v-model="groupFormData.name"
            placeholder="请输入分组名称"
            clearable
          />
        </el-form-item>
        <el-form-item label="分组颜色" prop="color">
          <el-color-picker v-model="groupFormData.color" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="groupDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="groupSubmitting" @click="handleSaveGroup">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, reactive, watch, onBeforeUnmount } from 'vue'
import { Close, Plus, Edit, Delete, ArrowDown, ArrowUp, Top, Bottom } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { DynamicFieldRenderer } from './field'
import {
  listModelFieldGroups,
  createModelFieldGroup,
  updateModelFieldGroup,
  deleteModelFieldGroup,
  unassignFieldFromGroup,
  reorderGroupFields
} from '@/api/businessModels'

defineOptions({ name: 'BoundFieldsPanel' })

interface Props {
  boundFields: any[]
  boundFieldsFormData: Record<string, any>
  viewMode?: 'edit' | 'preview'
  isDragOver?: boolean
  // 父组件用于强制刷新“模型字段分组”配置的标记
  groupRefreshKey?: number
  draggedField?: any | null
  draggedTemplate?: any | null
  draggedModel?: any | null
  modelId?: number
  // 实体别名（用于显示别名字段）
  entityAlias?: string
}

const props = withDefaults(defineProps<Props>(), {
  viewMode: 'edit',
  isDragOver: false,
  groupRefreshKey: 0,
  draggedField: null,
  draggedTemplate: null,
  draggedModel: null,
  modelId: undefined,
  entityAlias: ''
})

// 给模板使用的别名（避免直接在模板里引用 props.xxx 触发类型推导异常）
const entityAlias = computed(() => props.entityAlias || '')

const emit = defineEmits<{
  'update:boundFields': [fields: any[]]
  'update:boundFieldsFormData': [data: Record<string, any>]
  'update:viewMode': [mode: 'edit' | 'preview']
  // 左侧“模型字段分组”拖拽：仅分组变更（避免触发父组件 batch-assign 自动同步）
  'grouping-change': [fields: any[]]
  // 分组移动完成后，让父组件从后端刷新 boundFields
  'refresh-bound-fields': []
  'unbind-field': [fieldId: number | string]
  'focus-field': [fieldId: number | string]
  'drag-over': [event: DragEvent]
  'drag-leave': [event: DragEvent]
  'drop': [event: DragEvent]
  // 从右侧字段库将“字段”直接拖拽到某个左侧分组时触发
  // 注意：此时字段可能尚未绑定到模型，由父组件负责完成“绑定 + 分组 + 排序”的整体流程
  'external-field-drop-to-group': [
    payload: { groupId: number; targetFieldId?: number; position?: 'before' | 'after' }
  ]
}>()

// 分组相关状态
const fieldGroups = ref<any[]>([])
const groupDialogVisible = ref(false)
const editingGroup = ref<any | null>(null)
const groupFormRef = ref()
const groupFormData = ref({
  name: '',
  color: '#409eff'
})
const groupFormRules = reactive({
  name: [{ required: true, message: '分组名称不能为空', trigger: 'blur' }]
})
const groupSubmitting = ref(false)

// 分组展开/折叠状态（默认展开）
const groupExpandedMap = reactive<Record<string, boolean>>({})

// 左侧拖拽用的可变数组（vuedraggable 跨列表拖拽需要 list 绑定到可变数组引用）
const groupFieldsMap = reactive<Record<number, any[]>>({})
const ungroupedFields = ref<any[]>([])
// ====== 原生拖拽（学习 FieldBindingDialog 的效果）======
const draggedBoundField = ref<any | null>(null)
const draggedOverGroupId = ref<number | null>(null)
// 分组内拖拽排序时的插入位置高亮
const hoverInsertGroupId = ref<number | null>(null)
const hoverInsertFieldId = ref<any | null>(null)
const hoverInsertPosition = ref<'before' | 'after' | null>(null)
// 未分组区域拖拽排序时的插入位置高亮
const hoverUngroupedFieldId = ref<any | null>(null)
const hoverUngroupedPosition = ref<'before' | 'after' | null>(null)
// 分组列表拖拽排序：当前拖拽的分组 id、放置目标分组 id 与位置
const draggedGroupId = ref<number | null>(null)
const hoverGroupDropTargetId = ref<number | null>(null)
const hoverGroupDropPosition = ref<'before' | 'after' | null>(null)

// 分组列表容器（用于容器级 dragover/drop 命中检测，避免必须拖到分组项上才触发换位）
const fieldGroupsContainerRef = ref<HTMLElement | null>(null)
// 自动滚动相关（仿照右侧字段库）
const scrollContainerRef = ref<HTMLElement | null>(null)
let autoScrollInterval: NodeJS.Timeout | null = null
const autoScrollSpeed = 10
const autoScrollThreshold = 50
const lastDragMouseY = ref<number | null>(null)

// 拖拽预览 DOM（仅显示字段名的蓝色块）
let dragPreviewEl: HTMLElement | null = null

const clearHoverInsert = () => {
  hoverInsertGroupId.value = null
  hoverInsertFieldId.value = null
  hoverInsertPosition.value = null
  hoverUngroupedFieldId.value = null
  hoverUngroupedPosition.value = null
}

const getScrollContainer = (): HTMLElement | null => {
  return scrollContainerRef.value
}

const handleGlobalDragOver = (event: DragEvent) => {
  if (event.clientY !== undefined) {
    lastDragMouseY.value = event.clientY
  }
}

/**
 * 创建拖拽预览元素：仅显示字段名称，蓝底白字
 */
const createDragPreview = (label: string) => {
  if (dragPreviewEl) {
    dragPreviewEl.remove()
    dragPreviewEl = null
  }
  const el = document.createElement('div')
  el.textContent = label || ''
  Object.assign(el.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    zIndex: '9999',
    padding: '4px 10px',
    background: '#409EFF',
    color: '#fff',
    borderRadius: '3px',
    fontSize: '12px',
    lineHeight: '20px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
    pointerEvents: 'none',
    whiteSpace: 'nowrap'
  } as CSSStyleDeclaration)
  document.body.appendChild(el)
  dragPreviewEl = el
  return el
}

const destroyDragPreview = () => {
  if (dragPreviewEl) {
    dragPreviewEl.remove()
    dragPreviewEl = null
  }
}

const startAutoScroll = () => {
  if (autoScrollInterval) {
    clearInterval(autoScrollInterval)
    autoScrollInterval = null
  }

  autoScrollInterval = setInterval(() => {
    // 只要有任意字段拖拽（左侧自身或右侧传入的拖拽字段/模板/模型），就允许自动滚动
    if (
      !draggedBoundField.value &&
      !props.draggedField &&
      !props.draggedTemplate &&
      !props.draggedModel
    ) {
      if (autoScrollInterval) {
        clearInterval(autoScrollInterval)
        autoScrollInterval = null
      }
      return
    }

    const scrollContainer = getScrollContainer()
    if (!scrollContainer || lastDragMouseY.value === null) return

    const rect = scrollContainer.getBoundingClientRect()
    const scrollTop = scrollContainer.scrollTop
    const scrollHeight = scrollContainer.scrollHeight
    const clientHeight = scrollContainer.clientHeight

    const mouseY = lastDragMouseY.value
    const relativeY = mouseY - rect.top

    let shouldScroll = false
    let scrollDirection = 0

    if (relativeY < autoScrollThreshold && scrollTop > 0) {
      shouldScroll = true
      scrollDirection = -1
    } else if (
      relativeY > rect.height - autoScrollThreshold &&
      scrollTop < scrollHeight - clientHeight
    ) {
      shouldScroll = true
      scrollDirection = 1
    }

    if (shouldScroll) {
      const distanceFromEdge =
        scrollDirection === -1 ? relativeY : rect.height - relativeY
      const scrollAmount = Math.max(
        1,
        Math.floor(
          ((autoScrollThreshold - distanceFromEdge) / autoScrollThreshold) *
            autoScrollSpeed
        )
      )
      scrollContainer.scrollTop += scrollDirection * scrollAmount
    }
  }, 16)
}

const stopAutoScroll = () => {
  if (autoScrollInterval) {
    clearInterval(autoScrollInterval)
    autoScrollInterval = null
  }
  lastDragMouseY.value = null
}

/**
 * 从当前拖拽状态（本地状态 + dataTransfer）解析出被拖拽字段的 ID
 */
const resolveDraggedFieldId = (event: DragEvent): any => {
  let fieldId: any = getFieldId(draggedBoundField.value)

  if (!fieldId && event.dataTransfer) {
    try {
      const data = event.dataTransfer.getData('application/bound-field')
      if (data) {
        fieldId = JSON.parse(data)?.id
      }
    } catch (e) {
      console.error('解析拖拽数据失败', e)
    }
  }

  return fieldId
}

// 本地状态
const localBoundFields = computed({
  get: () => props.boundFields,
  set: (value) => {
    // 更新排序
    value.forEach((field: any, index: number) => {
      field.sort = index + 1
    })
    emit('update:boundFields', value)
  }
})

const localViewMode = computed({
  get: () => props.viewMode,
  set: (value) => emit('update:viewMode', value)
})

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
// 注意：具体控件渲染、单位显示、枚举选项等逻辑已统一交给 DynamicFieldRenderer 处理

// 是否为基础字段（基础字段不允许设置必填/删除）
const isBaseField = (fieldItem: any) => {
  if (!fieldItem) return false

  const field = fieldItem.field || fieldItem

  const source = String(
    fieldItem.fieldSource ??
      fieldItem.source ??
      field?.fieldSource ??
      field?.source ??
      ''
  ).toUpperCase()

  const editable = (fieldItem.editable ?? field?.editable) as boolean | undefined
  const deletable = (fieldItem.removable ??
    fieldItem.deletable ??
    field?.removable ??
    field?.deletable) as boolean | undefined

  if (source === 'BASE' || source === 'SYSTEM' || source === 'BUILTIN') return true
  if (editable === false) return true
  if (deletable === false) return true
  // 说明：
  // 之前用 code（如 id/creator 等）做“基础字段”兜底判断，可能误伤业务自定义字段，导致拖拽被 move 拦截。
  // 现在只依据 fieldSource/source 及 editable/deletable 显式标记判断。
  return false
}

// 获取预览模式的占位符文本
const getPreviewPlaceholder = (fieldItem: any) => {
  const fieldType = getBoundFieldType(fieldItem)
  if (['ENUM', 'DATE', 'DATETIME'].includes(fieldType)) {
    return '请选择'
  }
  return '请输入'
}

// 获取编辑模式占位符
const getEditPlaceholder = (fieldItem: any) => {
  const fieldType = getBoundFieldType(fieldItem)
  if (['ENUM', 'DATE', 'DATETIME', 'ENTITY_REF', 'ENTITY_REF_MULTI', 'REF_Multi', 'BATCH_ENTITY_REF'].includes(fieldType)) {
    return '点击选择默认值'
  }
  return '点击输入默认值'
}

// 解除绑定字段
// 注意：真正的解除逻辑交给上层 FieldBindingDialog，
// 这里不再直接修改 boundFieldsFormData，避免触发一次 batch-assign 自动同步。
const handleUnbindField = (fieldId: number | string) => {
  emit('unbind-field', fieldId)
}

// 点击左侧已绑定字段时，通知父级滚动到字段池中的对应字段
const handleFocusField = (fieldItem: any) => {
  if (!fieldItem) return
  const fieldId = fieldItem.id || fieldItem.field?.id
  if (!fieldId) return
  emit('focus-field', fieldId)
}

// 拖拽处理
const handleDragOver = (event: DragEvent) => {
  if (localViewMode.value !== 'edit') return
  if (!props.draggedField && !props.draggedTemplate && !props.draggedModel) return
  event.preventDefault()
  event.stopPropagation()
  emit('drag-over', event)
}

const handleDragLeave = (event: DragEvent) => {
  // 检查 relatedTarget，避免移动到子元素时误触发
  const relatedTarget = event.relatedTarget as HTMLElement | null
  const currentTarget = event.currentTarget as HTMLElement | null
  if (relatedTarget && currentTarget?.contains(relatedTarget)) {
    return
  }
  emit('drag-leave', event)
}

const handleDrop = (event: DragEvent) => {
  event.preventDefault()
  event.stopPropagation()
  if (localViewMode.value !== 'edit') return
  emit('drop', event)
}

// ========== 分组相关方法 ==========

// 加载分组列表
const loadFieldGroups = async () => {
  if (!props.modelId) return
  try {
    const res: any = await listModelFieldGroups(props.modelId)
    const list = Array.isArray(res) ? res : (res?.data || res?.list || [])
    fieldGroups.value = [...list].sort((a: any, b: any) => Number(a?.sort ?? 0) - Number(b?.sort ?? 0))
  } catch (error) {
    console.error('获取分组列表失败', error)
    fieldGroups.value = []
  }
}

// 拖拽时展示的列表（仅用 fieldGroups，松手后才换位）
const displayedFieldGroups = computed(() => fieldGroups.value ?? [])

// 获取分组下的字段
const getGroupFields = (groupId: number) => groupFieldsMap[Number(groupId)] || []

// 获取未分组的字段
const getUngroupedFields = () => ungroupedFields.value

const getFieldId = (fieldItem: any) => fieldItem?.id ?? fieldItem?.field?.id

const handleBoundFieldDragStart = (fieldItem: any, event: DragEvent) => {
  if (localViewMode.value !== 'edit') return
  if (!fieldItem) return
  // 继承字段不允许拖拽修改分组（后端可能没有 assignment 记录，会 404）
  if (fieldItem?.isInherited) return

  draggedBoundField.value = fieldItem

  // 自定义拖拽预览：只显示字段名称，蓝底白字
  const fieldLabel =
    fieldItem.name ||
    fieldItem.fieldName ||
    fieldItem.field?.name ||
    '未命名字段'
  if (event.dataTransfer) {
    const preview = createDragPreview(fieldLabel)
    // 使用元素中心作为光标位置
    const offsetX = preview.offsetWidth / 2
    const offsetY = preview.offsetHeight / 2
    event.dataTransfer.setDragImage(preview, offsetX, offsetY)
  }
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData(
      'application/bound-field',
      JSON.stringify({
        id: getFieldId(fieldItem)
      })
    )
  }
  if (event.clientY !== undefined) {
    lastDragMouseY.value = event.clientY
  }
  document.addEventListener('dragover', handleGlobalDragOver)
  startAutoScroll()
}

const handleBoundFieldDragEnd = () => {
  draggedOverGroupId.value = null
  clearHoverInsert()
  // 延迟清理，避免 drop 里还需要读取 draggedBoundField
  setTimeout(() => {
    draggedBoundField.value = null
    destroyDragPreview()
  }, 50)
  stopAutoScroll()
  document.removeEventListener('dragover', handleGlobalDragOver)
}

const handleGroupDragOver = (groupId: number, event: DragEvent) => {
  // 分组拖拽排序时，不把分组高亮为字段放置目标
  if (event.dataTransfer?.types?.includes('application/field-group')) return
  const isDraggingBoundField = event.dataTransfer?.types?.includes('application/bound-field')
  const isDraggingExternalField = event.dataTransfer?.types?.includes('application/field')
  // 只要是左侧自身字段拖拽，或者从右侧字段库拖拽字段过来，都需要高亮分组作为潜在目标
  if (!draggedBoundField.value && !isDraggingBoundField && !isDraggingExternalField) return
  event.preventDefault()
  event.stopPropagation()
  if (event.clientY !== undefined) {
    lastDragMouseY.value = event.clientY
  }
  draggedOverGroupId.value = groupId
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move'
  }
}

const handleGroupDragLeave = (groupId: number, event: DragEvent) => {
  const relatedTarget = event.relatedTarget as HTMLElement | null
  const currentTarget = event.currentTarget as HTMLElement | null
  if (relatedTarget && currentTarget?.contains(relatedTarget)) return
  if (draggedOverGroupId.value === groupId) {
    draggedOverGroupId.value = null
    clearHoverInsert()
  }
}

// ---------- 分组列表拖拽排序 ----------
const GROUP_DRAG_TYPE = 'application/field-group'

const handleGroupDragStart = (group: any, event: DragEvent) => {
  if (localViewMode.value !== 'edit') return
  if (!event.dataTransfer) return
  const gid = Number(group?.id)
  draggedGroupId.value = gid
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData(GROUP_DRAG_TYPE, String(gid))
  event.dataTransfer.setData('text/plain', '') // 部分浏览器需要
}

function handleGroupDragEnd() {
  draggedGroupId.value = null
  hoverGroupDropTargetId.value = null
  hoverGroupDropPosition.value = null
}

const handleGroupItemDragOver = (group: any, event: DragEvent) => {
  if (!event.dataTransfer?.types?.includes(GROUP_DRAG_TYPE)) return
  const targetGid = Number(group?.id)
  if (draggedGroupId.value === targetGid) return
  event.preventDefault()
  event.stopPropagation()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
  const el = event.currentTarget as HTMLElement | null
  if (!el) return
  const rect = el.getBoundingClientRect()
  const offsetY = event.clientY - rect.top
  const isAfter = offsetY > rect.height / 2
  hoverGroupDropTargetId.value = targetGid
  hoverGroupDropPosition.value = isAfter ? 'after' : 'before'
}

const handleGroupItemDragLeave = (_group: any, event: DragEvent) => {
  const relatedTarget = event.relatedTarget as HTMLElement | null
  const currentTarget = event.currentTarget as HTMLElement | null
  if (relatedTarget && currentTarget?.contains(relatedTarget)) return
  hoverGroupDropTargetId.value = null
  hoverGroupDropPosition.value = null
}

/** 执行分组换位并调用后端接口（供「落在分组项上」和「落在容器空隙」两种 drop 共用） */
const applyGroupReorder = async (
  sourceGid: number,
  targetGid: number,
  position: 'before' | 'after'
) => {
  if (sourceGid === targetGid || !props.modelId) return
  const list = [...(fieldGroups.value || [])]
  const fromIndex = list.findIndex((g: any) => Number(g?.id) === sourceGid)
  const toIndex = list.findIndex((g: any) => Number(g?.id) === targetGid)
  if (fromIndex < 0 || toIndex < 0) return
  const insertIndex = position === 'after' ? toIndex + 1 : toIndex
  handleGroupDragEnd()
  const [moved] = list.splice(fromIndex, 1)
  const newIndex = fromIndex < insertIndex ? insertIndex - 1 : insertIndex
  list.splice(newIndex, 0, moved)
  fieldGroups.value = list
  try {
    for (let i = 0; i < list.length; i++) {
      const g = list[i]
      await updateModelFieldGroup({
        modelId: props.modelId,
        id: g.id,
        name: g.name,
        color: g.color || '#409eff',
        sort: i + 1
      })
    }
    ElMessage.success('分组顺序已更新')
    await loadFieldGroups()
  } catch (e: any) {
    console.error('更新分组顺序失败', e)
    ElMessage.error(e?.message || '更新分组顺序失败')
    await loadFieldGroups()
  }
}

const handleGroupItemDrop = async (group: any, event: DragEvent) => {
  event.preventDefault()
  event.stopPropagation()
  const isGroupDrag =
    event.dataTransfer?.types?.includes(GROUP_DRAG_TYPE) || draggedGroupId.value != null
  if (!isGroupDrag) return
  const targetGid = Number(group?.id)
  const sourceGid = draggedGroupId.value
  if (sourceGid == null || sourceGid === targetGid || !props.modelId) {
    handleGroupDragEnd()
    return
  }
  const el = event.currentTarget as HTMLElement | null
  let position: 'before' | 'after' = 'before'
  if (el) {
    const rect = el.getBoundingClientRect()
    const offsetY = event.clientY - rect.top
    position = offsetY > rect.height / 2 ? 'after' : 'before'
  }
  await applyGroupReorder(sourceGid, targetGid, position)
}

/**
 * 分组列表容器的 dragover：用鼠标 Y 做命中检测，在「空隙」或任意分组区域都能设好落点，避免必须贴到高亮线才生效
 */
const handleGroupsContainerDragOver = (event: DragEvent) => {
  const isGroupDrag =
    event.dataTransfer?.types?.includes(GROUP_DRAG_TYPE) || draggedGroupId.value != null
  if (!isGroupDrag || draggedGroupId.value == null) return
  const container = fieldGroupsContainerRef.value
  if (!container) return
  const items = container.querySelectorAll('.field-group-item')
  const groups = displayedFieldGroups.value
  if (!groups?.length || items.length !== groups.length) return
  const clientY = event.clientY
  let targetGid: number | null = null
  let position: 'before' | 'after' = 'before'
  for (let i = 0; i < items.length; i++) {
    const rect = (items[i] as HTMLElement).getBoundingClientRect()
    if (clientY < rect.top + rect.height / 2) {
      targetGid = Number(groups[i]?.id)
      position = 'before'
      break
    }
    if (clientY <= rect.bottom) {
      targetGid = Number(groups[i]?.id)
      position = 'after'
      break
    }
  }
  if (targetGid == null) {
    targetGid = Number(groups[groups.length - 1]?.id)
    position = 'after'
  }
  if (targetGid === draggedGroupId.value) return
  event.preventDefault()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
  hoverGroupDropTargetId.value = targetGid
  hoverGroupDropPosition.value = position
}

/**
 * 分组列表容器的 drop：松手在容器（含空隙）时用最后一次 dragover 的落点执行换位
 */
const handleGroupsContainerDrop = async (event: DragEvent) => {
  event.preventDefault()
  const isGroupDrag =
    event.dataTransfer?.types?.includes(GROUP_DRAG_TYPE) || draggedGroupId.value != null
  if (!isGroupDrag) return
  const sourceGid = draggedGroupId.value
  const targetGid = hoverGroupDropTargetId.value
  const position = hoverGroupDropPosition.value
  if (sourceGid == null || targetGid == null || position == null) {
    handleGroupDragEnd()
    return
  }
  await applyGroupReorder(sourceGid, targetGid, position)
}

/**
 * 分组内某个字段上的 dragover，用于实时计算“插入前/后”的高亮位置
 */
const handleGroupFieldDragOver = (groupId: number, targetFieldItem: any, event: DragEvent) => {
  const isDraggingBoundField = event.dataTransfer?.types?.includes('application/bound-field')
  const isDraggingExternalField = event.dataTransfer?.types?.includes('application/field')
  // 分组内字段上方，只要是内部字段或外部字段，都允许作为潜在 drop 目标，用于高亮提示
  if (!draggedBoundField.value && !isDraggingBoundField && !isDraggingExternalField) return
  event.preventDefault()
  event.stopPropagation()
  if (event.clientY !== undefined) {
    lastDragMouseY.value = event.clientY
  }

  const gid = Number(groupId)
  const targetId = getFieldId(targetFieldItem)
  if (!targetId) return

  const el = event.currentTarget as HTMLElement | null
  if (!el) return

  const rect = el.getBoundingClientRect()
  const offsetY = event.clientY - rect.top
  const isAfter = offsetY > rect.height / 2

  hoverInsertGroupId.value = gid
  hoverInsertFieldId.value = targetId
  hoverInsertPosition.value = isAfter ? 'after' : 'before'
}

/**
 * 未分组区域内某个字段项上的 dragover：用于计算“插入前/后”的高亮位置
 * 仅在“拖拽源本身位于未分组区域”时生效，避免和“从分组拖到未分组取消分组”的逻辑冲突
 */
const handleUngroupedFieldDragOver = (targetFieldItem: any, event: DragEvent) => {
  const isDraggingBoundField = event.dataTransfer?.types?.includes('application/bound-field')
  if (!draggedBoundField.value && !isDraggingBoundField) return

  const fieldId: any = resolveDraggedFieldId(event)
  if (!fieldId) return

  // 仅当拖拽源本身就在未分组区域时，才启用“排序高亮”逻辑
  const isFromUngrouped = ungroupedFields.value.some(
    (f: any) => getFieldId(f) === fieldId
  )
  if (!isFromUngrouped) return

  event.preventDefault()
  event.stopPropagation()
  if (event.clientY !== undefined) {
    lastDragMouseY.value = event.clientY
  }

  const targetId = getFieldId(targetFieldItem)
  if (!targetId) return

  const el = event.currentTarget as HTMLElement | null
  if (!el) return

  const rect = el.getBoundingClientRect()
  const offsetY = event.clientY - rect.top
  const isAfter = offsetY > rect.height / 2

  hoverUngroupedFieldId.value = targetId
  hoverUngroupedPosition.value = isAfter ? 'after' : 'before'
}

const persistGroupFieldOrder = async (groupId: number, orderedFieldIds: any[]) => {
  if (!props.modelId) {
    ElMessage.error('模型ID不存在')
    return
  }

  // 去重，避免同一字段多次出现
  const uniqueIds: any[] = []
  const seen = new Set<any>()
  for (const id of orderedFieldIds) {
    if (id == null || seen.has(id)) continue
    seen.add(id)
    uniqueIds.push(id)
  }
  if (uniqueIds.length === 0) return

  try {
    // 一次性调用后端“重排分组字段顺序”接口，避免循环请求
    await reorderGroupFields(props.modelId, groupId, uniqueIds)
    ElMessage.success('字段分组更新成功')
    await loadFieldGroups()
    emit('refresh-bound-fields')
  } catch (error: any) {
    console.error(`更新分组 ${groupId} 字段顺序失败`, error)
    ElMessage.error(`字段分组更新失败: ${error?.message || '未知错误'}`)
  } finally {
    draggedBoundField.value = null
  }
}

/**
 * 分组整体区域的 Drop（未精确到字段项）：默认将字段移动/追加到该分组的最后
 */
const handleGroupDrop = async (groupId: number, event: DragEvent) => {
  event.preventDefault()
  // 分组拖拽排序：不在此处理，让事件冒泡到父级 field-group-item 的 handleGroupItemDrop
  if (event.dataTransfer?.types?.includes(GROUP_DRAG_TYPE)) return
  event.stopPropagation()
  draggedOverGroupId.value = null
  clearHoverInsert()

  if (localViewMode.value !== 'edit') return

  const isDraggingExternalField = event.dataTransfer?.types?.includes('application/field')
  const isDraggingBoundField = event.dataTransfer?.types?.includes('application/bound-field')

  // 从右侧字段库直接拖拽字段到某个分组整体区域：交给父组件处理“绑定 + 分组”，默认追加到分组末尾
  if (isDraggingExternalField && !isDraggingBoundField) {
    emit('external-field-drop-to-group', { groupId })
    return
  }

  const fieldId: any = resolveDraggedFieldId(event)
  if (!fieldId) return

  const currentList = groupFieldsMap[Number(groupId)] || []
  const currentIds = currentList.map((f: any) => getFieldId(f)).filter((id: any) => id != null)
  const idsWithoutDragged = currentIds.filter((id: any) => id !== fieldId)
  idsWithoutDragged.push(fieldId)

  await persistGroupFieldOrder(groupId, idsWithoutDragged)
}

/**
 * 在分组内某个具体字段项上方/下方释放，用于精细控制插入位置
 */
const handleGroupFieldDrop = async (groupId: number, targetFieldItem: any, event: DragEvent) => {
  event.preventDefault()
  // 分组拖拽排序：不在此处理，让事件冒泡到父级 field-group-item 的 handleGroupItemDrop
  if (event.dataTransfer?.types?.includes(GROUP_DRAG_TYPE)) return
  event.stopPropagation()
  draggedOverGroupId.value = null
  clearHoverInsert()

  if (localViewMode.value !== 'edit') return

  const isDraggingExternalField = event.dataTransfer?.types?.includes('application/field')
  const isDraggingBoundField = event.dataTransfer?.types?.includes('application/bound-field')

  const fieldId: any = resolveDraggedFieldId(event)
  if (!fieldId && !isDraggingExternalField) return

  const gid = Number(groupId)
  const currentList = groupFieldsMap[gid] || []
  const currentIds = currentList.map((f: any) => getFieldId(f)).filter((id: any) => id != null)

  const targetId = getFieldId(targetFieldItem)

  // 从右侧字段库直接拖拽字段到分组内“某个字段的前/后”：只把目标位置信息透传给父组件，
  // 由父组件完成“绑定 + 分组 + 排序”的整体流程
  if (isDraggingExternalField && !isDraggingBoundField) {
    let position: 'before' | 'after' = 'before'
    const el = event.currentTarget as HTMLElement | null
    if (el) {
      const rect = el.getBoundingClientRect()
      const offsetY = event.clientY - rect.top
      const isAfter = offsetY > rect.height / 2
      position = isAfter ? 'after' : 'before'
    }
    emit('external-field-drop-to-group', { groupId: gid, targetFieldId: targetId, position })
    return
  }

  const targetIndex = currentIds.indexOf(targetId)
  if (targetIndex === -1) {
    // 找不到目标字段，退化为整体区域 Drop 逻辑（追加到末尾）
    const idsWithoutDragged = currentIds.filter((id: any) => id !== fieldId)
    idsWithoutDragged.push(fieldId)
    await persistGroupFieldOrder(groupId, idsWithoutDragged)
    return
  }

  // 先移除被拖拽字段（如果本就在该分组中）
  const idsWithoutDragged = currentIds.filter((id: any) => id !== fieldId)

  // 通过鼠标相对位置判断是插入到目标字段“之前”还是“之后”
  const el = event.currentTarget as HTMLElement | null
  let insertIndex = targetIndex
  if (el) {
    const rect = el.getBoundingClientRect()
    const offsetY = event.clientY - rect.top
    const isAfter = offsetY > rect.height / 2
    insertIndex = isAfter ? targetIndex + 1 : targetIndex
  }

  if (insertIndex < 0) insertIndex = 0
  if (insertIndex > idsWithoutDragged.length) insertIndex = idsWithoutDragged.length

  idsWithoutDragged.splice(insertIndex, 0, fieldId)

  await persistGroupFieldOrder(groupId, idsWithoutDragged)
}

/**
 * 计算分组内字段项的插入高亮 class
 */
const getGroupFieldHoverClass = (groupId: number, fieldItem: any) => {
  const gid = Number(groupId)
  const fid = getFieldId(fieldItem)
  if (
    hoverInsertGroupId.value !== gid ||
    hoverInsertFieldId.value == null ||
    hoverInsertPosition.value == null ||
    fid == null ||
    hoverInsertFieldId.value !== fid
  ) {
    return ''
  }
  return hoverInsertPosition.value === 'before' ? 'is-insert-before' : 'is-insert-after'
}

/**
 * 计算未分组区域字段项的插入高亮 class
 */
const getUngroupedFieldHoverClass = (fieldItem: any) => {
  const fid = getFieldId(fieldItem)
  if (
    hoverUngroupedFieldId.value == null ||
    hoverUngroupedPosition.value == null ||
    fid == null ||
    hoverUngroupedFieldId.value !== fid
  ) {
    return ''
  }
  return hoverUngroupedPosition.value === 'before' ? 'is-insert-before' : 'is-insert-after'
}

const handleUngroupedDragOver = (event: DragEvent) => {
  const isDraggingFromData = event.dataTransfer?.types?.includes('application/bound-field')
  if (!draggedBoundField.value && !isDraggingFromData) return

  // 如果拖拽源本身就在未分组区域，则具体的“插入位置”命中检测交由单个字段项处理，
  // 容器级 dragover 不再拦截，避免影响未分组内部排序
  const fieldId: any = resolveDraggedFieldId(event)
  if (
    fieldId &&
    ungroupedFields.value.some((f: any) => getFieldId(f) === fieldId)
  ) {
    return
  }

  event.preventDefault()
  if (event.clientY !== undefined) {
    lastDragMouseY.value = event.clientY
  }
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move'
  }
}

/**
 * 未分组区域整体 Drop（容器空白处）：
 * - 从分组拖过来：执行“取消分组”逻辑
 * - 从未分组内部拖拽到容器空白处：不改变顺序
 */
const handleUngroupedDrop = async (event: DragEvent) => {
  event.preventDefault()
  event.stopPropagation()

  if (localViewMode.value !== 'edit') return

  const fieldId: any = resolveDraggedFieldId(event)
  if (!fieldId) return

  // 如果拖拽源本身就在未分组区域，落在容器空白处时不做排序调整
  const isFromUngrouped = ungroupedFields.value.some(
    (f: any) => getFieldId(f) === fieldId
  )
  if (isFromUngrouped) {
    return
  }

  try {
    await unassignFieldFromGroup(props.modelId, fieldId)
    // ElMessage.success('字段已取消分组')
    await loadFieldGroups()
    emit('refresh-bound-fields')
  } catch (error: any) {
    console.error(`字段 ${fieldId} 从分组移除失败`, error)
    ElMessage.error(`字段分组更新失败: ${error?.message || '未知错误'}`)
  } finally {
    draggedBoundField.value = null
  }
}

/**
 * 按给定的未分组字段 ID 顺序，重排整个 boundFields 列表（仅调整未分组字段之间的顺序）
 */
const persistUngroupedOrder = (orderedFieldIds: any[]) => {
  // 去重
  const uniqueIds: any[] = []
  const seen = new Set<any>()
  for (const id of orderedFieldIds) {
    if (id == null || seen.has(id)) continue
    seen.add(id)
    uniqueIds.push(id)
  }
  if (uniqueIds.length === 0) return

  const all = Array.isArray(props.boundFields) ? props.boundFields.slice() : []

  // 建立 fieldId -> 字段对象 的映射
  const idToField = new Map<any, any>()
  all.forEach((f: any) => {
    const fid = getFieldId(f)
    if (fid != null && !idToField.has(fid)) {
      idToField.set(fid, f)
    }
  })

  const orderedUngroupedFields: any[] = []
  uniqueIds.forEach((id) => {
    const f = idToField.get(id)
    if (f) {
      orderedUngroupedFields.push(f)
    }
  })

  const orderedIdSet = new Set(uniqueIds)
  const newAll: any[] = []
  let insertIndex = 0

  // 遍历原始 boundFields：遇到“未分组字段”时，按新的顺序依次替换；其余字段保持原位置
  all.forEach((field: any) => {
    const fid = getFieldId(field)
    if (fid != null && orderedIdSet.has(fid)) {
      const next = orderedUngroupedFields[insertIndex++]
      if (next) {
        newAll.push(next)
      }
    } else {
      newAll.push(field)
    }
  })

  // 通过本地计算属性触发 sort 更新及 v-model 同步
  localBoundFields.value = newAll
}

/**
 * 未分组区域内某个具体字段项上方/下方释放：用于精细控制未分组字段的插入位置
 */
const handleUngroupedFieldDrop = async (targetFieldItem: any, event: DragEvent) => {
  event.preventDefault()
  event.stopPropagation()
  clearHoverInsert()

  if (localViewMode.value !== 'edit') return

  const fieldId: any = resolveDraggedFieldId(event)
  if (!fieldId) return

  const currentIds = (ungroupedFields.value || [])
    .map((f: any) => getFieldId(f))
    .filter((id: any) => id != null)

  if (!currentIds.length) return

  const isFromUngrouped = currentIds.includes(fieldId)

  // 从分组拖到未分组某个字段附近：仍按“取消分组”处理（顺序由后续刷新决定）
  if (!isFromUngrouped) {
    if (!props.modelId) {
      ElMessage.error('模型ID不存在')
      return
    }
    try {
      await unassignFieldFromGroup(props.modelId, fieldId)
      await loadFieldGroups()
      emit('refresh-bound-fields')
    } catch (error: any) {
      console.error(`字段 ${fieldId} 从分组移除失败`, error)
      ElMessage.error(`字段分组更新失败: ${error?.message || '未知错误'}`)
    } finally {
      draggedBoundField.value = null
    }
    return
  }

  const targetId = getFieldId(targetFieldItem)
  if (!targetId) return

  let targetIndex = currentIds.indexOf(targetId)
  if (targetIndex === -1) {
    const idsWithoutDragged = currentIds.filter((id: any) => id !== fieldId)
    idsWithoutDragged.push(fieldId)
    persistUngroupedOrder(idsWithoutDragged)
    return
  }

  const idsWithoutDragged = currentIds.filter((id: any) => id !== fieldId)

  const el = event.currentTarget as HTMLElement | null
  let insertIndex = targetIndex
  if (el) {
    const rect = el.getBoundingClientRect()
    const offsetY = event.clientY - rect.top
    const isAfter = offsetY > rect.height / 2
    insertIndex = isAfter ? targetIndex + 1 : targetIndex
  }

  if (insertIndex < 0) insertIndex = 0
  if (insertIndex > idsWithoutDragged.length) insertIndex = idsWithoutDragged.length

  idsWithoutDragged.splice(insertIndex, 0, fieldId)

  persistUngroupedOrder(idsWithoutDragged)
}

const syncLeftListsFromBoundFields = () => {
  const all = Array.isArray(props.boundFields) ? props.boundFields : []
  const groups = Array.isArray(fieldGroups.value) ? fieldGroups.value : []

  const validGroupIds = new Set<number>()
  for (const g of groups) {
    const gid = Number(g?.id)
    if (Number.isFinite(gid)) validGroupIds.add(gid)
  }

  // 按“分组返回的 fields 列表”建立 fieldId -> groupId 的映射（优先级最高）
  // 兼容：如果后端没有返回 fields，则退化为使用 boundFields 里的 fieldGroupId
  const groupFieldIdSetMap = new Map<number, Set<any>>()
  const groupedFieldIdsByGroupConfig = new Set<any>()
  for (const g of groups) {
    const gid = Number(g?.id)
    if (!Number.isFinite(gid)) continue
    const refs = Array.isArray(g?.fields) ? g.fields : []
    const set = new Set<any>()
    refs.forEach((r: any) => {
      const fid = r?.fieldId
      if (fid != null) {
        set.add(fid)
        groupedFieldIdsByGroupConfig.add(fid)
      }
    })
    if (set.size > 0) groupFieldIdSetMap.set(gid, set)
  }
  const preferGroupConfig = groupFieldIdSetMap.size > 0

  // 清理已不存在的分组 key
  Object.keys(groupFieldsMap).forEach((k) => {
    const gid = Number(k)
    if (!validGroupIds.has(gid)) {
      delete (groupFieldsMap as any)[gid]
    }
  })

  // 重建分组字段列表（保持对象引用不变，仅重建数组引用）
  for (const g of groups) {
    const gid = Number(g?.id)
    if (!Number.isFinite(gid)) continue
    if (preferGroupConfig) {
      const set = groupFieldIdSetMap.get(gid) || new Set<any>()
      groupFieldsMap[gid] = all
        .filter((f: any) => {
          const fid = getFieldId(f)
          return fid != null && set.has(fid)
        })
        .slice()
        // 注意：分组内排序优先使用 group.fields 里的 sort（若缺失则退化为字段自身 sort）
        .sort((a: any, b: any) => {
          const afid = getFieldId(a)
          const bfid = getFieldId(b)
          const aref = (g?.fields || []).find((r: any) => r?.fieldId === afid)
          const bref = (g?.fields || []).find((r: any) => r?.fieldId === bfid)
          const as = Number(aref?.sort ?? a?.sort ?? 0)
          const bs = Number(bref?.sort ?? b?.sort ?? 0)
          return as - bs
        })
    } else {
      // 旧逻辑：使用 boundFields 自带的 fieldGroupId
      groupFieldsMap[gid] = all
        .filter((f: any) => Number(f?.fieldGroupId) === gid)
        .slice()
        .sort((a: any, b: any) => Number(a?.sort ?? 0) - Number(b?.sort ?? 0))
    }
  }

  // 计算当前已经在任何分组中的字段 ID 集合
  const groupedFieldIds = new Set<any>()
  if (preferGroupConfig) {
    groupedFieldIdsByGroupConfig.forEach((fid) => groupedFieldIds.add(fid))
  } else {
    for (const g of groups) {
      const gid = Number(g?.id)
      if (!Number.isFinite(gid)) continue
      const list = groupFieldsMap[gid] || []
      list.forEach((f: any) => {
        const fid = getFieldId(f)
        if (fid != null) {
          groupedFieldIds.add(fid)
        }
      })
    }
  }

  // 未分组字段：所有已绑定字段中，排除已经出现在任一分组里的字段
  ungroupedFields.value = all
    .filter((f: any) => {
      const fid = getFieldId(f)
      return fid != null && !groupedFieldIds.has(fid)
    })
    .slice()
    .sort((a: any, b: any) => Number(a?.sort ?? 0) - Number(b?.sort ?? 0))
}

// 分组展开/折叠控制
const isGroupExpanded = (groupId: number | string) => {
  const key = String(groupId)
  if (!(key in groupExpandedMap)) return true
  return groupExpandedMap[key] !== false
}

const toggleGroupExpanded = (groupId: number | string) => {
  const key = String(groupId)
  groupExpandedMap[key] = !isGroupExpanded(groupId)
}

// 新增分组
const handleAddGroup = () => {
  editingGroup.value = null
  groupFormData.value = {
    name: '',
    color: '#409eff'
  }
  groupDialogVisible.value = true
}

// 是否为首个分组
const isFirstGroup = (group: any) => {
  const list = fieldGroups.value || []
  return list.length > 0 && (list[0]?.id === group?.id)
}

// 是否为最后一个分组
const isLastGroup = (group: any) => {
  const list = fieldGroups.value || []
  return list.length > 0 && (list[list.length - 1]?.id === group?.id)
}

// 上移分组
const handleMoveGroupUp = async (group: any) => {
  const list = fieldGroups.value || []
  const idx = list.findIndex((g: any) => g?.id === group?.id)
  if (idx <= 0 || !props.modelId) return
  const prev = list[idx - 1]
  const sortA = Number(group?.sort ?? idx + 1)
  const sortB = Number(prev?.sort ?? idx)
  try {
    await updateModelFieldGroup({
      modelId: props.modelId,
      id: group.id,
      name: group.name,
      color: group.color || '#409eff',
      sort: sortB
    })
    await updateModelFieldGroup({
      modelId: props.modelId,
      id: prev.id,
      name: prev.name,
      color: prev.color || '#409eff',
      sort: sortA
    })
    ElMessage.success('已上移')
    await loadFieldGroups()
  } catch (e: any) {
    console.error('上移分组失败', e)
    ElMessage.error(e?.message || '上移分组失败')
  }
}

// 下移分组
const handleMoveGroupDown = async (group: any) => {
  const list = fieldGroups.value || []
  const idx = list.findIndex((g: any) => g?.id === group?.id)
  if (idx < 0 || idx >= list.length - 1 || !props.modelId) return
  const next = list[idx + 1]
  const sortA = Number(group?.sort ?? idx + 1)
  const sortB = Number(next?.sort ?? idx + 2)
  try {
    await updateModelFieldGroup({
      modelId: props.modelId,
      id: group.id,
      name: group.name,
      color: group.color || '#409eff',
      sort: sortB
    })
    await updateModelFieldGroup({
      modelId: props.modelId,
      id: next.id,
      name: next.name,
      color: next.color || '#409eff',
      sort: sortA
    })
    ElMessage.success('已下移')
    await loadFieldGroups()
  } catch (e: any) {
    console.error('下移分组失败', e)
    ElMessage.error(e?.message || '下移分组失败')
  }
}

// 编辑分组
const handleEditGroup = (group: any) => {
  editingGroup.value = group
  groupFormData.value = {
    name: group.name,
    color: group.color || '#409eff'
  }
  groupDialogVisible.value = true
}

// 保存分组
const handleSaveGroup = async () => {
  const valid = await groupFormRef.value?.validate()
  if (!valid) return

  if (!props.modelId) {
    ElMessage.error('模型ID不存在')
    return
  }

  groupSubmitting.value = true
  try {
    if (editingGroup.value) {
      // 更新分组
      await updateModelFieldGroup({
        modelId: props.modelId,
        id: editingGroup.value.id,
        name: groupFormData.value.name,
        color: groupFormData.value.color
      })
      ElMessage.success('更新分组成功')
    } else {
      // 创建分组
      await createModelFieldGroup({
        modelId: props.modelId,
        name: groupFormData.value.name,
        color: groupFormData.value.color
      })
      ElMessage.success('创建分组成功')
    }
    groupDialogVisible.value = false
    await loadFieldGroups()
  } catch (error: any) {
    console.error('保存分组失败', error)
    ElMessage.error(error?.message || '保存分组失败')
  } finally {
    groupSubmitting.value = false
  }
}

// 删除分组
const handleDeleteGroup = async (group: any) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除分组"${group.name}"吗？分组下的字段将变为未分组状态。`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    if (!props.modelId) {
      ElMessage.error('模型ID不存在')
      return
    }

    // 先移除分组下所有字段的分组关联
    const groupFields = getGroupFields(group.id)
    for (const field of groupFields) {
      try {
        await unassignFieldFromGroup(props.modelId, field.id || field.field?.id)
        // 更新本地数据
        field.fieldGroupId = null
      } catch (error) {
        console.error(`移除字段 ${field.id} 的分组关联失败`, error)
      }
    }

    // 删除分组
    await deleteModelFieldGroup(props.modelId, group.id)
    ElMessage.success('删除分组成功')
    await loadFieldGroups()
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除分组失败', error)
      ElMessage.error(error?.message || '删除分组失败')
    }
  }
}

// 分组对话框关闭
const handleGroupDialogClosed = () => {
  groupFormRef.value?.resetFields()
  editingGroup.value = null
  groupFormData.value = {
    name: '',
    color: '#409eff'
  }
}

// 从分组移除字段
const handleRemoveFieldFromGroup = async (fieldItem: any, _groupId: number) => {
  if (!props.modelId) {
    ElMessage.error('模型ID不存在')
    return
  }

  try {
    await unassignFieldFromGroup(props.modelId, fieldItem.id || fieldItem.field?.id)
    ElMessage.success('已从分组移除字段')
    // 关键：当前分组展示优先使用 group.fields（来自 listModelFieldGroups 返回），
    // 仅修改 fieldItem.fieldGroupId 不能立即让 UI 从分组中移除。
    // 因此这里刷新分组列表 + 让父组件刷新 boundFields，确保 UI 立即同步。
    await loadFieldGroups()
    emit('refresh-bound-fields')
  } catch (error: any) {
    console.error('从分组移除字段失败', error)
    ElMessage.error(error?.message || '从分组移除字段失败')
  }
}

// 监听modelId变化，加载分组
watch(() => props.modelId, (newVal) => {
  if (newVal) {
    loadFieldGroups()
  } else {
    fieldGroups.value = []
  }
}, { immediate: true })

// 监听父组件传入的 groupRefreshKey，每次变更时强制重新拉取一次“模型字段分组”配置
watch(
  () => props.groupRefreshKey,
  (newVal, oldVal) => {
    if (newVal === oldVal) return
    if (!props.modelId) return
    loadFieldGroups()
  }
)

// props.boundFields / 分组列表变化时，重建左侧可拖拽数组
watch([() => props.boundFields, () => fieldGroups.value], () => {
  syncLeftListsFromBoundFields()
}, { deep: true, immediate: true })

onBeforeUnmount(() => {
  stopAutoScroll()
  document.removeEventListener('dragover', handleGlobalDragOver)
})
</script>

<style scoped lang="scss">
.field-binding-left {
  flex: 1;
  border: 1px dashed #dcdfe6;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  padding: 12px;
  transition: all 0.2s ease;
  overflow: hidden;
  min-height: 0;
  height: 100%;
  // width: 600px;
}

.bound-fields-scroll {
  flex: 1;
  min-height: 0;
  margin-top: 8px;
  overflow-y: auto;
  overflow-x: hidden;
}

.field-binding-left.is-drag-over {
  border-color: #409eff;
  background: #ecf5ff;
}

.field-binding-empty {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 8px;
  
  :deep(.el-empty) {
    pointer-events: none; /* 让拖放事件穿透到父级 div，保证 @drop 能触发 */
    padding: 12px 0;
    flex-shrink: 1;
    min-height: 0;
    
    .el-empty__image {
      width: 50px;
      height: 50px;
      margin-bottom: 8px;
      flex-shrink: 0;
    }
    
    .el-empty__description {
      font-size: 12px;
      color: #909399;
      margin-top: 0;
      line-height: 1.4;
    }
  }
}

.bound-fields-form {
  width: 100%;
  display: flex;
  flex-direction: column;
  
  .section-subtitle {
    font-size: 16px;
    font-weight: 500;
    color: #303133;
    margin: 0 0 16px 0;
  }
  
  .bound-fields-form-content {
    :deep(.el-form-item) {
      margin-bottom: 20px;
    }
    
    :deep(.bound-field-item .el-form-item__label) {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: nowrap;
      overflow: hidden;
      
      &::before {
        display: none !important;
      }
    }
    
    :deep(.el-form-item__label) {
      .required-mark {
        color: var(--el-color-primary) !important;
        font-size: 14px !important;
        margin-right: 4px !important;
        flex-shrink: 0 !important;
      }
    }
    
    .required-checkbox {
      margin-right: 0;
      flex-shrink: 0;
      white-space: nowrap;
      margin-right: 15px;
      
      :deep(.el-checkbox__label) {
        font-size: 12px;
        padding-left: 4px;
      }
      
      :deep(.el-checkbox__input) {
        .el-checkbox__inner {
          width: 16px;
          height: 16px;
          border-radius: 3px;
        }
      }
    }
    
    .required-mark {
      font-size: 14px !important;
      margin-right: 4px !important;
      flex-shrink: 0 !important;
    }
    
    .field-name {
      font-size: 14px;
      color: #303133;
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      min-width: 0;
    }

    .field-label {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      min-width: 0;
    }

    .base-field-hint {
      margin-top: 2px;
      font-size: 12px;
      line-height: 1.2;
      color: #909399;
      white-space: normal;
    }
    
    .inherited-tag {
      flex-shrink: 0;
      white-space: nowrap;
    }
    
    .field-unbind-btn-circle {
      flex-shrink: 0;
      border: 1px solid #dcdfe6;
      color: #606266;
      
      &:hover {
        border-color: var(--el-color-danger);
        color: var(--el-color-danger);
        background-color: #fef0f0;
      }
      
      :deep(.el-icon) {
        font-size: 14px;
      }
    }
    
    .field-description {
      font-size: 12px;
      color: #909399;
      margin-top: 4px;
      line-height: 1.4;
    }
    
    .unit-text {
      font-size: 14px;
      color: #606266;
      margin-left: 8px;
      white-space: nowrap;
      flex-shrink: 0;
    }
  }
  
  .draggable-bound-fields {
    .draggable-item {
      transition: all 0.3s ease;
      cursor: move;
      
      &:hover {
        background-color: #f5f7fa;
      }
    }
  }
}

:deep(.sortable-ghost) {
  /* 目标列表“预览占位块”：直接隐藏，拖拽过程中不出现预览 */
  display: none !important;
}

:deep(.sortable-drag) {
  opacity: 0.8;
}

/* 拖拽中不隐藏占位项（用 opacity:0 即可），否则源列表会塌陷 */

// 分组相关样式
.field-groups-container {
  margin-bottom: 0px;
}

.field-group-item {
  margin-bottom: 16px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  transition: all 0.2s ease;
  overflow: visible;
  background: #ffffff;
  position: relative;

  &.is-dragging-group {
    opacity: 0.5;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  }

  /* 分组之间的放置区域：高亮条 + 中线，明确“插入到该分组上/下” */
  .group-drop-zone {
    position: absolute;
    left: 0;
    right: 0;
    height: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(var(--el-color-primary-rgb), 0.08);
    z-index: 2;
    pointer-events: none;
  }
  .group-drop-zone--before {
    top: -7px;
  }
  .group-drop-zone--after {
    bottom: -7px;
  }
  .group-drop-zone-line {
    display: block;
    width: 100%;
    height: 3px;
    background: var(--el-color-primary);
    border-radius: 2px;
    box-shadow: 0 0 6px rgba(var(--el-color-primary-rgb), 0.4);
  }

  .field-group-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 12px;
    border-bottom: 1px solid #e4e7ed;
    background: #fafafa;
    cursor: pointer;

    .field-group-title {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      cursor: grab;
      user-select: none;
      &:active {
        cursor: grabbing;
      }

      .field-group-drag-handle {
        color: #909399;
        flex-shrink: 0;
      }
      .field-group-toggle-icon {
        color: #606266;
        flex-shrink: 0;
      }

      .group-color-indicator {
        width: 12px;
        height: 12px;
        border-radius: 50%;
        flex-shrink: 0;
      }

      .group-name {
        font-size: 14px;
        font-weight: 500;
        color: #303133;
      }

      .group-field-count {
        font-size: 12px;
        color: #909399;
      }
    }

    .field-group-actions {
      display: flex;
      align-items: center;
      gap: 4px;
    }
  }

  .group-fields-list {
    padding: 12px;
    background: #ffffff;
  }

  .draggable-group-fields.is-drop-over {
    outline: 1px dashed #409eff;
    outline-offset: 2px;
    border-radius: 4px;
  }

  .group-empty {
    padding: 20px;
    text-align: center;
  }

  .group-field-item {
    margin-bottom: 12px;
    padding-left: 16px;
    border-left: 2px solid #e4e7ed;
    position: relative;
  }

  /* 分组内拖拽排序时的插入位置提示线 */
  .group-field-item.is-insert-before::before,
  .group-field-item.is-insert-after::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    height: 3px;
    background-color: #409eff;
    box-shadow: 0 0 0 1px rgba(64, 158, 255, 0.5);
    z-index: 2;
  }

  .group-field-item.is-insert-before::before {
    top: -2px;
  }

  .group-field-item.is-insert-after::after {
    bottom: -2px;
  }
}

/* 空分组/空未分组：确保有可投放高度 */
.draggable-group-fields,
.draggable-bound-fields {
  min-height: 60px;
}

/* 未分组区 footer 的空态（不在 .field-group-item 内） */
.group-empty {
  padding: 20px;
  text-align: center;
}

/* 让 group-empty / field-binding-empty 内的 el-empty 不拦截拖放，事件落到父级带 @drop 的 div */
.group-empty :deep(.el-empty) {
  pointer-events: none;
}

.ungrouped-fields-section {
  margin-top: 0px;
}

/* 未分组字段项：拖拽排序时的插入位置提示线 */
.ungrouped-field-item {
  position: relative;
}
.ungrouped-field-item.is-insert-before::before,
.ungrouped-field-item.is-insert-after::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  height: 3px;
  background-color: #409eff;
  box-shadow: 0 0 0 1px rgba(64, 158, 255, 0.5);
  z-index: 2;
}
.ungrouped-field-item.is-insert-before::before {
  top: -2px;
}
.ungrouped-field-item.is-insert-after::after {
  bottom: -2px;
}

/* 别名字段样式：完全只读，不可操作 */
.alias-field-readonly {
  pointer-events: none;
  user-select: none;
}
.alias-field-readonly * {
  pointer-events: none;
  cursor: default !important;
}

.add-group-block {
  width: 100%;
  padding: 16px;
  margin-bottom: 16px;
  border: 1px dashed #dcdfe6;
  border-radius: 6px;
  background: #fafafa;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    border-color: #409eff;
    background: #ecf5ff;
    color: #409eff;
  }

  .add-group-icon {
    font-size: 18px;
  }

  .add-group-text {
    font-size: 14px;
    color: #606266;
  }

  &:hover .add-group-text {
    color: #409eff;
  }
}

:deep(.sortable-fallback) {
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.15);
}
</style>
