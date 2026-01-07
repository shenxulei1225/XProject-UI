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
      <el-form-item label="存放位置" prop="location" >
        <el-input v-model="formData.location" placeholder="请输入存放位置" />
      </el-form-item>

      <el-form-item label="设备型号" prop="modelId" required>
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
              placeholder="请选择设备型号"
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
                  'is-model': data.isModel,
                  'is-selected': formData.modelId === data.id
                }"
              >
                <span class="node-label">
                  <i class="iconfont" v-if="data.isModel" style="color: var(--el-color-primary);font-size: 14px;margin-right: 4px;">&#xe615;</i>
                  {{ node.label }}
                </span>
                <!-- <span v-if="data.isModel && data.description" class="node-description">
                  {{ data.description }}
                </span> -->
              </div>
            </template>
          </el-tree>
          <el-empty v-else description="暂无设备型号数据" />
        </el-popover>
      </el-form-item>

      <el-form-item 
        v-for="field in modelFields" 
        :key="field.field.id"
        :label="field.field.name"
        :prop="`customFields.${field.field.id}`"
        :required="field.required"
      >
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
    options?: any  // 选项列表（枚举类型等使用）
    enumOptions?: any  // 兼容旧字段名
    unit?: string | { label?: string; value?: string; name?: string }
  }
  required?: boolean
  defaultValue?: any
  validationRules?: string
}

const props = defineProps<{
  defaultBusinessTypeCode?: string | number
  modelList?: BusinessModel[]
}>()

const message = useMessage()
const { t } = useI18n()

interface BusinessEntityFormModel {
  id?: number
  name: string
  businessTypeCode: string | number
  modelId: number | null
  customFields: Record<number, any>
  status: number
}

const visible = ref(false)
const formLoading = ref(false)
const formRef = ref()
const isEditMode = ref(false)
const modelFields = ref<ModelField[]>([]) 
const categoryTree = ref<any[]>([])
const modelTreeData = ref<any[]>([])
const modelTreePopoverVisible = ref(false)
const internalModelList = ref<BusinessModel[]>([])

const formData = ref<BusinessEntityFormModel>({
  name: '',
  businessTypeCode: props.defaultBusinessTypeCode || '',
  modelId: null,
  customFields: {},
  status: 1
})

// 优先使用内部加载的模型列表，如果没有则使用父组件传递的
const modelList = computed(() => {
  return internalModelList.value.length > 0 ? internalModelList.value : (props.modelList || [])
})

