<template>
  <el-drawer
    v-model="visible"
    :title="drawerTitle"
    direction="rtl"
    size="600px"
    class="custom-drawer"
  >
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
     
      style="padding: 12px 20px 0"
    >
      <el-form-item :label="nameFieldLabel" prop="name" required>
        <el-input v-model="formData.name" :placeholder="nameFieldPlaceholder" />
      </el-form-item>
      <el-form-item label="分类" prop="categoryId" v-if="showCategoryField">
        <el-popover
          v-model:visible="categoryTreePopoverVisible"
          placement="bottom-start"
          :width="400"
          trigger="click"
          popper-class="category-tree-popover"
        >
          <template #reference>
            <el-input
              :model-value="selectedCategoryName"
              placeholder="请选择分类"
              readonly
              class="category-tree-input"
              :clearable="true"
              @clear="handleClearCategory"
            >
              <template #suffix>
                <el-icon class="el-input__icon">
                  <ArrowDown />
                </el-icon>
              </template>
            </el-input>
          </template>
          <div class="category-tree-wrapper">
            <el-tree
              v-if="categoryTree.length > 0"
              :data="categoryTree"
              :props="{ children: 'children', label: 'name' }"
              node-key="id"
              :default-expand-all="true"
              :expand-on-click-node="false"
              class="category-select-tree"
              @node-click="handleCategoryNodeClick"
            >
              <template #default="{ node, data }">
                <div
                  class="tree-node-content"
                  :class="{
                    'is-selected': formData.categoryId === data.id,
                    'is-leaf': isLeafCategory(data),
                    'is-parent': !isLeafCategory(data)
                  }"
                >
                  <span class="node-label">{{ node.label }}</span>
                  <!-- <el-tag v-if="!isLeafCategory(data)" size="small" type="info">父级</el-tag> -->
                </div>
              </template>
            </el-tree>
            <el-empty v-else description="暂无分类数据" />
          </div>
        </el-popover>
      </el-form-item>

      <el-form-item label="模型" prop="modelId" required>
        <el-popover
          v-model:visible="modelTreePopoverVisible"
          placement="bottom-start"
          :width="400"
          trigger="click"
          popper-class="model-tree-popover"
        >
          <template #reference>
            <el-input
              :model-value="selectedModelName"
              placeholder="请选择模型"
              readonly
              class="model-tree-input"
              clearable
              @clear="handleClearModel"
            >
              <template #suffix>
                <el-icon class="el-input__icon">
                  <ArrowDown />
                </el-icon>
              </template>
            </el-input>
          </template>
          <div class="model-tree-wrapper">
            <el-tree
              v-if="modelTreeData.length > 0"
              :data="modelTreeData"
              :props="{ children: 'children', label: 'name' }"
              node-key="id"
              :default-expand-all="true"
              :expand-on-click-node="false"
              class="model-select-tree"
              @node-click="handleModelTreeNodeClick"
            >
              <template #default="{ node, data }">
                <div 
                  class="tree-node-content" 
                  :class="{ 
                    'is-model': !data.isTemplate,
                    'is-template': data.isTemplate,
                    'is-selected': formData.modelId === data.id
                  }"
                >
                  <span class="node-label">
                    <el-tag
                      v-if="data.isTemplate"
                      size="small"
                      type="warning"
                      style="margin-right: 6px"
                    >
                      模板
                    </el-tag>
                    <el-tag
                      v-else
                      size="small"
                      type="primary"
                      style="margin-right: 6px"
                    >
                      模型
                    </el-tag>
                    {{ node.label }}
                  </span>
                </div>
              </template>
            </el-tree>
            <el-empty v-else description="暂无模型数据" />
          </div>
        </el-popover>
      </el-form-item>

      <!-- 当模型字段有分组配置时，按分组展示 -->
      <template v-if="groupedModelFields.groups.length">
        <!-- 分组字段 -->
        <div
          v-for="groupItem in groupedModelFields.groups"
          :key="groupItem.group.id"
          class="model-field-group-block"
        >
          <el-divider>
            {{ groupItem.group.name || '未命名分组' }}
          </el-divider>
          <el-form-item
            v-for="field in groupItem.fields"
            :key="field?.field?.id"
            :label="getAliasLabelForModelField(field)"
            :prop="`customFields.${field?.field?.id}`"
            :required="field?.required"
          >
            <DynamicFieldRenderer
              v-model="formData.customFields[field.field.id]"
              :field="field"
              :enable-coordinate-select="true"
              :grouped-entity-ref-options="getGroupedEntityRefOptions(field.field.id)"
              :entity-ref-options-loading="entityRefOptionsLoading[field.field.id]"
              :entity-ref-entity-names="(entityRefNameMap[field.field.id] || {})"
              :batch-entity-ref-entity-names="(batchEntityRefNameMap[field.field.id] || {})"
              :ref-multi-selected-ids="field.field.type === 'REF_Multi' ? (Array.isArray(formData.customFields[field.field.id]) ? formData.customFields[field.field.id] : []) : []"
              :ref-multi-display-text="field.field.type === 'REF_Multi' ? getRefMultiDisplayText(field.field.id) : ''"
              mode="form"
              @load-entity-ref-options="loadEntityRefOptions"
              @open-ref-multi-dialog="handleOpenRefMultiDialog"
              @clear-ref-multi="handleClearRefMulti"
            />
          </el-form-item>
        </div>

        <!-- 未分组字段 -->
        <template v-if="groupedModelFields.ungrouped.length">
          <el-divider>未分组</el-divider>
          <el-form-item
            v-for="field in groupedModelFields.ungrouped"
            :key="field?.field?.id"
            :label="getAliasLabelForModelField(field)"
            :prop="`customFields.${field?.field?.id}`"
            :required="field?.required"
          >
            <DynamicFieldRenderer
              v-model="formData.customFields[field.field.id]"
              :field="field"
              :enable-coordinate-select="true"
              :grouped-entity-ref-options="getGroupedEntityRefOptions(field.field.id)"
              :entity-ref-options-loading="entityRefOptionsLoading[field.field.id]"
              :entity-ref-entity-names="(entityRefNameMap[field.field.id] || {})"
              :batch-entity-ref-entity-names="(batchEntityRefNameMap[field.field.id] || {})"
              :ref-multi-selected-ids="field.field.type === 'REF_Multi' ? (Array.isArray(formData.customFields[field.field.id]) ? formData.customFields[field.field.id] : []) : []"
              :ref-multi-display-text="field.field.type === 'REF_Multi' ? getRefMultiDisplayText(field.field.id) : ''"
              mode="form"
              @load-entity-ref-options="loadEntityRefOptions"
              @open-ref-multi-dialog="handleOpenRefMultiDialog"
              @clear-ref-multi="handleClearRefMulti"
            />
          </el-form-item>
        </template>
      </template>

      <!-- 没有分组配置时，保持原来的平铺展示 -->
      <template v-else>
        <el-form-item
          v-for="field in modelFields"
          :key="field?.field?.id"
          :label="getAliasLabelForModelField(field)"
          :prop="`customFields.${field?.field?.id}`"
          :required="field?.required"
        >
          <DynamicFieldRenderer
            v-model="formData.customFields[field.field.id]"
            :field="field"
            :enable-coordinate-select="true"
            :grouped-entity-ref-options="getGroupedEntityRefOptions(field.field.id)"
            :entity-ref-options-loading="entityRefOptionsLoading[field.field.id]"
            :entity-ref-entity-names="(entityRefNameMap[field.field.id] || {})"
            :batch-entity-ref-entity-names="(batchEntityRefNameMap[field.field.id] || {})"
            :ref-multi-selected-ids="field.field.type === 'REF_Multi' ? (Array.isArray(formData.customFields[field.field.id]) ? formData.customFields[field.field.id] : []) : []"
            :ref-multi-display-text="field.field.type === 'REF_Multi' ? getRefMultiDisplayText(field.field.id) : ''"
            mode="form"
            @load-entity-ref-options="loadEntityRefOptions"
            @open-ref-multi-dialog="handleOpenRefMultiDialog"
            @clear-ref-multi="handleClearRefMulti"
          />
        </el-form-item>
      </template>

      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio :label="1">启用</el-radio>
          <el-radio :label="0">禁用</el-radio>
        </el-radio-group>
      </el-form-item>

      <!-- 关联业务按钮 -->
      <!-- <el-form-item 
        v-for="view in relatedBusinessList" 
        :key="view.id"
        :label="getRelatedBusinessLabel(view)"
      >
        <el-button 
          type="primary" 
          @click="handleOpenRelatedBusinessDialog(view)"
        >
          {{ getRelatedBusinessButtonText(view) }}
        </el-button>
      </el-form-item> -->
    </el-form>

    <!-- 关联业务弹窗 -->
    <el-dialog
      v-model="relatedBusinessDialogVisible"
      :title="currentRelatedBusinessDialogTitle"
      width="600px"
    >
      <div>填写字段名----选择实体</div> 
      <template #footer>
        <el-button @click="relatedBusinessDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- REF_Multi 实体选择弹窗 -->
    <RefMultiEntitySelector
      v-model="refMultiDialogVisible"
      :target-business-type="refMultiTargetBusinessType"
      :field-name="currentRefMultiField?.field?.name"
      :display-field-code="currentRefMultiField?.displayFieldCode || currentRefMultiField?.targetNameFieldCode"
      :selected-ids="refMultiSelectedIds"
      @confirm="handleRefMultiConfirm"
    />

    <template #footer>
      <div style="padding: 10px 20px">
        <el-button type="primary" @click="submitForm" :loading="formLoading">确 定</el-button>
        <el-button @click="visible = false">取 消</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, nextTick } from 'vue'
