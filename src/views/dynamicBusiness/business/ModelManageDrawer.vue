<template>
  <el-drawer v-model="dialogVisible" title="模型管理" direction="rtl" size="60%" class="model-manage-drawer"
    :close-on-click-modal="false" @close="closeDrawer">
    <div class="model-manage-content">
      <!-- 左侧：模板和模型树 -->
      <div class="model-tree-section">

        <!-- 下：模型树 -->
        <div class="model-tree-section-bottom">
          <div class="section-header">
            <h3 class="section-title">模型</h3>
            <div class="header-actions">
              <div class="model-search-wrapper" :class="{ 'is-expanded': modelSearchExpanded }">
                <el-input v-model="modelSearchKeyword" placeholder="搜索模型" clearable size="small"
                  class="model-search-input" @input="handleModelSearch" @keyup.enter="handleModelSearch"
                  @blur="handleModelSearchBlur" style="max-width: 150px">
                  <template #prefix>
                    <el-icon>
                      <Search />
                    </el-icon>
                  </template>
                </el-input>
                <el-button class="model-search-toggle" circle size="small" @click="toggleModelSearch">
                  <el-icon>
                    <Search />
                  </el-icon>
                </el-button>
              </div>
              <el-button type="primary" size="small" @click="handleCreateModel">
                <el-icon>
                  <Plus />
                </el-icon>
                新增模型
              </el-button>
            </div>
          </div>
          <div class="tree-container" ref="modelTreeContainerRef">
            <el-tree v-if="filteredModelTree.length > 0" ref="modelTreeRef" :data="filteredModelTree"
              :props="{ children: 'children', label: 'name' }" :default-expand-all="true" :highlight-current="true"
              :expand-on-click-node="false" node-key="id" @node-click="handleModelNodeClick">
              <template #default="{ node, data }">
                <div class="tree-node-content" :draggable="true" @mouseenter="handleModelNodeHover(data)"
                  @mouseleave="handleModelNodeLeave" @dragstart="handleModelDragStart(data, $event)"
                  @dragend="handleModelDragEnd">
                  <span class="tree-node-main">
                    <span class="node-label">{{ node.label }}</span>
                  </span>
                  <div class="tree-node-actions" :class="{ 'is-visible': hoveredModelId === data.id }" @click.stop>
                    <el-button type="primary" link size="small" @click.stop="handleEditModel(data)" title="编辑">
                      <el-icon>
                        <Edit />
                      </el-icon>
                    </el-button>
                    <el-button type="danger" link size="small" @click.stop="handleDeleteModel(data)" title="删除">
                      <el-icon>
                        <Delete />
                      </el-icon>
                    </el-button>
                  </div>
                </div>
              </template>
            </el-tree>
            <el-empty v-else :description="modelSearchKeyword ? '未找到匹配的模型' : '暂无模型数据'" :image-size="80" />
          </div>
        </div>
      </div>

      <!-- 右侧：新增/编辑表单 -->
      <div class="model-form-section" v-loading="formLoading">
        <div class="form-container">
          <div class="template-model-content">
            <!-- 上：基础信息表单 -->
            <!-- <div class="template-model-form" v-if="!isPreviewMode">
              <div class="section-title">{{ formSectionTitle }}</div>
              <el-form ref="formRef" :model="formData" :rules="formRules" label-width="120px">
                <el-form-item :label="isTemplateMode ? '模板名称' : '模型名称'" prop="name">
                  <el-input v-model="formData.name" :placeholder="isTemplateMode ? '请输入模板名称' : '请输入模型名称'" />
                </el-form-item>
                <el-form-item label="父模型/模板" v-if="formType === 'createChild' || false">
                  <el-input :value="parentTemplateName" disabled placeholder="父模型或模板名称" />
                </el-form-item>
                <el-form-item label="描述" prop="description">
                  <el-input v-model="formData.description" type="textarea" :rows="3" placeholder="请输入描述" />
                </el-form-item>
                <el-form-item label="是否为模板" prop="isTemplate" v-if="false">
                  <el-radio-group v-model="(formData as ModelCreateReqVO).isTemplate">
                    <el-radio :label="true">是</el-radio>
                    <el-radio :label="false">否</el-radio>
                  </el-radio-group>
                </el-form-item>
              </el-form>
            </div> -->

            <!-- 下：字段预览区域 -->
            <div class="field-preview-section" >
              <div style="display: flex; align-items: center; justify-content: space-between;margin-bottom: 16px;">
                <div class="section-title">
                  <div style="flex: 1;">
                    <span v-if="isPreviewMode && selectedNode">模型预览 - {{ selectedNode.name }}</span>
                    <span v-else>模型字段</span>
                    <span style="font-size: 12px; color: #909399; margin-left: 10px;">展示字段绑定效果</span>
                  </div>
                </div>
                <div>
                  <!-- <el-button v-if="!isPreviewMode && formType === 'create'" type="primary" size="small"
                    style="margin-right: 10px;" @click="openFieldBindingDialog">
                    <el-icon>
                      <Plus />
                    </el-icon>
                    新增
                  </el-button> -->
                  <el-button v-if="selectedNode" type="primary" size="small"
                    style="margin-right: 10px;"
                    @click="handleEditFromPreview">
                    <el-icon>
                      <Edit />
                    </el-icon>
                    字段绑定
                  </el-button>
                </div>
              </div>
              <div class="field-preview-content">
                <!-- 字段预览区域 -->
                <div class="field-preview-form">
                  <div v-if="boundFields.length === 0" class="field-preview-empty">
                    <el-empty description="暂无绑定的字段，点击上方按钮进行字段绑定" />
                  </div>
                  <div v-else class="preview-fields-content">
                    <el-form :model="boundFieldsFormData" label-width="160px" class="preview-fields-form">
                      <!-- 分组列表（模型字段分组） -->
                      <div v-if="modelFieldGroups.length > 0" class="preview-field-groups">
                        <div v-for="group in modelFieldGroups" :key="group.id" class="preview-field-group">
                          <div class="preview-group-header" @click="togglePreviewGroup(group.id)">
                            <div class="preview-group-title">
                              <span class="group-color-indicator"
                                :style="{ backgroundColor: group.color || '#409eff' }"></span>
                              <span class="group-name">{{ group.name || '未命名分组' }}</span>
                              <span v-if="getPreviewGroupFields(group.id).length" class="group-field-count">
                                ({{ getPreviewGroupFields(group.id).length }})
                              </span>
                            </div>
                            <el-icon class="preview-group-toggle-icon">
                              <component :is="isPreviewGroupExpanded(group.id) ? ArrowUp : ArrowDown" />
                            </el-icon>
                          </div>
                          <el-collapse-transition>
                            <div v-show="isPreviewGroupExpanded(group.id)" class="preview-group-fields">
                              <el-form-item v-for="fieldItem in getPreviewGroupFields(group.id)"
                                :key="fieldItem?.id || fieldItem?.field?.id"
                                :label="fieldItem?.name || fieldItem?.fieldName || fieldItem?.field?.name || '未命名字段'"
                                class="preview-field-item" :required="fieldItem?.required">
                                <DynamicFieldRenderer v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                  :field="fieldItem" mode="form" @open-ref-multi-dialog="handleOpenRefMultiDialog" />
                              </el-form-item>
                              <div v-if="getPreviewGroupFields(group.id).length === 0" class="preview-group-empty">
                                <el-empty description="该分组暂无字段" :image-size="60" />
                              </div>
                            </div>
                          </el-collapse-transition>
                        </div>
                      </div>

                      <!-- 未分组 -->
                      <div v-if="previewUngroupedFields.length > 0" class="preview-field-group preview-ungrouped">
                        <div class="preview-group-header" @click="togglePreviewGroup(UNGROUPED_KEY)">
                          <div class="preview-group-title">
                            <span class="group-color-indicator" :style="{ backgroundColor: '#909399' }"></span>
                            <span class="group-name">未分组</span>
                            <span class="group-field-count">({{ previewUngroupedFields.length }})</span>
                          </div>
                          <el-icon class="preview-group-toggle-icon">
                            <component :is="isPreviewGroupExpanded(UNGROUPED_KEY) ? ArrowUp : ArrowDown" />
                          </el-icon>
                        </div>
                        <el-collapse-transition>
                          <div v-show="isPreviewGroupExpanded(UNGROUPED_KEY)" class="preview-group-fields">
                            <el-form-item v-for="fieldItem in previewUngroupedFields"
                              :key="fieldItem?.id || fieldItem?.field?.id"
                              :label="fieldItem?.name || fieldItem?.fieldName || fieldItem?.field?.name || '未命名字段'"
                              class="preview-field-item" :required="fieldItem?.required">
                              <DynamicFieldRenderer v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                                :field="fieldItem" mode="form" @open-ref-multi-dialog="handleOpenRefMultiDialog" />
                            </el-form-item>
                          </div>
                        </el-collapse-transition>
                      </div>

                      <!-- 兜底：如果没有任何分组信息，则仍按原始顺序平铺展示 -->
                      <!-- <template v-if="modelFieldGroups.length === 0">
                        <el-form-item v-for="fieldItem in boundFields" :key="fieldItem?.id || fieldItem?.field?.id"
                          :label="fieldItem?.name || fieldItem?.fieldName || fieldItem?.field?.name || '未命名字段'"
                          class="preview-field-item" :required="fieldItem?.required">
                          <DynamicFieldRenderer v-model="boundFieldsFormData[getBoundFieldProp(fieldItem)]"
                            :field="fieldItem" mode="form" @open-ref-multi-dialog="handleOpenRefMultiDialog" />
                        </el-form-item>
                      </template> -->
                    </el-form>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
        <!-- 底部固定按钮 -->
        <div class="form-footer">
          <div class="form-actions">
            <el-button @click="closeDrawer">关 闭</el-button>
            <el-button v-if="!isPreviewMode" :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
          </div>
        </div>
      </div>
    </div>

    <!-- 字段创建/编辑对话框 -->
    <FieldDialog
      ref="fieldDialogRef"
      :business-type-code="currentBusinessType"
      @success="handleFieldCreated"
    />

    <!-- 字段绑定弹窗 -->
    <FieldBindingDialog v-model="fieldBindingDialogVisible" :bound-fields="boundFields"
      :bound-fields-form-data="boundFieldsFormData" :model-id="(formData as any).id" :template-id="(formData as any).id"
      :model-code="currentModelCode"
      :dragged-template="draggedTemplate" :dragged-model="draggedModel" :entity-alias="currentEntityAlias"
      @update:bound-fields="handleUpdateBoundFields"
      @update:bound-fields-form-data="handleUpdateBoundFieldsFormData" @confirm="handleFieldBindingConfirm"
      @closed="handleFieldBindingDialogClosed" />

    <!-- 模型信息弹窗 -->
    <ModelInfoDialog
      v-model="modelInfoDialogVisible"
      :model-id="editingModelId"
      :business-type-code="currentBusinessType"
      :initial-name="editingModelName"
      :initial-description="editingModelDescription"
      @success="handleModelInfoSuccess"
    />
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, reactive, watch, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Edit, Delete, Search, ArrowDown, ArrowUp } from '@element-plus/icons-vue'
import { TemplateModelApi, type ModelCreateReqVO, type ModelUpdateReqVO, type ChildModelCreateReqVO, type TemplateCreateReqVO, type TemplateFieldAssignmentReqVO } from '@/api/template'
import * as FieldApi from '@/api/fields'
import { assignFieldsToModel, getModelFields, listModelFieldGroups } from '@/api/businessModels'
import { getBusinessPagesByCode } from '@/api/system/businessPortal'
import FieldDialog from './FieldDialog.vue'
import { useMessage } from '@/hooks/web/useMessage'
import { DynamicFieldRenderer } from './components/field'
import FieldBindingDialog from './components/FieldBindingDialog.vue'
import ModelInfoDialog from './components/ModelInfoDialog.vue'

