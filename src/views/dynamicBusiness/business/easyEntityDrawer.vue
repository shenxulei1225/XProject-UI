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
      label-width="110px"
      style="padding: 12px 20px 0"
    >
      <el-form-item label="实体名称" prop="name" required>
        <el-input v-model="formData.name" placeholder="请输入实体名称" />
      </el-form-item>
      <el-form-item label="分类" prop="categoryId" v-if="showCategory">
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
              :disabled="categoryTree.length === 0"
              @clear="handleClearCategory"
            >
              <template #suffix>
                <el-icon class="el-input__icon">
                  <ArrowDown />
                </el-icon>
              </template>
            </el-input>
          </template>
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
        </el-popover>
      </el-form-item>

      <el-form-item 
        v-for="field in modelFields" 
        :key="field?.field?.id"
        :label="field?.field?.name"
        :prop="`customFields.${field?.field?.id}`"
        :required="field?.required"
      >
        <!-- 调试信息：显示字段类型 -->
        <span style="color: red; font-size: 10px;">类型: {{ field?.field?.type }}</span>
        <!-- 字符串和文本类型 -->
        <div v-if="field.field.type === 'STRING' || field.field.type === 'TEXT'" class="field-input-wrapper" :class="{ 'has-unit': getFieldUnit(field.field) }">
          <el-input
            v-model="formData.customFields[field.field.id]"
            :type="field.field.type === 'TEXT' ? 'textarea' : 'text'"
            :rows="field.field.type === 'TEXT' ? 3 : 1"
            :placeholder="`请输入${field.field.name}`"
            :style="getFieldUnit(field.field) ? 'flex: 1' : 'width: 100%'"
          />
          <span v-if="getFieldUnit(field.field)" class="unit-text" :style="field.field.type === 'TEXT' ? 'margin-top: 8px;' : ''">{{ getFieldUnit(field.field) }}</span>
        </div>
        <!-- 整数和数字类型 -->
        <div v-else-if="field.field.type === 'INTEGER' || field.field.type === 'NUMBER'" class="field-input-wrapper" :class="{ 'has-unit': getFieldUnit(field.field) }">
          <el-input-number
            v-model="formData.customFields[field.field.id]"
            :precision="0"
            :placeholder="`请输入${field.field.name}`"
            :style="getFieldUnit(field.field) ? 'flex: 1' : 'width: 100%'"
          />
          <span v-if="getFieldUnit(field.field)" class="unit-text">{{ getFieldUnit(field.field) }}</span>
        </div>
        <!-- 浮点数类型 -->
        <div v-else-if="field.field.type === 'FLOAT'" class="field-input-wrapper" :class="{ 'has-unit': getFieldUnit(field.field) }">
          <el-input-number
            v-model="formData.customFields[field.field.id]"
            :precision="2"
            :placeholder="`请输入${field.field.name}`"
            :style="getFieldUnit(field.field) ? 'flex: 1' : 'width: 100%'"
          />
          <span v-if="getFieldUnit(field.field)" class="unit-text">{{ getFieldUnit(field.field) }}</span>
        </div>
        <!-- 布尔类型 -->
        <div v-else-if="field.field.type === 'BOOLEAN'" class="field-input-wrapper" :class="{ 'has-unit': getFieldUnit(field.field) }">
          <el-switch
            v-model="formData.customFields[field.field.id]"
          />
          <span v-if="getFieldUnit(field.field)" class="unit-text">{{ getFieldUnit(field.field) }}</span>
        </div>
        <!-- 日期类型 -->
        <div v-else-if="field.field.type === 'DATE'" class="field-input-wrapper" :class="{ 'has-unit': getFieldUnit(field.field) }">
          <el-date-picker
            v-model="formData.customFields[field.field.id]"
            type="date"
            value-format="YYYY-MM-DD"
            :placeholder="`请选择${field.field.name}`"
            :style="getFieldUnit(field.field) ? 'flex: 1' : 'width: 100%'"
          />
          <span v-if="getFieldUnit(field.field)" class="unit-text">{{ getFieldUnit(field.field) }}</span>
        </div>
        <!-- 日期时间类型 -->
        <div v-else-if="field.field.type === 'DATETIME'" class="field-input-wrapper" :class="{ 'has-unit': getFieldUnit(field.field) }">
          <el-date-picker
            v-model="formData.customFields[field.field.id]"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            :placeholder="`请选择${field.field.name}`"
            :style="getFieldUnit(field.field) ? 'flex: 1' : 'width: 100%'"
          />
          <span v-if="getFieldUnit(field.field)" class="unit-text">{{ getFieldUnit(field.field) }}</span>
        </div>
        <!-- 枚举类型 -->
        <div v-else-if="field.field.type === 'ENUM'" class="field-input-wrapper" :class="{ 'has-unit': getFieldUnit(field.field) }">
          <el-select
            v-model="formData.customFields[field.field.id]"
            :placeholder="`请选择${field.field.name}`"
            :style="getFieldUnit(field.field) ? 'flex: 1' : 'width: 100%'"
          >
            <el-option
              v-for="option in getEnumOptions(field.field)"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
          <span v-if="getFieldUnit(field.field)" class="unit-text">{{ getFieldUnit(field.field) }}</span>
        </div>
        <!-- 关联字段类型（ENTITY_REF） -->
        <div v-else-if="field.field.type === 'ENTITY_REF'" class="field-input-wrapper">
          <el-select
            v-model="formData.customFields[field.field.id]"
            :placeholder="`请选择${field.field.name}`"
            filterable
            clearable
            :loading="entityRefOptionsLoading[field.field.id]"
            style="width: 100%"
            @focus="loadEntityRefOptions(field)"
          >
            <el-option
              v-for="option in entityRefOptions[field.field.id] || []"
              :key="option.id"
              :label="option.displayName || option.name"
              :value="option.id"
            />
          </el-select>
        </div>
        <!-- 其他类型 -->
        <div v-else class="field-input-wrapper" :class="{ 'has-unit': getFieldUnit(field.field) }">
          <el-input
            v-model="formData.customFields[field.field.id]"
            :placeholder="`请输入${field.field.name}`"
            :style="getFieldUnit(field.field) ? 'flex: 1' : 'width: 100%'"
          />
          <span v-if="getFieldUnit(field.field)" class="unit-text">{{ getFieldUnit(field.field) }}</span>
        </div>
      </el-form-item>

      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio :label="1">启用</el-radio>
          <el-radio :label="0">禁用</el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>

    <template #footer>
      <div style="padding: 10px 20px">
        <el-button type="primary" @click="submitForm" :loading="formLoading">确 定</el-button>
        <el-button @click="visible = false">取 消</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed, nextTick } from 'vue'
