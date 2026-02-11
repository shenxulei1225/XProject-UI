<template>
  <el-dialog
    v-model="dialogVisible"
    title="字段绑定"
    width="80%"
    class="field-binding-dialog"
    top="5vh"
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
            :group-refresh-key="groupRefreshKey"
            :dragged-field="draggedField"
            :dragged-template="props.draggedTemplate"
            :dragged-model="props.draggedModel"
            :model-id="props.modelId"
            :entity-alias="props.entityAlias"
            @update:bound-fields="handleUpdateBoundFields"
            @grouping-change="handleGroupingChange"
            @refresh-bound-fields="handleRefreshBoundFields"
            @update:bound-fields-form-data="handleUpdateBoundFieldsFormData"
            @update:view-mode="handleUpdateViewMode"
            @unbind-field="handleUnbindField"
            @focus-field="handleFocusFieldFromBound"
            @drag-over="handleBindingDragOver"
            @drag-leave="handleBindingDragLeave"
            @drop="handleBindingDrop"
            @external-field-drop-to-group="handleExternalFieldDropToGroup"
          />
        </div>
      </div>

      <!-- 右侧：字段池 -->
      <div class="template-model-field-pool">
        <el-card shadow="never" class="panel-card" ref="fieldPoolCardRef">
          <template #header>
            <div class="card-header">
              <div class="card-title">字段库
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

          <el-divider>字段库字段分组</el-divider>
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
                  <div class="field-name-wrap">
                    📁
                    <div class="field-name">{{ group.name }}</div>
                    <span v-if="fieldGroupFieldsMap[group.id]?.length" class="field-count">
                      ({{ fieldGroupFieldsMap[group.id].length }})
                    </span>
                  </div>
                  <div class="group-actions" @click.stop>
                    <el-button
                      type="primary"
                      link
                      size="small"
                      :icon="Edit"
                      class="group-edit-btn"
                      title="编辑分组"
                      circle
                      @click="handleEditFieldGroup(group)"
                    />
                    <el-button
                      type="danger"
                      link
                      size="small"
                      :icon="Delete"
                      class="group-delete-btn"
                      title="删除分组"
                      circle
                      @click="handleDeleteFieldGroup(group)"
                    />
                  </div>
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

  <!-- 添加/编辑分组弹窗 -->
  <el-dialog
    v-model="fieldGroupDialogVisible"
    :title="editingGroupId ? '编辑分组' : '添加分组'"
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
      <el-button type="primary" :loading="fieldGroupSubmitting" @click="handleSubmitFieldGroup">确定</el-button>
    </template>
  </el-dialog>

  <!-- ENTITY_REF 关联业务选择弹窗 -->
  <el-dialog
    v-model="entityRefBusinessDialogVisible"
    title="选择关联业务"
    width="480px"
  >
    <div style="padding: 8px 4px;">
      <p style="margin-bottom: 8px; font-size: 13px; color: #606266;">
        请选择该关联字段所关联的业务类型，用于后续实体选择弹窗。
      </p>
      <el-form label-width="100px">
        <el-form-item label="关联业务">
          <el-select
            v-model="selectedTargetBusinessType"
            placeholder="请选择关联业务"
            filterable
            clearable
            class="w-100"
          >
            <el-option
              v-for="item in targetBusinessList"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
      </el-form>
    </div>
    <template #footer>
      <el-button @click="handleCancelEntityRefBusiness">取 消</el-button>
      <el-button
        type="primary"
        :disabled="!selectedTargetBusinessType"
        @click="handleConfirmEntityRefBusiness"
      >
        确 定
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, reactive, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Delete, Search, Edit } from '@element-plus/icons-vue'
import * as FieldApi from '@/api/fields'
import { TemplateModelApi } from '@/api/template'
import { getBusinessList } from '@/api/system/businessPortal'
import { getModelFields, assignFieldsToModel, assignFieldToGroup, unassignFieldFromModel, listModelFieldGroups, reorderGroupFields } from '@/api/businessModels'
import BoundFieldsPanel from './BoundFieldsPanel.vue'
import FieldDialog from '../FieldDialog.vue'
import { DynamicFieldRenderer } from './field'


defineOptions({ name: 'FieldBindingDialog' })

interface Props {
  modelValue: boolean
  boundFields: any[]
  boundFieldsFormData: Record<string, any>
  modelId?: number
  templateId?: number
  draggedTemplate?: any | null
  draggedModel?: any | null
  /** 当前模型编码（来自 /system/business/models/get，用于 ENTITY_REF 回填 targetModelCode 时兜底） */
  modelCode?: string
  /** 实体别名（用于左侧未分组展示） */
  entityAlias?: string
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  boundFields: () => [],
  boundFieldsFormData: () => ({}),
  modelId: undefined,
  templateId: undefined,
  draggedTemplate: null,
  draggedModel: null,
  modelCode: '',
  entityAlias: ''
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'update:boundFields': [fields: any[]]
  'update:boundFieldsFormData': [data: Record<string, any>]
  'confirm': []
  'closed': []
}>()

