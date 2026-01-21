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

      <!-- 关联业务按钮 -->
      <el-form-item 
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
      </el-form-item>
    </el-form>

    <!-- 关联业务弹窗 -->
    <el-dialog
      v-model="relatedBusinessDialogVisible"
      :title="currentRelatedBusinessDialogTitle"
      width="600px"
    >
      <div>选择分类？---->选择实体？</div>
      <template #footer>
        <el-button @click="relatedBusinessDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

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
import type { ParsedViewConfig } from '@/engine/types'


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
    code?: string  // 字段编码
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
    // 是否显示分类树（当为 false 时，不展示分类字段）
    showCategoryTree?: boolean
    // 是否是easyindex的分类及实体
    isEasyIndex?: boolean
    // 视图配置列表（用于获取关联业务）
    views?: ParsedViewConfig[]
  }>(),
  {
    showCategory: true,
    showCategoryTree: true,
    isEasyIndex: false,
    views: () => []
  }
)

const message = useMessage()
const { t } = useI18n()

interface BusinessEntityFormModel {
  id?: number
  name: string
  categoryId?: number | null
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
const categoryTreePopoverVisible = ref(false)

// ========== 关联字段（ENTITY_REF）相关状态 ==========
// 关联字段选项缓存：key 为字段 ID，value 为可选实体列表
const entityRefOptions = ref<Record<number, any[]>>({})
// 关联字段选项加载状态
const entityRefOptionsLoading = ref<Record<number, boolean>>({})

// ========== 关联业务相关状态 ==========
// 关联业务弹窗显示状态
const relatedBusinessDialogVisible = ref(false)
// 当前打开的关联业务
const currentRelatedBusiness = ref<ParsedViewConfig | null>(null)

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
    if (!showCategoryField.value) {
      categoryTree.value = []
      return
    }
    const businessCode = String(formData.value.businessTypeCode || props.defaultBusinessTypeCode || '')
    if (!businessCode) {
      categoryTree.value = []
      return
    }
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    console.log('[BusinessEntityDrawer] 🔵 实际调用 API: getCategoryTree', {
      requestId,
      businessTypeCode: businessCode,
      visible: visible.value,
      timestamp: new Date().toISOString(),
      callStack: new Error().stack?.split('\n').slice(0, 5).join('\n')
    })
    const res = await CategoryApi.getCategoryTree({ businessTypeCode: businessCode })
    console.log('[BusinessEntityDrawer] 🔵 API 响应: getCategoryTree', {
      requestId,
      resultCount: Array.isArray(res) ? res.length : (res as any)?.list?.length || (res as any)?.records?.length || (res as any)?.data?.length || 0
    })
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
  console.log('loadEntityRefOptions 被调用:', {
    fieldId,
    fieldAssignment: JSON.stringify(fieldAssignment, null, 2),
    targetBusinessType: fieldAssignment.targetBusinessType,
    targetModelCode: fieldAssignment.targetModelCode,
    // 尝试从 field 对象中获取
    fieldTargetBusinessType: fieldAssignment.field?.targetBusinessType,
    fieldRefModelCodes: fieldAssignment.field?.refModelCodes
  })
  if (!fieldId) return
  
  // 如果已经加载过且有数据，不重复加载
  // 注意：如果之前加载返回空数组，允许重新加载
  if (entityRefOptions.value[fieldId] !== undefined && entityRefOptions.value[fieldId]?.length > 0) {
    console.log('已有缓存数据，跳过加载')
    return
  }
  