import type { FormRules } from 'element-plus'
import { ArrowDown } from '@element-plus/icons-vue'
import { useMessage } from '@/hooks/web/useMessage'
import * as BusinessEntityApi from '@/api/businessEntities'
import * as BusinessModelApi from '@/api/businessModels'
import { CategoryApi } from '@/api/system/category'
import { TemplateModelApi } from '@/api/template'
import type { ParsedViewConfig } from '@/engine/types'
import RefMultiEntitySelector from './components/dialog/RefMultiEntitySelector.vue'
import { DynamicFieldRenderer } from './components/field'


defineOptions({ name: 'BusinessEntityDrawer' })

const emit = defineEmits<{
  success: []
}>()

interface BusinessModel {
  id: number
  name: string
  description?: string
  categoryId?: number
  businessTypeCode?: string | number
}

interface ModelField {
  field: {
    id: number
    name: string
    type: string
    code?: string  // 字段编码
    options?: any
    unit?: string | { label?: string; value?: string; name?: string }
    // 关联字段属性可能也在 field 对象中（从后端 FieldRespVO 返回）
    targetBusinessType?: string
    targetBusinessTypeName?: string
    targetModelCode?: string
    targetModelName?: string
  }
  required?: boolean
  defaultValue?: any
  validationRules?: string
  // 关联字段专用属性（ENTITY_REF 类型）
  refLibraryId?: number
  targetBusinessType?: string
  targetBusinessTypeName?: string
  targetModelCode?: string
  targetModelName?: string
  displayFieldCode?: string
  targetNameFieldCode?: string
}

const props = withDefaults(
  defineProps<{
    defaultBusinessTypeCode?: string | number
    modelList?: BusinessModel[]
    // 是否显示分类相关字段；easyIndex 中不需要分类时可关闭
    showCategory?: boolean
    // 是否显示分类树（当为 false 时，不展示分类字段）
    showCategoryTree?: boolean
    // 当前视图的顶级分类ID（用于把“分类体系根节点”从下拉中隐藏，只展示其子分类）
    topLevelCategoryId?: number | string | null
    // 是否是easyindex的分类及实体
    isEasyIndex?: boolean
    // 视图配置列表（用于获取关联业务）
    views?: ParsedViewConfig[]
    // 当前激活视图 ID（用于读取该视图的别名配置）
    activeViewId?: string
    // 当前视图的别名配置（父组件直接传入，避免 views 的浅响应式/引用缓存）
    aliasOptions?: any[]
    // 实体别名（用于显示标题）
    entityAlias?: string
    /** 分类类型代码（解耦后使用） */
    categoryTypeCode?: string
  }>(),
  {
    showCategory: true,
    showCategoryTree: true,
    isEasyIndex: false,
    views: () => [],
    activeViewId: '',
    aliasOptions: () => [],
    entityAlias: '',
    categoryTypeCode: ''
  }
)

const message = useMessage()

interface BusinessEntityFormModel {
  id?: number
  name: string
  categoryId?: number | null
  businessTypeCode: string | number
  modelId: number | null
  customFields: Record<string, any> // 将这里的类型从 number 改为 string
  status: number
}

const visible = ref(false)
const formLoading = ref(false)
const formRef = ref()
const isEditMode = ref(false)
const modelFields = ref<ModelField[]>([]) 
// 模型字段分组（来自模型字段分组配置）
const modelFieldGroups = ref<any[]>([])
const categoryTree = ref<any[]>([])
const modelTreeData = ref<any[]>([])
const modelTreePopoverVisible = ref(false)
const categoryTreePopoverVisible = ref(false)

// ========== 别名配置（aliasOption）相关 ==========
const currentViewAliasOptions = computed<any[]>(() => {
  // 优先使用父组件传入的 aliasOptions（更可靠）
  if (Array.isArray(props.aliasOptions) && props.aliasOptions.length >= 0) {
    return props.aliasOptions
  }
  const views = props.views || []
  // 优先按 activeViewId 定位
  const byId = props.activeViewId
    ? views.find((v: any) => v?.id === props.activeViewId)
    : undefined
  const target = byId || views.find((v: any) => (v as any)?.isDefault === true) || views[0]
  const opts = (target as any)?.aliasOption
  return Array.isArray(opts) ? opts : []
})

const getAliasLabelForModelField = (field: ModelField) => {
  const id = field?.field?.id
  const code = (field?.field as any)?.code || (field?.field as any)?.fieldCode
  const originName = field?.field?.name || ''
  if (!id || !code) return originName
  const opt = currentViewAliasOptions.value.find(
    (o: any) => String(o?.fieldId) === String(id) && String(o?.fieldCode) === String(code)
  )
  return (opt?.alias && String(opt.alias).trim()) || originName
}

// ========== 关联字段（ENTITY_REF）相关状态 ==========
// 关联字段选项缓存：key 为字段编码 (fieldCode)，value 为可选实体列表
const entityRefOptions = ref<Record<string, any[]>>({})
// 关联字段选项加载状态：key 为字段编码 (fieldCode)
const entityRefOptionsLoading = ref<Record<string, boolean>>({})
// BATCH_ENTITY_REF 名称回显：key 为 fieldId，value 为 { entityId -> name }，仅用于渲染名称，不参与选项加载
const batchEntityRefNameMap = ref<Record<number | string, Record<number | string, string>>>({})
// ENTITY_REF / ENTITY_REF_MULTI 名称回显：同上，用目标业务请求实体名称后按 fieldId 存储
const entityRefNameMap = ref<Record<number | string, Record<number | string, string>>>({})
const isEntityRef = (type: string) => type === 'ENTITY_REF' || type === 'ENTITY_REF_MULTI'

// 将关联实体选项按“分类”分组展示（如果没有分类则归为“未分类”）
const getGroupedEntityRefOptions = (fieldId: number) => {
  const options = entityRefOptions.value[fieldId] || []
  const groupsMap = new Map<string, any[]>()
  options.forEach((opt: any) => {
    const label = (opt.categoryName && String(opt.categoryName).trim()) || '未分类'
    if (!groupsMap.has(label)) groupsMap.set(label, [])
    groupsMap.get(label)!.push(opt)
  })
  return Array.from(groupsMap.entries()).map(([label, opts]) => ({
    label,
    options: opts
  }))
}

// ========== 模型字段分组相关 ==========

// 加载指定模型的字段分组配置
const loadModelFieldGroups = async (modelId: number) => {
  try {
    if (!modelId) {
      modelFieldGroups.value = []
      return
    }
    const res = await BusinessModelApi.listModelFieldGroups(modelId)
    const list =
      (Array.isArray(res) && res) ||
      // 兼容分页 / 包装格式
      (res as any)?.list ||
      (res as any)?.records ||
      (res as any)?.data ||
      []
    modelFieldGroups.value = list
  } catch (error) {
    console.error('获取模型字段分组失败', error)
    modelFieldGroups.value = []
  }
}