defineOptions({ name: 'ModelManageDrawer' })

const props = defineProps<{
  currentBusinessType?: string | number
}>()

const emit = defineEmits<{
  close: []
}>()

const message = useMessage()

const dialogVisible = ref(false)
const modelTree = ref<any[]>([])
const selectedNode = ref<any>(null)
const isTemplateMode = ref(false) // 当前是否为模板模式
const isPreviewMode = ref(true) // 预览模式：true为预览模式，false为编辑模式
const formType = ref<'create' | 'update' | 'createTemplate' | 'updateTemplate' | 'createChild'>('create')
const formLoading = ref(false)
const parentTemplateName = ref('')
const formRef = ref()
const modelTreeRef = ref()
// 悬浮预览已移除：不再需要这两个区域的 template ref

// 表单数据
const formData = ref<ModelCreateReqVO | ModelUpdateReqVO | ChildModelCreateReqVO>({
  name: '',
  businessTypeCode: '',
  description: '',
  status: 1,
  isTemplate: false,
  categoryId: undefined,
  nameFieldCode: ''
})

// 基础信息表单当前处于注释状态，因此不保留校验规则，避免无用状态

// 字段池 & 字段绑定相关状态
const fieldList = ref<any[]>([])

// 字段分组相关状态
const fieldGroupList = ref<any[]>([])
// 字段绑定弹窗相关状态
const fieldBindingDialogVisible = ref(false)
const fieldGroupFieldsMap = ref<Record<number, any[]>>({}) // 每个分组下的字段列表