// const message = useMessage() // 已弃用：此组件内统一使用 ElMessage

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
const editingGroupId = ref<number | null>(null)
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
// 用于通知左侧 BoundFieldsPanel 强制刷新“模型字段分组”配置
const groupRefreshKey = ref(0)

// ========== ENTITY_REF 关联业务选择弹窗相关状态 ==========
// 是否显示“选择关联业务”弹窗（在 ENTITY_REF 字段第一次拖入模型时触发）
const entityRefBusinessDialogVisible = ref(false)
// 当前正在配置的 ENTITY_REF 字段（来自字段库）
const pendingEntityRefField = ref<any | null>(null)
// 所有可选业务列表（与 FieldDialog 中用法保持一致）
const targetBusinessList = ref<Array<{ label: string; value: string | number }>>([])
// 当前为该字段选择的目标业务编码
const selectedTargetBusinessType = ref<string | number>('')

// 自动滚动相关
let autoScrollInterval: NodeJS.Timeout | null = null
const autoScrollSpeed = 10
const autoScrollThreshold = 50
const lastDragMouseY = ref<number | null>(null)

// 拖拽预览 DOM（仅显示字段名称的蓝色块）
let fieldDragPreviewEl: HTMLElement | null = null

const createFieldDragPreview = (label: string) => {
  if (fieldDragPreviewEl) {
    fieldDragPreviewEl.remove()
    fieldDragPreviewEl = null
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
  fieldDragPreviewEl = el
  return el
}

const destroyFieldDragPreview = () => {
  if (fieldDragPreviewEl) {
    fieldDragPreviewEl.remove()
    fieldDragPreviewEl = null
  }
}

// 原始数据（用于判断是否有改动）
const originalBoundFields = ref<any[]>([])
const originalBoundFieldsFormData = ref<Record<string, any>>({})

// ========== 实时同步（自动保存绑定字段）==========
const enableAutoSync = ref(false)
const syncing = ref(false)
let syncTimer: number | null = null
let lastSyncToastAt = 0

// 用于在 props 尚未刷新时，也能拿到最新值
const latestBoundFields = ref<any[]>([])
const latestBoundFieldsFormData = ref<Record<string, any>>({})

// 是否为基础字段（基础字段不需要写入 batch-assign 的 fieldAssignments）
// 与 BoundFieldsPanel.vue 保持一致：只依据 source/fieldSource 及 editable/deletable 显式标记判断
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

  if (source === 'BASE') return true
  if (editable === false) return true
  if (deletable === false) return true
  return false
}

const refreshLatestFromProps = () => {
  latestBoundFields.value = props.boundFields || []
  latestBoundFieldsFormData.value = props.boundFieldsFormData || {}
}

const scheduleSync = () => {
  if (!enableAutoSync.value) return
  if (!props.modelId) return
  if (!dialogVisible.value) return

  if (syncTimer) {
    window.clearTimeout(syncTimer)
    syncTimer = null
  }
  syncTimer = window.setTimeout(() => {
    void syncModelBindings()
  }, 300)
}