import type { FormRules } from 'element-plus'
import { ArrowDown } from '@element-plus/icons-vue'
import { useMessage } from '@/hooks/web/useMessage'
import { useI18n } from '@/hooks/web/useI18n'
import * as BusinessEntityApi from '@/api/businessEntities'
import * as BusinessModelApi from '@/api/businessModels'
import * as CategoryApi from '@/api/system/category'
import { TemplateModelApi } from '@/api/template'


defineOptions({ name: 'BusinessEntityDrawer' })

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
    options?: any
    unit?: string | { label?: string; value?: string; name?: string }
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
    // 是否是easyindex的分类及实体
    isEasyIndex?: boolean
  }>(),
  {
    showCategory: true,
    isEasyIndex: false
  }
)

const message = useMessage()
const { t } = useI18n()

interface BusinessEntityFormModel {
  // 分类节点 ID（用于更新 Category）
  id?: number
  name: string
  categoryId?: number | null
  businessTypeCode: string | number
  modelId: number | null
  customFields: Record<number, any>
  status: number
  // 真实业务实体 ID（BusinessEntity 的主键）
  entityId?: number | string | null
}

const visible = ref(false)
const formLoading = ref(false)
const formRef = ref()
const isEditMode = ref(false)
const modelFields = ref<ModelField[]>([]) 
const categoryTree = ref<any[]>([])
const modelTreeData = ref<any[]>([])
const modelTreePopoverVisible = ref(false)
const categoryTreePopoverVisible = ref(false)