// 模型信息弹窗相关状态
const modelInfoDialogVisible = ref(false)
const editingModelId = ref<number | undefined>(undefined)
const editingModelName = ref('')
const editingModelDescription = ref('')
const currentBusinessType = computed(() => props.currentBusinessType)

// 当前业务别名（用于字段绑定里展示“别名名称”只读项）
const currentEntityAlias = ref<string>('')
watch(
  () => props.currentBusinessType,
  async (val) => {
    const code = val == null ? '' : String(val)
    if (!code) {
      currentEntityAlias.value = ''
      return
    }
    try {
      const res = await getBusinessPagesByCode(code)
      currentEntityAlias.value = res?.alias ?? ''
    } catch {
      currentEntityAlias.value = ''
    }
  },
  { immediate: true }
)

// 模型搜索相关状态
const modelSearchKeyword = ref('')
const modelSearchExpanded = ref(false)
const isDraggingField = ref(false)
// 自动滚动相关
let autoScrollInterval: NodeJS.Timeout | null = null
const draggedTemplate = ref<any | null>(null)
const draggedModel = ref<any | null>(null)
const isDraggingModel = ref(false)
const boundFields = ref<any[]>([])
const boundFieldsFormData = ref<Record<string, any>>({})

// 模型字段分组（用于右侧模型预览按分组展示）
const modelFieldGroups = ref<any[]>([])
const previewGroupFieldsMap = reactive<Record<number, any[]>>({})
const previewGroupExpandedMap = reactive<Record<string, boolean>>({})
const UNGROUPED_KEY = '__UNGROUPED__'
const previewUngroupedFields = ref<any[]>([])

// 编辑前的原始数据（用于恢复功能）
const originalFormData = ref<ModelCreateReqVO | ModelUpdateReqVO | ChildModelCreateReqVO | null>(null)
const originalBoundFields = ref<any[]>([])
const originalBoundFieldsFormData = ref<Record<string, any>>({})

// 当前正在编辑/预览的模型编码（来自 /system/business/models/get）
const currentModelCode = ref<string>('')

// 当前悬停的模型ID，用于控制编辑和删除按钮的显示
const hoveredModelId = ref<number | null>(null)

const closeDrawer = () => {
  dialogVisible.value = false
  // 重置为预览模式
  isPreviewMode.value = true
  emit('close')
}