// 获取选中的模型名称
const selectedModelName = computed(() => {
  if (!formData.value.modelId) return ''
  const findModelInTree = (nodes: any[]): any => {
    for (const node of nodes) {
      if (node.isModel && node.id === formData.value.modelId) {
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

const formRules = reactive<FormRules>({
  name: [{ required: true, message: '实体名称不能为空', trigger: 'blur' }],
  modelId: [{ required: true, message: '设备型号不能为空', trigger: 'change' }],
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

// 将模型数据添加到分类树中
const addModelsToCategoryTree = (treeData: any[], models: BusinessModel[]): any[] => {
  // 创建一个映射，key 是 categoryId，value 是该分类下的模型列表
  const categoryModelMap = new Map()
  
  models.forEach(model => {
    if (model.categoryId) {
      if (!categoryModelMap.has(model.categoryId)) {
        categoryModelMap.set(model.categoryId, [])
      }
      categoryModelMap.get(model.categoryId).push({
        ...model,
        id: model.id, // 使用模型的实际ID
        name: model.name,
        isModel: true, // 标记为模型节点
        disabled: false, // 模型节点可选
        children: undefined // 模型节点没有子节点
      })
    }
  })
  
  // 递归处理树节点，将模型添加到对应分类的 children 中
  const processNode = (node: any): any => {
    const processedNode = { 
      ...node,
      disabled: true // 分类节点默认禁用，只能选择模型
    }
    
    // 如果该分类有模型，添加到 children 中
    if (categoryModelMap.has(node.id)) {
      const models = categoryModelMap.get(node.id)
      if (!processedNode.children) {
        processedNode.children = []
      }
      // 将模型添加到 children 的开头
      processedNode.children = [...models, ...processedNode.children]
    }
    
    // 递归处理子节点
    if (processedNode.children && processedNode.children.length > 0) {
      processedNode.children = processedNode.children.map((child: any) => {
        // 如果是模型节点，直接返回
        if (child.isModel) {
          return child
        }
        // 否则递归处理
        return processNode(child)
      })
    }
    
    return processedNode
  }
  
  return treeData.map(node => processNode(node))
}

// 加载模型列表（用于设备型号选择器）
const loadModelList = async () => {
  try {
    // 设备型号选择器始终使用 businessTypeCode = 3 来加载模型列表
    // 因为设备型号属于分类（businessTypeCode = 3），而不是区域（businessTypeCode = 4）
    const modelTreeBusinessTypeCode = 3
    
    const params = {
      businessTypeCode: modelTreeBusinessTypeCode
    }
    const res = await BusinessModelApi.getBusinessModelList(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    internalModelList.value = list
  } catch (error) {
    console.error('获取模型列表失败', error)
    internalModelList.value = []
  }
}

// 加载分类树
const loadCategoryTree = async () => {
  try {
    // 设备型号选择器始终加载分类树（businessTypeCode = 3），因为设备型号属于分类
    // 无论当前是区域树（businessTypeCode = 4）还是分类树（businessTypeCode = 3），设备型号都显示在分类树下
    const modelTreeBusinessTypeCode = 3
    
    const params = {
      businessTypeCode: modelTreeBusinessTypeCode
    }
    const res = await CategoryApi.getCategoryTree(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    // 规范化数据，确保 children 不会是 null
    let treeData = normalizeTreeData(list)
    
    // 将模型数据添加到对应分类下（设备型号选择器始终显示分类树结构）
    if (modelList.value.length > 0) {
      treeData = addModelsToCategoryTree(treeData, modelList.value)
    }
    
    categoryTree.value = treeData
    modelTreeData.value = treeData
  } catch (error) {
    console.error('获取分类树失败', error)
    categoryTree.value = []
    modelTreeData.value = []
  }
}

// 获取枚举选项
const getEnumOptions = (field: any) => {
  if (field.type !== 'ENUM') return []
  
  // 优先使用 options 字段（新字段名），兼容 enumOptions（旧字段名）
  const optionsData = field.options || field.enumOptions
  
  if (optionsData && Array.isArray(optionsData)) {
    return optionsData
  }
  
  if (typeof optionsData === 'string') {
    try {
      return JSON.parse(optionsData)
    } catch (e) {
      console.error('解析枚举选项失败', e)
    }
  }
  
  return []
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
  // 只处理模型节点
  if (!data.isModel) return
  
  formData.value.modelId = data.id
  // 使用选择模型的 businessTypeCode
  if (data.businessTypeCode !== undefined && data.businessTypeCode !== null) {
    formData.value.businessTypeCode = data.businessTypeCode
  }
  modelTreePopoverVisible.value = false
  
  // 加载模型字段
  await handleModelChange(data.id)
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
    modelFields.value = fields
    
    // 初始化自定义字段对象，并设置默认值
    const customFields: Record<number, any> = preserveExisting ? { ...formData.value.customFields } : {}
    // 清除旧的字段验证规则
    Object.keys(formRules).forEach(key => {
      if (key.startsWith('customFields.')) {
        delete formRules[key]
      }
    })
    
    fields.forEach((field: ModelField) => {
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
    fields.forEach((field: ModelField) => {
      if (field.required) {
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
    name: '',
    businessTypeCode: props.defaultBusinessTypeCode || '',
    modelId: null,
    customFields: {},
    status: 1
  }
  modelFields.value = []
  // 清除字段相关的验证规则
  Object.keys(formRules).forEach(key => {
    if (key.startsWith('customFields.')) {
      delete formRules[key]
    }
  })
  formRef.value?.resetFields?.()
  isEditMode.value = false
}

const open = async (businessTypeCode?: string | number) => {
  visible.value = true
  resetForm()
  isEditMode.value = false
  
  if (businessTypeCode !== undefined && businessTypeCode !== null) {
    formData.value.businessTypeCode = businessTypeCode
  } else if (props.defaultBusinessTypeCode) {
    formData.value.businessTypeCode = props.defaultBusinessTypeCode
  }
  
  // 先加载模型列表，再加载分类树（分类树需要模型数据来填充）
  await loadModelList()
  await loadCategoryTree()
}

const openForEdit = async (entity: any) => {
  visible.value = true
  isEditMode.value = true
  
  try {
    // 加载实体详情
    const detail = await BusinessEntityApi.getBusinessEntity({id: entity.id, businessTypeCode: entity.businessTypeCode})
    const entityData = (Array.isArray(detail) && detail) || detail?.data || detail
    
    formData.value = {
      id: entityData.id,
      name: entityData.name || '',
      businessTypeCode: entityData.businessTypeCode || props.defaultBusinessTypeCode || '',
      modelId: entityData.modelId || null,
      customFields: entityData.customFields ? (typeof entityData.customFields === 'string' ? JSON.parse(entityData.customFields) : entityData.customFields) : {},
      status: entityData.status ?? 1
    }
    
    // 先加载模型列表，再加载分类树（分类树需要模型数据来填充）
    await loadModelList()
    await loadCategoryTree()
    
    // 如果有模型ID，加载模型字段（保留已有值）
    if (formData.value.modelId) {
      await handleModelChange(formData.value.modelId, true)
      // 恢复自定义字段值（类型转换）
      if (formData.value.customFields) {
        Object.keys(formData.value.customFields).forEach(key => {
          const fieldId = parseInt(key)
          const field = modelFields.value.find(f => f.field.id === fieldId)
          if (field) {
            // 根据字段类型转换值
            const value = formData.value.customFields[fieldId]
            if (field.field.type === 'BOOLEAN' && typeof value === 'string') {
              formData.value.customFields[fieldId] = value === 'true'
            } else if ((field.field.type === 'INTEGER' || field.field.type === 'NUMBER') && typeof value === 'string') {
              formData.value.customFields[fieldId] = parseInt(value)
            } else if (field.field.type === 'FLOAT' && typeof value === 'string') {
              formData.value.customFields[fieldId] = parseFloat(value)
            }
          }
        })
      }
    }
  } catch (error) {
    console.error('加载实体详情失败', error)
    message.error('加载实体详情失败')
    // 使用传入的实体数据作为后备
    formData.value = {
      id: entity.id,
      name: entity.name || '',
      businessTypeCode: entity.businessTypeCode || props.defaultBusinessTypeCode || '',
      modelId: entity.modelId || null,
      customFields: entity.customFields ? (typeof entity.customFields === 'string' ? JSON.parse(entity.customFields) : entity.customFields) : {},
      status: entity.status ?? 1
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

watch(
  () => props.modelList,
  () => {
    // 如果父组件传递了模型列表，但内部列表为空，则重新加载分类树
    if (visible.value && internalModelList.value.length === 0 && props.modelList && props.modelList.length > 0) {
      loadCategoryTree()
    }
  },
  { deep: true }
)

const emit = defineEmits<{
  (e: 'success'): void
}>()

const submitForm = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return

  formLoading.value = true
  try {
    // 清理空值
    const customFields: Record<number, any> = {}
    Object.keys(formData.value.customFields).forEach(key => {
      const fieldId = parseInt(key)
      const value = formData.value.customFields[fieldId]
      if (value !== undefined && value !== null && value !== '') {
        customFields[fieldId] = value
      }
    })

    const submitData: any = {
      name: formData.value.name,
      businessTypeCode: String(formData.value.businessTypeCode),
      modelId: formData.value.modelId,
      customFields: Object.keys(customFields).length > 0 ? JSON.stringify(customFields) : undefined,
      status: formData.value.status
    }
    
    if (isEditMode.value && formData.value.id) {
      await BusinessEntityApi.updateBusinessEntity({ ...submitData, id: formData.value.id })
      message.success(t('common.updateSuccess'))
    } else {
      await BusinessEntityApi.createBusinessEntity(submitData)
      message.success(t('common.createSuccess'))
    }
    
    visible.value = false
    emit('success')
  } catch (error) {
    console.error('保存业务实体失败', error)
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
    
    &.is-selected {
      background-color: #f0f9ff;
      border-radius: 4px;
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
</style>