const buildModelFieldAssignments = (fields: any[], formData: Record<string, any>) => {
  // 基础字段不需要写入该接口：仅提交“可写字段”
  const writableFields = (fields || []).filter((f: any) => !isBaseField(f))

  // 确保 sort 连续、稳定（仅针对可写字段）
  const normalized = writableFields.map((f: any, idx: number) => ({ ...f, sort: f?.sort ?? idx + 1 }))
  normalized.forEach((f: any, idx: number) => {
    f.sort = idx + 1
  })

  return normalized
    .map((field: any) => {
      const fieldId = field.id || field.field?.id
      if (!fieldId) return null

      const prop = getBoundFieldProp(field)
      const defaultValue = field.isInherited
        ? (field.defaultValue ?? null)
        : (formData?.[prop] ?? field.defaultValue ?? null)

      const assignment: any = {
        fieldId,
        required: !!field.required,
        defaultValue,
        sort: field.sort || 0,
        isInherited: !!field.isInherited
      }

      const fieldType = getBoundFieldType(field)

      // ENUM：带上 options（后端若不需要会忽略）
      if (fieldType === 'ENUM') {
        const enumOptions = getBoundEnumOptions(field)
        if (enumOptions && enumOptions.length > 0) {
          assignment.options = JSON.stringify(enumOptions)
        }
      }

      // ENTITY_REF / BATCH_ENTITY_REF：在模型字段分配关系上记录目标业务类型和目标 Model 编码（用于后端解析和实体侧弹窗）
      if (fieldType === 'ENTITY_REF' || fieldType === 'BATCH_ENTITY_REF') {
        const tbt =
          field.targetBusinessType ??
          field.field?.targetBusinessType ??
          null
        let tmc: string | null =
          field.targetModelCode ??
          field.field?.targetModelCode ??
          null

        // 如果目标 Model 编码还不存在，则尝试从 refModelCodes 推导
        // refModelCodes 可能是 JSON 数组 ["modelCode"]，也可能是简单字符串或逗号分隔
        if (!tmc) {
          const rawRefCodes =
            field.refModelCodes ??
            field.field?.refModelCodes ??
            ''
          if (rawRefCodes && typeof rawRefCodes === 'string') {
            const trimmed = rawRefCodes.trim()
            try {
              if (trimmed.startsWith('[')) {
                // 优先按 JSON 数组解析
                const arr = JSON.parse(trimmed)
                if (Array.isArray(arr) && arr.length > 0 && arr[0] != null) {
                  tmc = String(arr[0]).trim()
                }
              } else {
                // 非 JSON：按逗号拆分，取第一个，去掉可能的引号和方括号
                const first = trimmed.split(',')[0]
                const cleaned = first.replace(/^[\s"\[]+/, '').replace(/[\s"\]]+$/, '')
                if (cleaned) {
                  tmc = cleaned
                }
              }
            } catch (e) {
              // 解析失败时忽略，保持 tmc 为空即可
              console.warn('解析 ENTITY_REF 字段 refModelCodes 失败:', rawRefCodes, e)
            }
          }
        }

        // 如果仍然没有解析出目标 Model 编码，则兜底使用当前模型编码（来自 props.modelCode）
        if (!tmc && props.modelCode) {
          tmc = String(props.modelCode).trim()
        }

        if (tbt) {
          assignment.targetBusinessType = String(tbt)
        }
        if (tmc) {
          assignment.targetModelCode = String(tmc)
        }
      }

      // 分组信息（若后端支持保存也一并带上；不支持会忽略）
      if (field.fieldGroupId) {
        assignment.fieldGroupId = field.fieldGroupId
      }

      return assignment
    })
    .filter(Boolean)
}

const syncModelBindings = async () => {
  if (!props.modelId) return
  if (!dialogVisible.value) return

  // 取最新值（避免父组件尚未回传 props）
  const fields = latestBoundFields.value || props.boundFields || []
  const formData = latestBoundFieldsFormData.value || props.boundFieldsFormData || {}

  syncing.value = true
  try {
    console.log('当前参与 batch-assign 的字段列表 fields =', fields)  // 临时日志
  const fieldAssignments = buildModelFieldAssignments(fields, formData)
  console.log('即将提交的 fieldAssignments =', fieldAssignments)      // 临时日志
    await assignFieldsToModel({
      modelId: props.modelId,
      fieldAssignments
    })

    // 自动保存成功后，把“原始态”更新掉，避免关闭时提示未保存
    originalBoundFields.value = JSON.parse(JSON.stringify(fields))
    originalBoundFieldsFormData.value = JSON.parse(JSON.stringify(formData))
  } catch (error: any) {
    console.error('实时同步字段绑定失败', error)
    const now = Date.now()
    if (now - lastSyncToastAt > 2500) {
      lastSyncToastAt = now
      ElMessage.error(error?.message || '字段绑定实时同步失败，请稍后重试')
    }
  } finally {
    syncing.value = false
  }
}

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
  editingGroupId.value = null
  fieldGroupDialogVisible.value = true
}

// 打开编辑分组弹窗
const handleEditFieldGroup = (group: any) => {
  editingGroupId.value = group.id
  fieldGroupFormData.value.name = group.name || ''
  fieldGroupDialogVisible.value = true
}

// 提交分组（创建或更新）
const handleSubmitFieldGroup = async () => {
  const valid = await fieldGroupFormRef.value?.validate()
  if (!valid) return

  fieldGroupSubmitting.value = true
  try {
    if (editingGroupId.value) {
      await FieldApi.updateFieldGroup({
        id: editingGroupId.value,
        name: fieldGroupFormData.value.name
      })
      ElMessage.success('更新分组成功')
    } else {
      const res: any = await FieldApi.createFieldGroup({
        name: fieldGroupFormData.value.name
      })
      const groupId = res?.data || res
      ElMessage.success('创建分组成功')
      if (groupId) {
        fieldGroupFieldsMap.value[groupId] = []
      }
    }
    fieldGroupDialogVisible.value = false
    await loadFieldGroupList()
  } catch (error: any) {
    console.error(editingGroupId.value ? '更新分组失败' : '创建分组失败', error)
    ElMessage.error(error?.message || (editingGroupId.value ? '更新分组失败' : '创建分组失败'))
  } finally {
    fieldGroupSubmitting.value = false
  }
}