// 模型搜索结果
const filteredModelTree = computed(() => {
  let models = modelTree.value || []

  if (modelSearchKeyword.value) {
    const keyword = modelSearchKeyword.value.toLowerCase()
    // 递归过滤树节点
    const filterTree = (nodes: any[]): any[] => {
      return nodes.map((node: any) => {
        const matches = node.name?.toLowerCase().includes(keyword) ||
          node.description?.toLowerCase().includes(keyword)

        let filteredChildren: any[] = []
        if (node.children && node.children.length > 0) {
          filteredChildren = filterTree(node.children)
        }

        // 如果节点匹配或子节点有匹配，则保留该节点
        if (matches || filteredChildren.length > 0) {
          return {
            ...node,
            children: filteredChildren.length > 0 ? filteredChildren : (node.children || [])
          }
        }

        return null
      }).filter((node: any) => node !== null)
    }
    models = filterTree(models)
  }

  return models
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

const getFieldId = (fieldItem: any) => {
  if (!fieldItem) return null
  return fieldItem.id ?? fieldItem.field?.id ?? null
}

const isPreviewGroupExpanded = (groupKey: any) => {
  const key = String(groupKey)
  // 默认展开
  if (!(key in previewGroupExpandedMap)) return true
  return previewGroupExpandedMap[key] !== false
}

const togglePreviewGroup = (groupKey: any) => {
  const key = String(groupKey)
  previewGroupExpandedMap[key] = !isPreviewGroupExpanded(groupKey)
}

const getPreviewGroupFields = (groupId: number) => {
  return previewGroupFieldsMap[Number(groupId)] || []
}

const syncPreviewGroupsFromBoundFields = () => {
  const all = Array.isArray(boundFields.value) ? boundFields.value : []
  const groups = Array.isArray(modelFieldGroups.value) ? modelFieldGroups.value : []

  // 建立 fieldId -> groupId 映射：优先使用 group.fields（如果后端返回）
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

  // 重建 previewGroupFieldsMap（保留对象引用，更新数组引用）
  Object.keys(previewGroupFieldsMap).forEach((k) => delete (previewGroupFieldsMap as any)[k])
  for (const g of groups) {
    const gid = Number(g?.id)
    if (!Number.isFinite(gid)) continue
    if (preferGroupConfig) {
      const set = groupFieldIdSetMap.get(gid) || new Set<any>()
      previewGroupFieldsMap[gid] = all
        .filter((f: any) => {
          const fid = getFieldId(f)
          return fid != null && set.has(fid)
        })
        .slice()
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
      // 兼容：仅根据 boundFields 上的 fieldGroupId 分组
      previewGroupFieldsMap[gid] = all
        .filter((f: any) => Number(f?.fieldGroupId) === gid)
        .slice()
        .sort((a: any, b: any) => Number(a?.sort ?? 0) - Number(b?.sort ?? 0))
    }
  }

  // 计算已分组字段集合
  const groupedFieldIds = new Set<any>()
  if (preferGroupConfig) {
    groupedFieldIdsByGroupConfig.forEach((fid) => groupedFieldIds.add(fid))
  } else {
    for (const g of groups) {
      const gid = Number(g?.id)
      if (!Number.isFinite(gid)) continue
      const list = previewGroupFieldsMap[gid] || []
      list.forEach((f: any) => {
        const fid = getFieldId(f)
        if (fid != null) groupedFieldIds.add(fid)
      })
    }
  }

  previewUngroupedFields.value = all
    .filter((f: any) => {
      const fid = getFieldId(f)
      return fid != null && !groupedFieldIds.has(fid)
    })
    .slice()
    .sort((a: any, b: any) => Number(a?.sort ?? 0) - Number(b?.sort ?? 0))
}

const loadModelFieldGroupsForPreview = async (modelId: number) => {
  try {
    const res: any = await listModelFieldGroups(modelId)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    modelFieldGroups.value = list
  } catch (e) {
    console.error('加载模型字段分组失败', e)
    modelFieldGroups.value = []
  } finally {
    syncPreviewGroupsFromBoundFields()
  }
}

// 获取已绑定字段的枚举选项
const getBoundEnumOptions = (fieldItem: any) => {
  if (!fieldItem) return []
  const field = fieldItem.field || fieldItem
  return getEnumOptions(field)
}

// 基础字段不需要写入 models/fields/batch-assign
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
  return false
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

// 模型搜索
const handleModelSearch = () => {
  // 已通过 computed 自动过滤
}

// 模型搜索框展开 / 收起
const toggleModelSearch = () => {
  modelSearchExpanded.value = !modelSearchExpanded.value
  if (!modelSearchExpanded.value) {
    modelSearchKeyword.value = ''
  }
}

// 模型搜索框失焦时，如果没有关键字则自动收起
const handleModelSearchBlur = () => {
  if (!modelSearchKeyword.value) {
    modelSearchExpanded.value = false
  }
}



// 字段创建/编辑成功后刷新列表
const handleFieldCreated = async () => {
  await loadFieldList()
}

// 监听 boundFields 变化
watch(boundFields, () => {
  boundFields.value.forEach((field, index) => {
    field.sort = index + 1
    const prop = getBoundFieldProp(field)
    if (!(prop in boundFieldsFormData.value)) {
      const fieldType = getBoundFieldType(field)
      switch (fieldType) {
        case 'COORDINATE':
          boundFieldsFormData.value[prop] = {
            lng: null,
            lat: null
          }
          break
        case 'BOOLEAN':
          boundFieldsFormData.value[prop] = false
          break
        case 'INTEGER':
        case 'FLOAT':
        case 'NUMBER':
          boundFieldsFormData.value[prop] = null
          break
        case 'STRING':
        case 'TEXT':
          boundFieldsFormData.value[prop] = ''
          break
        case 'DATE':
        case 'DATETIME':
          boundFieldsFormData.value[prop] = null
          break
        case 'ENUM':
          const enumOptions = getBoundEnumOptions(field)
          boundFieldsFormData.value[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
          break
        default:
          boundFieldsFormData.value[prop] = ''
      }
    }
    field.defaultValue = boundFieldsFormData.value[prop]
  })
}, { deep: true })

// boundFields / 分组列表变化时，刷新右侧“按分组预览”的映射
watch([boundFields, modelFieldGroups], () => {
  syncPreviewGroupsFromBoundFields()
}, { deep: true })

// 监听表单数据变化
watch(boundFieldsFormData, () => {
  boundFields.value.forEach((field) => {
    const prop = getBoundFieldProp(field)
    if (prop in boundFieldsFormData.value) {
      field.defaultValue = boundFieldsFormData.value[prop]
    }
  })
}, { deep: true })

// 全局 dragover 监听，用于持续更新鼠标位置
const handleGlobalDragOver = (event: DragEvent) => {
  if (isDraggingField.value && event.clientY !== undefined) {
    lastDragMouseY.value = event.clientY
  }
}

// 停止自动滚动
const stopAutoScroll = () => {
  if (autoScrollInterval) {
    clearInterval(autoScrollInterval)
    autoScrollInterval = null
  }
  lastDragMouseY.value = null
}

// 存储最后拖拽时的鼠标Y坐标
const lastDragMouseY = ref<number | null>(null)

// 模型拖拽开始
const handleModelDragStart = (model: any, event: DragEvent) => {
  draggedModel.value = model
  isDraggingModel.value = true
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData('application/model', JSON.stringify(model))
  }
}

// 模型拖拽结束
const handleModelDragEnd = () => {
  setTimeout(() => {
    draggedModel.value = null
    isDraggingModel.value = false
  }, 100)
}

// 规范化树节点数据
const normalizeTreeData = (nodes: any[]): any[] => {
  if (!Array.isArray(nodes)) {
    return []
  }
  return nodes.map(node => {
    const normalizedNode = { ...node }
    if (normalizedNode.children === null) {
      normalizedNode.children = undefined
    } else if (Array.isArray(normalizedNode.children) && normalizedNode.children.length > 0) {
      normalizedNode.children = normalizeTreeData(normalizedNode.children)
    }
    return normalizedNode
  })
}

// 加载模型列表
const loadModelTree = async () => {
  try {
    if (!props.currentBusinessType) {
      console.warn('业务类型未设置，无法加载模型列表')
      modelTree.value = []
      return
    }

    const businessCode = String(props.currentBusinessType)
    const res = await TemplateModelApi.listModels({ businessTypeCode: businessCode })
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    // 只显示非模板的模型
    modelTree.value = list.filter((item: any) => !item.isTemplate).map((item: any) => ({
      ...item,
      isTemplate: false
    }))
  } catch (error) {
    console.error('获取模型列表失败', error)
    message.error('加载模型列表失败')
    modelTree.value = []
  }
}

// 新增模型
const handleCreateModel = () => {
  // 打开模型信息弹窗
  editingModelId.value = undefined
  editingModelName.value = ''
  editingModelDescription.value = ''
  modelInfoDialogVisible.value = true
}

const handleOpenRefMultiDialog = (fieldItem: any) => {
  console.log(fieldItem)
  // 用element-plus的message.warning报警告
  message.warning('请添加实体时再点击')

}

// 加载模型字段预览（预览模式）
const loadModelPreview = async (id: number) => {
  formLoading.value = true
  try {
    const fieldsRes = await getModelFields(id)
    const fieldsList = Array.isArray(fieldsRes) ? fieldsRes : (fieldsRes?.data || fieldsRes?.list || [])

    if (fieldsList && fieldsList.length > 0) {
      boundFields.value = fieldsList.map((item: any, index: number) => {
        const field = item.field || item
        const fieldConfig = {
          ...field,
          id: field.id,
          required: item.required || false,
          defaultValue: item.defaultValue || null,
          sort: index + 1,
          isInherited: item.isInherited || false
        }

        const prop = getBoundFieldProp(fieldConfig)
        const fieldType = getBoundFieldType(fieldConfig)

        if (item.defaultValue !== undefined && item.defaultValue !== null) {
          boundFieldsFormData.value[prop] = item.defaultValue
        } else {
          switch (fieldType) {
          case 'COORDINATE':
            boundFieldsFormData.value[prop] = {
              lng: null,
              lat: null
            }
            break
            case 'BOOLEAN':
              boundFieldsFormData.value[prop] = false
              break
            case 'INTEGER':
            case 'FLOAT':
            case 'NUMBER':
              boundFieldsFormData.value[prop] = null
              break
            case 'STRING':
            case 'TEXT':
              boundFieldsFormData.value[prop] = ''
              break
            case 'DATE':
            case 'DATETIME':
              boundFieldsFormData.value[prop] = null
              break
            case 'ENUM':
              const enumOptions = getBoundEnumOptions(fieldConfig)
              boundFieldsFormData.value[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
              break
            default:
              boundFieldsFormData.value[prop] = ''
          }
        }

        return fieldConfig
      })
    } else {
      boundFields.value = []
    }
  } catch (fieldError) {
    console.error('获取模型字段预览失败:', fieldError)
    boundFields.value = []
  } finally {
    formLoading.value = false
  }

  // 加载分组信息并同步分组展示
  await loadModelFieldGroupsForPreview(id)

  // 预览模式下也尝试同步当前模型编码，便于后续进入编辑 / 绑定字段时回用
  try {
    const res = await TemplateModelApi.getModel(id)
    if (res && (res as any).code) {
      currentModelCode.value = String((res as any).code || '')
    }
  } catch {
    // 忽略获取失败
  }
}

// 模型节点点击
const handleModelNodeClick = async (data: any) => {
  // 如果正在拖拽，不触发点击事件
  if (isDraggingModel.value || draggedModel.value) {
    return
  }

  // 点击模型节点时切换到预览模式
  isPreviewMode.value = true
  selectedNode.value = data
  isTemplateMode.value = false

  // 加载字段预览
  await loadModelPreview(data.id)
}

// 模型节点悬停：仅用于显示编辑/删除按钮（悬浮预览已移除）
const handleModelNodeHover = (data: any) => {
  if (!data?.id) return
  hoveredModelId.value = data.id
}

// 模型节点离开：隐藏编辑/删除按钮（悬浮预览已移除）
const handleModelNodeLeave = () => {
  // 清除悬停状态，隐藏编辑和删除按钮
  hoveredModelId.value = null
}

// 加载模型数据用于编辑
const loadModelForEdit = async (id: number) => {
  formType.value = 'update'
  formLoading.value = true
  try {
    const res = await TemplateModelApi.getModel(id)
    if (res) {
      const model = res
      formData.value = {
        id: model.id,
        name: model.name,
        description: model.description || '',
        status: model.status,
        categoryId: model.categoryId,
        nameFieldCode: model.nameFieldCode || '',
        businessTypeCode: model.businessTypeCode,
        isTemplate: model.isTemplate || selectedNode.value?.isTemplate || false
      } as ModelUpdateReqVO & { isTemplate?: boolean }

      // 同步当前模型编码（来自 /system/business/models/get）
      if ((model as any).code) {
        currentModelCode.value = String((model as any).code || '')
      }
    }

    try {
      const fieldsRes = await getModelFields(id)
      const fieldsList = Array.isArray(fieldsRes) ? fieldsRes : (fieldsRes?.data || fieldsRes?.list || [])

      if (fieldsList && fieldsList.length > 0) {
        boundFields.value = fieldsList.map((item: any, index: number) => {
          const field = item.field || item
          const fieldConfig = {
            ...field,
            id: field.id,
            required: item.required || false,
            defaultValue: item.defaultValue || null,
            sort: index + 1,
            isInherited: item.isInherited || false
          }

          const prop = getBoundFieldProp(fieldConfig)
          const fieldType = getBoundFieldType(fieldConfig)

          if (item.defaultValue !== undefined && item.defaultValue !== null) {
            boundFieldsFormData.value[prop] = item.defaultValue
          } else {
            switch (fieldType) {
          case 'COORDINATE':
            boundFieldsFormData.value[prop] = {
              lng: null,
              lat: null
            }
            break
              case 'BOOLEAN':
                boundFieldsFormData.value[prop] = false
                break
              case 'INTEGER':
              case 'FLOAT':
              case 'NUMBER':
                boundFieldsFormData.value[prop] = null
                break
              case 'STRING':
              case 'TEXT':
                boundFieldsFormData.value[prop] = ''
                break
              case 'DATE':
              case 'DATETIME':
                boundFieldsFormData.value[prop] = null
                break
              case 'ENUM':
                const enumOptions = getBoundEnumOptions(fieldConfig)
                boundFieldsFormData.value[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
                break
              default:
                boundFieldsFormData.value[prop] = ''
            }
          }

          return fieldConfig
        })
      }
    } catch (fieldError) {
      console.error('获取模型字段失败:', fieldError)
      boundFields.value = []
    }

    // 保存原始数据用于恢复功能
    originalFormData.value = JSON.parse(JSON.stringify(formData.value))
    originalBoundFields.value = JSON.parse(JSON.stringify(boundFields.value))
    originalBoundFieldsFormData.value = JSON.parse(JSON.stringify(boundFieldsFormData.value))
  } catch (error) {
    console.error('获取模型详情失败:', error)
  } finally {
    formLoading.value = false
  }
}

// 删除模型
const handleDeleteModel = async (data: any) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除模型"${data.name}"吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    await TemplateModelApi.deleteModel(data.id)
    message.success('删除成功')
    await loadModelTree()
    selectedNode.value = null
    handleResetForm()
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除失败', error)
      message.error('删除失败')
    }
  }
}

// 重置表单
const handleResetForm = () => {
  formRef.value?.resetFields()
  boundFields.value = []
  boundFieldsFormData.value = {}
  formType.value = 'create'
  selectedNode.value = null
  parentTemplateName.value = ''
  isTemplateMode.value = false
  formData.value = {
    name: '',
    businessTypeCode: props.currentBusinessType ? String(props.currentBusinessType) : '',
    description: '',
    status: 1,
    isTemplate: false,
    categoryId: undefined,
    nameFieldCode: ''
  }

  // 清除原始数据
  originalFormData.value = null
  originalBoundFields.value = []
  originalBoundFieldsFormData.value = {}
}

// 绑定字段到模板
const bindFieldsToTemplate = async (templateId: number) => {
  if (!boundFields.value || boundFields.value.length === 0) {
    return
  }

  try {
    const fieldAssignments: TemplateFieldAssignmentReqVO[] = boundFields.value.map((field) => {
      const fieldId = field.id || field.field?.id
      const prop = getBoundFieldProp(field)
      const rawDefaultValue = boundFieldsFormData.value[prop] ?? field.defaultValue ?? null
      const fieldType = getBoundFieldType(field)

      let defaultValue: string | undefined
      if (rawDefaultValue !== null && rawDefaultValue !== undefined) {
        if (fieldType === 'COORDINATE' && typeof rawDefaultValue === 'object') {
          // 坐标类型：以 JSON 字符串形式保存 { lng, lat }
          defaultValue = JSON.stringify(rawDefaultValue)
        } else {
          defaultValue = String(rawDefaultValue)
        }
      }

      return {
        fieldId: fieldId,
        required: field.required || false,
        defaultValue,
        sortOrder: field.sort || 0
      }
    })

    await TemplateModelApi.batchAssignFieldsToTemplate(templateId, fieldAssignments)
  } catch (fieldError: any) {
    console.error('绑定字段失败', fieldError)
    throw new Error('字段绑定失败：' + (fieldError?.message || '未知错误'))
  }
}

// 绑定字段到模型
const bindFieldsToModel = async (modelId: number) => {
  if (!boundFields.value || boundFields.value.length === 0) {
    return
  }

  try {
    const fieldAssignments = boundFields.value
      .filter((field) => !isBaseField(field))
      .map((field) => {
      const fieldId = field.id || field.field?.id
      const prop = getBoundFieldProp(field)
      const rawDefaultValue = field.isInherited
        ? (field.defaultValue ?? null)
        : (boundFieldsFormData.value[prop] ?? field.defaultValue ?? null)

      const fieldType = getBoundFieldType(field)
      let defaultValue: any = rawDefaultValue

      // 坐标类型：默认值以 JSON 字符串形式提交，避免后端无法处理对象
      if (fieldType === 'COORDINATE' && rawDefaultValue && typeof rawDefaultValue === 'object') {
        defaultValue = JSON.stringify(rawDefaultValue)
      }

      const assignment: any = {
        fieldId: fieldId,
        required: field.required || false,
        defaultValue: defaultValue,
        sort: field.sort || 0,
        isInherited: field.isInherited || false
      }

      // 如果是枚举类型，将枚举选项添加到options参数中（需要序列化为JSON字符串）
      if (fieldType === 'ENUM') {
        const enumOptions = getBoundEnumOptions(field)
        if (enumOptions && enumOptions.length > 0) {
          assignment.options = JSON.stringify(enumOptions)
        }
      }

      // 如果是 ENTITY_REF 类型，同步透传目标业务类型和目标 Model 编码（如果已知 / 可推导）
      if (fieldType === 'ENTITY_REF') {
        const tbt =
          field.targetBusinessType ??
          field.field?.targetBusinessType ??
          null
        let tmc: string | null =
          field.targetModelCode ??
          field.field?.targetModelCode ??
          null

        // 如果目标 Model 编码为空，则尝试从 refModelCodes 推导
        if (!tmc) {
          const rawRefCodes =
            field.refModelCodes ??
            field.field?.refModelCodes ??
            ''
          if (rawRefCodes && typeof rawRefCodes === 'string') {
            const trimmed = rawRefCodes.trim()
            try {
              if (trimmed.startsWith('[')) {
                const arr = JSON.parse(trimmed)
                if (Array.isArray(arr) && arr.length > 0 && arr[0] != null) {
                  tmc = String(arr[0]).trim()
                }
              } else {
                const first = trimmed.split(',')[0]
                const cleaned = first.replace(/^[\s"\[]+/, '').replace(/[\s"\]]+$/, '')
                if (cleaned) {
                  tmc = cleaned
                }
              }
            } catch (e) {
              console.warn('解析 ENTITY_REF 字段 refModelCodes 失败:', rawRefCodes, e)
            }
          }
        }

        // 如果仍然没有解析出目标 Model 编码，则兜底使用当前模型编码（来自 currentModelCode）
        if (!tmc && currentModelCode.value) {
          tmc = String(currentModelCode.value).trim()
        }

        if (tbt) {
          assignment.targetBusinessType = String(tbt)
        }
        if (tmc) {
          assignment.targetModelCode = String(tmc)
        }
      }

      return assignment
    })

    await assignFieldsToModel({
      modelId: modelId,
      fieldAssignments: fieldAssignments
    })
  } catch (fieldError: any) {
    console.error('绑定字段失败', fieldError)
    throw new Error('字段绑定失败：' + (fieldError?.message || '未知错误'))
  }
}