// 将模型字段按分组拆分，便于表单中分组展示
const groupedModelFields = computed(() => {
  const fields = modelFields.value || []
  const groups = modelFieldGroups.value || []

  // 没有字段，直接返回空
  if (!fields.length) {
    return {
      groups: [] as Array<{ group: any; fields: ModelField[] }>,
      ungrouped: [] as ModelField[]
    }
  }

  // 没有分组配置时，全部作为未分组字段
  if (!groups.length) {
    return {
      groups: [] as Array<{ group: any; fields: ModelField[] }>,
      ungrouped: fields
    }
  }

  // 根据分组配置里的 fields（fieldId + sort）来组织字段
  const groupedFieldIds = new Set<number>()

  const groupItems = (groups as any[]).map((group) => {
    const gid = Number(group?.id)
    if (!Number.isFinite(gid)) {
      return {
        group,
        fields: [] as ModelField[]
      }
    }

    const refs = Array.isArray(group?.fields) ? group.fields : []

    const groupFields = refs
      .map((ref: any) => {
        const fid =
          ref?.fieldId ??
          ref?.field?.id ??
          ref?.id
        if (fid == null) return null
        const field = fields.find(
          (f) =>
            f?.field?.id === fid ||
            (f as any)?.id === fid
        )
        if (field) {
          groupedFieldIds.add(field.field.id)
        }
        return field || null
      })
      .filter(Boolean) as ModelField[]

    // 分组内字段按分组里的 sort 为主，其次字段自身 sort
    groupFields.sort((a: any, b: any) => {
      const afid = a?.field?.id ?? (a as any)?.id
      const bfid = b?.field?.id ?? (b as any)?.id
      const aref = refs.find((r: any) => r?.fieldId === afid)
      const bref = refs.find((r: any) => r?.fieldId === bfid)
      const as = Number(aref?.sort ?? a?.sort ?? 0)
      const bs = Number(bref?.sort ?? b?.sort ?? 0)
      return as - bs
    })

    return {
      group,
      fields: groupFields
    }
  })

  // 未分组字段：不在任何分组里的字段
  const ungrouped = fields
    .filter((f: any) => {
      const fid = f?.field?.id ?? f?.id
      return fid != null && !groupedFieldIds.has(fid)
    })
    .slice()
    .sort((a: any, b: any) => Number(a?.sort ?? 0) - Number(b?.sort ?? 0))

  return {
    groups: groupItems,
    ungrouped
  }
})

// ========== 关联业务相关状态 ==========
// 关联业务弹窗显示状态
const relatedBusinessDialogVisible = ref(false)
// 当前打开的关联业务
const currentRelatedBusiness = ref<ParsedViewConfig | null>(null)

// ========== 关联实体选择弹窗相关状态（ENTITY_REF / REF_Multi / BATCH_ENTITY_REF） ==========
// 弹窗显示状态
const refMultiDialogVisible = ref(false)
// 当前打开的字段（ENTITY_REF / REF_Multi / BATCH_ENTITY_REF）
const currentRefMultiField = ref<ModelField | null>(null)
// BATCH_ENTITY_REF 时当前操作的分组下标，非 BATCH_ENTITY_REF 为 null
const currentBatchEntityRefGroupIndex = ref<number | null>(null)
// 目标业务类型（用于弹窗中加载目标实体）
const refMultiTargetBusinessType = ref<string | number>('')
// 已选中的实体ID列表（用于传递给弹窗；BATCH_ENTITY_REF 时为当前分组的 entityIds）
const refMultiSelectedIds = computed(() => {
  if (!currentRefMultiField.value) return []
  const fieldId = currentRefMultiField.value.field.id
  const fieldType = currentRefMultiField.value.field?.type
  const selected = formData.value.customFields[fieldId]
  // BATCH_ENTITY_REF：取当前分组下的 entityIds
  if (fieldType === 'BATCH_ENTITY_REF' && currentBatchEntityRefGroupIndex.value !== null) {
    const groups = Array.isArray(selected) ? selected : []
    const group = groups[currentBatchEntityRefGroupIndex.value]
    const ids = group?.entityIds
    return Array.isArray(ids) ? ids : []
  }
  // 多选场景：本身就是数组
  if (Array.isArray(selected)) {
    return selected
  }
  // 单选关联（ENTITY_REF）：如果已有单个值，则包装成数组，便于弹窗复用
  if (selected !== null && selected !== undefined && selected !== '') {
    return [selected]
  }
  return []
})

watch(refMultiDialogVisible, (visible) => {
  if (!visible) currentBatchEntityRefGroupIndex.value = null
})

// 统一控制是否展示分类相关内容：
// - 优先使用 showCategoryTree
// - 兼容旧的 showCategory 配置
const showCategoryField = computed(() => {
  return (props.showCategoryTree ?? props.showCategory) !== false
})

const formData = ref<BusinessEntityFormModel>({
  name: '',
  categoryId: null,
  businessTypeCode: props.defaultBusinessTypeCode || '',
  modelId: null,
  customFields: {},
  status: 1
})

// 父实体ID（用于添加子实体）
const parentId = ref<number | null>(null)

// 编辑时的原始分类ID（用于判断分类是否被修改）
const originalCategoryId = ref<number | null>(null)

// modelList 已不再使用，因为模板树数据已包含所有模型信息

// 获取选中的模型名称
const selectedModelName = computed(() => {
  if (!formData.value.modelId) return ''
  const findModelInTree = (nodes: any[]): any => {
    for (const node of nodes) {
      // 只查找模型节点（isTemplate不为true）
      // 确保类型匹配（字符串或数字）
      const nodeId = node.id
      const modelId = formData.value.modelId
      if (!node.isTemplate && (nodeId === modelId || String(nodeId) === String(modelId) || Number(nodeId) === Number(modelId))) {
        return node
      }
      if (node.children && node.children.length > 0) {
        const found = findModelInTree(node.children)
        if (found) return found
      }
    }
    return null
  }
  const model = findModelInTree(modelTreeData.value)
  return model ? model.name : ''
})

const selectedCategoryName = computed(() => {
  // 不展示分类时，直接返回空
  if (!showCategoryField.value) return ''
  if (!formData.value.categoryId) return ''
  const findCategoryInTree = (nodes: any[]): any => {
    for (const node of nodes) {
      if (node.id === formData.value.categoryId) {
        return node
      }
      if (node.children && node.children.length > 0) {
        const found = findCategoryInTree(node.children)
        if (found) return found
      }
    }
    return null
  }
  const category = findCategoryInTree(categoryTree.value)
  return category ? category.name : ''
})

// 表单校验规则（名称校验文案随 entityAlias 变化，由 watch 更新）
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '实体名称不能为空', trigger: 'blur' }],
  modelId: [{ required: true, message: '模型不能为空', trigger: 'change' }],
  businessTypeCode: [{ required: true, message: '业务类型不能为空', trigger: 'change' }]
})
watch(
  () => props.entityAlias,
  (alias) => {
    const nameRule = formRules.name?.[0]
    if (nameRule && typeof nameRule === 'object' && 'message' in nameRule) {
      (nameRule as { message: string }).message = `${alias || '实体'}名称不能为空`
    }
  },
  { immediate: true }
)

const drawerTitle = computed(() => {
  const alias = props.entityAlias || '实体'
  return isEditMode.value ? `编辑${alias}` : `新增${alias}`
})

// 名称字段的标签和占位符（有别名时用别名）
const nameFieldLabel = computed(() => {
  const alias = props.entityAlias || '实体'
  return `${alias}名称`
})
const nameFieldPlaceholder = computed(() => {
  const alias = props.entityAlias || '实体'
  return `请输入${alias}名称`
})

