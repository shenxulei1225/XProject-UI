<template>
  <div class="model-manage-container">
    <!-- 业务类型选择 -->
    <!-- <el-card shadow="never" class="business-type-card">
      <el-select v-model="currentBusinessType" placeholder="请选择业务类型" @change="handleBusinessTypeChange" style="width: 300px">
        <el-option
          v-for="item in businessTypeOptions"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
      
    </el-card> -->

    <!-- 三栏布局：分类树 | 模型列表 | 字段池 -->
    <div class="main-content">
      <!-- 左侧：分类树 -->
      <div class="left-panel">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">
              <div class="card-title">分类树</div>
              <el-select v-model="currentBusinessType" size="small" placeholder="请选择业务类型" @change="handleBusinessTypeChange" style="flex: 1;margin-left: 10%;">
                  <el-option
                    v-for="item in businessTypeOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                  <template #footer>
                    <el-button :icon="Plus" type="primary" plain size="small" style="align-items: right;" @click="handleCreateBusinessType">新增分类</el-button>
                  </template>
                </el-select>
            </div>
          </template>
          <el-tree
            v-if="categoryTree.length > 0"
            ref="categoryTreeRef"
            :data="categoryTree"
            :props="{ children: 'children', label: 'name' }"
            node-key="id"
            :default-expand-all="categoryTreeExpanded"
            :expand-on-click-node="false"
            class="category-tree"
            @node-click="handleCategoryNodeClick"
          >
            <template #default="{ node, data }">
              <div 
                class="tree-node-content" 
                :class="{ 'is-leaf': isLeafNode(data) }"
                :data-node-id="data.id"
                @dragover.prevent="handleCategoryTreeDragOver($event, data)"
                @dragleave="handleCategoryTreeDragLeave($event)"
                @drop.prevent="handleCategoryTreeDrop($event, data)"
              >
                <span class="node-label">{{ node.label }}</span>
                <el-button
                  v-if="isLeafNode(data)"
                  type="primary"
                  link
                  size="small"
                  class="add-model-btn"
                  @click.stop="handleAddModelToCategory(data)"
                >
                  新增模型
                </el-button>
              </div>
            </template>
          </el-tree>
          <el-empty v-else description="暂无分类数据" />
        </el-card>
      </div>

      <!-- 中间：模型列表 -->
      <div class="center-panel">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">
              <div class="card-title">
                <span>
                  {{ selectedCategoryName || '模型列表' }}
                </span>
                <el-button type="primary" size="small" @click="handleCreateModel" style="margin-left: 12px">
                  <el-icon class="mr-4px"><Plus /></el-icon>
                  创建模型
                </el-button>
              </div>
              <div class="card-actions">
                <el-button
                  type="primary"
                  size="small"
                  v-if="selectedCategoryId"
                  @click="toggleShowUnbound"
                >
                  查看未绑定模型
                </el-button>
                <div
                  class="model-search-wrapper"
                  :class="{ 'is-expanded': modelSearchExpanded }"
                >
                  <el-input
                    v-model="modelSearchKeyword"
                    placeholder="搜索模型"
                    clearable
                    size="small"
                    class="model-search-input"
                    @input="handleModelSearch"
                    @keyup.enter="handleModelSearch"
                    @blur="handleModelSearchBlur"
                    style="max-width: 150px;"
                  >
                    <template #prefix>
                      <el-icon><Search /></el-icon>
                    </template>
                  </el-input>
                  <el-button
                    class="model-search-toggle"
                    circle
                    size="small"
                    @click="toggleModelSearch"
                  >
                    <el-icon><Search /></el-icon>
                  </el-button>
                </div>
              </div>
            </div>
          </template>
          
          <div class="model-list-container">
            <div
              v-for="model in filteredModels"
              :key="model.id"
              class="model-card"
              :data-model-id="model.id"
              :draggable="true"
              @dragstart="handleModelDragStart(model, $event)"
              @dragend="handleModelDragEnd"
              @dragover.prevent="handleModelCardDragOver"
              @dragleave="handleModelCardDragLeave"
              @drop.prevent="handleModelCardDrop(model, $event)"
            >
              <div class="model-header">
                <div class="model-title">
                  <!-- <el-icon class="drag-handle"><Rank /></el-icon> -->
                  <span class="model-name">{{ model.name }}</span>
                  <el-tag v-if="!model.categoryId" type="info" size="small">未绑定</el-tag>
                </div>
                <div class="model-actions">
                  <el-button link type="primary" :icon="Edit" size="small" @click="handleEditModel(model)">编辑</el-button>
                  <el-button link type="danger" :icon="Delete" size="small" @click="handleDeleteModel(model)">删除</el-button>
                </div>
              </div>
              <div class="model-description" v-if="model.description">
                {{ model.description }}
              </div>
              <!-- 模型字段列表 -->
              <div class="model-fields" v-if="model.fields && model.fields.length > 0">
                <div class="fields-title">字段列表：</div>
                <div class="fields-list">
                  <el-tag
                    v-for="field in model.fields"
                    :key="field.field.id"
                    class="field-tag"
                    closable
                    @close="handleRemoveField(model.id, field.field.id)"
                    @click="handleEditField(field)"
                  >
                    {{ field.field.name }}
                  </el-tag>
                </div>
              </div>
              <div class="model-fields-empty" v-else>
                <el-text type="info" size="small">暂无字段，可从右侧字段池拖拽添加</el-text>
              </div>
            </div>
            <el-empty v-if="filteredModels.length === 0" description="暂无模型数据" />
          </div>
        </el-card>
      </div>

      <!-- 右侧：字段池 -->
      <div class="right-panel">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">
              <div class="card-title">字段池</div>
              <div class="card-actions">
                <el-button type="primary" size="small" @click="handleCreateField">
                  <el-icon class="mr-4px"><Plus /></el-icon>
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
                    style="max-width: 150px;"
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
          <div class="field-pool-container">
            <div
              v-for="field in filteredFields"
              :key="field.id"
              class="field-item"
              :draggable="true"
              @dragstart="handleFieldDragStart(field, $event)"
              @dragend="handleFieldDragEnd"
              @click="handleEditFieldFromPool(field)"
            >
              <div class="field-info">
                <div class="field-header">
                  <div class="field-name">{{ field.name || field.fieldName }}</div>
                  <div class="field-preview">
                  <!-- 字符串类型 -->
                  <el-input
                    v-if="field.type === 'STRING'"
                    v-model="field.previewValue"
                    placeholder="请输入"
                    size="small"
                    @click.stop
                  />
                  <!-- 整数类型 -->
                  <el-input-number
                    v-else-if="field.type === 'INTEGER'"
                    v-model="field.previewValue"
                    :min="0"
                    placeholder="请输入"
                    size="small"
                    style="width: 100%"
                    @click.stop
                  />
                  <!-- 浮点数类型 -->
                  <el-input-number
                    v-else-if="field.type === 'FLOAT'"
                    v-model="field.previewValue"
                    :precision="2"
                    :min="0"
                    placeholder="请输入"
                    size="small"
                    style="width: 100%"
                    @click.stop
                  />
                  <!-- 布尔值类型 -->
                  <el-switch
                    v-else-if="field.type === 'BOOLEAN'"
                    v-model="field.previewValue"
                    @click.stop
                  />
                  <!-- 日期类型 -->
                  <el-date-picker
                    v-else-if="field.type === 'DATE'"
                    v-model="field.previewValue"
                    type="date"
                    placeholder="选择日期"
                    size="small"
                    style="width: 100%"
                    @click.stop
                  />
                  <!-- 日期时间类型 -->
                  <el-date-picker
                    v-else-if="field.type === 'DATETIME'"
                    v-model="field.previewValue"
                    type="datetime"
                    placeholder="选择日期时间"
                    size="small"
                    style="width: 100%"
                    @click.stop
                  />
                  <!-- 文本类型 -->
                  <el-input
                    v-else-if="field.type === 'TEXT'"
                    v-model="field.previewValue"
                    type="textarea"
                    :rows="2"
                    placeholder="请输入"
                    size="small"
                    @click.stop
                  />
                  <!-- 数字类型 -->
                  <el-input-number
                    v-else-if="field.type === 'NUMBER'"
                    v-model="field.previewValue"
                    :min="0"
                    placeholder="请输入"
                    size="small"
                    style="width: 100%"
                    @click.stop
                  />
                  <!-- 默认输入框 -->
                  <el-input
                    v-else
                    v-model="field.previewValue"
                    placeholder="请输入"
                    size="small"
                    @click.stop
                  />
                  </div>
                </div>
                <div class="field-type">
                  <el-tag size="small" type="info">{{ getFieldTypeLabel(field.type) }}</el-tag>
                </div>
                <div class="field-desc" v-if="field.description">{{ field.description }}</div>
              </div>
            </div>
            <el-empty v-if="filteredFields.length === 0" description="暂无字段数据" />
          </div>
        </el-card>
      </div>
    </div>

    <!-- 模型创建/编辑抽屉 -->
    <BusinessModelDrawer
      ref="businessModelDrawerRef"
      :business-type-options="businessTypeOptions"
      :default-business-type-code="currentBusinessType"
      :category-tree="categoryTree"
      :initial-category-id="preselectedCategoryId"
      :field-list="fieldList"
      @success="handleModelSaveSuccess"
      @field-created="handleFieldCreated"
      @create-field="handleCreateField"
    />

    <!-- 字段创建/编辑对话框 -->
    <FieldDialog ref="fieldDialogRef" @success="handleFieldCreated" />

    <!-- 操作指引按钮 -->
    <GuideButton page-key="fieldsMatch" />
    
    <!-- 业务类型字典数据表单 -->
    <DictDataForm ref="dictDataFormRef" @success="handleBusinessTypeCreated" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, Rank, Edit, Delete } from '@element-plus/icons-vue'