// 删除字段分组
const handleDeleteFieldGroup = async (group: any) => {
  const fieldCount = fieldGroupFieldsMap.value[group.id]?.length ?? 0
  try {
    await ElMessageBox.confirm(
      fieldCount > 0
        ? `分组「${group.name}」下还有 ${fieldCount} 个字段，删除后这些字段将变为未分组。确定要删除该分组吗？`
        : `确定要删除分组「${group.name}」吗？`,
      '删除分组',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
  } catch {
    return
  }
  try {
    await FieldApi.deleteFieldGroup(group.id)
    ElMessage.success('删除分组成功')
    delete fieldGroupFieldsMap.value[group.id]
    await loadFieldGroupList()
  } catch (error: any) {
    console.error('删除分组失败', error)
    ElMessage.error(error?.message || '删除分组失败')
  }
}

// 分组弹窗关闭时的处理
const handleFieldGroupDialogClosed = () => {
  editingGroupId.value = null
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
    // 自定义拖拽预览：蓝底字段名
    const label = field.name || field.fieldName || ''
    const preview = createFieldDragPreview(label)
    const offsetX = preview.offsetWidth / 2
    const offsetY = preview.offsetHeight / 2
    event.dataTransfer.setDragImage(preview, offsetX, offsetY)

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
    destroyFieldDragPreview()
  }, 200)
}

// 加载“所有动态业务”的列表，用于 ENTITY_REF 关联业务选择
const loadTargetBusinessList = async () => {
  try {
    const res = await getBusinessList()
    const list =
      (Array.isArray(res) && res) ||
      (res as any)?.list ||
      (res as any)?.records ||
      (res as any)?.data ||
      []

    targetBusinessList.value = list.map((item: any) => {
      const value = item.code || item.id
      const label =
        item.name ||
        item.alias ||
        item.label ||
        item.code ||
        value
      return {
        value,
        label
      }
    })
  } catch (error) {
    console.error('加载动态业务列表失败', error)
    targetBusinessList.value = []
  }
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
  // 检查是否有拖拽的字段、模板或模型
  const hasDraggedField = draggedField.value || (event.dataTransfer?.types?.includes('application/field'))
  const hasDraggedTemplate = props.draggedTemplate
  const hasDraggedModel = props.draggedModel
  
  if (!hasDraggedField && !hasDraggedTemplate && !hasDraggedModel) return
  
  event.preventDefault()
  event.stopPropagation()
  isBindingDragOver.value = true
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'copy'
  }
}

const handleBindingDragLeave = (event: DragEvent) => {
  // 检查 relatedTarget，避免移动到子元素时误触发
  const relatedTarget = event.relatedTarget as HTMLElement | null
  const currentTarget = event.currentTarget as HTMLElement | null
  if (relatedTarget && currentTarget?.contains(relatedTarget)) {
    return
  }
  isBindingDragOver.value = false
}