// 规范化树节点数据，将 null 的 children 转换为 undefined
const normalizeTreeData = (nodes: any[]): any[] => {
  if (!Array.isArray(nodes)) {
    return []
  }
  return nodes.map(node => {
    const normalizedNode = { ...node }
    // 将 null 的 children 转换为 undefined，空数组保持不变
    if (normalizedNode.children === null) {
      normalizedNode.children = undefined
    } else if (Array.isArray(normalizedNode.children) && normalizedNode.children.length > 0) {
      // 递归处理子节点
      normalizedNode.children = normalizeTreeData(normalizedNode.children)
    }
    return normalizedNode
  })
}

// 加载模型列表（保留用于向后兼容，但不再使用）
const loadModelList = async () => {
  // 不再需要单独加载模型列表，因为模板树中已包含模型数据
}

// 加载模板树（使用与index左侧相同的模板树数据）
const loadCategoryTree = async () => {
  try {
    // easyIndex 场景不需要分类时，直接清空并返回
    if (!showCategoryField.value) {
      categoryTree.value = []
      return
    }
    
    // 严格模式：优先使用传入的 categoryTypeCode
    const code = props.categoryTypeCode
    
    if (!code) {
      console.warn('[BusinessEntityDrawer] 严格模式：缺失 categoryTypeCode，分类树将不会加载')
      categoryTree.value = []
      return
    }
    
    const res = await CategoryApi.getCategoryTree({ categoryTypeCode: code })
  
    const treeData = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    // 规范化数据，确保 children 不会是 null
    const normalizedTreeData = normalizeTreeData(treeData)
    // 如果传入了 topLevelCategoryId，则只展示该节点的 children（避免把“分类管理/分类视图”这类体系根节点当作可选分类）
    if (props.topLevelCategoryId != null) {
      const root = normalizedTreeData.find((n: any) => String(n?.id) === String(props.topLevelCategoryId))
      categoryTree.value = (root?.children && Array.isArray(root.children)) ? root.children : []
    } else {
      categoryTree.value = normalizedTreeData
    }
  } catch (error) {
    console.error('获取分类树失败', error)
    categoryTree.value = []
  }
}

// 加载模型树
const loadModelTree = async () => {
  try {
    const businessCode = String(formData.value.businessTypeCode || props.defaultBusinessTypeCode || 6)
    const res = await TemplateModelApi.listModelsByBusinessType(businessCode)
    const treeData = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    // 规范化数据，确保 children 不会是 null，同时确保 isTemplate 字段存在（如果不存在则默认为 false）
    const normalizedTreeData = normalizeTreeData(treeData.map((item: any) => ({
      ...item,
      isTemplate: item.isTemplate ?? false
    })))
    modelTreeData.value = normalizedTreeData
  } catch (error) {
    console.error('获取模型树失败', error)
    modelTreeData.value = []
  }
}

// 获取枚举选项
const getEnumOptions = (field: any) => {
  if (field.type !== 'ENUM') return []

  // 后端返回的枚举选项字段
  const optionData = field.options

  if (Array.isArray(optionData)) {
    return optionData
  }

  if (typeof optionData === 'string') {
    try {
      return JSON.parse(optionData)
    } catch (e) {
      console.error('解析枚举选项失败', e)
    }
  }
  
  return []
}

// ========== 关联字段（ENTITY_REF）相关方法 ==========

/**
 * 加载关联字段的可选实体列表
 * 根据字段的 targetBusinessType 和 targetModelCode 获取可选实体
 */
const loadEntityRefOptions = async (fieldAssignment: any) => {
  const fieldId = fieldAssignment.field?.id
  if (!fieldId) {
    console.warn('关联字段缺少 fieldId:', fieldAssignment)
    return
  }
  const fieldCode = fieldAssignment.field?.code

  // 如果已经加载过（含空结果），不重复加载，避免空数据时 watchEffect 导致无限请求
  if (entityRefOptions.value[fieldId] !== undefined) {
    return
  }

  // 如果正在加载中，不重复请求
  if (entityRefOptionsLoading.value[fieldId]) {
    return
  }
  
  // 获取关联目标信息（从字段分配数据中获取；兼容直接传入 field 包装对象时从 field 上取）
  // 内层 field.targetBusinessType 可能为空，此时优先使用外层的 targetBusinessType
  const targetBusinessType =
    fieldAssignment.targetBusinessType ||
    fieldAssignment.field?.targetBusinessType
  const targetModelCode = fieldAssignment.targetModelCode ?? fieldAssignment.field?.targetModelCode
  const displayFieldCode = fieldAssignment.displayFieldCode || fieldAssignment.targetNameFieldCode || fieldAssignment.field?.displayFieldCode || fieldAssignment.field?.targetNameFieldCode
  
  if (!targetBusinessType) {
    console.warn('关联字段缺少 targetBusinessType:', fieldAssignment)
    return
  }
  
    entityRefOptionsLoading.value[fieldId] = true
  
  try {
    // 调用 API 获取目标业务类型下的实体列表
    const params: any = {
      businessTypeCode: targetBusinessType,
      status: '1' // 只获取启用状态的实体
    }
    
    // // 如果指定了目标 Model，添加过滤条件
    // if (targetModelCode) {
    //   // 需要先获取 modelId
    //   console.log('查询目标 Model:', targetBusinessType, targetModelCode)
    //   const modelsRes = await TemplateModelApi.listModelsByBusinessType(targetBusinessType)
    //   console.log('获取到的 modelsRes:', modelsRes)
    //   // 兼容不同的返回格式：直接数组 或 { data: [...] } 或 { list: [...] }
    //   const models = (Array.isArray(modelsRes) && modelsRes) || modelsRes?.data || modelsRes?.list || []
    //   console.log('解析后的 models 数组:', models)
    //   const targetModel = models?.find((m: any) => m.code === targetModelCode)
    //   console.log('找到的目标 Model:', targetModel)
    //   if (targetModel) {
    //     params.modelId = targetModel.id
    //   }
    // }
    
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
 
    const res = await BusinessEntityApi.getBusinessEntityList(params)
    const entities = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []

    // 处理实体列表，提取显示名称
    const options = entities.map((entity: any) => {
      let displayName = entity.name // 默认使用 name 字段
      
      // 如果指定了展示字段，尝试从 customFields 中获取
      if (displayFieldCode && entity.customFields) {
        const customFields = typeof entity.customFields === 'string' 
          ? JSON.parse(entity.customFields) 
          : entity.customFields
        // 尝试通过字段编码查找值
        const displayValue = Object.values(customFields).find((v: any) => v !== null && v !== undefined)
        if (displayValue) {
          displayName = String(displayValue)
        }
      }
      
      return {
        id: entity.id,
        name: entity.name,
        categoryName: entity.categoryName,
        displayName: displayName
      }
    })
    
    entityRefOptions.value[fieldId] = options
  } catch (error) {
    console.error('加载关联实体选项失败:', error)
    entityRefOptions.value[fieldId] = []
  } finally {
    entityRefOptionsLoading.value[fieldId] = false
  }
}

/**
 * 按业务类型 + 实体 ID 列表请求实体名称，仅用于 BATCH_ENTITY_REF 名称回显
 * @returns Record<id, name>
 */
const loadEntityNamesByBusinessTypeAndIds = async (
  businessTypeCode: string,
  ids: (number | string)[]
): Promise<Record<number | string, string>> => {
  if (!businessTypeCode || !ids.length) return {}
  try {
    const res = await BusinessEntityApi.getBusinessEntityListLightweight({
      businessTypeCode,
      // status: '1'
    })
    const list = (Array.isArray(res) && res) || (res as any)?.list || (res as any)?.records || (res as any)?.data || []
    console.log('loadEntityNamesByBusinessTypeAndIds list------>:', list)
    const nameMap: Record<number | string, string> = {}
    const idSet = new Set(ids.map((id) => Number(id)))
    for (const entity of list) {
      const id = entity?.id
      if (id != null && idSet.has(Number(id))) {
        nameMap[id] = entity?.name != null ? String(entity.name) : ''
      }
    }
    return nameMap
  } catch (e) {
    console.error('加载 BATCH_ENTITY_REF 实体名称失败', e)
    return {}
  }
}

/**
 * 清除关联字段选项缓存
 */
const clearEntityRefOptions = () => {
  entityRefOptions.value = {}
  entityRefOptionsLoading.value = {}
  batchEntityRefNameMap.value = {}
  entityRefNameMap.value = {}
}