  // 如果正在加载中，不重复请求
  if (entityRefOptionsLoading.value[fieldId]) {
    console.log('正在加载中，跳过重复请求')
    return
  }
  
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
    console.log('[BusinessEntityDrawer] 🔵 实际调用 API: getBusinessEntityList', {
      requestId,
      params,
      visible: visible.value,
      timestamp: new Date().toISOString(),
      callStack: new Error().stack?.split('\n').slice(0, 5).join('\n')
    })
    const res = await BusinessEntityApi.getBusinessEntityList(params)
    console.log('[BusinessEntityDrawer] 🔵 API 响应: getBusinessEntityList', {
      requestId,
      resultCount: Array.isArray(res) ? res.length : (res as any)?.list?.length || (res as any)?.records?.length || (res as any)?.data?.length || 0
    })
    console.log('获取到的实体列表:', res)
    const entities = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    console.log('解析后的实体数组:', entities)
    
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
            } else if (field.field.type === 'ENTITY_REF' && value !== null && value !== undefined && value !== '') {
              // 关联字段类型：确保ID是数字类型，与选项的ID类型一致
              const numValue = typeof value === 'string' ? parseInt(value) : Number(value)
              formData.value.customFields[fieldId] = isNaN(numValue) ? value : numValue
            }
          }
        })
        
        // 预加载所有关联字段的选项（编辑模式下需要预加载，以便显示正确的标签）
        const entityRefFields = modelFields.value.filter(f => f.field.type === 'ENTITY_REF')
        if (entityRefFields.length > 0) {
          await Promise.all(entityRefFields.map(field => loadEntityRefOptions(field)))
        }
      }
    }
    
    // 数据加载完成后，再次清除验证状态，确保没有残留的验证提示
    await nextTick()
    formRef.value?.clearValidate?.()
  } catch (error) {
    console.error('加载实体详情失败', error)
    message.error('加载实体详情失败')
    // 使用传入的实体数据作为后备
    const categoryId = entity.categoryId || null
    formData.value = {
      id: entity.id,
      name: entity.name || '',
      categoryId: categoryId,
      businessTypeCode: entity.businessTypeCode || props.defaultBusinessTypeCode || '',
      modelId: entity.modelId || null,
      customFields: entity.customFields ? (typeof entity.customFields === 'string' ? JSON.parse(entity.customFields) : entity.customFields) : {},
      status: entity.status ?? 1
    }
    
    // 保存原始分类ID，用于判断分类是否被修改
    originalCategoryId.value = categoryId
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

// 监听抽屉关闭，清除验证状态
watch(
  () => visible.value,
  (newVal) => {
    if (!newVal) {
      // 抽屉关闭时清除所有验证状态
      nextTick(() => {
        formRef.value?.clearValidate?.()
      })
    }
  }
)

const emit = defineEmits<{
  (e: 'success'): void
}>()

// 同步关联关系
const syncEntityRelations = async (entityId: number, businessTypeCode: string) => {
  try {
    // 获取当前实体的所有关联关系（作为源实体）
    const existingRelationsRes = await BusinessEntityApi.getEntityRelationsBySource(entityId, businessTypeCode)
    const existingRelations = (Array.isArray(existingRelationsRes) && existingRelationsRes) || 
      existingRelationsRes?.list || existingRelationsRes?.data || []
    
    // 创建一个Map，以targetEntityId为key，方便查找
    const existingRelationsMap = new Map<number, any>()
    existingRelations.forEach((rel: any) => {
      existingRelationsMap.set(rel.targetEntityId, rel)
    })
    
    // 找出所有关联字段（ENTITY_REF类型）
    const entityRefFields = modelFields.value.filter(field => field.field.type === 'ENTITY_REF')
    
    // 需要创建的关联关系
    const relationsToCreate: Array<{ targetEntityId: number; targetBusinessType: string; relationName: string }> = []
    // 需要删除的关联关系ID
    const relationsToDelete: Array<{ id: number; sourceBusinessTypeCode: string; targetBusinessTypeCode: string }> = []
    // 当前表单中的关联实体ID集合
    const currentTargetIds = new Set<number>()
    
    // 遍历关联字段，检查需要创建的关联关系
    for (const field of entityRefFields) {
      const fieldId = field.field.id
      const targetEntityId = formData.value.customFields[fieldId]
      
      if (targetEntityId !== undefined && targetEntityId !== null && targetEntityId !== '') {
        const targetId = typeof targetEntityId === 'number' ? targetEntityId : parseInt(String(targetEntityId))
        if (isNaN(targetId)) continue
        
        currentTargetIds.add(targetId)
        
        // 检查是否已存在关联关系
        if (!existingRelationsMap.has(targetId)) {
          // 需要创建关联关系
          if (field.targetBusinessType) {
            relationsToCreate.push({
              targetEntityId: targetId,
              targetBusinessType: field.targetBusinessType,
              relationName: field.field.name || '关联'
            })
          }
        }
      }
    }
    
    // 找出需要删除的关联关系（之前存在但现在表单中没有的）
    existingRelations.forEach((rel: any) => {
      if (!currentTargetIds.has(rel.targetEntityId)) {
        relationsToDelete.push({
          id: rel.id,
          sourceBusinessTypeCode: businessTypeCode,
          targetBusinessTypeCode: rel.targetBusinessTypeCode
        })
      }
    })
    
    // 删除不再需要的关联关系
    for (const rel of relationsToDelete) {
      try {
        await BusinessEntityApi.deleteEntityRelation(rel.id, rel.sourceBusinessTypeCode, rel.targetBusinessTypeCode)
      } catch (error) {
        console.error('删除关联关系失败:', error)
      }
    }
    
    // 创建新的关联关系
    for (const rel of relationsToCreate) {
      try {
        await BusinessEntityApi.createEntityRelation({
          sourceEntityId: entityId,
          sourceBusinessTypeCode: businessTypeCode,
          targetEntityId: rel.targetEntityId,
          targetBusinessTypeCode: rel.targetBusinessType,
          relationType: 'ONE_TO_MANY',
          relationName: rel.relationName
        })
      } catch (error: any) {
        // 如果关联关系已存在，忽略错误
        if (error?.message?.includes('已存在') || error?.message?.includes('exists')) {
          console.log('关联关系已存在，跳过创建')
        } else {
          console.error('创建关联关系失败:', error)
        }
      }
    }
  } catch (error) {
    console.error('同步关联关系失败:', error)
    // 不阻止流程继续，只记录错误
  }
}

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
      categoryId: formData.value.categoryId,
      businessTypeCode: String(formData.value.businessTypeCode),
      modelId: formData.value.modelId,
      customFields: Object.keys(customFields).length > 0 ? JSON.stringify(customFields) : undefined,
      status: formData.value.status
    }
    
    // 如果是添加子实体，传递parentId
    if (!isEditMode.value && parentId.value) {
      submitData.parentId = parentId.value
    }
    
    let savedEntityId: number | null = null
    
    if (isEditMode.value && formData.value.id) {
      savedEntityId = formData.value.id
      await BusinessEntityApi.updateBusinessEntity({ ...submitData, id: formData.value.id })
      message.success(t('common.updateSuccess'))
      
      // 编辑实体时，如果分类被修改了，需要更新模型的分类ID
      if (formData.value.modelId && formData.value.categoryId !== originalCategoryId.value) {
        try {
          // 获取模型的完整信息
          const modelDetailRes = await BusinessModelApi.getBusinessModel(formData.value.modelId)
          const modelDetail = (Array.isArray(modelDetailRes) && modelDetailRes) || modelDetailRes?.data || modelDetailRes || {}
          
          // 构建更新数据，将模型的分类ID设置为新的分类ID
          const updateModelData = {
            id: formData.value.modelId,
            name: modelDetail.name || '',
            businessTypeCode: modelDetail.businessTypeCode || formData.value.businessTypeCode,
            description: modelDetail.description || '',
            status: modelDetail.status !== undefined ? modelDetail.status : 1,
            categoryId: formData.value.categoryId
          }
          
          // 调用接口更新模型的分类ID
          await BusinessModelApi.updateBusinessModel(updateModelData)
        } catch (error) {
          console.error('更新模型分类ID失败', error)
          // 不阻止流程继续，只记录错误
        }
      }
    } else {
      const createRes: any = await BusinessEntityApi.createBusinessEntity(submitData)
      // 获取创建的实体ID（后端返回的是实体ID，可能是数字或包含在响应对象中）
      if (typeof createRes === 'number') {
        savedEntityId = createRes
      } else {
        const resData = createRes?.data || createRes?.id || createRes
        // 如果返回的是对象，尝试获取id字段
        if (resData && typeof resData === 'object') {
          savedEntityId = resData.id || resData.data || null
        } else if (typeof resData === 'number') {
          savedEntityId = resData
        } else {
          savedEntityId = null
        }
      }
      message.success(t('common.createSuccess'))
      
      // 新增实体时，如果选中了分类，需要更新模型的分类ID
      if (formData.value.categoryId && formData.value.modelId) {
        try {
          // 获取模型的完整信息
          const modelDetailRes = await BusinessModelApi.getBusinessModel(formData.value.modelId)
          const modelDetail = (Array.isArray(modelDetailRes) && modelDetailRes) || modelDetailRes?.data || modelDetailRes || {}
          
          // 构建更新数据，将模型的分类ID设置为选中的分类ID
          const updateModelData = {
            id: formData.value.modelId,
            name: modelDetail.name || '',
            businessTypeCode: modelDetail.businessTypeCode || formData.value.businessTypeCode,
            description: modelDetail.description || '',
            status: modelDetail.status !== undefined ? modelDetail.status : 1,
            categoryId: formData.value.categoryId
          }
          
          // 调用接口更新模型的分类ID
          await BusinessModelApi.updateBusinessModel(updateModelData)
        } catch (error) {
          console.error('更新模型分类ID失败', error)
          // 不阻止流程继续，只记录错误
        }
      }
    }
    
    // 同步关联关系
    if (savedEntityId && formData.value.modelId) {
      await syncEntityRelations(savedEntityId, String(formData.value.businessTypeCode))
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