// 提交表单
const submitForm = async () => {
  const valid = await formRef.value?.validate()
  if (!valid) return

  formLoading.value = true
  try {
    let templateId: number | undefined
    let modelId: number | undefined

    // 模板相关操作
    if (formType.value === 'createTemplate') {
      const createData: TemplateCreateReqVO = {
        name: formData.value.name || '',
        businessTypeCode: props.currentBusinessType ? String(props.currentBusinessType) : (formData.value as any).businessTypeCode || '',
        description: formData.value.description,
        status: (formData.value as any).status || 1
      }
      const createResult = await TemplateModelApi.createTemplate(createData)
      templateId = createResult?.data || createResult
      if (!templateId) {
        throw new Error('创建模板成功，但未获取到模板ID')
      }
      message.success('创建成功')

      if (boundFields.value && boundFields.value.length > 0) {
        try {
          await bindFieldsToTemplate(templateId)
        } catch (fieldError: any) {
          console.error('绑定字段失败', fieldError)
          message.warning('模板创建成功，但字段绑定失败，请稍后手动添加字段')
        }
      }
    } else if (formType.value === 'updateTemplate') {
      const updateData = formData.value as any
      if (!updateData.id) {
        throw new Error('更新模板时缺少模板ID')
      }
      templateId = updateData.id
      await TemplateModelApi.updateTemplate(updateData)
      message.success('更新成功')

      if (boundFields.value && boundFields.value.length > 0 && templateId) {
        try {
          await bindFieldsToTemplate(templateId)
        } catch (fieldError: any) {
          console.error('绑定字段失败', fieldError)
          message.warning('模板更新成功，但字段绑定失败，请稍后手动添加字段')
        }
      }

      // 更新原始数据为提交的数据，用于下次恢复
      originalFormData.value = JSON.parse(JSON.stringify(formData.value))
      originalBoundFields.value = JSON.parse(JSON.stringify(boundFields.value))
      originalBoundFieldsFormData.value = JSON.parse(JSON.stringify(boundFieldsFormData.value))
    }
    // 模型相关操作
    else if (formType.value === 'create') {
      const createData = {
        ...formData.value,
        businessTypeCode: props.currentBusinessType ? String(props.currentBusinessType) : (formData.value as ModelCreateReqVO).businessTypeCode
      } as ModelCreateReqVO
      const createResult = await TemplateModelApi.createModel(createData)
      modelId = createResult?.data || createResult
      if (!modelId) {
        throw new Error('创建模型成功，但未获取到模型ID')
      }
      message.success('创建成功')

      if (boundFields.value && boundFields.value.length > 0) {
        try {
          await bindFieldsToModel(modelId)
        } catch (fieldError: any) {
          console.error('绑定字段失败', fieldError)
          message.warning('模型创建成功，但字段绑定失败，请稍后手动添加字段')
        }
      }
    } else if (formType.value === 'createChild') {
      const createResult = await TemplateModelApi.createChildModel(formData.value as ChildModelCreateReqVO)
      modelId = createResult?.data || createResult
      if (!modelId) {
        throw new Error('创建子模型成功，但未获取到模型ID')
      }
      message.success('创建子模型成功')

      if (boundFields.value && boundFields.value.length > 0) {
        try {
          await bindFieldsToModel(modelId)
        } catch (fieldError: any) {
          console.error('绑定字段失败', fieldError)
          message.warning('子模型创建成功，但字段绑定失败，请稍后手动添加字段')
        }
      }
    } else if (formType.value === 'update') {
      const updateData = formData.value as ModelUpdateReqVO
      if (!updateData.id) {
        throw new Error('更新模型时缺少模型ID')
      }
      modelId = updateData.id
      await TemplateModelApi.updateModel(updateData)
      message.success('更新成功')

      if (boundFields.value && boundFields.value.length > 0) {
        try {
          await bindFieldsToModel(modelId)
        } catch (fieldError: any) {
          console.error('绑定字段失败', fieldError)
          message.warning('模型更新成功，但字段绑定失败，请稍后手动添加字段')
        }
      }

      // 更新原始数据为提交的数据，用于下次恢复
      originalFormData.value = JSON.parse(JSON.stringify(formData.value))
      originalBoundFields.value = JSON.parse(JSON.stringify(boundFields.value))
      originalBoundFieldsFormData.value = JSON.parse(JSON.stringify(boundFieldsFormData.value))
    }

    // 刷新列表
    await loadModelTree()
    handleResetForm()
  } catch (error: any) {
    console.error('提交失败:', error)
    message.error(error?.message || '操作失败')
  } finally {
    formLoading.value = false
  }
}

