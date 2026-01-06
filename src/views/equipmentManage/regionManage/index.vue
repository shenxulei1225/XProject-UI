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

    <!-- 三栏布局：模板/模型树 | 模型列表 | 字段池 -->
    <div class="main-content" :class="{ 'swap-widths': isRegionLayoutSwapped }">
      <!-- 左侧：分类树 -->
      <div class="left-panel" @click="toggleRegionLayoutSwap">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">
              <div class="card-title">区域配置</div>
              <!-- <el-button 
                type="primary" 
                size="small" 
                :icon="Plus"
                @click="handleAddCategory"
              >
                新增
              </el-button> -->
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
                <!-- 类型标签：模板 / 模型 -->
                <el-tag
                  size="small"
                  :type="data.isTemplate ? 'warning' : 'primary'"
                  style="margin-right: 6px"
                >
                  {{ data.isTemplate ? '模板' : '模型' }}
                </el-tag>

                <span class="node-label">
                  {{ node.label }}
                </span>

                <!-- 节点操作按钮 -->
                <div class="tree-node-actions" @click.stop>
                  <el-button
                    type="primary"
                    link
                    size="small"
                    :icon="Plus"
                    class="tree-action-btn"
                    title="新增子节点"
                    @click="handleTemplateTreeAdd(data)"
                  />
                  <el-button
                    type="primary"
                    link
                    size="small"
                    :icon="Edit"
                    class="tree-action-btn"
                    title="编辑"
                    @click="handleTemplateTreeEdit(data)"
                  />
                  <el-button
                    type="danger"
                    link
                    size="small"
                    :icon="Delete"
                    class="tree-action-btn"
                    title="删除"
                    @click="handleTemplateTreeDelete(data)"
                  />
                </div>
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
                  区域模型
                </span>
                <el-button type="primary" size="small" @click="handleCreateModel" style="margin-left: 12px">
                  <el-icon class="mr-4px"><Plus /></el-icon>
                  新增区域模型
                </el-button>
              </div>
              <div class="card-actions">
                <el-button
                  type="primary"
                  size="small"
                  v-if="selectedCategoryId"
                  @click="toggleShowUnbound"
                >
                  查看全部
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
              :class="{ 'is-dragging': draggedModel?.id === model.id }"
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
                  <!-- <img :src="fireImg" class="model-image" /> -->
                  <el-icon size="50"><OfficeBuilding/></el-icon>
                  <div class="model-info">
                    <div class="model-name">{{ model.name }}</div>
                    <div class="model-description" v-if="model.description">{{ model.description }}</div>
                  </div>
                </div>
                <!-- <div>
                  所属：--
                </div> -->
                <el-tag 
                  v-if="!model.categoryId" 
                  type="info" 
                  size="small"
                  class="model-status-tag"
                >
                  未绑定
                </el-tag>
                <el-tag 
                  v-else 
                  type="success" 
                  size="small"
                  class="model-status-tag"
                >
                  已绑定
                </el-tag>
              </div>
           
              <div class="model-path" v-if="model.categoryId">
                <span class="path-label">分类：</span>
                <span class="path-value">{{ getCategoryPath(model.categoryId) }}</span>
              </div>
              <!-- 模型字段列表 -->
               <div style="padding:6px 12px;">

                 <div class="model-fields" v-if="model.fields && model.fields.length > 0">
                   <div class="fields-title">字段列表：</div>
                   <el-tooltip
                     :disabled="!isFieldsListOverflow(model)"
                     :content="getFieldsListTooltipContent(model)"
                     placement="top"
                     effect="dark"
                   >
                     <div class="fields-list" :ref="el => setFieldsListRef(el, model.id)">
                       <el-tag
                         v-for="field in model.fields"
                         :key="field.field.id"
                         class="field-tag"
                         size="small"
                         closable
                         @close="handleRemoveField(model.id, field.field.id)"
                         @click="handleEditField(field)"
                       >
                         {{ field.field.name }}
                       </el-tag>
                     </div>
                   </el-tooltip>
                </div>
                <div class="model-fields-empty" v-else>
                  <el-text type="info" size="small">暂无字段，可从右侧字段池拖拽添加</el-text>
                </div>
              </div>
              <div class="model-actions">
                <div class="action-group">
                  <el-button type="primary" link size="small" @click="handlePreviewModel(model)">
                    <el-icon class="mr-4px"><Document /></el-icon>
                    预览
                  </el-button>
                </div>
                <div class="action-divider"></div>
                <div class="action-group">
                  <el-button type="primary" link size="small" @click="handleEditModel(model)">
                    <el-icon class="mr-4px"><Edit /></el-icon>
                    编辑
                  </el-button>
                </div>
                <div class="action-divider"></div>
                <div class="action-group">
                  <el-button type="danger" link size="small" @click="handleDeleteModel(model)">
                    <el-icon class="mr-4px"><Delete /></el-icon>
                    删除
                  </el-button>
                </div>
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
              <el-button
                type="danger"
                link
                size="small"
                :icon="Delete"
                class="field-delete-btn"
                title="删除字段"
                @click.stop="handleDeleteFieldFromPool(field)"
              >
                删除
              </el-button>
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
                  <!-- 枚举类型 -->
                  <el-select
                    v-else-if="field.type === 'ENUM'"
                    v-model="field.previewValue"
                    placeholder="请选择"
                    size="small"
                    style="width: 100%"
                    @click.stop
                  >
                    <el-option
                      v-for="option in getEnumOptions(field)"
                      :key="option.value"
                      :label="option.label"
                      :value="option.value"
                    />
                  </el-select>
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
                  </div>{{ field.unit || '' }}
                </div>
                <!-- <div class="field-type">
                  <el-tag size="small" type="info">{{ getFieldTypeLabel(field.type) }}</el-tag>
                </div> -->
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
      @fieldCreated="handleFieldCreated"
      @createField="handleCreateField"
    />

    <!-- 字段创建/编辑对话框 -->
    <FieldDialog ref="fieldDialogRef" @success="handleFieldCreated" />

    <!-- 操作指引按钮 -->
    <GuideButton page-key="fieldsMatch" />
    
    <!-- 业务类型字典数据表单 -->
    <DictDataForm ref="dictDataFormRef" @success="handleBusinessTypeCreated" />

    <!-- 分类新增/编辑抽屉 -->
    <CategoryDrawer
      ref="categoryDrawerRef"
      :fixed-business-type-code="currentBusinessType"
      @success="handleCategoryRefresh"
    />

    <!-- 预览弹窗 -->
    <ModelPreviewDialog
      ref="modelPreviewDialogRef"
      :model="previewModel"
      @success="handleFieldAssignSuccess"
    />

    <!-- 模板/模型表单弹窗（复用模板管理逻辑） -->
    <TemplateModelForm ref="templateFormRef" @success="loadCategoryTree" />

   
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, Rank, Edit, Delete, Document,OfficeBuilding } from '@element-plus/icons-vue'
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
import CategoryDrawer from '@/views/system/category/CategoryDrawer.vue'
import ModelPreviewDialog from './ModelPreviewDialog.vue'
import { useMessage } from '@/hooks/web/useMessage'
import fireImg from '@/assets/imgs/fire.png'
import { treeToString } from '@/utils/tree'
import TemplateModelForm from '@/views/template/templateList/TemplateModelForm.vue'
import { TemplateModelApi } from '@/api/template'