// 获取字段单位
const getFieldUnit = (field: any) => {
  const unit = field?.unit
  if (!unit) return ''
  
  // 如果是对象，优先使用 label，否则使用 value
  if (typeof unit === 'object') {
    return unit.label || unit.value || unit.name || ''
  }
  
  // 如果是字符串，直接返回
  return unit
}

// ========== 关联业务相关方法 ==========

/**
 * 获取关联业务列表（从 views 配置中获取）
 * 关联业务是指 leftTreeBusinessType 与当前业务类型不同的视图
 */
const relatedBusinessList = computed(() => {
  if (!props.views || !formData.value.businessTypeCode) {
    return []
  }
  const currentBusinessType = String(formData.value.businessTypeCode)
  // 过滤出 leftTreeBusinessType 与当前业务类型不同且不为空的视图
  return props.views.filter(view => 
    view.leftTreeBusinessType && 
    view.leftTreeBusinessType !== currentBusinessType
  )
})

/**
 * 获取关联业务的标签文本
 */
const getRelatedBusinessLabel = (view: ParsedViewConfig) => {
  return view.name || view.leftTreeBusinessType || ''
}

/**
 * 获取关联业务按钮文本
 */
const getRelatedBusinessButtonText = (view: ParsedViewConfig) => {
  return `关联${view.name || view.leftTreeBusinessType || ''}`
}

/**
 * 获取关联业务弹窗标题
 */
const currentRelatedBusinessDialogTitle = computed(() => {
  if (!currentRelatedBusiness.value) return '关联业务'
  return `关联${currentRelatedBusiness.value.name || currentRelatedBusiness.value.leftTreeBusinessType || ''}`
})

/**
 * 打开关联业务弹窗
 */
const handleOpenRelatedBusinessDialog = (view: ParsedViewConfig) => {
  currentRelatedBusiness.value = view
  relatedBusinessDialogVisible.value = true
}

// ========== REF_Multi 相关方法 ==========

/**
 * 获取 REF_Multi 字段的显示文本
 */
const getRefMultiDisplayText = (fieldId: number) => {
  const selectedIds = formData.value.customFields[fieldId]
  if (!selectedIds || !Array.isArray(selectedIds) || selectedIds.length === 0) {
    return ''
  }

  // 优先使用已加载的实体名称映射（与 ENTITY_REF / BATCH_ENTITY_REF 一致）
  const nameMap = entityRefNameMap.value[fieldId] || {}
  const names = selectedIds
    .map((id: any) => {
      const keyVariants = [id, String(id)]
      if (typeof id === 'string' && /^\d+$/.test(id)) {
        keyVariants.push(Number(id))
      }
      for (const k of keyVariants) {
        const name = (nameMap as any)[k]
        if (name != null && String(name).trim() !== '') {
          return String(name)
        }
      }
      return ''
    })
    .filter((v: string) => v && v.trim() !== '')

  // 若找到了名称，则直接展示实体名称列表；否则返回空串，让子组件用 options 再兜底
  return names.length > 0 ? names.join('，') : ''
}

/**
 * 清除关联字段的值（ENTITY_REF / REF_Multi）
 */
const handleClearRefMulti = (fieldId: number) => {
  // 根据字段类型区分清空策略：ENTITY_REF 用 null，REF_Multi 保持数组
  const field = modelFields.value.find((f: any) => f?.field?.id === fieldId)
  const type = field?.field?.type
  if (type === 'ENTITY_REF') {
    formData.value.customFields[fieldId] = null
  } else {
    formData.value.customFields[fieldId] = []
  }
}

/**
 * 打开实体选择弹窗（ENTITY_REF / REF_Multi / BATCH_ENTITY_REF）
 * @param field 当前字段
 * @param groupIndex BATCH_ENTITY_REF 时传入分组下标，用于只更新该分组的 entityIds
 */
const handleOpenRefMultiDialog = async (field: ModelField, groupIndex?: number) => {
  currentRefMultiField.value = field
  currentBatchEntityRefGroupIndex.value = groupIndex ?? null
  const targetBusinessType =
    field.targetBusinessType ||
    field.field?.targetBusinessType

  if (!targetBusinessType) {
    message.error('字段缺少目标业务类型配置')
    return
  }
  refMultiTargetBusinessType.value = targetBusinessType
  refMultiDialogVisible.value = true
}

/**
 * 确认实体选择
 */
const handleRefMultiConfirm = async (selectedIds: number[]) => {
  if (!currentRefMultiField.value) return
  
  const fieldId = currentRefMultiField.value.field.id
  const fieldType = currentRefMultiField.value.field?.type
  const groupIndex = currentBatchEntityRefGroupIndex.value

  if (fieldType === 'BATCH_ENTITY_REF' && groupIndex !== null) {
    // BATCH_ENTITY_REF：只更新当前分组下的 entityIds，保留其他分组及 label
    // 注意：有可能用户还没修改过该分组（例如还没输入名称），此时 customFields[fieldId] 为空，
    // 但仍然需要为当前分组创建占位数据，避免“先选实体再输入名称”时不生效。
    const raw = formData.value.customFields[fieldId]
    const groups = Array.isArray(raw)
      ? raw.map((g: any) => ({
          label: g?.label ?? '',
          entityIds: Array.isArray(g?.entityIds) ? [...g.entityIds] : []
        }))
      : []

    // 确保 groups 至少有 groupIndex 对应的分组
    while (groups.length <= groupIndex) {
      groups.push({
        label: '',
        entityIds: []
      })
    }

    // 更新当前分组的实体 ID 列表
    groups[groupIndex].entityIds = Array.isArray(selectedIds) ? selectedIds : []

    formData.value.customFields[fieldId] = groups
    currentBatchEntityRefGroupIndex.value = null

    // 同步更新名称映射，保证标签中展示实体名称而不是纯 ID
    try {
      const businessTypeCode =
        String(
          refMultiTargetBusinessType.value ||
            (currentRefMultiField.value as any)?.targetBusinessType ||
            currentRefMultiField.value.field?.targetBusinessType ||
            ''
        )
      const idsForNames = Array.isArray(selectedIds) ? selectedIds : []
      if (businessTypeCode && idsForNames.length > 0) {
        const nameMap = await loadEntityNamesByBusinessTypeAndIds(
          businessTypeCode,
          idsForNames
        )
        const oldMap = batchEntityRefNameMap.value[fieldId] || {}
        batchEntityRefNameMap.value[fieldId] = {
          ...oldMap,
          ...nameMap
        }
      }
    } catch (e) {
      console.error('更新 BATCH_ENTITY_REF 名称映射失败', e)
    }
  } else {
    // ENTITY_REF / REF_Multi：统一按多选处理
    formData.value.customFields[fieldId] = Array.isArray(selectedIds) ? selectedIds : []

    // 同步更新名称映射，保证 REF_Multi / ENTITY_REF_MULTI 标签中展示实体名称而不是纯 ID
    try {
      const businessTypeCode = String(
        refMultiTargetBusinessType.value ||
          (currentRefMultiField.value as any)?.targetBusinessType ||
          currentRefMultiField.value.field?.targetBusinessType ||
          ''
      )
      const idsForNames = Array.isArray(selectedIds) ? selectedIds : []
      if (businessTypeCode && idsForNames.length > 0) {
        const nameMap = await loadEntityNamesByBusinessTypeAndIds(
          businessTypeCode,
          idsForNames
        )
        const oldMap = entityRefNameMap.value[fieldId] || {}
        entityRefNameMap.value[fieldId] = {
          ...oldMap,
          ...nameMap
        }
      }
    } catch (e) {
      console.error('更新 REF_Multi / ENTITY_REF 名称映射失败', e)
    }
  }
}

// 处理树节点点击
const handleModelTreeNodeClick = async (data: any) => {
  // 只处理模型节点（isTemplate不为true）
  // 模板节点（isTemplate为true）不能选择
  if (data.isTemplate) {
    return
  }
  
  formData.value.modelId = data.id
  // 使用选择模型的 businessTypeCode
  if (data.businessTypeCode !== undefined && data.businessTypeCode !== null) {
    formData.value.businessTypeCode = data.businessTypeCode
  }
  modelTreePopoverVisible.value = false
  
  // 加载模型字段
  await handleModelChange(data.id)
}