const handleBindingDrop = async (event: DragEvent) => {
  event.preventDefault()
  event.stopPropagation()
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

      const baseFields = [...(latestBoundFields.value || props.boundFields || [])]
      const newFormData = { ...(latestBoundFieldsFormData.value || props.boundFieldsFormData || {}) }

      for (const item of fieldsList) {
        const field = item.field || item
        const fieldId = field.id

        const exists = baseFields.find((f: any) => (f.id || f.field?.id) === fieldId)
        if (exists) {
          skippedCount++
          continue
        }

        const fieldConfig = {
          ...field,
          id: field.id,
          required: item.required || false,
          defaultValue: item.defaultValue || null,
          sort: baseFields.length + 1,
          isInherited: false
        }
        baseFields.push(fieldConfig)
        addedCount++

        const prop = getBoundFieldProp(fieldConfig)
        const fieldType = getBoundFieldType(fieldConfig)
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
            case 'ENUM': {
              const enumOptions = getBoundEnumOptions(fieldConfig)
              newFormData[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
              break
            }
            default:
              newFormData[prop] = ''
          }
        }
      }

      latestBoundFields.value = baseFields
      latestBoundFieldsFormData.value = newFormData
      emit('update:boundFields', baseFields)
      emit('update:boundFieldsFormData', newFormData)
      scheduleSync()
      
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

      const baseFields = [...(latestBoundFields.value || props.boundFields || [])]
      const newFormData = { ...(latestBoundFieldsFormData.value || props.boundFieldsFormData || {}) }

      for (const item of fieldsList) {
        const field = item.field || item
        const fieldId = field.id

        const exists = baseFields.find((f: any) => (f.id || f.field?.id) === fieldId)
        if (exists) {
          skippedCount++
          continue
        }

        const fieldConfig = {
          ...field,
          id: field.id,
          required: item.required || false,
          defaultValue: item.defaultValue || null,
          sort: baseFields.length + 1,
          isInherited: false
        }
        baseFields.push(fieldConfig)
        addedCount++

        const prop = getBoundFieldProp(fieldConfig)
        const fieldType = getBoundFieldType(fieldConfig)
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
            case 'ENUM': {
              const enumOptions = getBoundEnumOptions(fieldConfig)
              newFormData[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
              break
            }
            default:
              newFormData[prop] = ''
          }
        }
      }

      latestBoundFields.value = baseFields
      latestBoundFieldsFormData.value = newFormData
      emit('update:boundFields', baseFields)
      emit('update:boundFieldsFormData', newFormData)
      scheduleSync()
      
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
  let field = draggedField.value
  
  // 如果 draggedField.value 为空，尝试从 dataTransfer 中获取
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

  const exists = props.boundFields.find((f: any) => (f.id || f.field?.id) === fieldId)
  if (exists) {
    ElMessage.warning('该字段已绑定')
    draggedField.value = null
    isDraggingField.value = false
    return
  }

  const fieldType = getBoundFieldType(field)

  // 如果是 ENTITY_REF / BATCH_ENTITY_REF 类型，优先弹出“选择关联业务”弹窗，由用户选择 targetBusinessType 后再真正绑定
  if (fieldType === 'ENTITY_REF' || fieldType === 'BATCH_ENTITY_REF') {
    // 懒加载一次业务列表
    if (!targetBusinessList.value.length) {
      await loadTargetBusinessList()
    }
    // 确保 draggedField.value 被设置，以便后续处理
    if (!draggedField.value) {
      draggedField.value = field
    }
    pendingEntityRefField.value = field
    selectedTargetBusinessType.value =
      field.targetBusinessType ??
      field.field?.targetBusinessType ??
      ''
    entityRefBusinessDialogVisible.value = true
    return
  }

  // 其他字段类型：直接按原逻辑绑定
  const fieldConfig = {
    ...field,
    required: false,
    defaultValue: null,
    sort: props.boundFields.length + 1
  }

  const newBoundFields = [...props.boundFields, fieldConfig]
  latestBoundFields.value = newBoundFields
  emit('update:boundFields', newBoundFields)

  const prop = getBoundFieldProp(fieldConfig)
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
  latestBoundFieldsFormData.value = newFormData
  emit('update:boundFieldsFormData', newFormData)
  scheduleSync()

  // 清理拖拽状态
  draggedField.value = null
  isDraggingField.value = false
}