// 业务类型
const businessTypeOptions = ref([])
const currentBusinessType = ref(6) // 固定为4

// 字典缓存
const dictStore = useDictStoreWithOut()

// 字典数据表单
const dictDataFormRef = ref(null)

// 分类树
const categoryTree = ref([])
const categoryTreeRef = ref(null)
const categoryTreeExpanded = ref(true)

// 分类抽屉引用
const categoryDrawerRef = ref(null)

// 预览弹窗引用
const modelPreviewDialogRef = ref(null)
const previewModel = ref(null)

// 模板/模型表单引用（复用 TemplateModelForm 逻辑）
const templateFormRef = ref(null)

// 消息提示
const message = useMessage()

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



// 字段列表 DOM 引用
const fieldsListRefs = ref({})
// 字段列表溢出状态
const fieldsListOverflow = ref({})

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
    'ENUM': '枚举',
    // 'NUMBER': '数字',
    // 'JSON': 'JSON'
  }
  return typeMap[fieldType] || fieldType || '未知'
}

// 是否已经对调“区域配置”和“区域模型”的宽度
const isRegionLayoutSwapped = ref(false)

// 切换“区域配置”和“区域模型”的宽度布局
const toggleRegionLayoutSwap = () => {
  isRegionLayoutSwapped.value = !isRegionLayoutSwapped.value
}