// 判断分类是否为叶子节点
const isLeafCategory = (node: any) => {
  return !node?.children || node.children.length === 0
}

// 处理分类树节点点击（允许选择任意节点）
const handleCategoryNodeClick = (data: any) => {
  if (!showCategoryField.value) return
  formData.value.categoryId = data.id
  categoryTreePopoverVisible.value = false
}

// 清除选中的分类
const handleClearCategory = () => {
  if (!showCategoryField.value) return
  formData.value.categoryId = null
}

// 清除选中的模型
const handleClearModel = () => {
  formData.value.modelId = null
  modelFields.value = []
  modelFieldGroups.value = []
  formData.value.customFields = {}
  // 清除字段相关的验证规则
  Object.keys(formRules).forEach(key => {
    if (key.startsWith('customFields.')) {
      delete formRules[key]
    }
  })
}

// 处理模型变化，加载模型字段
const handleModelChange = async (modelId: number, preserveExisting = false) => {
  if (!modelId) {
    modelFields.value = []
    formData.value.customFields = {}
    // 清除字段相关的验证规则
    Object.keys(formRules).forEach(key => {
      if (key.startsWith('customFields.')) {
        delete formRules[key]
      }
    })
    return
  }

  try {
    const fieldsRes = await BusinessModelApi.getModelFields(modelId)
    const fields = (Array.isArray(fieldsRes) && fieldsRes) || fieldsRes?.list || fieldsRes?.records || fieldsRes?.data || []
    console.log('加载的模型字段数据:', fields)
    console.log('模型ID:', modelId)
    
    // 过滤并验证字段数据，确保数据结构正确
    const validFields = fields.filter((field: any) => {
      // 确保字段有 field 属性，且 field 有 id 和 name
      if (!field || !field.field || !field.field.id || !field.field.name) {
        console.warn('无效的字段数据:', field)
        return false
      }
      return true
    })
    
    console.log('有效的字段数量:', validFields.length)
    
    // 确保关联字段属性在 ModelField 顶层（从 field.field 提升到顶层，方便使用）
    const processedFields = validFields.map((field: any) => ({
      ...field,
      // 如果顶层没有关联字段属性，从 field.field 中获取
      targetBusinessType: field.targetBusinessType || field.field?.targetBusinessType,
      targetBusinessTypeName: field.targetBusinessTypeName || field.field?.targetBusinessTypeName,
      targetModelCode: field.targetModelCode || field.field?.targetModelCode,
      targetModelName: field.targetModelName || field.field?.targetModelName,
      displayFieldCode: field.displayFieldCode || field.field?.displayFieldCode,
      targetNameFieldCode: field.targetNameFieldCode || field.field?.targetNameFieldCode,
    }))
    
    modelFields.value = processedFields

    // 加载模型字段分组配置，用于分组展示
    await loadModelFieldGroups(modelId)
    
    // 初始化自定义字段对象，使用 fieldId 作为键
    const customFields: Record<number, any> = preserveExisting ? { ...formData.value.customFields } : {}
    // 清除旧的字段验证规则
    Object.keys(formRules).forEach(key => {
      if (key.startsWith('customFields.')) {
        delete formRules[key]
      }
    })

    validFields.forEach((field: ModelField) => {
      // 确保字段数据结构正确
      if (!field || !field.field || !field.field.id) {
        console.warn('跳过无效字段或缺少 field.id:', field)
        return
      }

      const fieldId = field.field.id
      const fieldType = field.field.type

      // 如果保留已有值且该字段已有值，则跳过设置默认值
      if (preserveExisting && customFields[fieldId] !== undefined && customFields[fieldId] !== null && customFields[fieldId] !== '') {
        // 只添加验证规则，不修改值
        // 注意：验证规则基于 fieldId
      } else {
        // 如果有默认值，设置默认值
        if (field.defaultValue !== null && field.defaultValue !== undefined && field.defaultValue !== '') {
          // 根据字段类型处理默认值
          if (fieldType === 'BOOLEAN') {
            customFields[fieldId] = field.defaultValue === 'true' || field.defaultValue === true || field.defaultValue === '1' || field.defaultValue === 1
          } else if (fieldType === 'INTEGER' || fieldType === 'NUMBER') {
            const numValue = Number(field.defaultValue)
            customFields[fieldId] = isNaN(numValue) ? null : numValue
          } else if (fieldType === 'FLOAT') {
            const floatValue = parseFloat(field.defaultValue)
            customFields[fieldId] = isNaN(floatValue) ? null : floatValue
          } else if (fieldType === 'DATE' || fieldType === 'DATETIME') {
            customFields[fieldId] = field.defaultValue
          } else if (fieldType === 'ENUM') {
            // 枚举类型，如果默认值在选项中，使用默认值，否则使用第一个选项
            const enumOptions = getEnumOptions(field.field)
            const hasDefaultInOptions = enumOptions.some((opt: any) => opt.value === field.defaultValue)
            customFields[fieldId] = hasDefaultInOptions ? field.defaultValue : (enumOptions.length > 0 ? enumOptions[0].value : '')
          } else {
            customFields[fieldId] = field.defaultValue
          }
        } else {
          // 没有默认值，根据字段类型设置初始值
          if (fieldType === 'BOOLEAN') {
            customFields[fieldId] = false
          } else if (fieldType === 'ENUM') {
            const enumOptions = getEnumOptions(field.field)
            customFields[fieldId] = enumOptions.length > 0 ? enumOptions[0].value : ''
          } else {
            // 如果保留已有值，保持原值，否则设为 undefined
            if (!preserveExisting) {
              customFields[fieldId] = undefined
            }
          }
        }
      }

      // 如果是必填字段，添加验证规则
      if (field.required) {
        const ruleKey = `customFields.${fieldId}`
        formRules[ruleKey] = [
          {
            required: true,
            message: `${field.field.name}不能为空`,
            trigger: fieldType === 'BOOLEAN' ? 'change' : 'blur'
          }
        ]
      }
    })
    
    formData.value.customFields = customFields
    
    // 清除新添加字段的验证状态，避免在加载字段时自动触发验证
    await nextTick()
    validFields.forEach((field: ModelField) => {
      if (field.required && field.field && field.field.id) {
        const fieldId = field.field.id
        const ruleKey = `customFields.${fieldId}`
        formRef.value?.clearValidate(ruleKey)
      }
    })
    
    // 如果模型有分类，自动填充分类字段
    if (showCategoryField.value) {
      try {
        const modelDetailRes = await BusinessModelApi.getBusinessModel(modelId)
        const modelDetail = (Array.isArray(modelDetailRes) && modelDetailRes) || modelDetailRes?.data || modelDetailRes || {}
        
        // 如果模型有分类ID，自动设置到表单
        if (modelDetail.categoryId !== undefined && modelDetail.categoryId !== null) {
          formData.value.categoryId = modelDetail.categoryId
          console.log('自动填充模型分类:', modelDetail.categoryId)
        }
      } catch (error) {
        console.error('获取模型详情失败', error)
        // 不阻止流程继续，只记录错误
      }
    }
  } catch (error) {
    console.error('加载模型字段失败', error)
    message.error('加载模型字段失败')
    modelFields.value = []
  }
}