import * as CategoryApi from '@/api/system/category'
import * as BusinessModelApi from '@/api/businessModels'
import * as FieldApi from '@/api/fields'
import { getDictDataPage } from '@/api/system/dict/dict.data'
import { DICT_TYPE } from '@/utils/dict'
import { useDictStoreWithOut } from '@/store/modules/dict'
import DictDataForm from '@/views/system/dict/data/DictDataForm.vue'
import BusinessModelDrawer from './BusinessModelDrawer.vue'
import FieldDialog from './FieldDialog.vue'
import GuideButton from '@/views/emergencyManage/components/GuideButton.vue'
import { BusinessTypeApi } from '@/api/system/businessType'

// 业务类型
const businessTypeOptions = ref([])
const currentBusinessType = ref(null)

// 字典缓存
const dictStore = useDictStoreWithOut()

// 字典数据表单
const dictDataFormRef = ref(null)

// 分类树
const categoryTree = ref([])
const categoryTreeRef = ref(null)
const categoryTreeExpanded = ref(true)

// 模型列表
const modelList = ref([])
const selectedCategoryId = ref(null)
const selectedCategoryName = ref('')
const modelSearchKeyword = ref('')
// 字段池搜索框展开状态
const fieldSearchExpanded = ref(false)
// 是否仅查看未绑定模型
const showUnboundOnly = ref(false)
// 模型搜索框展开状态
const modelSearchExpanded = ref(false)
const draggedModel = ref(null)