// 加载业务类型
const loadBusinessTypes = async () => {
  try {
    const params = {
      pageNo: 1,
      pageSize: 100,
      label: '',
      dictType: 'business_type'
    }
    const res = await getDictDataPage(params)
    const records = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    businessTypeOptions.value = records.map((item) => ({
      label: item.label,
      value: item.value
    }))
    if (businessTypeOptions.value.length && !currentBusinessType.value) {
      currentBusinessType.value = businessTypeOptions.value[0].value
    }
  } catch (error) {
    console.error('获取业务类型字典失败', error)
  }
}

// 规范化树节点数据，将 null 的 children 转换为 undefined
const normalizeTreeData = (nodes) => {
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

// 加载模板/模型树（替换原分类树）
const loadCategoryTree = async () => {
  try {
    const businessCode = String(currentBusinessType.value || 4)
    const res = await TemplateModelApi.getModelTree(businessCode)
    const treeData = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    // 规范化数据，确保 children 不会是 null
    categoryTree.value = normalizeTreeData(treeData)
  } catch (error) {
    console.error('获取模板/模型树失败', error)
    categoryTree.value = []
  }
}

// 加载模型列表
const loadModelList = async () => {
  try {
    const params = {
      businessTypeCode: 4 
    }
    const res = await BusinessModelApi.getBusinessModelList(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    
    // 为每个模型加载字段列表
    const modelsWithFields = await Promise.all(
      list.map(async (model) => {
        try {
          const fieldsRes = await BusinessModelApi.getModelFields(model.id)
          let fields = (Array.isArray(fieldsRes) && fieldsRes) || fieldsRes?.list || fieldsRes?.records || fieldsRes?.data || []
          // 确保字段按 sort 排序（后端已排序，这里作为双重保障）
          fields = fields.sort((a, b) => {
            const sortA = a.sort ?? a.field?.sort
            const sortB = b.sort ?? b.field?.sort
            if (sortA == null && sortB == null) {
              // 如果都为 null，按字段 ID 排序
              const idA = a.field?.id ?? a.id
              const idB = b.field?.id ?? b.id
              return (idA ?? 0) - (idB ?? 0)
            }
            if (sortA == null) return 1 // sort 为 null 的排在后面
            if (sortB == null) return -1
            return sortA - sortB
          })
          return { ...model, fields }
        } catch (error) {
          console.error(`加载模型 ${model.id} 的字段失败`, error)
          return { ...model, fields: [] }
        }
      })
    )
    
    modelList.value = modelsWithFields
    console.log('模型列表',modelList.value)
    // 更新所有模型的字段列表溢出状态
    nextTick(() => {
      modelsWithFields.forEach(model => {
        if (model.id) {
          updateFieldsListOverflow(model.id)
        }
      })
    })
  } catch (error) {
    console.error('获取模型列表失败', error)
    modelList.value = []
  }
}

// 获取枚举选项
const getEnumOptions = (field) => {
  if (field.type !== 'ENUM') return []
  
  // 优先使用 options 字段（新字段名），兼容 enumOptions（旧字段名）
  const optionsData = field.options || field.enumOptions
  
  // 如果字段有选项，直接使用
  if (optionsData && Array.isArray(optionsData)) {
    return optionsData
  }
  
  // 如果选项是字符串（JSON格式），尝试解析
  if (typeof optionsData === 'string') {
    try {
      return JSON.parse(optionsData)
    } catch (e) {
      console.error('解析枚举选项失败', e)
    }
  }
  
  // 默认返回空数组
  return []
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
    case 'ENUM':
      // 枚举类型默认选择第一个选项的值
      const enumOptions = getEnumOptions(field)
      defaultValue = enumOptions.length > 0 ? enumOptions[0].value : ''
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

// 获取分类路径
const getCategoryPath = (categoryId) => {
  if (!categoryId || !Array.isArray(categoryTree.value) || !categoryTree.value.length) {
    return ''
  }
  try {
    return treeToString(categoryTree.value, categoryId) || ''
  } catch (error) {
    console.error('获取分类路径失败', error)
    return ''
  }
}

// 业务类型切换（已固定为4，此方法保留但不再使用）
const handleBusinessTypeChange = async (value) => {
  await loadCategoryTree()
  await loadModelList()
  selectedCategoryId.value = null
  selectedCategoryName.value = ''
  showUnboundOnly.value = false
}

// 新增分类
const handleAddCategory = () => {
  if (categoryDrawerRef.value) {
    categoryDrawerRef.value.open('create', undefined, currentBusinessType.value)
  }
}

// 新增子分类
const handleAddChildCategory = (row) => {
  // 计算该父节点下所有子节点的最大sort值
  let maxSort = 0
  if (row.children && row.children.length > 0) {
    const sortValues = row.children.map((child) => child.sort || 0)
    if (sortValues.length > 0) {
      maxSort = Math.max(...sortValues)
    }
  }
  // sort自增
  const nextSort = maxSort + 1
  if (categoryDrawerRef.value) {
    categoryDrawerRef.value.open('create', undefined, currentBusinessType.value, row.id ?? null, nextSort)
  }
}

// 编辑分类
const handleEditCategory = (row) => {
  if (categoryDrawerRef.value && row.id) {
    categoryDrawerRef.value.open('update', row.id, currentBusinessType.value)
  }
}

// 删除分类
const handleDeleteCategory = async (row) => {
  if (!row.id) return
  try {
    // 判断是否存在子节点
    const hasChildren = !!(row.children && row.children.length > 0)
    // 根据是否有子节点给出不同的删除提示
    const content = hasChildren
      ? '该分类存在子节点，继续删除将会同时删除其所有子节点，是否继续？'
      : undefined
    await message.delConfirm(content)
    const obj = {
      id: row.id,
      businessTypeCode: currentBusinessType.value,
      // 删除时显式传递是否级联删除
      cascade: hasChildren ? true : false
    }
    await CategoryApi.deleteCategory(obj)
    message.success('删除成功')
    await handleCategoryRefresh()
  } catch {}
}

// 分类刷新
const handleCategoryRefresh = async () => {
  await loadCategoryTree()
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

// 预览模型
const handlePreviewModel = (model) => {
  previewModel.value = model
  if (modelPreviewDialogRef.value) {
    modelPreviewDialogRef.value.open()
  }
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

// 设置字段列表 DOM 引用
const setFieldsListRef = (el, modelId) => {
  if (el) {
    fieldsListRefs.value[modelId] = el
    // 更新溢出状态
    nextTick(() => {
      updateFieldsListOverflow(modelId)
    })
  }
}

// 更新字段列表溢出状态
const updateFieldsListOverflow = (modelId) => {
  const el = fieldsListRefs.value[modelId]
  if (!el) {
    fieldsListOverflow.value[modelId] = false
    return
  }
  
  // 计算两行的高度（考虑 gap 和 tag 高度）
  // el-tag small 高度约为 24px，gap 为 8px
  // 两行高度约为：24px + 8px + 24px = 56px
  const twoLineHeight = 56
  fieldsListOverflow.value[modelId] = el.scrollHeight > twoLineHeight
}

// 检查字段列表是否超过两行
const isFieldsListOverflow = (model) => {
  return fieldsListOverflow.value[model.id] || false
}

// 获取字段列表 tooltip 内容
const getFieldsListTooltipContent = (model) => {
  if (!model.fields || model.fields.length === 0) {
    return ''
  }
  return model.fields.map(f => f.field.name).join('、')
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

// 从字段池删除字段
const handleDeleteFieldFromPool = async (field) => {
  try {
    await ElMessageBox.confirm(`确定要删除字段"${field.name || field.fieldName}"吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await FieldApi.deleteField(field.id)
    ElMessage.success('删除成功')
    await loadFieldList()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除字段失败', error)
      ElMessage.error('删除失败')
    }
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
  const existingField = model.fields?.find(f => f.field?.id === draggedField.value.id)
  if (existingField) {
    ElMessage.warning('该字段已存在')
    draggedField.value = null
    return
  }

  try {
    // 先添加字段到模型
    await BusinessModelApi.assignFieldToModel({
      modelId: model.id,
      fieldId: draggedField.value.id
    })
    
    ElMessage.success('字段添加成功')
    
    // 重新加载模型列表以获取最新的字段数据
    await loadModelList()
    
    // 从更新后的模型列表中找到对应的模型
    const updatedModel = modelList.value.find(m => m.id === model.id)
    if (updatedModel) {
      // 设置预览模型并打开预览对话框
      previewModel.value = updatedModel
      if (modelPreviewDialogRef.value) {
        modelPreviewDialogRef.value.open()
      }
    } else {
      ElMessage.error('未找到更新后的模型')
    }
  } catch (error) {
    console.error('添加字段失败', error)
    ElMessage.error('添加字段失败：' + (error?.message || '未知错误'))
  } finally {
    draggedField.value = null
  }
}

// 字段分配成功后的回调
const handleFieldAssignSuccess = async () => {
  await loadModelList()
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

// ================= 模板/模型树节点操作（复用 TemplateModelForm 逻辑） =================

// 新增：如果是模板节点，则创建子模型；否则创建一个新的模型（当前业务类型）
const handleTemplateTreeAdd = (data) => {
  if (!templateFormRef.value || !data) return

  if (data.isTemplate) {
    // 基于模板创建子模型
    templateFormRef.value.open('createChild', data.id)
  } else {
    // 创建普通模型，业务类型用当前固定业务类型
    const businessTypeCode = String(currentBusinessType.value || 6)
    templateFormRef.value.open('create', undefined, businessTypeCode, false)
  }
}

// 编辑模板/模型
const handleTemplateTreeEdit = (data) => {
  if (!templateFormRef.value || !data?.id) return
  templateFormRef.value.open('update', data.id)
}

// 删除模板/模型
const handleTemplateTreeDelete = async (data) => {
  if (!data?.id) return
  try {
    await ElMessageBox.confirm(
      `确定要删除${data.isTemplate ? '模板' : '模型'} "${data.name}" 吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    await TemplateModelApi.deleteModel(data.id)
    ElMessage.success('删除成功')
    await loadCategoryTree()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
      ElMessage.error('删除失败')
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

  try {
    // 先获取完整的模型数据
    const modelDetailRes = await BusinessModelApi.getBusinessModel(modelToBind.id)
    const modelDetail = modelDetailRes?.data || modelDetailRes || {}
    
    // 构建完整的更新数据，只修改 categoryId
    const updateData = {
      id: modelToBind.id,
      name: modelDetail.name || modelToBind.name,
      businessTypeCode: modelDetail.businessTypeCode || modelToBind.businessTypeCode || currentBusinessType.value,
      description: modelDetail.description || modelToBind.description || '',
      status: modelDetail.status !== undefined ? modelDetail.status : (modelToBind.status !== undefined ? modelToBind.status : 1),
      categoryId: targetCategoryId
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
  await Promise.all([
    loadCategoryTree(),
    loadModelList(),
    loadFieldList()
  ])
  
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
  // 刷新字典缓存，重新从服务器加载字典数据
  await dictStore.resetDict()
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
    transition: all 0.25s ease;

    &.swap-widths {
      .left-panel {
        width: auto;
        flex: 1;
        min-width: 0;
      }

      .center-panel {
        width: 280px;
        flex: 0 0 280px;
        min-width: 0;
      }
    }

    .left-panel,
    .center-panel,
    .right-panel {
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transition: width 0.25s ease, flex 0.25s ease;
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

    .tree-node-actions {
      display: flex;
      align-items: center;
      gap: 4px;
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.1s ease;
    }

    .tree-action-btn {
      // padding: 4px;
      font-size: 12px;
    }

    .add-model-btn {
      flex-shrink: 0;
      margin-left: 4px;
      font-size: 12px;
    }

    &:hover .tree-node-actions {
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
  padding: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-content: flex-start;

  .model-card {
    width: 350px;
    min-width: 300px;
    flex-shrink: 0;
    height: 260px;
    background: #fff;
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    cursor: move;
    transition: all 0.3s ease;
    display: flex;
    flex-direction: column;
    position: relative;

    &:hover {
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
      border-color: #409eff;
    }

    &.drag-over {
      border-color: #409eff;
      background-color: #ecf5ff;
      box-shadow: 0 0 8px rgba(64, 158, 255, 0.3);
    }

    &.is-dragging {
      opacity: 0.6;
      transform: scale(0.95) rotate(-2deg);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
      border-color: #409eff;
      z-index: 1000;
      cursor: grabbing;
      transition: opacity 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
    }

    .model-header {
      position: relative;
      // margin-bottom: 12px;
      padding: 16px;
      flex-shrink: 0;

      .model-title {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        // padding-right: 60px; // 为右上角标签留出空间

        .model-image {
          width: 60px;
          height: 60px;
          object-fit: cover;
          border-radius: 6px;
          flex-shrink: 0;
        }

        .model-info {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 4px;

          .model-name {
            font-weight: 500;
            font-size: 16px;
            color: #303133;
            line-height: 1.4;
            word-break: break-word;
          }

          .model-description {
            color: #606266;
            font-size: 11px;
            line-height: 1.5;
            word-break: break-word;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            text-overflow: ellipsis;
          }
        }
      }

      .model-status-tag {
        position: absolute;
        top: 16px;
        right: 5px;
      }

    }

    
    .model-path {
      padding: 8px 16px;
      // border-top: 1px solid #f0f0f0;
      font-size: 12px;
      color: #606266;
      background-color: #f5f7fa;
      border-radius: 4px;
      margin:0 12px;
      

      .path-label {
        color: #909399;
        margin-right: 4px;
      }

      .path-value {
        color: #409eff;
        word-break: break-all;
      }
    }
    
    .model-actions {
      display: flex;
      align-items: center;
      gap: 0px;
      border-top: 1px solid #e4e7ed;
      margin-top: auto;
      flex-shrink: 0;
      padding: 8px 16px;
      justify-content: center;

      .action-group {
        flex: 1;
        display: flex;
        justify-content: center;
      }

      .action-divider {
        width: 1px;
        height: 16px;
        background-color: #e4e7ed;
        flex-shrink: 0;
      }
    }
    
    .model-fields {
      // margin-top: 12px;
      padding: 0 16px;
      flex: 1;
      overflow-y: auto;
      min-height: 0;

      .fields-title {
        font-size: 13px;
        color: #909399;
        margin-bottom: 8px;
      }

      .fields-list {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        max-height: 56px; // 限制为两行高度（24px tag + 8px gap + 24px tag）
        overflow: hidden;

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
      // margin-top: 12px;
      padding: 12px 0px;
      background-color: #f5f7fa;
      border-radius: 4px;
      text-align: center;
      flex: 1;
      min-height: 0;
    }
  }
}

// 字段池样式
.field-pool-container {
  flex: 1;
  overflow-y: auto;
  padding: 2px;

  .field-item {
    position: relative;
    background: #fff;
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    padding:14px 10px;
    margin-bottom: 8px;
    cursor: pointer;
    transition: all 0.3s;

    &:hover {
      border-color: #409eff;
      box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);
      transform: translateY(-2px);
    }

    .field-delete-btn {
      position: absolute;
      top: 0px;
      right: 2px;
      z-index: 10;
      opacity: 0;
      transition: opacity 0.2s ease;
    }

    &:hover .field-delete-btn {
      opacity: 1;
    }

    .field-info {
      .field-header {
        display: flex;
        align-items: center;
        gap: 8px;
        // margin-bottom: 8px;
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
  width: 100%;
}

.w-100 {
  width: 100%;
}
</style>