// 从实体详情响应中设置模型字段信息（优化：减少API调用）
const setModelFieldsFromResponse = async (fields: any[], preserveExisting = false, modelId?: number) => {
  console.log('[setModelFieldsFromResponse] 使用响应中的字段信息:', fields)

  // 过滤并验证字段数据，确保数据结构正确
  const validFields = fields.filter((field: any) => {
    // 确保字段有必要的属性
    if (!field || !field.id || !field.name || !field.code) {
      console.warn('响应中的字段数据无效:', field)
      return false
    }
    return true
  })

  console.log('响应中的有效字段数量:', validFields.length)

  // 建立 fieldCode -> fieldId 的映射关系（用于处理后端返回的customFields）
  const fieldCodeToIdMap: Record<string, number> = {}
  validFields.forEach(field => {
    fieldCodeToIdMap[field.code] = field.id
  })

  // 将FieldRespVO转换为ModelField格式（添加field包装）
  const modelFieldsData = validFields.map(field => ({
    field: field, // 直接使用field对象
    required: false, // 默认非必填，后续可以根据业务需要调整
    isSearchable: true,
    isSortable: false,
    defaultValue: null,
    validationRules: null,
    sort: 0,
    fieldSource: 'CUSTOM',
    editable: true,
    // 将关联字段属性从 field 对象提升到 ModelField 顶层，方便使用
    targetBusinessType: field.targetBusinessType,
    targetBusinessTypeName: field.targetBusinessTypeName,
    targetModelCode: field.targetModelCode,
    targetModelName: field.targetModelName,
    removable: true
  }))

  modelFields.value = modelFieldsData

  // 编辑模式下也需要加载字段分组配置
  if (modelId) {
    await loadModelFieldGroups(modelId)
  }

  // 初始化自定义字段对象，使用 fieldId 作为键
  const customFields: Record<number, any> = preserveExisting ? { ...formData.value.customFields } : {}

  // 清除旧的字段验证规则
  Object.keys(formRules).forEach(key => {
    if (key.startsWith('customFields.')) {
      delete formRules[key]
    }
  })

  modelFieldsData.forEach((field: ModelField) => {
    // 确保字段数据结构正确
    if (!field || !field.field || !field.field.id) {
      console.warn('跳过无效字段或缺少 field.id:', field)
      return
    }

    const fieldId = field.field.id
    const fieldType = field.field.type

    // 如果是必填字段，添加验证规则
    if (field.required) {
      const ruleKey = `customFields.${fieldId}`
      formRules[ruleKey] = [
        {
          required: true,
          message: `${field.field.name}不能为空`,
          trigger: fieldType === 'BOOLEAN' ? 'change' : 'blur'
        }
      ]
    }
  })

  formData.value.customFields = customFields

  // 清除新添加字段的验证状态
  await nextTick()
  modelFieldsData.forEach((field: ModelField) => {
    if (field.required && field.field && field.field.id) {
      const fieldId = field.field.id
      const ruleKey = `customFields.${fieldId}`
      formRef.value?.clearValidate(ruleKey)
    }
  })

  // 返回映射关系，供后续使用
  return { modelFieldsData, fieldCodeToIdMap }
}

const resetForm = () => {
  formData.value = {
    name: '',
    categoryId: showCategoryField.value ? null : undefined,
    businessTypeCode: props.defaultBusinessTypeCode || '',
    modelId: null,
    customFields: {},
    status: 1
  }
  parentId.value = null
  originalCategoryId.value = null
  modelFields.value = []
  modelFieldGroups.value = []
  categoryTreePopoverVisible.value = false
  // 清除关联字段选项缓存
  clearEntityRefOptions()
  // 关闭关联业务弹窗
  relatedBusinessDialogVisible.value = false
  currentRelatedBusiness.value = null
  // 清除字段相关的验证规则
  Object.keys(formRules).forEach(key => {
    if (key.startsWith('customFields.')) {
      delete formRules[key]
    }
  })
  // 清除所有表单验证状态
  nextTick(() => {
    formRef.value?.clearValidate?.()
    formRef.value?.resetFields?.()
  })
  isEditMode.value = false
}

const open = async (businessTypeCode?: string | number, parentEntityId?: number | string, fixedModelId?: number | string) => {
  visible.value = true
  // 先清除所有验证状态
  await nextTick()
  formRef.value?.clearValidate?.()
  resetForm()
  isEditMode.value = false
  
  if (businessTypeCode !== undefined && businessTypeCode !== null) {
    formData.value.businessTypeCode = businessTypeCode
  } else if (props.defaultBusinessTypeCode) {
    formData.value.businessTypeCode = props.defaultBusinessTypeCode
  }
  
  // 设置父实体ID
  if (parentEntityId !== undefined && parentEntityId !== null) {
    parentId.value = typeof parentEntityId === 'string' ? parseInt(parentEntityId) : parentEntityId
  }
  
  // 先加载模型列表，再加载模型树和分类树
  await loadModelList()
  await Promise.all([loadModelTree(), loadCategoryTree()])
  
  // 如果传入了固定模型ID，设置默认模型（仍然允许修改）
  if (fixedModelId !== undefined && fixedModelId !== null && fixedModelId !== '') {
    const modelId = typeof fixedModelId === 'string' ? parseInt(fixedModelId) : fixedModelId
    if (!isNaN(modelId) && modelId > 0) {
      console.log('设置固定模型ID:', modelId)
      formData.value.modelId = modelId
      // 等待响应式更新
      await nextTick()
      // 加载该模型的字段
      await handleModelChange(modelId)
    } else {
      console.warn('无效的模型ID:', fixedModelId)
    }
  }
  
  // 数据加载完成后，再次清除验证状态，确保没有残留的验证提示
  await nextTick()
  formRef.value?.clearValidate?.()
}