// 字段池
const fieldList = ref([])
const fieldSearchKeyword = ref('')
const draggedField = ref(null)
const isDraggingField = ref(false)

// 预设的分类ID（用于在创建模型时预先选择）
const preselectedCategoryId = ref(null)

// 业务模型抽屉引用
const businessModelDrawerRef = ref(null)

// 字段对话框引用
const fieldDialogRef = ref(null)

// 过滤后的模型列表
const filteredModels = computed(() => {
  let models = [...modelList.value]

  // 查看未绑定模型：忽略分类，只看当前业务类型下未绑定的模型
  if (showUnboundOnly.value) {
    models = models.filter(model => !model.categoryId)
  } else if (selectedCategoryId.value) {
    // 按当前选中的分类查看已绑定模型
    models = models.filter(model => model.categoryId === selectedCategoryId.value)
  }

  if (modelSearchKeyword.value) {
    const keyword = modelSearchKeyword.value.toLowerCase()
    models = models.filter(model =>
      model.name?.toLowerCase().includes(keyword) ||
      model.description?.toLowerCase().includes(keyword)
    )
  }

  return models
})

// 过滤后的字段列表
const filteredFields = computed(() => {
  let fields = fieldList.value

  if (fieldSearchKeyword.value) {
    const keyword = fieldSearchKeyword.value.toLowerCase()
    fields = fields.filter(field =>
      field.name?.toLowerCase().includes(keyword) ||
      field.fieldName?.toLowerCase().includes(keyword) ||
      field.description?.toLowerCase().includes(keyword)
    )
  }

  // 确保每个字段都有 previewValue
  return fields.map(field => {
    if (field.previewValue === undefined) {
      return initFieldPreviewValue(field)
    }
    return field
  })
})