// ========== 关联字段（ENTITY_REF）相关状态 ==========
// 关联字段选项缓存：key 为字段 ID，value 为可选实体列表
const entityRefOptions = ref<Record<number, any[]>>({})
// 关联字段选项加载状态
const entityRefOptionsLoading = ref<Record<number, boolean>>({})

const formData = ref<BusinessEntityFormModel>({
  id: undefined,
  name: '',
  categoryId: null,
  businessTypeCode: props.defaultBusinessTypeCode || '',
  modelId: null,
  customFields: {},
  status: 1,
  entityId: null
})

// 父实体ID（用于添加子实体）
const parentId = ref<number | null>(null)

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
  if (!props.showCategory) return ''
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

const formRules = reactive<FormRules>({
  name: [{ required: true, message: '实体名称不能为空', trigger: 'blur' }],
  modelId: [{ required: true, message: '模型不能为空', trigger: 'change' }],
  businessTypeCode: [{ required: true, message: '业务类型不能为空', trigger: 'change' }]
})

const drawerTitle = computed(() => {
  return isEditMode.value ? '编辑实体' : '新增实体'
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
    if (!props.showCategory) {
      categoryTree.value = []
      return
    }
    const businessCode = String(formData.value.businessTypeCode || props.defaultBusinessTypeCode || '')
    if (!businessCode) {
      categoryTree.value = []
      return
    }
    const res = await CategoryApi.getCategoryTree({ businessTypeCode: businessCode })
    const treeData = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    // 规范化数据，确保 children 不会是 null
    const normalizedTreeData = normalizeTreeData(treeData)
    categoryTree.value = normalizedTreeData
  } catch (error) {
    console.error('获取分类树失败', error)
    categoryTree.value = []
  }
}