// 打开抽屉
// openMode：
// - 'preview' 预览模式（默认）
// - 'edit'    编辑模式（加载第一个模型进入编辑）
// - 'create'  新增模式（直接进入“新增模型”表单）
const open = async (
  _businessType?: string | number,
  openMode: 'preview' | 'edit' | 'create' = 'preview'
) => {
  dialogVisible.value = true
  handleResetForm()
  await loadModelTree()
  await loadFieldList()
  await loadFieldGroupList()

  // create：直接进入新增模型编辑态，不自动选中/加载模型
  if (openMode === 'create') {
    handleCreateModel()
    return
  }

  // 根据入参设置模式，默认预览
  isPreviewMode.value = openMode === 'preview'

  // 默认加载第一个模型
  if (modelTree.value && modelTree.value.length > 0) {
    const firstModel = modelTree.value[0]
    selectedNode.value = firstModel
    isTemplateMode.value = false
    if (openMode === 'preview') {
      // 预览模式：加载字段预览
      await loadModelPreview(firstModel.id)
    } else {
      // 编辑模式：加载模型详情用于编辑
      await loadModelForEdit(firstModel.id)
    }

    // 选中第一个模型节点
    await nextTick()
    if (modelTreeRef.value) {
      modelTreeRef.value.setCurrentKey(firstModel.id)
    }
  }
}