// 字段类型中文映射
const getFieldTypeLabel = (fieldType) => {
  const typeMap = {
    'STRING': '短文本',
    'INTEGER': '整数',
    'FLOAT': '小数',
    'BOOLEAN': '布尔值',
    'DATE': '日期',
    'DATETIME': '日期时间',
    'TEXT': '多行文本',
    // 'NUMBER': '数字',
    // 'ENUM': '枚举',
    // 'JSON': 'JSON'
  }
  return typeMap[fieldType] || fieldType || '未知'
}

// 加载业务类型（从 system_businesstype 表获取）
const loadBusinessTypes = async () => {
  try {
    const res = await BusinessTypeApi.getList()
    businessTypeOptions.value = res.map((item) => ({
      label: item.label,
      value: item.value
    }))
    if (businessTypeOptions.value.length && !currentBusinessType.value) {
      currentBusinessType.value = businessTypeOptions.value[0].value
    }
  } catch (error) {
    console.error('获取业务类型列表失败', error)
  }
}

// 加载分类树
const loadCategoryTree = async () => {
  if (!currentBusinessType.value) return
  try {
    const params = {
      businessTypeCode: currentBusinessType.value
    }
    const res = await CategoryApi.getCategoryTree(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    categoryTree.value = list
  } catch (error) {
    console.error('获取分类树失败', error)
    categoryTree.value = []
  }
}

// 加载模型列表
const loadModelList = async () => {
  if (!currentBusinessType.value) return
  try {
    const params = {
      businessTypeCode: currentBusinessType.value
    }
    const res = await BusinessModelApi.getBusinessModelList(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    
    // 为每个模型加载字段列表
    const modelsWithFields = await Promise.all(
      list.map(async (model) => {
        try {
          const fieldsRes = await BusinessModelApi.getModelFields(model.id)
          const fields = (Array.isArray(fieldsRes) && fieldsRes) || fieldsRes?.list || fieldsRes?.records || fieldsRes?.data || []
          return { ...model, fields }
        } catch (error) {
          console.error(`加载模型 ${model.id} 的字段失败`, error)
          return { ...model, fields: [] }
        }
      })
    )
    
    modelList.value = modelsWithFields
    console.log('模型列表',modelList.value)
  } catch (error) {
    console.error('获取模型列表失败', error)
    modelList.value = []
  }
}

// 初始化字段预览值
const initFieldPreviewValue = (field) => {
  if (field.previewValue !== undefined) return field
  
  const fieldType = field.type
  let defaultValue = null
  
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
      status: 1 // 只加载启用的字段
    }
    const res = await FieldApi.getFieldList(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    fieldList.value = list.map(initFieldPreviewValue)
  } catch (error) {
    console.error('获取字段列表失败', error)
    fieldList.value = []
  }
}

// 判断是否为叶子节点
const isLeafNode = (data) => {
  return !data.children || data.children.length === 0
}

// 业务类型切换
const handleBusinessTypeChange = async (value) => {
  await loadCategoryTree()
  await loadModelList()
  selectedCategoryId.value = null
  selectedCategoryName.value = ''
  showUnboundOnly.value = false
}

// 展开/收起分类树
const expandAllCategories = () => {
  categoryTreeExpanded.value = !categoryTreeExpanded.value
  if (categoryTreeRef.value) {
    const nodes = categoryTreeRef.value.store._getAllNodes()
    nodes.forEach(node => {
      node.expanded = categoryTreeExpanded.value
    })
  }
}

// 分类节点点击
const handleCategoryNodeClick = (data) => {
  if (isLeafNode(data)) {
    selectedCategoryId.value = data.id
    selectedCategoryName.value = data.name
  }
}

// 创建模型
const handleCreateModel = () => {
  preselectedCategoryId.value = selectedCategoryId.value || null
  if (businessModelDrawerRef.value) {
    businessModelDrawerRef.value.open(currentBusinessType.value, preselectedCategoryId.value)
  }
}

// 在分类节点上新增模型
const handleAddModelToCategory = (categoryData) => {
  preselectedCategoryId.value = categoryData.id
  selectedCategoryId.value = categoryData.id
  selectedCategoryName.value = categoryData.name
  handleCreateModel()
}

// 编辑模型
const handleEditModel = (model) => {
  preselectedCategoryId.value = model.categoryId || null
  if (businessModelDrawerRef.value) {
    businessModelDrawerRef.value.openForEdit(model)
  }
}

// 删除模型
const handleDeleteModel = async (model) => {
  try {
    await ElMessageBox.confirm(`确定要删除模型"${model.name}"吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await BusinessModelApi.deleteBusinessModel(model.id)
    ElMessage.success('删除成功')
    await loadModelList()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除模型失败', error)
      ElMessage.error('删除失败')
    }
  }
}

// 模型保存成功回调
const handleModelSaveSuccess = async () => {
  await loadModelList()
}

// 字段创建成功回调
const handleFieldCreated = async () => {
  await loadFieldList()
}

// 模型搜索
const handleModelSearch = () => {
  // 已通过 computed 自动过滤
}

// 切换“查看未绑定模型”
const toggleShowUnbound = () => {
  // showUnboundOnly.value = !showUnboundOnly.value
  selectedCategoryId.value = null
  selectedCategoryName.value = ''
  loadModelList()
}

// 模型搜索框展开 / 收起
const toggleModelSearch = () => {
  modelSearchExpanded.value = !modelSearchExpanded.value
}

// 搜索框失焦时，如果没有关键字则自动收起
const handleModelSearchBlur = () => {
  if (!modelSearchKeyword.value) {
    modelSearchExpanded.value = false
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

// 模型拖拽开始
const handleModelDragStart = (model, event) => {
  draggedModel.value = model
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('application/model', JSON.stringify(model))
}

// 模型拖拽结束
const handleModelDragEnd = () => {
  draggedModel.value = null
}

// 字段拖拽开始
const handleFieldDragStart = (field, event) => {
  draggedField.value = field
  isDraggingField.value = true
  event.dataTransfer.effectAllowed = 'copy'
  event.dataTransfer.setData('application/field', JSON.stringify(field))
}

// 字段拖拽结束
const handleFieldDragEnd = () => {
  // 延迟重置，避免拖拽结束时触发点击事件
  setTimeout(() => {
    draggedField.value = null
    isDraggingField.value = false
  }, 100)
}

// 移除模型字段
const handleRemoveField = async (modelId, fieldId) => {
  try {
    await ElMessageBox.confirm('确定要移除该字段吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await BusinessModelApi.unassignFieldFromModel({ modelId, fieldId })
    ElMessage.success('移除成功')
    await loadModelList()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('移除字段失败', error)
      ElMessage.error('移除失败')
    }
  }
}

// 编辑字段（暂时只显示提示）
const handleEditField = (field) => {
  ElMessage.info('字段编辑功能待实现')
}

// 创建字段
const handleCreateField = () => {
  if (fieldDialogRef.value) {
    fieldDialogRef.value.open()
  }
}

// 从字段池编辑字段
const handleEditFieldFromPool = (field) => {
  // 阻止拖拽时触发点击事件
  if (isDraggingField.value || draggedField.value) {
    return
  }
  
  if (fieldDialogRef.value) {
    fieldDialogRef.value.openForEdit(field)
  }
}

// 模型卡片拖拽悬停
const handleModelCardDragOver = (event) => {
  if (draggedField.value) {
    event.currentTarget.classList.add('drag-over')
  }
}

// 模型卡片拖拽离开
const handleModelCardDragLeave = (event) => {
  event.currentTarget.classList.remove('drag-over')
}

// 字段拖拽到模型卡片
const handleModelCardDrop = async (model, event) => {
  event.currentTarget.classList.remove('drag-over')
  
  if (!draggedField.value) return

  // 检查字段是否已经存在
  const existingField = model.fields?.find(f => f.id === draggedField.value.id)
  if (existingField) {
    ElMessage.warning('该字段已存在')
    return
  }

  // 基础字段无需写入 batch-assign
  const source = String(draggedField.value?.fieldSource ?? draggedField.value?.source ?? '').toUpperCase()
  const editable = draggedField.value?.editable as boolean | undefined
  const deletable = (draggedField.value?.removable ?? draggedField.value?.deletable) as boolean | undefined
  if (source === 'BASE' || source === 'SYSTEM' || source === 'BUILTIN' || editable === false || deletable === false) {
    ElMessage.info('基础字段无需分配')
    return
  }

  try {
    await BusinessModelApi.assignFieldsToModel({
      modelId: model.id,
      fieldAssignments: [
        {
          fieldId: draggedField.value.id
        }
      ]
    })
    ElMessage.success('字段添加成功')
    await loadModelList()
  } catch (error) {
    console.error('添加字段失败', error)
    ElMessage.error('添加字段失败')
  } finally {
    draggedField.value = null
  }
}

// 从树数据中查找节点
const findNodeById = (nodes, id) => {
  for (const node of nodes) {
    if (node.id === id) {
      return node
    }
    if (node.children && node.children.length > 0) {
      const found = findNodeById(node.children, id)
      if (found) return found
    }
  }
  return null
}

// 分类树节点拖拽悬停处理
const handleCategoryTreeDragOver = (event, nodeData) => {
  if (draggedModel.value && nodeData && isLeafNode(nodeData)) {
    event.preventDefault()
    event.stopPropagation()
    const treeNode = event.currentTarget.closest('.el-tree-node')
    if (treeNode) {
      treeNode.classList.add('drag-over-category')
    }
  }
}

// 分类树节点拖拽离开
const handleCategoryTreeDragLeave = (event) => {
  const treeNode = event.currentTarget.closest('.el-tree-node')
  if (treeNode) {
    treeNode.classList.remove('drag-over-category')
  }
}

// 分类树节点放置
const handleCategoryTreeDrop = async (event, nodeData) => {
  if (!draggedModel.value) return
  
  event.preventDefault()
  event.stopPropagation()
  
  const treeNode = event.currentTarget.closest('.el-tree-node')
  if (treeNode) {
    treeNode.classList.remove('drag-over-category')
  }
  
  if (!nodeData || !isLeafNode(nodeData)) {
    ElMessage.warning('只能拖拽到叶子节点')
    draggedModel.value = null
    return
  }

  // 如果模型已经绑定到该分类，无需重复绑定
  if (draggedModel.value.categoryId === nodeData.id) {
    ElMessage.info('模型已绑定到该分类')
    draggedModel.value = null
    return
  }

  // 保存模型引用，避免在异步操作中被清空
  const modelToBind = draggedModel.value
  const targetCategoryId = nodeData.id
  const targetCategoryName = nodeData.name
  // 保存旧分类ID，用于移动操作
  const oldCategoryId = modelToBind.categoryId

  try {
    // 先获取完整的模型数据
    const modelDetailRes = await BusinessModelApi.getBusinessModel(modelToBind.id)
    const modelDetail = modelDetailRes?.data || modelDetailRes || {}
    
    // 构建完整的更新数据
    // 如果有旧分类ID，则传递 oldCategoryId 实现移动操作（删除旧关联，添加新关联）
    // 如果没有旧分类ID，则只传递 categoryId 实现新增关联操作
    const updateData = {
      id: modelToBind.id,
      name: modelDetail.name || modelToBind.name,
      businessTypeCode: modelDetail.businessTypeCode || modelToBind.businessTypeCode || currentBusinessType.value,
      description: modelDetail.description || modelToBind.description || '',
      status: modelDetail.status !== undefined ? modelDetail.status : (modelToBind.status !== undefined ? modelToBind.status : 1),
      categoryId: targetCategoryId,
      oldCategoryId: oldCategoryId || null  // 传递旧分类ID，用于移动操作
    }
    
    await BusinessModelApi.updateBusinessModel(updateData)
    ElMessage.success('绑定分类成功')
    await loadModelList()
    // 更新选中状态
    selectedCategoryId.value = targetCategoryId
    selectedCategoryName.value = targetCategoryName
  } catch (error) {
    console.error('绑定分类失败', error)
    ElMessage.error('绑定分类失败：' + (error?.message || '未知错误'))
  } finally {
    draggedModel.value = null
  }
}

// 初始化
onMounted(async () => {
  await loadBusinessTypes()
  if (currentBusinessType.value) {
    await Promise.all([
      loadCategoryTree(),
      loadModelList(),
      loadFieldList()
    ])
  }
  
  // 事件监听器已直接在模板中绑定，无需通过 DOM 查询
})

// 新增业务类型
const handleCreateBusinessType = () => {
  if (dictDataFormRef.value) {
    dictDataFormRef.value.open('create', undefined, DICT_TYPE.BUSINESS_TYPE)
  }
}

// 业务类型创建成功回调
const handleBusinessTypeCreated = async () => {
  // 重新加载业务类型下拉数据
  await loadBusinessTypes()
  // 根据当前选中的业务类型刷新分类树和模型列表
  if (currentBusinessType.value) {
    await Promise.all([loadCategoryTree(), loadModelList()])
  }
}

// 清理事件监听（事件已在模板中绑定，Vue 会自动清理）
onUnmounted(() => {
  // 事件监听器由 Vue 自动管理，无需手动清理
})
</script>

<style scoped lang="scss">
.model-manage-container {
  // padding: 16px;
  height: calc(100vh  - 70px);
  // height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;

  .business-type-card {
    flex-shrink: 0;
  }

  .main-content {
    flex: 1;
    display: flex;
    gap: 16px;
    overflow: hidden;
    min-height: 0;

    .left-panel,
    .center-panel,
    .right-panel {
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .left-panel {
      width: 280px;
      flex-shrink: 0;
    }

    .center-panel {
      flex: 1;
      min-width: 0;
    }

    .right-panel {
      width: 350px;
      flex-shrink: 0;
    }

    .panel-card {
      height: 100%;
      display: flex;
      flex-direction: column;

      :deep(.el-card__body) {
        flex: 1;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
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
  }
}

// 分类树样式
.category-tree {
  flex: 1;
  overflow-y: auto;

  .tree-node-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding-right: 8px;

    .node-label {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .add-model-btn {
      flex-shrink: 0;
      margin-left: 8px;
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.2s ease;
    }

    &:hover .add-model-btn {
      opacity: 1;
      visibility: visible;
    }
  }
}

// 分类树拖拽悬停样式
:deep(.el-tree-node.drag-over-category) {
  background-color: #e6f7ff;
  border: 1px dashed #1890ff;
  border-radius: 4px;
}

// 模型列表样式
.model-list-container {
  flex: 1;
  overflow-y: auto;
  // padding: 8px;

  .model-card {
    background: #fff;
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    padding: 16px;
    margin-bottom: 12px;
    cursor: move;
    transition: all 0.3s;

    &:hover {
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
      border-color: #409eff;
    }

    &.drag-over {
      border-color: #409eff;
      background-color: #ecf5ff;
      box-shadow: 0 0 8px rgba(64, 158, 255, 0.3);
    }

    .model-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;

      .model-title {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1;

        .drag-handle {
          cursor: move;
          color: #909399;
          font-size: 16px;

          &:hover {
            color: #409eff;
          }
        }

        .model-name {
          font-weight: 500;
          font-size: 16px;
          color: #303133;
        }
      }

      .model-actions {
        display: flex;
        gap: 0px;
      }
    }

    .model-description {
      color: #606266;
      font-size: 14px;
      margin-bottom: 12px;
      line-height: 1.5;
    }

    .model-fields {
      margin-top: 12px;

      .fields-title {
        font-size: 13px;
        color: #909399;
        margin-bottom: 8px;
      }

      .fields-list {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;

        .field-tag {
          cursor: pointer;
          transition: all 0.2s;

          &:hover {
            transform: scale(1.05);
          }
        }
      }
    }

    .model-fields-empty {
      margin-top: 12px;
      padding: 12px;
      background-color: #f5f7fa;
      border-radius: 4px;
      text-align: center;
    }
  }
}

// 字段池样式
.field-pool-container {
  flex: 1;
  overflow-y: auto;
  padding: 2px;

  .field-item {
    background: #fff;
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    padding: 12px;
    margin-bottom: 8px;
    cursor: pointer;
    transition: all 0.3s;

    &:hover {
      border-color: #409eff;
      box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);
      transform: translateY(-2px);
    }

    .field-info {
      .field-header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
      }

      .field-name {
        font-weight: 500;
        font-size: 14px;
        color: #303133;
        white-space: nowrap;
        flex-shrink: 0;
      }

      .field-preview {
        flex: 1;
        min-width: 0;
        
        :deep(.el-input),
        :deep(.el-input-number),
        :deep(.el-date-editor),
        :deep(.el-textarea) {
          width: 100%;
        }
      }

      .field-type {
        display: flex;
        gap: 6px;
        margin-bottom: 4px;
      }

      .field-desc {
        font-size: 12px;
        color: #909399;
        line-height: 1.4;
        margin-top: 4px;
      }
    }
  }
}

// 空状态样式
:deep(.el-empty) {
  padding: 40px 0;
}

.w-100 {
  width: 100%;
}
</style>