// 加载模型树
const loadModelTree = async () => {
  try {
    const res = await TemplateModelApi.listModelsByBusinessType(props.defaultBusinessTypeCode)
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
  console.log('loadEntityRefOptions 被调用:', {
    fieldId,
    fieldAssignment,
    targetBusinessType: fieldAssignment.targetBusinessType,
    targetModelCode: fieldAssignment.targetModelCode
  })
  if (!fieldId) return
  
  // 如果已经加载过，不重复加载
  if (entityRefOptions.value[fieldId]?.length > 0) return
  
  // 获取关联目标信息（从字段分配数据中获取）
  const targetBusinessType = fieldAssignment.targetBusinessType
  const targetModelCode = fieldAssignment.targetModelCode
  const displayFieldCode = fieldAssignment.displayFieldCode || fieldAssignment.targetNameFieldCode
  
  if (!targetBusinessType) {
    console.warn('关联字段缺少 targetBusinessType:', fieldAssignment)
    return
  }
  
  entityRefOptionsLoading.value[fieldId] = true
  
  try {
    // 调用 API 获取目标业务类型下的实体列表
    const params: any = {
      businessTypeCode: targetBusinessType,
      status: 1 // 只获取启用状态的实体
    }
    
    // 如果指定了目标 Model，添加过滤条件
    if (targetModelCode) {
      // 需要先获取 modelId
      const models = await TemplateModelApi.listModelsByBusinessType(targetBusinessType)
      const targetModel = models?.find((m: any) => m.code === targetModelCode)
      if (targetModel) {
        params.modelId = targetModel.id
      }
    }
    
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
 * 清除关联字段选项缓存
 */
const clearEntityRefOptions = () => {
  entityRefOptions.value = {}
  entityRefOptionsLoading.value = {}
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

// 处理分类树节点点击（只允许选择子节点）
const handleCategoryNodeClick = (data: any) => {
  if (!props.showCategory) return
  if (!isLeafCategory(data)) {
    message.warning('只能选择子节点分类')
    return
  }
  formData.value.categoryId = data.id
  categoryTreePopoverVisible.value = false
}

// 清除选中的分类
const handleClearCategory = () => {
  if (!props.showCategory) return
  formData.value.categoryId = null
}

// 清除选中的模型
const handleClearModel = () => {
  formData.value.modelId = null
  modelFields.value = []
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
    // 调试：打印 ENTITY_REF 类型字段的详细信息
    fields.forEach((f: any) => {
      if (f?.field?.type === 'ENTITY_REF') {
        console.log('发现 ENTITY_REF 字段:', {
          fieldId: f.field?.id,
          fieldName: f.field?.name,
          fieldType: f.field?.type,
          targetBusinessType: f.targetBusinessType,
          targetModelCode: f.targetModelCode,
          targetModelName: f.targetModelName
        })
      }
    })
    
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
    modelFields.value = validFields
    
    // 初始化自定义字段对象，并设置默认值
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
        console.warn('跳过无效字段:', field)
        return
      }
      
      const fieldId = field.field.id
      const fieldType = field.field.type
      
      // 如果保留已有值且该字段已有值，则跳过设置默认值
      if (preserveExisting && customFields[fieldId] !== undefined && customFields[fieldId] !== null && customFields[fieldId] !== '') {
        // 只添加验证规则，不修改值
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
  } catch (error) {
    console.error('加载模型字段失败', error)
    message.error('加载模型字段失败')
    modelFields.value = []
  }
}

const resetForm = () => {
  formData.value = {
    id: undefined,
    name: '',
    categoryId: props.showCategory ? null : undefined,
    businessTypeCode: props.defaultBusinessTypeCode || '',
    modelId: null,
    customFields: {},
    status: 1,
    entityId: null
  }
  parentId.value = null
  modelFields.value = []
  categoryTreePopoverVisible.value = false
  // 清除关联字段选项缓存
  clearEntityRefOptions()
  // 清除字段相关的验证规则
  Object.keys(formRules).forEach(key => {
    if (key.startsWith('customFields.')) {
      delete formRules[key]
    }
  })
  formRef.value?.resetFields?.()
  isEditMode.value = false
}

const open = async (businessTypeCode?: string | number, parentEntityId?: number | string, fixedModelId?: number | string) => {
  visible.value = true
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
}

const openForEdit = async (entity: any) => {
  visible.value = true
  isEditMode.value = true
  console.log('openForEdit', entity)
  try {
    // 确保 businessTypeCode 有值，优先使用 entity 中的，其次使用 props 中的默认值
    const businessTypeCode = entity.businessTypeCode || props.defaultBusinessTypeCode || ''
    if (!businessTypeCode) {
      message.error('业务类型代码缺失，无法加载实体详情')
      return
    }
    
    // 1. 先加载分类节点详情（拿到 entityId、entityModelId、parentId 等）
    const categoryDetail = await CategoryApi.getCategoryById({
      businessTypeCode: businessTypeCode,
      id: entity.id
    })
    const categoryData = (Array.isArray(categoryDetail) && categoryDetail) || categoryDetail?.data || categoryDetail

    // 2. 如果有真实实体 ID，则再加载实体详情；没有则只用分类里的信息兜底
    let realEntity: any = null
    if (categoryData?.entityId) {
      try {
        console.log(entity)
        const entityDetail = await BusinessEntityApi.getBusinessEntity({ businessTypeCode: businessTypeCode, id: categoryData.entityId })
        realEntity = (Array.isArray(entityDetail) && entityDetail) || entityDetail?.data || entityDetail
      } catch (e) {
        console.warn('根据 entityId 加载业务实体失败，使用分类中的实体信息兜底', e)
      }
    }

    // 3. 组装表单数据：
    //    - id：分类节点 ID（后续用于 updateCategory）
    //    - entityId：业务实体 ID（用于 create/update BusinessEntity）
    //    - 其他优先使用真实实体的数据，其次用分类中的冗余字段，最后用传入的节点数据
    const parsedCustomFieldsFromEntity =
      realEntity?.customFields
        ? (typeof realEntity.customFields === 'string'
            ? JSON.parse(realEntity.customFields)
            : realEntity.customFields)
        : undefined

    const parsedCustomFieldsFromCategory =
      categoryData?.customFields
        ? (typeof categoryData.customFields === 'string'
            ? JSON.parse(categoryData.customFields)
            : categoryData.customFields)
        : undefined

    formData.value = {
      id: categoryData.id, // 分类节点 ID
      name: realEntity?.name || categoryData.name || entity.name || '',
      categoryId: categoryData.parentId ?? null, // 分类父节点
      businessTypeCode:
        realEntity?.businessTypeCode ??
        categoryData.businessTypeCode ??
        businessTypeCode ??
        props.defaultBusinessTypeCode ??
        '',
      modelId: realEntity?.modelId ?? categoryData.entityModelId ?? entity.entityModelId ?? null,
      customFields: parsedCustomFieldsFromEntity ?? parsedCustomFieldsFromCategory ?? (entity.customFields
        ? (typeof entity.customFields === 'string' ? JSON.parse(entity.customFields) : entity.customFields)
        : {}),
      status: realEntity?.status ?? categoryData.status ?? entity.status ?? 1,
      entityId: realEntity?.id ?? categoryData.entityId ?? entity.entityId ?? null
    }
    
    // 4. 先加载模型树和分类树
    await loadModelList()
    await Promise.all([loadModelTree(), loadCategoryTree()])
    
    // 5. 如果有模型ID，加载模型字段（保留已有值）
    if (formData.value.modelId) {
      await handleModelChange(formData.value.modelId, true)
      // 恢复自定义字段值（类型转换）
      if (formData.value.customFields) {
        Object.keys(formData.value.customFields).forEach(key => {
          const fieldId = parseInt(key)
          const field = modelFields.value.find(f => f.field.id === fieldId)
          if (field) {
            const value = (formData.value.customFields as any)[fieldId]
            if (field.field.type === 'BOOLEAN' && typeof value === 'string') {
              ;(formData.value.customFields as any)[fieldId] = value === 'true'
            } else if ((field.field.type === 'INTEGER' || field.field.type === 'NUMBER') && typeof value === 'string') {
              ;(formData.value.customFields as any)[fieldId] = parseInt(value)
            } else if (field.field.type === 'FLOAT' && typeof value === 'string') {
              ;(formData.value.customFields as any)[fieldId] = parseFloat(value)
            }
          }
        })
      }
      
      // 6. 预加载关联字段（ENTITY_REF）的选项，确保编辑时能正确显示已选值
      const entityRefFields = modelFields.value.filter(f => f.field.type === 'ENTITY_REF')
      for (const field of entityRefFields) {
        const fieldId = field.field.id
        // 如果该字段有值，预加载选项
        if (formData.value.customFields[fieldId]) {
          await loadEntityRefOptions(field)
        }
      }
    }
  } catch (error) {
    console.error('加载实体/分类详情失败', error)
    message.error('加载实体详情失败')
    // 使用传入的节点数据作为兜底
    formData.value = {
      id: entity.id,
      name: entity.name || '',
      categoryId: entity.parentId || null,
      businessTypeCode: entity.businessTypeCode || props.defaultBusinessTypeCode || '',
      modelId: entity.entityModelId || entity.modelId || null,
      customFields: entity.customFields
        ? (typeof entity.customFields === 'string' ? JSON.parse(entity.customFields) : entity.customFields)
        : {},
      status: entity.status ?? 1,
      entityId: (entity as any).entityId ?? null
    }
  }
}

defineExpose({ open, openForEdit })

watch(
  () => props.defaultBusinessTypeCode,
  (val) => {
    if (val !== undefined && val !== null && !formData.value.businessTypeCode) {
      formData.value.businessTypeCode = val
    }
  }
)

// 当业务类型变化时，重新加载分类树并清空已选分类
watch(
  () => formData.value.businessTypeCode,
  async (val, oldVal) => {
    if (val === oldVal || !visible.value) return
    formData.value.categoryId = null
    await Promise.all([loadCategoryTree(), loadModelTree()])
  }
)

// modelList watch 已移除，因为现在直接使用模板树数据

const emit = defineEmits<{
  (e: 'success'): void
}>()

const submitForm = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return

  formLoading.value = true
  try {
    // 1. 清理自定义字段的空值
    const customFields: Record<number, any> = {}
    Object.keys(formData.value.customFields).forEach(key => {
      const fieldId = parseInt(key)
      const value = (formData.value.customFields as any)[fieldId]
      if (value !== undefined && value !== null && value !== '') {
        customFields[fieldId] = value
      }
    })

    // 2. 直接创建 / 更新分类节点（后台会在 isEntity=true 时自动创建实体）
    const categoryPayload: any = {
      name: formData.value.name,
      parentId: formData.value.categoryId ?? parentId.value ?? null,
      businessTypeCode: String(formData.value.businessTypeCode),
      status: formData.value.status,
      // 分类表中用于描述实体关联的字段
      entityModelId: formData.value.modelId,
      isEntity: true,
      customFields: Object.keys(customFields).length > 0 ? JSON.stringify(customFields) : undefined
    }

    if (isEditMode.value && formData.value.id) {
      await CategoryApi.updateCategory({ ...categoryPayload, id: formData.value.id })
      message.success(t('common.updateSuccess'))
    } else {
      await CategoryApi.createCategory(categoryPayload)
      message.success(t('common.createSuccess'))
    }

    visible.value = false
    emit('success')
  } catch (error) {
    console.error('保存业务实体 / 分类关联失败', error)
    message.error(isEditMode.value ? '更新失败' : '创建失败')
  } finally {
    formLoading.value = false
  }
}
</script>

<style scoped>
.w-100 {
  width: 100%;
}

.custom-drawer :deep(.el-drawer__header) {
  margin-bottom: 8px;
}

.model-tree-input {
  width: 100%;
}

.model-select-tree {
  max-height: 400px;
  overflow-y: auto;
  
  .tree-node-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding-right: 8px;
    flex: 1;
    
    .node-label {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      display: flex;
      align-items: center;
    }
    
    .node-description {
      color: #8492a6;
      font-size: 12px;
      margin-left: 8px;
      flex-shrink: 0;
    }
    
    &.is-model {
      .node-label {
        color: var(--el-color-primary);
      }
    }
    
    &.is-template {
      cursor: not-allowed;
      opacity: 0.6;
      
      .node-label {
        color: #909399;
      }
    }
    
    &.is-selected {
      background-color: #f0f9ff;
      border-radius: 4px;
    }
  }
}

.category-tree-input {
  width: 100%;
}

.category-select-tree {
  max-height: 400px;
  overflow-y: auto;

  .tree-node-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding-right: 8px;
    flex: 1;

    .node-label {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &.is-selected {
      background-color: #f0f9ff;
      border-radius: 4px;
    }

    &.is-parent {
      cursor: not-allowed;
      opacity: 0.7;
    }
  }
}

:deep(.el-tree-node__content) {
  &:hover {
    background-color: #f5f7fa;
  }
  
  .tree-node-content.is-selected {
    background-color: #f0f9ff;
  }
  
  /* 模板节点不可点击 */
  .tree-node-content.is-template {
    cursor: not-allowed;
    
    &:hover {
      background-color: transparent;
    }
  }
}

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

<style>
.model-tree-popover {
  padding: 8px;
}

.category-tree-popover {
  padding: 8px;
}
</style>