// 更新已绑定字段
const handleUpdateBoundFields = (fields: any[]) => {
  boundFields.value = fields
}

// 更新已绑定字段表单数据
const handleUpdateBoundFieldsFormData = (data: Record<string, any>) => {
  boundFieldsFormData.value = data
}

// 打开字段绑定弹窗
const openFieldBindingDialog = () => {
  // 保存当前状态作为原始状态，用于比较是否有改动
  originalBoundFields.value = JSON.parse(JSON.stringify(boundFields.value))
  originalBoundFieldsFormData.value = JSON.parse(JSON.stringify(boundFieldsFormData.value))

  fieldBindingDialogVisible.value = true
}

// 编辑模型
const handleEditModel = async (model: any) => {
  if (!model || !model.id) {
    ElMessage.warning('模型信息不完整')
    return
  }

  // 打开模型信息弹窗
  editingModelId.value = model.id
  editingModelName.value = model.name || ''
  editingModelDescription.value = model.description || ''
  modelInfoDialogVisible.value = true
}

// 从预览模式切换到编辑模式并打开字段绑定弹窗
const handleEditFromPreview = async () => {
  if (!selectedNode.value || !selectedNode.value.id) {
    ElMessage.warning('请先选择一个模型')
    return
  }

  // 加载模型数据用于编辑
  await loadModelForEdit(selectedNode.value.id)
  
  // 直接打开字段绑定弹窗
  openFieldBindingDialog()
}

// 关闭字段绑定弹窗
const handleFieldBindingDialogClosed = () => {
  fieldBindingDialogVisible.value = false
}