const openForEdit = async (entity: any) => {
  visible.value = true
  isEditMode.value = true
  
  // 先清除所有验证状态
  await nextTick()
  formRef.value?.clearValidate?.()
  
  try {
    batchEntityRefNameMap.value = {}
    entityRefNameMap.value = {}
    // 加载实体详情
    const detail = await BusinessEntityApi.getBusinessEntity({id: entity.id, businessTypeCode: entity.businessTypeCode})
    const entityData = (Array.isArray(detail) && detail) || detail?.data || detail
    
    const categoryId = entityData.categoryId || null
    formData.value = {
      id: entityData.id,
      name: entityData.name || '',
    categoryId: categoryId,
      businessTypeCode: entityData.businessTypeCode || props.defaultBusinessTypeCode || '',
      modelId: entityData.modelId || null,
      customFields: entityData.customFields ? (typeof entityData.customFields === 'string' ? JSON.parse(entityData.customFields) : entityData.customFields) : {},
      status: entityData.status ?? 1
    }
    
    // 保存原始分类ID，用于判断分类是否被修改
    originalCategoryId.value = categoryId
    
    // 先加载模型列表，再加载模型树和分类树
    await loadModelList()
    await Promise.all([loadModelTree(), loadCategoryTree()])

    // 如果有模型ID，加载模型字段（保留已有值）
    if (formData.value.modelId) {
      // 优先使用实体详情响应中的字段信息，避免额外API调用
      if (entityData.fields && Array.isArray(entityData.fields) && entityData.fields.length > 0) {
        // 直接使用响应中的字段信息（同时加载字段分组）
        await setModelFieldsFromResponse(entityData.fields, true, formData.value.modelId as number)
      } else {
        // 降级：调用原有的API获取字段信息
        await handleModelChange(formData.value.modelId, true)
      }
      // 恢复自定义字段值（类型转换），后端返回fieldCode键，前端需要转换为fieldId键
      if (formData.value.customFields) {
        const restoredCustomFields: Record<number, any> = {}

        // 获取fieldCode到fieldId的映射关系
        let fieldCodeToIdMap: Record<string, number> = {}
        if (entityData.fields && Array.isArray(entityData.fields)) {
          entityData.fields.forEach((field: any) => {
            if (field.code && field.id) {
              fieldCodeToIdMap[field.code] = field.id
            }
          })
        }

        // 遍历后端返回的customFields（fieldCode作为键）
        Object.keys(formData.value.customFields).forEach(fieldCodeKey => {
          const value = formData.value.customFields[fieldCodeKey]
          // 通过映射关系找到对应的fieldId
          const fieldId = fieldCodeToIdMap[fieldCodeKey]

          if (fieldId !== undefined) {
            // 找到了对应的fieldId，使用fieldId作为键
            const modelField = modelFields.value.find(f => f.field.id === fieldId)

            // 根据字段类型转换值，保持 fieldId 作为键
            if (modelField) {
              if (modelField.field.type === 'BOOLEAN' && typeof value === 'string') {
                restoredCustomFields[fieldId] = value === 'true'
              } else if ((modelField.field.type === 'INTEGER' || modelField.field.type === 'NUMBER') && typeof value === 'string') {
                restoredCustomFields[fieldId] = parseInt(value)
              } else if (modelField.field.type === 'FLOAT' && typeof value === 'string') {
                restoredCustomFields[fieldId] = parseFloat(value)
              } else if (modelField.field.type === 'ENTITY_REF' && value !== null && value !== undefined && value !== '') {
                // 关联字段类型：确保ID是数字类型，与选项的ID类型一致
                const numValue = typeof value === 'string' ? parseInt(value) : Number(value)
                restoredCustomFields[fieldId] = isNaN(numValue) ? value : numValue
              } else if (modelField.field.type === 'ENTITY_REF_MULTI' && Array.isArray(value)) {
                // 多选关联字段：确保ID是数字数组
                restoredCustomFields[fieldId] = value.map(item => typeof item === 'string' ? parseInt(item) : Number(item)).filter(item => !isNaN(item))
              } else if (modelField.field.type === 'FILE' && typeof value === 'string') {
                try {
                  // 文件类型，尝试解析 JSON 数组
                  restoredCustomFields[fieldId] = JSON.parse(value)
                } catch (e) {
                  restoredCustomFields[fieldId] = value // 解析失败保留原值
                }
              } else {
                restoredCustomFields[fieldId] = value
              }
            } else {
              // 如果找不到字段定义，使用fieldId作为键保留原值
              restoredCustomFields[fieldId] = value
            }
          } else {
            // 如果找不到映射关系，尝试作为fieldId处理（向后兼容）
            const possibleFieldId = parseInt(fieldCodeKey)
            if (!isNaN(possibleFieldId)) {
              restoredCustomFields[possibleFieldId] = value
            } else {
              console.warn(`无法映射字段键: ${fieldCodeKey}`)
            }
          }
        })

        formData.value.customFields = restoredCustomFields

        // ENTITY_REF / ENTITY_REF_MULTI / REF_Multi：按目标业务请求已选实体的名称，用于显示实体名称（不预加载选项）
        const singleMultiRefFields = modelFields.value.filter(
          (f) =>
            f.field.type === 'ENTITY_REF' ||
            f.field.type === 'ENTITY_REF_MULTI' ||
            f.field.type === 'REF_Multi'
        )
        if (singleMultiRefFields.length > 0) {
          const idsByField = new Map<number, Set<number>>()
          const targetTypeByField = new Map<number, string>()
          for (const wrap of singleMultiRefFields as any[]) {
            const fieldId = wrap.field.id
            // 内层 field.targetBusinessType 可能为空或空字符串，优先使用外层的 targetBusinessType
            const targetType =
              (wrap as any).targetBusinessType ||
              wrap.field?.targetBusinessType
            if (!targetType) continue
            const raw = formData.value.customFields[fieldId]
            const ids = new Set<number>()
            if (Array.isArray(raw)) {
              raw.forEach((id: any) => ids.add(Number(id)))
            } else if (raw !== null && raw !== undefined && raw !== '') {
              ids.add(Number(raw))
            }
            if (ids.size > 0) {
              idsByField.set(fieldId, ids)
              targetTypeByField.set(fieldId, targetType)
            }
          }
          const typeToIds = new Map<string, Set<number>>()
          idsByField.forEach((ids, fieldId) => {
            const t = targetTypeByField.get(fieldId)!
            if (!typeToIds.has(t)) typeToIds.set(t, new Set())
            ids.forEach(id => typeToIds.get(t)!.add(id))
          })
          await Promise.all([...typeToIds.entries()].map(async ([businessTypeCode, idSet]) => {
            const nameMap = await loadEntityNamesByBusinessTypeAndIds(businessTypeCode, [...idSet])
            idsByField.forEach((fieldIds, fieldId) => {
              if (targetTypeByField.get(fieldId) !== businessTypeCode) return
              const subMap: Record<number | string, string> = {}
              fieldIds.forEach(id => { if (nameMap[id] != null) subMap[id] = nameMap[id] })
              entityRefNameMap.value[fieldId] = { ...entityRefNameMap.value[fieldId], ...subMap }
            })
          }))
        }
        // BATCH_ENTITY_REF：单独请求一份数据，仅用于已选实体名称回显（不改变聚焦再加载选项的流程）
        const batchRefFields = modelFields.value.filter(
          (f) => f.field.type === 'BATCH_ENTITY_REF'
        )
        if (batchRefFields.length > 0) {
          const idsByField = new Map<number, Set<number>>()
          const targetTypeByField = new Map<number, string>()
          for (const wrap of batchRefFields as any[]) {
            const fieldId = wrap.field.id
            // 同样处理：内层为空时用外层 targetBusinessType
            const targetType =
              (wrap as any).targetBusinessType ||
              wrap.field?.targetBusinessType
            if (!targetType) continue
            const raw = formData.value.customFields[fieldId]
            const arr = Array.isArray(raw) ? raw : (typeof raw === 'string' ? (() => { try { return JSON.parse(raw) } catch { return [] } })() : [])
            const ids = new Set<number>()
            for (const item of arr) {
              const list = item?.entityIds
              if (Array.isArray(list)) for (const id of list) ids.add(Number(id))
            }
            if (ids.size > 0) {
              idsByField.set(fieldId, ids)
              targetTypeByField.set(fieldId, targetType)
            }
          }
          const typeToIds = new Map<string, Set<number>>()
          idsByField.forEach((ids, fieldId) => {
            const t = targetTypeByField.get(fieldId)!
            if (!typeToIds.has(t)) typeToIds.set(t, new Set())
            ids.forEach(id => typeToIds.get(t)!.add(id))
          })
          await Promise.all([...typeToIds.entries()].map(async ([businessTypeCode, idSet]) => {
            const ids = [...idSet]
            const nameMap = await loadEntityNamesByBusinessTypeAndIds(businessTypeCode, ids)
            idsByField.forEach((fieldIds, fieldId) => {
              if (targetTypeByField.get(fieldId) !== businessTypeCode) return
              const map = batchEntityRefNameMap.value[fieldId] || {}
              fieldIds.forEach(id => { if (nameMap[id] != null) map[id] = nameMap[id] })
              batchEntityRefNameMap.value[fieldId] = { ...batchEntityRefNameMap.value[fieldId], ...map }
            })
          }))
        }
      }
    }
  } catch (error) {
    console.error('加载实体详情失败', error)
    message.error('加载实体详情失败')
  } finally {
    // 数据加载完成后，再次清除验证状态，确保没有残留的验证提示
    await nextTick()
    formRef.value?.clearValidate?.()
  }
}

// 提交表单
const submitForm = async () => {
  try {
    await formRef.value?.validate()
    formLoading.value = true

    // 转换自定义字段：前端 fieldId -> 后端 fieldCode
    const convertedCustomFields: Record<string, any> = {}

    // 遍历前端使用的 fieldId 键，转换为后端的 fieldCode 键
    Object.entries(formData.value.customFields).forEach(([fieldIdStr, value]) => {
      const fieldId = parseInt(fieldIdStr)
      const field = modelFields.value.find(f => f.field.id === fieldId)
      if (field && field.field.code) {
        convertedCustomFields[field.field.code] = value
      } else {
        console.warn(`找不到字段定义: fieldId=${fieldId}`)
      }
    })

    // 使用转换后的数据提交
    // 将 customFields 对象转换为 JSON 字符串，因为后端期望的是 String 类型
    const submitData = {
      ...formData.value,
      customFields: Object.keys(convertedCustomFields).length > 0 
        ? JSON.stringify(convertedCustomFields) 
        : null // 发送 fieldCode 键给后端，格式为 JSON 字符串
    }

    if (isEditMode.value) {
      await BusinessEntityApi.updateBusinessEntity(submitData)
      message.success('更新成功')
    } else {
      await BusinessEntityApi.createBusinessEntity(submitData)
      message.success('创建成功')
    }

    visible.value = false
    emit('success')
  } catch (error) {
    console.error('提交失败:', error)
    message.error('操作失败')
  } finally {
    formLoading.value = false
  }
}

defineExpose({
  open,
  openForEdit,
  submitForm
})
</script>

<style scoped lang="scss">
.category-tree-wrapper {
  max-height: 45vh;
  overflow-y: auto;
  overflow-x: hidden;
}

.model-tree-wrapper {
  max-height: 45vh;
  overflow-y: auto;
  overflow-x: hidden;
}
</style>