// 确认为 ENTITY_REF / BATCH_ENTITY_REF 字段选择关联业务后，真正完成字段绑定并触发批量分配
const handleConfirmEntityRefBusiness = async () => {
  if (!pendingEntityRefField.value) {
    entityRefBusinessDialogVisible.value = false
    return
  }

  const field = pendingEntityRefField.value
  const businessCode = selectedTargetBusinessType.value
  if (businessCode && String(businessCode).trim() !== '') {
    // 将选择的业务编码挂到字段对象上，后续 buildModelFieldAssignments 会带到 assignment.targetBusinessType
    field.targetBusinessType = String(businessCode).trim()
  }

  // 如果字段尚未出现在 boundFields 中，则按“普通字段拖拽”逻辑追加一次
  const exists = (latestBoundFields.value || props.boundFields || []).find(
    (f: any) => (f.id || f.field?.id) === field.id
  )

  let nextFields = latestBoundFields.value || props.boundFields || []
  let nextFormData = latestBoundFieldsFormData.value || props.boundFieldsFormData || {}

  if (!exists) {
    const fieldConfig: any = {
      ...field,
      targetBusinessType: field.targetBusinessType,
      required: false,
      defaultValue: null,
      sort: nextFields.length + 1
    }
    nextFields = [...nextFields, fieldConfig]
    latestBoundFields.value = nextFields
    emit('update:boundFields', nextFields)

    const prop = getBoundFieldProp(fieldConfig)
    const fieldType = getBoundFieldType(fieldConfig)
    nextFormData = { ...nextFormData }

    switch (fieldType) {
      case 'BOOLEAN':
        nextFormData[prop] = false
        break
      case 'INTEGER':
      case 'FLOAT':
      case 'NUMBER':
        nextFormData[prop] = null
        break
      case 'STRING':
      case 'TEXT':
        nextFormData[prop] = ''
        break
      case 'DATE':
      case 'DATETIME':
        nextFormData[prop] = null
        break
      case 'ENUM': {
        const enumOptions = getBoundEnumOptions(fieldConfig)
        nextFormData[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
        break
      }
      default:
        nextFormData[prop] = ''
    }

    latestBoundFieldsFormData.value = nextFormData
    emit('update:boundFieldsFormData', nextFormData)
  }

  // 立即触发一次批量同步，写入 targetBusinessType
  await syncModelBindings()

  pendingEntityRefField.value = null
  entityRefBusinessDialogVisible.value = false
}

// 取消为 ENTITY_REF / BATCH_ENTITY_REF 选择关联业务：不绑定该字段
const handleCancelEntityRefBusiness = () => {
  pendingEntityRefField.value = null
  entityRefBusinessDialogVisible.value = false
}

// 从右侧字段库将“字段”直接拖拽到左侧某个分组时：
// 1）先确保字段已绑定到当前模型（若已绑定则跳过本地新增，但仍会同步一次）
// 2）调用 syncModelBindings，把当前绑定字段整体写入模型（assignFieldsToModel）
// 3）调用 assignFieldToGroup，将该字段加入指定的模型字段分组（建立 assignment.fieldGroupId 等旧逻辑依赖）
// 4）若有精确插入位置（targetFieldId + position），则调用 reorderGroupFields，一次性重排该分组内字段顺序
// 顺序上严格满足“先绑定字段 -> 再更新分组 -> 再按期望顺序重排”的业务期望
const handleExternalFieldDropToGroup = async (payload: { groupId: number; targetFieldId?: number; position?: 'before' | 'after' }) => {
  const { groupId, targetFieldId, position } = payload
  if (!props.modelId) return

  const field = draggedField.value
  if (!field || !field.id) {
    return
  }

  const fieldId = field.id

  try {
    // 如果是 ENTITY_REF / BATCH_ENTITY_REF 类型，并且当前还没有为该字段选择目标业务，则先弹出业务选择弹窗
    const fieldType = getBoundFieldType(field)
    if (fieldType === 'ENTITY_REF' || fieldType === 'BATCH_ENTITY_REF') {
      if (!targetBusinessList.value.length) {
        await loadTargetBusinessList()
      }
      pendingEntityRefField.value = field
      selectedTargetBusinessType.value =
        field.targetBusinessType ??
        field.field?.targetBusinessType ??
        ''
      entityRefBusinessDialogVisible.value = true
      return
    }

    // 先保证左侧本地状态中已经包含该字段（如果已经存在则只做分组）
    const currentFields = latestBoundFields.value || props.boundFields || []
    const exists = currentFields.find((f: any) => (f.id || f.field?.id) === fieldId)

    let nextFields = currentFields
    let nextFormData = latestBoundFieldsFormData.value || props.boundFieldsFormData || {}

    if (!exists) {
      // 复用 handleBindingDrop 中“字段拖拽绑定”的初始化规则
      const fieldConfig: any = {
        ...field,
        required: false,
        defaultValue: null,
        sort: currentFields.length + 1
      }

      nextFields = [...currentFields, fieldConfig]
      latestBoundFields.value = nextFields
      emit('update:boundFields', nextFields)

      const prop = getBoundFieldProp(fieldConfig)
      const fieldType = getBoundFieldType(fieldConfig)
      nextFormData = { ...nextFormData }

      switch (fieldType) {
        case 'BOOLEAN':
          nextFormData[prop] = false
          break
        case 'INTEGER':
        case 'FLOAT':
        case 'NUMBER':
          nextFormData[prop] = null
          break
        case 'STRING':
        case 'TEXT':
          nextFormData[prop] = ''
          break
        case 'DATE':
        case 'DATETIME':
          nextFormData[prop] = null
          break
        case 'ENUM': {
          const enumOptions = getBoundEnumOptions(fieldConfig)
          nextFormData[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
          break
        }
        default:
          nextFormData[prop] = ''
      }

      latestBoundFieldsFormData.value = nextFormData
      emit('update:boundFieldsFormData', nextFormData)
    }

    // 无论本地是否刚刚新增，都显式同步一次模型绑定字段 -> 确保“字段与模型的绑定关系”已建立
    await syncModelBindings()

    // 然后将字段加入指定分组（模型字段分组），确保旧逻辑中的 assignment.fieldGroupId 也同步更新
    await assignFieldToGroup(props.modelId, fieldId, groupId)

    // 如果存在精确插入位置（拖拽到分组内某个字段的前/后），则基于当前配置重排该分组字段顺序
    if (targetFieldId && position) {
      const groupsRes: any = await listModelFieldGroups(props.modelId)
      const groups = Array.isArray(groupsRes) ? groupsRes : (groupsRes?.data || groupsRes?.list || [])
      const targetGroup = groups.find((g: any) => g?.id === groupId)

      const currentIds: number[] = (targetGroup?.fields || [])
        .map((ref: any) => ref?.fieldId)
        .filter((id: any) => id != null)

      // 如果当前配置中还没有该字段（通常 assignFieldToGroup 会把它追加到末尾），则先追加再参与重排
      if (!currentIds.includes(fieldId)) {
        currentIds.push(fieldId)
      }

      const idsWithoutDragged = currentIds.filter((id: any) => id !== fieldId)
      const targetIndex = idsWithoutDragged.indexOf(targetFieldId)

      let insertIndex = idsWithoutDragged.length
      if (targetIndex >= 0) {
        insertIndex = position === 'after' ? targetIndex + 1 : targetIndex
      }
      if (insertIndex < 0) insertIndex = 0
      if (insertIndex > idsWithoutDragged.length) insertIndex = idsWithoutDragged.length

      idsWithoutDragged.splice(insertIndex, 0, fieldId)

      await reorderGroupFields(props.modelId, groupId, idsWithoutDragged)
    }

    // 为了让左侧分组展示立刻同步：
    // 1）先从后端刷新已绑定字段（包含最新的 fieldGroupId 等信息）
    await handleRefreshBoundFields()
    // 2）再通过改变 groupRefreshKey，通知左侧 BoundFieldsPanel 重新拉取一次“模型字段分组”配置
    groupRefreshKey.value++
  } catch (error: any) {
    console.error('字段拖拽到分组并绑定失败', error)
    ElMessage.error(error?.message || '字段拖拽到分组失败，请稍后重试')
  } finally {
    // 不论成功与否，都结束本次拖拽态
    draggedField.value = null
    isDraggingField.value = false
  }
}

// 更新已绑定字段
const handleUpdateBoundFields = (fields: any[]) => {
  // 更新排序
  fields.forEach((field: any, index: number) => {
    field.sort = index + 1
  })
  latestBoundFields.value = fields
  emit('update:boundFields', fields)
  scheduleSync()
}

// 左侧“模型字段分组”拖拽：只更新本地状态，不触发 batch-assign 自动同步
// 分组持久化由 /system/model-field-group-assignment/* 接口完成
const handleGroupingChange = (fields: any[]) => {
  latestBoundFields.value = fields
  emit('update:boundFields', fields)
  // 注意：不 scheduleSync()
}

// 左侧分组拖拽完成后：从后端刷新（学习右侧字段池拖拽的“松手后请求+刷新”体验）
const handleRefreshBoundFields = async () => {
  if (!props.modelId) return
  try {
    const fieldsRes: any = await getModelFields(props.modelId)
    const fieldsList = Array.isArray(fieldsRes) ? fieldsRes : (fieldsRes?.data || fieldsRes?.list || [])

    const prevFields = latestBoundFields.value || props.boundFields || []
    const prevFormData = latestBoundFieldsFormData.value || props.boundFieldsFormData || {}

    // 以本地未保存编辑为准（required/默认值），分组/排序以服务端为准
    const prevById = new Map<any, any>()
    prevFields.forEach((f: any) => {
      const fid = f?.id || f?.field?.id
      if (fid != null) prevById.set(fid, f)
    })

    const nextFields: any[] = []
    const nextFormData: Record<string, any> = { ...prevFormData }

    for (const item of fieldsList) {
      const field = item?.field || item
      const fieldId = field?.id
      if (!fieldId) continue

      const local = prevById.get(fieldId)
      const merged: any = {
        ...field,
        id: fieldId,
        required: local?.required ?? item?.required ?? false,
        defaultValue: local?.defaultValue ?? item?.defaultValue ?? null,
        sort: item?.sort ?? field?.sort ?? 0,
        isInherited: !!(item?.isInherited ?? field?.isInherited),
        fieldGroupId: item?.fieldGroupId ?? field?.fieldGroupId ?? null
      }
      nextFields.push(merged)

      // 保留用户已经编辑过的表单值；没有的话再按默认值初始化
      const prop = getBoundFieldProp(merged)
      if (nextFormData[prop] === undefined) {
        if (merged.defaultValue !== undefined && merged.defaultValue !== null) {
          nextFormData[prop] = merged.defaultValue
        } else {
          const fieldType = getBoundFieldType(merged)
          switch (fieldType) {
            case 'BOOLEAN':
              nextFormData[prop] = false
              break
            case 'INTEGER':
            case 'FLOAT':
            case 'NUMBER':
              nextFormData[prop] = null
              break
            case 'STRING':
            case 'TEXT':
              nextFormData[prop] = ''
              break
            case 'DATE':
            case 'DATETIME':
              nextFormData[prop] = null
              break
            case 'ENUM': {
              const enumOptions = getBoundEnumOptions(merged)
              nextFormData[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
              break
            }
            default:
              nextFormData[prop] = ''
          }
        }
      }
    }

    // 规范 sort
    nextFields
      .sort((a: any, b: any) => Number(a?.sort ?? 0) - Number(b?.sort ?? 0))
      .forEach((f: any, idx: number) => {
        f.sort = idx + 1
      })

    latestBoundFields.value = nextFields
    latestBoundFieldsFormData.value = nextFormData
    emit('update:boundFields', nextFields)
    emit('update:boundFieldsFormData', nextFormData)
  } catch (error: any) {
    console.error('刷新已绑定字段失败', error)
    ElMessage.error(error?.message || '刷新已绑定字段失败')
  }
}

// 更新已绑定字段表单数据
const handleUpdateBoundFieldsFormData = (data: Record<string, any>) => {
  latestBoundFieldsFormData.value = data
  emit('update:boundFieldsFormData', data)
  scheduleSync()
}

// 更新视图模式
const handleUpdateViewMode = (mode: 'edit' | 'preview') => {
  boundFieldsViewMode.value = mode
}

// 接收左侧已绑定字段的点击事件，滚动右侧字段池到对应字段
const handleFocusFieldFromBound = (fieldId: number | string) => {
  scrollToFieldInPool(fieldId)
}

// 解除绑定字段（调用后端 /system/business/models/fields/unassign 接口）
const handleUnbindField = async (fieldId: number | string) => {
  if (!props.modelId) {
    ElMessage.error('模型ID不存在，无法解除字段绑定')
    return
  }

  const fieldItem = props.boundFields.find((f: any) => (f.id || f.field?.id) === fieldId)
  if (!fieldItem) {
    ElMessage.error('未找到要解除绑定的字段')
    return
  }

  try {
    await ElMessageBox.confirm(
      '确定要解除该字段与当前模型的关联吗？\n解除前系统会检查是否有业务实体正在使用该字段，若存在可能会提示或阻止操作。',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await unassignFieldFromModel({
      modelId: props.modelId,
      fieldId: fieldItem.id || fieldItem.field?.id
    })

    ElMessage.success('字段已从模型中解除关联')

    // 从后端刷新最新的已绑定字段列表与表单数据
    await handleRefreshBoundFields()

    // 刷新后，将当前状态作为“原始态”，避免关闭弹窗时误判为未保存
    originalBoundFields.value = JSON.parse(JSON.stringify(latestBoundFields.value || []))
    originalBoundFieldsFormData.value = JSON.parse(JSON.stringify(latestBoundFieldsFormData.value || {}))
  } catch (error: any) {
    if (error === 'cancel' || error?.message === 'cancel') {
      // 用户取消确认，不做处理
      return
    }
    console.error('解除模型与字段的关联失败', error)
    ElMessage.error(error?.message || '解除模型与字段的关联失败')
  }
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
  // 先把最后一次变更同步掉（防止用户刚拖完就点确定）
  scheduleSync()
  emit('confirm')
}

// 处理关闭
const handleClose = async () => {
  // 开启自动同步时，尝试先同步一次，再决定是否需要提示
  if (enableAutoSync.value && props.modelId) {
    if (syncTimer) {
      window.clearTimeout(syncTimer)
      syncTimer = null
    }
    await syncModelBindings()
  }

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
    refreshLatestFromProps()
    // 加载字段列表和分组列表
    loadFieldList()
    loadFieldGroupList()

    // 打开弹窗后再开启自动同步，避免初始化触发接口
    enableAutoSync.value = false
    void nextTick().then(() => {
      enableAutoSync.value = true
    })
  } else {
    enableAutoSync.value = false
    if (syncTimer) {
      window.clearTimeout(syncTimer)
      syncTimer = null
    }
  }
})

watch(() => props.boundFields, () => {
  refreshLatestFromProps()
}, { deep: true })

watch(() => props.boundFieldsFormData, () => {
  refreshLatestFromProps()
}, { deep: true })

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
  height: calc(90vh - 120px);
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
    padding-top: 0;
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
    
    .field-info {
      width: 100%;
    }
    
    .field-header {
      width: 100%;
    }
    
    .field-name-wrap {
      flex: 1;
      min-width: 0;
      display: flex;
      align-items: center;
      gap: 8px;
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
      
      .group-actions {
        margin-left: auto;
        display: flex;
        align-items: center;
        gap: 0;
        flex-shrink: 0;
        
        .el-button {
          margin: 0;
          padding: 4px;
          min-height: auto;
          height: auto;
        }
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

:deep(.field-binding-dialog) {
  .el-dialog__body {
    max-height: calc(90vh - 120px);
    overflow: hidden;
  }
}
</style>