// 处理字段绑定弹窗确定按钮
const handleFieldBindingConfirm = async () => {
  try {
    // 调用模型绑定接口，更新绑定的字段信息
    const formDataValue = formData.value as any
    if (formDataValue.id) {
      await bindFieldsToModel(formDataValue.id)
    }

    // 更新原始状态，表示改动已被保存
    originalBoundFields.value = JSON.parse(JSON.stringify(boundFields.value))
    originalBoundFieldsFormData.value = JSON.parse(JSON.stringify(boundFieldsFormData.value))

    // 关闭弹窗
    fieldBindingDialogVisible.value = false

    // 提示用户保存成功
    message.success('字段绑定保存成功')
    
    // 刷新模型列表
    await loadModelTree()
  } catch (error: any) {
    console.error('字段绑定保存失败', error)
    message.error('字段绑定保存失败：' + (error?.message || '未知错误'))
  }
}

// 处理模型信息弹窗成功回调
const handleModelInfoSuccess = async (modelId: number, _modelName: string) => {
  // 刷新模型列表
  await loadModelTree()
  
  // 查找新创建的模型节点
  const findModelNode = (nodes: any[]): any => {
    for (const node of nodes) {
      if (node.id === modelId) {
        return node
      }
      if (node.children && node.children.length > 0) {
        const found = findModelNode(node.children)
        if (found) return found
      }
    }
    return null
  }
  
  const newModelNode = findModelNode(modelTree.value)
  if (newModelNode) {
    // 设置选中的节点
    selectedNode.value = newModelNode
    isTemplateMode.value = false
    
    // 等待DOM更新后选中树节点
    await nextTick()
    if (modelTreeRef.value) {
      modelTreeRef.value.setCurrentKey(modelId)
    }
  }
  
  // 设置 formData.id，确保字段绑定弹窗能获取到模型ID
  formData.value.id = modelId
  
  // 切换到预览模式并加载模型预览
  isPreviewMode.value = true
  await loadModelPreview(modelId)
  
  // 打开字段绑定弹窗
  openFieldBindingDialog()
}


onMounted(async () => {
  await loadFieldList()
})

onBeforeUnmount(() => {
  // 清理自动滚动定时器
  stopAutoScroll()
  // 移除全局 dragover 监听
  document.removeEventListener('dragover', handleGlobalDragOver)
})

defineExpose({ open })
</script>

<style scoped lang="scss">
.model-manage-content {
  display: flex;
  height: 100%;
  gap: 16px;
}

.model-tree-section {
  width: 30%;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  border-right: 1px solid #e4e7ed;
  padding-right: 16px;
  height: 100%;
}


.model-tree-section-bottom {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;

  .section-title {
    font-size: 16px;
    font-weight: 500;
    color: #303133;
    margin: 0;
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .form-actions {
    display: flex;
    gap: 8px;
  }

  .model-search-wrapper {
    display: flex;
    align-items: center;

    .model-search-input {
      width: 0;
      overflow: hidden;
      transition: width 0.25s ease;
      margin-right: 8px;
    }

    &.is-expanded {
      .model-search-input {
        width: 200px;
      }
    }
  }
}

.tree-container {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

// 树节点样式
:deep(.el-tree-node__content) {
  .tree-node-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding-right: 8px;
    cursor: move;

    // &:hover {
    //   background-color: #f5f7fa;
    // }

    .tree-node-main {
      display: flex;
      align-items: center;
      flex: 1;
      min-width: 0;
      gap: 8px;

      .template-icon,
      .model-icon {
        font-size: 16px;
        color: #409eff;
      }

      .node-label {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .template-tag,
      .model-tag {
        margin-left: 8px;
        flex-shrink: 0;
      }
    }

    .tree-node-actions {
      display: flex;
      align-items: center;
      gap: 4px;
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.2s ease, visibility 0.2s ease;
      flex-shrink: 0;
      margin-left: 8px;

      &.is-visible {
        opacity: 1;
        visibility: visible;
      }

      .el-button {
        padding: 4px;
      }
    }
  }
}

.model-form-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  position: relative;
}

.form-container {
  flex: 1;
  overflow-y: auto;
  position: relative;
  padding-bottom: 60px;
}

.form-footer {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border-top: 1px solid #e4e7ed;
  z-index: 10;

  .form-actions {
    display: flex;
    gap: 12px;
  }
}

.template-model-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
}

.field-preview-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;

  .section-title {
    display: flex;
    align-items: center;
    justify-content: space-between;


    >span {
      flex: 1;
    }
  }
}

.preview-field-groups {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.preview-field-group {
  border: 1px solid #ebeef5;
  border-radius: 6px;
  overflow: hidden;
  background: #fff;
}

.preview-group-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  cursor: pointer;
  user-select: none;
  background: #f5f7fa;

  &:hover {
    background: #eef5ff;
  }

  .preview-group-title {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .group-color-indicator {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  .group-name {
    font-weight: 500;
    color: #303133;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .group-field-count {
    color: #909399;
    font-size: 12px;
    flex-shrink: 0;
  }

  .preview-group-toggle-icon {
    color: #606266;
    flex-shrink: 0;
  }
}

.preview-group-fields {
  padding: 10px 12px 4px 12px;
}

.preview-group-empty {
  padding: 6px 0 10px 0;
}

.preview-ungrouped {
  margin-top: 10px;
}

.template-model-form {
  flex: 0 0 auto;
  min-width: 0;
  overflow: auto;
  padding-right: 8px;
}


.field-preview-content {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  min-height: 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;

  .card-title {
    font-weight: 500;
    font-size: 16px;
    color: #303133;
  }

  .card-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .model-search-wrapper {
    display: flex;
    align-items: center;

    .model-search-input {
      width: 0;
      overflow: hidden;
      transition: width 0.25s ease;
      margin-right: 8px;
    }

    &.is-expanded {
      .model-search-input {
        width: 200px;
      }
    }
  }
}


.model-preview-popover {
  .preview-field-control {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
  }

  .field-unit {
    white-space: nowrap;
    flex-shrink: 0;
    color: #606266;
  }
}
</style>

<style>
.model-manage-drawer {
  .el-drawer__header {
    margin-bottom: 0 !important;
  }

  .el-drawer__body {
    padding: 20px;
    overflow: hidden;
  }
}
</style>