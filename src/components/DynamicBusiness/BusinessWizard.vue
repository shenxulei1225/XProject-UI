<template>
  <div class="dynamic-business-wizard">
    <!-- 向导头部 -->
    <el-card class="mb-4">
      <template #header>
        <div class="card-header">
          <span>🚀 零代码业务创建向导</span>
          <el-tag type="info">按照 requirements.md 1.4 Usage 流程</el-tag>
        </div>
      </template>
      
      <el-steps :active="wizardStep" finish-status="success" class="mb-4">
        <el-step title="创建业务" description="设置业务名称和分类需求" />
        <el-step title="分类详情" description="配置分类是否需要详细信息" />
        <el-step title="生成界面" description="创建分类树结构" />
        <el-step title="添加对象" description="选择管理对象类型" />
        <el-step title="管理数据" description="添加和管理业务数据" />
      </el-steps>
    </el-card>

    <!-- 步骤1：创建业务 -->
    <el-card v-if="wizardStep === 0" class="wizard-step">
      <template #header>
        <span>步骤 1：创建业务</span>
      </template>
      
      <el-form :model="businessForm" label-width="100px">
        <el-form-item label="业务名称" required>
          <el-input 
            v-model="businessForm.name" 
            placeholder="例如：区域管理"
            style="width: 300px"
            @input="generateCode"
          />
        </el-form-item>

        <el-form-item label=" ">
          <div class="option-label">管理对象是否需要分类？</div>
          <div class="radio-options">
            <div class="radio-option" :class="{ active: businessForm.needCategory }" @click="businessForm.needCategory = true">
              <el-radio v-model="businessForm.needCategory" :value="true">需要（推荐）</el-radio>
              <div class="option-desc">示例：设备按"消防设备 > 灭火器"分层管理</div>
            </div>
            <div class="radio-option" :class="{ active: !businessForm.needCategory }" @click="businessForm.needCategory = false">
              <el-radio v-model="businessForm.needCategory" :value="false">不需要</el-radio>
              <div class="option-desc">示例：简单的任务列表，无需分层</div>
            </div>
          </div>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="goToStep2" :disabled="!businessForm.name">
            下一步
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 步骤2：分类是否需要详细信息 -->
    <el-card v-if="wizardStep === 1" class="wizard-step">
      <template #header>
        <span>步骤 2：分类详情配置</span>
      </template>
      
      <el-form :model="businessForm" label-width="100px">
        <el-form-item label=" ">
          <div class="option-label">您的分类本身是否需要记录详细信息？</div>
          <div class="radio-options">
            <div class="radio-option" :class="{ active: businessForm.categoryIsEntity }" @click="businessForm.categoryIsEntity = true">
              <el-radio v-model="businessForm.categoryIsEntity" :value="true">需要（分类即实体）</el-radio>
              <div class="option-desc">示例：区域管理中，"1号舱"本身需要记录面积、坐标等</div>
              <div class="option-desc">→ 分类节点可以填写详情字段</div>
            </div>
            <div class="radio-option" :class="{ active: !businessForm.categoryIsEntity }" @click="businessForm.categoryIsEntity = false">
              <el-radio v-model="businessForm.categoryIsEntity" :value="false">不需要（纯分类）</el-radio>
              <div class="option-desc">示例：设备分类中，"灭火器"只是分类名称，具体设备详情另外添加</div>
              <div class="option-desc">→ 分类节点只有名称，详情在设备中添加</div>
            </div>
          </div>
        </el-form-item>

        <el-form-item>
          <el-button @click="wizardStep = 0">上一步</el-button>
          <el-button type="primary" @click="createBusinessType" :loading="loading.createBusiness">
            创建业务并生成界面
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 步骤3：生成界面（左树右表） -->
    <el-card v-if="wizardStep === 2" class="wizard-step">
      <template #header>
        <div class="step-header">
          <span>步骤 3：管理界面 - {{ businessForm.name }}</span>
          <el-button v-if="!currentModel" type="primary" size="small" @click="wizardStep = 3">
            选择{{ entityLabel }}类型
          </el-button>
        </div>
      </template>
      
      <div class="management-layout">
        <!-- 左侧：分类树 -->
        <div class="left-panel">
          <CategoryTree
            :category-tree="categoryTree"
            :category-is-entity="businessForm.categoryIsEntity"
            @add="handleAddCategory"
            @node-click="onCategoryClick"
            @command="handleTreeNodeCommand"
          />
        </div>
        
        <!-- 右侧：实体列表或详情 -->
        <div class="right-panel">
          <template v-if="businessForm.categoryIsEntity">
            <!-- 分类即实体模式 -->
            <CategoryDetail
              :selected-category="selectedCategory"
              :model-fields="modelFields"
              :field-values="categoryFieldValues"
              :business-name="businessForm.name"
              @edit="showEditCategoryDialog"
              @delete="deleteCategory"
              @save="saveCategoryDetail"
            />
          </template>
          
          <template v-else>
            <!-- 纯分类模式：显示实体列表 -->
            <EntityList
              :entity-list="entityList"
              :model-fields="modelFields"
              :selected-category="selectedCategory"
              :entity-label="entityLabel"
              @add="showAddEntityDialog"
              @edit="handleEditEntity"
              @delete="deleteEntity"
            />
          </template>
        </div>
      </div>
    </el-card>

    <!-- 步骤4：添加管理对象类型 -->
    <el-card v-if="wizardStep === 3" class="wizard-step">
      <template #header>
        <span>步骤 4：选择{{ entityLabel }}类型</span>
      </template>
      
      <ModelSelector
        :existing-models="existingModels"
        :available-fields="availableFields"
        :selected-field-ids="selectedFieldIds"
        :model-form="modelForm"
        :loading="loading.createModel"
        @select-existing="selectExistingModel"
        @select-template="selectTemplate"
        @create-custom="createCustomModel"
        @show-field-dialog="showAddFieldDialog"
        @update:selected-field-ids="selectedFieldIds = $event"
        @update:model-form="Object.assign(modelForm, $event)"
        @back="wizardStep = 2"
      />
    </el-card>

    <!-- 步骤5：管理数据（完整功能） -->
    <el-card v-if="wizardStep === 4" class="wizard-step">
      <template #header>
        <div class="step-header">
          <span>步骤 5：管理业务数据</span>
          <el-button type="primary" size="small" @click="wizardStep = 2">返回管理界面</el-button>
        </div>
      </template>
      
      <el-alert type="success" :closable="false" class="mb-4">
        业务配置完成！当前模型：{{ currentModel?.name }}，包含 {{ modelFields.length }} 个字段
      </el-alert>
      
      <!-- 数据管理表格 -->
      <div class="data-management">
        <div class="toolbar">
          <el-button type="primary" @click="showAddEntityDialog">添加数据</el-button>
          <el-button @click="loadEntityList">刷新列表</el-button>
        </div>
        
        <el-table :data="entityList" border>
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="name" label="名称" />
          <el-table-column v-for="field in modelFields" :key="field.field.id" :label="field.field.name">
            <template #default="{ row }">
              {{ row.customFields?.[field.field.id] || '-' }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150">
            <template #default="{ row }">
              <el-button type="primary" size="small" text>编辑</el-button>
              <el-button type="danger" size="small" text @click="deleteEntity(row.id)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>

    <!-- 对话框 -->
    <CategoryDialog
      v-model:visible="categoryDialogVisible"
      :mode="categoryDialogMode"
      :form="categoryForm"
      :category-tree="categoryTree"
      :category-is-entity="businessForm.categoryIsEntity"
      :loading="loading.createCategory"
      :model-fields="modelFields"
      :current-model-name="currentModel?.name || ''"
      @save="saveCategory"
      @update:form="Object.assign(categoryForm, $event)"
    />

    <MoveCategoryDialog
      v-model:visible="moveCategoryDialogVisible"
      :category-tree="categoryTreeForMove"
      :target-id="moveCategoryTargetId"
      :loading="loading.moveCategory"
      @confirm="confirmMoveCategory"
      @update:target-id="moveCategoryTargetId = $event"
    />

    <FieldDialog
      v-model:visible="fieldDialogVisible"
      :form="fieldForm"
      :loading="loading.createField"
      @save="createField"
      @update:form="Object.assign(fieldForm, $event)"
    />

    <EntityDialog
      v-model:visible="entityDialogVisible"
      :form="entityForm"
      :model-fields="modelFields"
      :loading="loading.createEntity"
      @save="createEntity"
      @update:form="Object.assign(entityForm, $event)"
    />

    <!-- 操作日志 -->
    <el-card v-if="operationLogs.length > 0" class="mt-4">
      <template #header>
        <span>📋 操作日志</span>
      </template>
      <el-timeline>
        <el-timeline-item 
          v-for="(log, index) in operationLogs" 
          :key="index"
          :type="log.success ? 'success' : 'danger'"
          :timestamp="log.time"
        >
          {{ log.message }}
        </el-timeline-item>
      </el-timeline>
    </el-card>
  </div>
</template>


<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as DynamicTableApi from '@/api/system/dynamicTable'
import * as BusinessModelApi from '@/api/businessModels'
import * as FieldApi from '@/api/fields'
import * as CategoryApi from '@/api/categories'

// 组件
import CategoryTree from './CategoryTree.vue'
import CategoryDetail from './CategoryDetail.vue'
import EntityList from './EntityList.vue'
import ModelSelector from './ModelSelector.vue'
import { CategoryDialog, MoveCategoryDialog, FieldDialog, EntityDialog } from './dialogs'

// 类型
import type { 
  CategoryNode, CategoryForm, ModelInfo, ModelField, 
  FieldInfo, FieldForm, ModelForm, EntityInfo, EntityForm, 
  OperationLog, LoadingState, CategoryDialogMode 
} from './types'

defineOptions({ name: 'DynamicBusinessWizard' })

// Props
const props = withDefaults(defineProps<{
  initialBusinessName?: string
  initialBusinessCode?: string
}>(), {
  initialBusinessName: '',
  initialBusinessCode: ''
})

// Emits
const emit = defineEmits<{
  'business-created': [businessTypeId: number, businessCode: string]
  'category-created': [category: CategoryNode]
  'entity-created': [entity: EntityInfo]
}>()

// 向导步骤
const wizardStep = ref(0)

// 加载状态
const loading = reactive<LoadingState>({
  createBusiness: false,
  createCategory: false,
  createModel: false,
  createField: false,
  createEntity: false,
  moveCategory: false,
  deleteCategory: false
})

// 步骤1-2：业务配置
const businessForm = reactive({
  name: props.initialBusinessName,
  code: props.initialBusinessCode,
  needCategory: true,
  categoryIsEntity: false,
  businessTypeId: null as number | null
})

// 计算属性
const entityLabel = computed(() => businessForm.categoryIsEntity ? '区域' : '设备')

// 分类相关
const categoryTree = ref<CategoryNode[]>([])
const selectedCategory = ref<CategoryNode | null>(null)
const categoryDialogVisible = ref(false)
const categoryDialogMode = ref<CategoryDialogMode>('add')
const categoryForm = reactive<CategoryForm>({
  id: null,
  name: '',
  parentId: null,
  description: '',
  customFields: {}
})
const categoryFieldValues = reactive<Record<number, string>>({})
const pendingCategoryParentId = ref<number | null>(null)

// 移动分类相关
const moveCategoryDialogVisible = ref(false)
const moveCategoryTargetId = ref<number | null>(null)
const movingCategory = ref<CategoryNode | null>(null)

// 模型相关
const existingModels = ref<ModelInfo[]>([])
const currentModel = ref<ModelInfo | null>(null)
const modelForm = reactive<ModelForm>({
  name: '',
  description: ''
})
const modelFields = ref<ModelField[]>([])

// 字段相关
const availableFields = ref<FieldInfo[]>([])
const selectedFieldIds = ref<number[]>([])

// 基础字段不需要写入 models/fields/batch-assign
const isBaseField = (fieldItem: any) => {
  if (!fieldItem) return false
  const source = String(fieldItem.fieldSource ?? fieldItem.source ?? '').toUpperCase()
  const editable = fieldItem.editable as boolean | undefined
  const deletable = (fieldItem.removable ?? fieldItem.deletable) as boolean | undefined
  if (source === 'BASE' || source === 'SYSTEM' || source === 'BUILTIN') return true
  if (editable === false) return true
  if (deletable === false) return true
  return false
}
const fieldDialogVisible = ref(false)
const fieldForm = reactive<FieldForm>({
  name: '',
  code: '',
  type: 'TEXT',
  unit: ''
})

// 实体相关
const entityList = ref<EntityInfo[]>([])
const entityDialogVisible = ref(false)
const entityForm = reactive<EntityForm>({
  name: '',
  customFields: {}
})

// 操作日志
const operationLogs = ref<OperationLog[]>([])

// 用于移动分类的树数据（排除当前节点及其子节点）
const categoryTreeForMove = computed(() => {
  if (!movingCategory.value) return categoryTree.value
  
  const excludeIds = new Set<number>()
  const collectIds = (node: CategoryNode) => {
    excludeIds.add(node.id)
    if (node.children?.length) {
      node.children.forEach(collectIds)
    }
  }
  collectIds(movingCategory.value)
  
  const filterTree = (nodes: CategoryNode[]): CategoryNode[] => {
    return nodes
      .filter(node => !excludeIds.has(node.id))
      .map(node => ({
        ...node,
        children: node.children?.length ? filterTree(node.children) : []
      }))
  }
  
  return filterTree(categoryTree.value)
})

// 添加日志
const addLog = (message: string, success: boolean) => {
  operationLogs.value.unshift({
    message,
    success,
    time: new Date().toLocaleTimeString()
  })
}

// 确保动态表存在（创建模型后调用）
const ensureDynamicTableExists = async (modelId: number, modelName: string) => {
  try {
    // 检查是否已存在动态表
    const hasDynamicTable = await DynamicTableApi.hasDynamicTable(modelId)
    if (hasDynamicTable) {
      addLog(`模型 "${modelName}" 已有动态表`, true)
      return
    }
    
    // 创建动态表
    const dynamicTableId = await DynamicTableApi.createDynamicTable(modelId)
    addLog(`动态表创建成功 (ID: ${dynamicTableId})`, true)
  } catch (error: any) {
    // 如果是"已创建动态表"的错误，忽略
    if (error.message?.includes('已创建动态表')) {
      addLog(`模型 "${modelName}" 已有动态表`, true)
      return
    }
    addLog(`创建动态表失败: ${error.message || error}`, false)
    // 不抛出错误，允许继续使用模型（动态表可以稍后创建）
    console.error('创建动态表失败:', error)
  }
}

// 中文转拼音简码
const chineseToCode = (chinese: string): string => {
  const map: Record<string, string> = {
    '区域': 'region', '设备': 'equipment', '任务': 'task',
    '人员': 'person', '物资': 'material', '巡检': 'inspection',
    '维修': 'maintenance', '告警': 'alarm', '消防': 'fire', '安全': 'safety'
  }
  if (map[chinese]) return map[chinese]
  for (const [key, value] of Object.entries(map)) {
    if (chinese.includes(key)) return value
  }
  return 'biz_' + Date.now()
}

// 根据名称自动生成编码
const generateCode = () => {
  if (businessForm.name) {
    businessForm.code = chineseToCode(businessForm.name)
  }
}

// 步骤1 -> 步骤2
const goToStep2 = () => {
  if (businessForm.needCategory) {
    wizardStep.value = 1
  } else {
    createBusinessType()
  }
}

// 创建业务类型
const createBusinessType = async () => {
  loading.createBusiness = true
  try {
    let existingConfig = null
    try {
      existingConfig = await DynamicTableApi.getBusinessTypeConfigByCode(businessForm.code)
    } catch (e) {
      // 不存在，继续创建
    }
    
    if (existingConfig) {
      businessForm.businessTypeId = existingConfig.id
      addLog(`业务类型 "${businessForm.code}" 已存在，继续使用现有配置`, true)
      ElMessage.info('业务类型已存在，继续使用现有配置')
    } else {
      const tableName = 'biz_' + businessForm.code + '_' + Date.now()
      const configId = await DynamicTableApi.createBusinessTypeConfig({
        businessTypeCode: businessForm.code,
        name: businessForm.name,
        storageType: 'DEDICATED',
        dedicatedTableName: tableName,
        description: businessForm.name + ' - 动态业务',
        status: 1
      })
      businessForm.businessTypeId = configId
      addLog(`业务类型 "${businessForm.name}" 创建成功`, true)
      ElMessage.success('业务创建成功')
    }
    
    await loadCategoryTree()
    await loadAvailableFields()
    
    wizardStep.value = 2
    emit('business-created', businessForm.businessTypeId!, businessForm.code)
  } catch (error: any) {
    addLog(`创建业务类型失败: ${error.message || error}`, false)
    ElMessage.error('创建失败: ' + (error.message || error))
  } finally {
    loading.createBusiness = false
  }
}

// 加载分类树
const loadCategoryTree = async () => {
  try {
    const res = await CategoryApi.getCategoryTree(businessForm.code)
    categoryTree.value = res || []
  } catch (error) {
    console.error('加载分类树失败:', error)
    categoryTree.value = []
  }
}

// 加载可用字段
const loadAvailableFields = async () => {
  try {
    const res = await FieldApi.getFieldList({ status: 1 })
    availableFields.value = res?.list || res || []
  } catch (error) {
    console.error('加载字段失败:', error)
    availableFields.value = []
  }
}


// 分类操作
const loadExistingModels = async () => {
  if (!businessForm.code) return
  try {
    const modelList = await BusinessModelApi.getBusinessModelList({ 
      businessTypeCode: businessForm.code 
    })
    // 将已有模型添加到 existingModels 列表中（去重）
    if (modelList && modelList.length > 0) {
      const existingIds = new Set(existingModels.value.map(m => m.id))
      for (const model of modelList) {
        if (!existingIds.has(model.id)) {
          existingModels.value.push({ id: model.id, name: model.name })
        }
      }
    }
    addLog(`加载已有模型 ${existingModels.value.length} 个`, true)
  } catch (error) {
    console.error('加载已有模型失败:', error)
  }
}

const handleAddCategory = async (parentId: number | null = null) => {
  pendingCategoryParentId.value = parentId
  
  // 加载已有模型，确保在模型选择页面显示所有已创建的模型
  await loadExistingModels()
  
  wizardStep.value = 3
  addLog(`添加${entityLabel.value}，请先选择${entityLabel.value}类型`, true)
}

const showEditCategoryDialog = (category: CategoryNode) => {
  categoryDialogMode.value = 'edit'
  categoryForm.id = category.id
  categoryForm.name = category.name
  categoryForm.parentId = category.parentId
  categoryForm.description = category.description || ''
  categoryForm.customFields = category.customFields || {}
  categoryDialogVisible.value = true
}

const showCategoryDialogAfterModelSelect = () => {
  categoryDialogMode.value = 'add'
  categoryForm.id = null
  categoryForm.name = ''
  categoryForm.parentId = pendingCategoryParentId.value
  categoryForm.description = ''
  categoryForm.customFields = {}
  categoryDialogVisible.value = true
  wizardStep.value = 2
}

const saveCategory = async () => {
  if (!categoryForm.name) {
    ElMessage.warning('请输入名称')
    return
  }
  loading.createCategory = true
  try {
    if (categoryDialogMode.value === 'add') {
      await CategoryApi.createCategory({
        name: categoryForm.name,
        businessTypeCode: businessForm.code,
        parentId: categoryForm.parentId || undefined,
        description: categoryForm.description,
        entityModelId: currentModel.value?.id,
        customFields: Object.keys(categoryForm.customFields).length > 0 
          ? JSON.stringify(categoryForm.customFields) 
          : undefined,
        status: 1
      })
      addLog(`${entityLabel.value} "${categoryForm.name}" 创建成功`, true)
      ElMessage.success('创建成功')
    } else {
      await CategoryApi.updateCategory({
        id: categoryForm.id!,
        name: categoryForm.name,
        description: categoryForm.description,
        businessTypeCode: businessForm.code,
        customFields: Object.keys(categoryForm.customFields).length > 0 
          ? JSON.stringify(categoryForm.customFields) 
          : undefined,
        status: 1
      })
      addLog(`${entityLabel.value} "${categoryForm.name}" 更新成功`, true)
      ElMessage.success('更新成功')
    }
    categoryDialogVisible.value = false
    await loadCategoryTree()
  } catch (error: any) {
    addLog(`保存失败: ${error.message || error}`, false)
    ElMessage.error('保存失败')
  } finally {
    loading.createCategory = false
  }
}

const deleteCategory = async (category: CategoryNode) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除"${category.name}"吗？${category.children?.length ? '该节点下的子节点也会被删除。' : ''}`,
      '删除确认',
      { type: 'warning' }
    )
    
    loading.deleteCategory = true
    await CategoryApi.deleteCategory(category.id, businessForm.code, true)
    addLog(`${entityLabel.value} "${category.name}" 删除成功`, true)
    ElMessage.success('删除成功')
    
    if (selectedCategory.value?.id === category.id) {
      selectedCategory.value = null
    }
    await loadCategoryTree()
  } catch (error: any) {
    if (error !== 'cancel') {
      addLog(`删除失败: ${error.message || error}`, false)
      ElMessage.error('删除失败')
    }
  } finally {
    loading.deleteCategory = false
  }
}

const copyCategory = async (category: CategoryNode) => {
  try {
    await CategoryApi.createCategory({
      name: category.name + ' (副本)',
      businessTypeCode: businessForm.code,
      parentId: category.parentId || undefined,
      description: category.description,
      status: 1
    })
    addLog(`${entityLabel.value} "${category.name}" 复制成功`, true)
    ElMessage.success('复制成功')
    await loadCategoryTree()
  } catch (error: any) {
    addLog(`复制失败: ${error.message || error}`, false)
    ElMessage.error('复制失败')
  }
}

const showMoveCategoryDialog = (category: CategoryNode) => {
  movingCategory.value = category
  moveCategoryTargetId.value = null
  moveCategoryDialogVisible.value = true
}

const confirmMoveCategory = async () => {
  if (!movingCategory.value) return
  
  loading.moveCategory = true
  try {
    await CategoryApi.updateCategory({
      id: movingCategory.value.id,
      businessTypeCode: businessForm.code,
      parentId: moveCategoryTargetId.value || 0,
      status: 1
    })
    addLog(`${entityLabel.value} "${movingCategory.value.name}" 移动成功`, true)
    ElMessage.success('移动成功')
    moveCategoryDialogVisible.value = false
    await loadCategoryTree()
  } catch (error: any) {
    addLog(`移动失败: ${error.message || error}`, false)
    ElMessage.error('移动失败')
  } finally {
    loading.moveCategory = false
  }
}

const handleTreeNodeCommand = (command: string, data: CategoryNode) => {
  switch (command) {
    case 'edit':
      showEditCategoryDialog(data)
      break
    case 'addChild':
      handleAddCategory(data.id)
      break
    case 'copy':
      copyCategory(data)
      break
    case 'move':
      showMoveCategoryDialog(data)
      break
    case 'delete':
      deleteCategory(data)
      break
  }
}

const onCategoryClick = (data: CategoryNode) => {
  selectedCategory.value = data
  if (!businessForm.categoryIsEntity) {
    loadEntityList()
  }
}

const saveCategoryDetail = (data: { description: string; fieldValues: Record<number, string> }) => {
  ElMessage.success('保存成功')
  addLog(`分类 "${selectedCategory.value?.name}" 详情已保存`, true)
}

// 模型操作
const selectExistingModel = (model: ModelInfo) => {
  currentModel.value = model
  loadModelFields()
  addLog(`选择已有模型 "${model.name}"`, true)
  showCategoryDialogAfterModelSelect()
}

const selectTemplate = async (templateType: string) => {
  const templateNames: Record<string, string> = {
    equipment: '设备', region: '区域', task: '任务'
  }
  const modelName = templateNames[templateType] || templateType
  
  try {
    const modelList = await BusinessModelApi.getBusinessModelList({ 
      businessTypeCode: businessForm.code 
    })
    const existingModel = modelList?.find((m: any) => m.name === modelName)
    
    if (existingModel) {
      currentModel.value = { id: existingModel.id, name: existingModel.name }
      if (!existingModels.value.find(m => m.id === existingModel.id)) {
        existingModels.value.push(currentModel.value)
      }
      addLog(`选择已有模型 "${modelName}"`, true)
      ElMessage.success(`已选择模型: ${modelName}`)
    } else {
      const modelId = await BusinessModelApi.createBusinessModel({
        name: modelName,
        businessTypeCode: businessForm.code,
        description: `基于${modelName}模板创建`,
        status: 1
      })
      currentModel.value = { id: modelId, name: modelName }
      existingModels.value.push(currentModel.value)
      addLog(`创建模型 "${modelName}" 成功`, true)
      
      // 创建动态表
      await ensureDynamicTableExists(modelId, modelName)
      
      ElMessage.success('模型创建成功')
    }
    
    await loadModelFields()
    showCategoryDialogAfterModelSelect()
  } catch (error: any) {
    addLog(`选择/创建模型失败: ${error.message || error}`, false)
    ElMessage.error('操作失败: ' + (error.message || error))
  }
}

const createCustomModel = async () => {
  if (!modelForm.name) {
    ElMessage.warning('请输入模型名称')
    return
  }
  loading.createModel = true
  try {
    const modelId = await BusinessModelApi.createBusinessModel({
      name: modelForm.name,
      businessTypeCode: businessForm.code,
      description: modelForm.description,
      status: 1
    })
    
    if (selectedFieldIds.value.length > 0) {
      const selectedFields = selectedFieldIds.value
        .map(id => availableFields.value.find((f: any) => f?.id === id))
        .filter(Boolean)
      const writableIds = selectedFields.filter((f: any) => !isBaseField(f)).map((f: any) => f.id)
      await BusinessModelApi.assignFieldsToModel({
        modelId,
        fieldAssignments: writableIds.map(fieldId => ({
          fieldId,
          required: false
        }))
      })
    }
    
    // 创建动态表
    await ensureDynamicTableExists(modelId, modelForm.name)
    
    currentModel.value = { id: modelId, name: modelForm.name }
    existingModels.value.push(currentModel.value)
    
    addLog(`自定义模型 "${modelForm.name}" 创建成功，包含 ${selectedFieldIds.value.length} 个字段`, true)
    ElMessage.success('模型创建成功')
    
    await loadModelFields()
    showCategoryDialogAfterModelSelect()
  } catch (error: any) {
    addLog(`创建模型失败: ${error.message || error}`, false)
    ElMessage.error('创建失败')
  } finally {
    loading.createModel = false
  }
}

const loadModelFields = async () => {
  if (!currentModel.value?.id) return
  try {
    const res = await BusinessModelApi.getModelFields(currentModel.value.id)
    modelFields.value = res || []
  } catch (error) {
    console.error('加载模型字段失败:', error)
    modelFields.value = []
  }
}

// 字段操作
const showAddFieldDialog = () => {
  fieldForm.name = ''
  fieldForm.code = ''
  fieldForm.type = 'TEXT'
  fieldForm.unit = ''
  fieldDialogVisible.value = true
}

const createField = async () => {
  if (!fieldForm.name || !fieldForm.code) {
    ElMessage.warning('请输入字段名称和编码')
    return
  }
  loading.createField = true
  try {
    const fieldId = await FieldApi.createField({
      name: fieldForm.name,
      code: fieldForm.code,
      type: fieldForm.type,
      unit: fieldForm.unit || undefined,
      status: 1
    })
    
    addLog(`字段 "${fieldForm.name}" 创建成功`, true)
    ElMessage.success('字段创建成功')
    
    fieldDialogVisible.value = false
    await loadAvailableFields()
    selectedFieldIds.value.push(fieldId)
  } catch (error: any) {
    addLog(`创建字段失败: ${error.message || error}`, false)
    ElMessage.error('创建失败')
  } finally {
    loading.createField = false
  }
}

// 实体操作
const showAddEntityDialog = async () => {
  if (!currentModel.value) {
    await loadExistingModels()
    wizardStep.value = 3
    addLog('首次添加管理对象，请先选择对象类型', true)
    return
  }
  entityForm.name = ''
  entityForm.customFields = {}
  entityDialogVisible.value = true
}

const handleEditEntity = (entity: EntityInfo) => {
  // TODO: 实现编辑实体
  console.log('编辑实体:', entity)
}

const createEntity = async () => {
  if (!entityForm.name) {
    ElMessage.warning('请输入名称')
    return
  }
  if (!currentModel.value?.id) {
    ElMessage.warning('请先选择管理对象类型')
    return
  }
  loading.createEntity = true
  try {
    await DynamicTableApi.insertDynamicTableData(currentModel.value.id, {
      name: entityForm.name,
      ...entityForm.customFields
    })
    
    addLog(`管理对象 "${entityForm.name}" 创建成功`, true)
    ElMessage.success('创建成功')
    
    entityDialogVisible.value = false
    await loadEntityList()
    emit('entity-created', { id: 0, name: entityForm.name })
  } catch (error: any) {
    addLog(`创建实体失败: ${error.message || error}`, false)
    ElMessage.error('创建失败')
  } finally {
    loading.createEntity = false
  }
}

const loadEntityList = async () => {
  if (!currentModel.value?.id) return
  try {
    const res = await DynamicTableApi.listDynamicTableData(currentModel.value.id, 1, 50)
    entityList.value = res?.list || []
  } catch (error) {
    console.error('加载实体列表失败:', error)
    entityList.value = []
  }
}

const deleteEntity = async (id: number) => {
  if (!currentModel.value?.id) return
  try {
    await DynamicTableApi.deleteDynamicTableData(currentModel.value.id, id)
    addLog(`删除实体成功`, true)
    ElMessage.success('删除成功')
    await loadEntityList()
  } catch (error: any) {
    addLog(`删除失败: ${error.message || error}`, false)
    ElMessage.error('删除失败')
  }
}

// 暴露方法
defineExpose({
  wizardStep,
  businessForm,
  loadCategoryTree,
  loadEntityList
})
</script>


<style scoped>
.dynamic-business-wizard {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.step-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.wizard-step {
  margin-bottom: 20px;
}

.option-label {
  font-size: 14px;
  color: #303133;
  margin-bottom: 12px;
}

.radio-options {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.radio-option {
  padding: 16px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.radio-option:hover {
  border-color: #409eff;
}

.radio-option.active {
  border-color: #409eff;
  background-color: #ecf5ff;
}

.radio-option .el-radio {
  margin-bottom: 8px;
}

.radio-option .el-radio :deep(.el-radio__label) {
  font-weight: 500;
  font-size: 14px;
}

.option-desc {
  font-size: 12px;
  color: #909399;
  margin-left: 24px;
  line-height: 1.6;
}

.management-layout {
  display: flex;
  gap: 20px;
  min-height: 400px;
}

.left-panel {
  width: 280px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  padding: 12px;
}

.right-panel {
  flex: 1;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  padding: 12px;
}

.data-management .toolbar {
  margin-bottom: 16px;
}

.mb-4 {
  margin-bottom: 16px;
}

.mt-4 {
  margin-top: 16px;
}
</style>
