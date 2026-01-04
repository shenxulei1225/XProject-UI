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

    <!-- 两栏布局：分类树 | 实体列表 -->
    <div class="main-content">
      <!-- 左侧：分类树 -->
      <div class="left-panel">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">
              <div class="card-title">
                <div>{{ viewType === 'region' ? '区域树' : '分类树' }}</div>
                <el-radio-group 
                  v-model="viewType" 
                  size="small" 
                  style="margin-left: 12px"
                  @change="handleViewTypeChange"
                >
                  <el-radio-button label="region">按区域</el-radio-button>
                  <el-radio-button label="category">按分类</el-radio-button>
                </el-radio-group>
              </div>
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
                :class="{ 
                  'is-leaf': isLeafNode(data),
                  'is-model': data.isModel
                }"
                :data-node-id="data.id"
              >
                <span class="node-label">
                  <!--  -->

                  <i class="iconfont" v-if="data.isModel" style="color: var(--el-color-primary);font-size: 14px;margin-right: 4px;">&#xe615;</i>
                  {{ node.label }}</span>
                <div class="tree-node-actions" @click.stop v-if="!data.isModel">
                  <el-button
                    type="primary"
                    link
                    size="small"
                    :icon="Plus"
                    class="tree-action-btn"
                    title="新增子节点"
                    @click="handleAddChildCategory(data)"
                  />
                  <el-button
                    type="primary"
                    link
                    size="small"
                    :icon="Edit"
                    class="tree-action-btn"
                    title="编辑"
                    @click="handleEditCategory(data)"
                  />
                  <el-button
                    type="danger"
                    link
                    size="small"
                    :icon="Delete"
                    class="tree-action-btn"
                    title="删除"
                    @click="handleDeleteCategory(data)"
                  />
                  <!-- <el-button
                    v-if="isLeafNode(data)"
                    type="primary"
                    link
                    size="small"
                    class="add-model-btn"
                    @click="handleAddModelToCategory(data)"
                  >
                    新增模型
                  </el-button> -->
                </div>
              </div>
            </template>
          </el-tree>
          <el-empty v-else description="暂无分类数据" />
        </el-card>
      </div>

      <!-- 中间：实体列表 -->
      <div class="center-panel">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">
              <div class="card-title">
                <span>
                  实体列表
                </span>
                <el-button type="primary" size="small" @click="handleCreateEntity" style="margin-left: 12px">
                  <el-icon class="mr-4px"><Plus /></el-icon>
                  新增实体
                </el-button>
                <el-button type="primary" size="small" @click="handleBatchImportEntity" style="margin-left: 12px">
                  批量导入实体
                </el-button>
                <el-button type="primary" size="small" @click="handleBatchExportEntity" style="margin-left: 12px">
                  导出实体数据
                </el-button>
                <el-button
                  type="primary"
                  size="small"
                  v-if="selectedCategoryId || selectedModelId"
                  @click="toggleShowUnbound"
                >
                  查看全部
                </el-button>
              </div>
              <div class="card-actions">
                <!-- <el-button
                  type="primary"
                  size="small"
                  v-if="selectedCategoryId || selectedModelId"
                  @click="toggleShowUnbound"
                >
                  查看全部
                </el-button> -->
                <div
                  class="model-search-wrapper"
                  :class="{ 'is-expanded': entitySearchExpanded }"
                >
                  <el-input
                    v-model="entitySearchKeyword"
                    placeholder="搜索实体"
                    clearable
                    size="small"
                    class="model-search-input"
                    @input="handleEntitySearch"
                    @keyup.enter="handleEntitySearch"
                    @blur="handleEntitySearchBlur"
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
                    @click="toggleEntitySearch"
                  >
                    <el-icon><Search /></el-icon>
                  </el-button>
                </div>
              </div>
            </div>
          </template>
          
          <div class="model-list-container">
            <div
              v-for="entity in filteredEntities"
              :key="entity.id"
              class="model-card"
            >
              <div class="model-header">
                <div class="model-title">
                  <img :src="fireImg" class="model-image" />
                  <div class="model-info">
                    <div class="model-name">{{ entity.name }}</div>
                    <div class="model-description" v-if="entity.modelName">设备型号：{{ entity.modelName }}</div>
                  </div>
                </div>
                <el-tag 
                  :type="entity.status === 1 ? 'success' : 'info'" 
                  size="small"
                  class="model-status-tag"
                >
                  {{ entity.status === 1 ? '启用' : '禁用' }}
                </el-tag>
              </div>
              <div v-if="entity.customFields" class="custom-fields-container">
                <div 
                  v-for="(value, fieldId) in getParsedCustomFields(entity.customFields)" 
                  :key="fieldId"
                  class="custom-field-item"
                >
                  <span class="field-label">{{ getFieldName(entity, fieldId) }}：</span>
                  <el-tooltip
                    :content="getFieldDisplayValue(entity, fieldId, value)"
                    placement="top"
                    effect="dark"
                  >
                    <span class="field-value">
                      {{ formatFieldValue(value) }}<span v-if="getFieldUnit(entity, fieldId)" class="field-unit">{{ getFieldUnit(entity, fieldId) }}</span>
                    </span>
                  </el-tooltip>
                </div>
              </div>
              <div class="model-actions">
                <div class="action-group">
                  <el-button type="primary" link size="small" @click="handleViewEntity(entity)">
                    <el-icon class="mr-4px"><Document /></el-icon>
                    详情
                  </el-button>
                </div>
                <div class="action-divider"></div>
                <div class="action-group">
                  <el-button type="primary" link size="small" @click="handleEditEntity(entity)">
                    <el-icon class="mr-4px"><Edit /></el-icon>
                    编辑
                  </el-button>
                </div>
                <div class="action-divider"></div>
                <div class="action-group">
                  <el-button type="danger" link size="small" @click="handleDeleteEntity(entity)">
                    <el-icon class="mr-4px"><Delete /></el-icon>
                    删除
                  </el-button>
                </div>
              </div>
            </div>
            <div v-if="filteredEntities.length === 0" class="empty-container">
              <el-empty description="暂无实体数据" />
            </div>
          </div>
        </el-card>
      </div>

    </div>

    <!-- 业务实体创建/编辑抽屉 -->
    <BusinessEntityDrawer
      ref="businessEntityDrawerRef"
      :default-business-type-code="currentBusinessType"
      :model-list="modelList"
      @success="handleEntitySaveSuccess"
    />

    <!-- 业务实体详情抽屉 -->
    <BusinessEntityDetailDrawer ref="businessEntityDetailDrawerRef" />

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

    <!-- 批量导入实体弹窗 -->
    <BatchImportEntityDialog
      ref="batchImportEntityDialogRef"
      :model-list="modelList"
      @success="handleEntitySaveSuccess"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, Rank, Edit, Delete, Document } from '@element-plus/icons-vue'
import * as CategoryApi from '@/api/system/category'
import * as BusinessModelApi from '@/api/businessModels'
import * as BusinessEntityApi from '@/api/businessEntities'
import { getDictDataPage } from '@/api/system/dict/dict.data'
import { DICT_TYPE } from '@/utils/dict'
import { useDictStoreWithOut } from '@/store/modules/dict'
import DictDataForm from '@/views/system/dict/data/DictDataForm.vue'
import BusinessEntityDrawer from './BusinessEntityDrawer.vue'
import BusinessEntityDetailDrawer from './BusinessEntityDetailDrawer.vue'
import GuideButton from '@/views/emergencyManage/components/GuideButton.vue'
import CategoryDrawer from '@/views/system/category/CategoryDrawer.vue'
import BatchImportEntityDialog from './BatchImportEntityDialog.vue'
import { useMessage } from '@/hooks/web/useMessage'
import fireImg from '@/assets/imgs/fire.png'
import { treeToString } from '@/utils/tree'
import download from '@/utils/download'

// 业务类型
const businessTypeOptions = ref([])
const currentBusinessType = ref(4) // 业务类型

// 视图类型：region(按区域) 或 category(按分类)
const viewType = ref('region') // 默认按区域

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

// 消息提示
const message = useMessage()

// 模型列表（用于选择设备型号）
const modelList = ref([])

// 实体列表
const entityList = ref([])
const selectedCategoryId = ref(null)
const selectedCategoryName = ref('')
const selectedModelId = ref(null) // 当前选中的模型ID
const entitySearchKeyword = ref('')
// 实体搜索框展开状态
const entitySearchExpanded = ref(false)

// 业务实体抽屉引用
const businessEntityDrawerRef = ref(null)
// 业务实体详情抽屉引用
const businessEntityDetailDrawerRef = ref(null)
// 批量导入实体弹窗引用
const batchImportEntityDialogRef = ref(null)

// 过滤后的实体列表
const filteredEntities = computed(() => {
  let entities = [...entityList.value]

  if (selectedCategoryId.value) {
    // 按当前选中的分类查看实体（如果实体有分类关联的话）
    // 注意：业务实体可能没有直接的分类关联，这里先不过滤
  }

  if (entitySearchKeyword.value) {
    const keyword = entitySearchKeyword.value.toLowerCase()
    entities = entities.filter(entity =>
      entity.name?.toLowerCase().includes(keyword) ||
      entity.modelName?.toLowerCase().includes(keyword)
    )
  }

  return entities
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

// 解析 customFields JSON 字符串
const getParsedCustomFields = (customFieldsStr) => {
  if (!customFieldsStr) return {}
  try {
    return typeof customFieldsStr === 'string' ? JSON.parse(customFieldsStr) : customFieldsStr
  } catch (error) {
    console.error('解析 customFields 失败', error)
    return {}
  }
}

// 获取字段名称
const getFieldName = (entity, fieldId) => {
  if (entity.fieldMap && entity.fieldMap[fieldId]) {
    const fieldInfo = entity.fieldMap[fieldId]
    return typeof fieldInfo === 'string' ? fieldInfo : fieldInfo.name
  }
  // 如果没有找到字段名称，返回字段ID
  return `字段${fieldId}`
}

// 获取字段单位
const getFieldUnit = (entity, fieldId) => {
  if (entity.fieldMap && entity.fieldMap[fieldId]) {
    const fieldInfo = entity.fieldMap[fieldId]
    if (typeof fieldInfo === 'object' && fieldInfo.unit) {
      const unit = fieldInfo.unit
      // 如果是对象，优先使用 label，否则使用 value
      if (typeof unit === 'object') {
        return unit.label || unit.value || unit.name || ''
      }
      // 如果是字符串，直接返回
      return unit
    }
  }
  return ''
}

// 获取字段显示值（用于 tooltip）
const getFieldDisplayValue = (entity, fieldId, value) => {
  const formattedValue = formatFieldValue(value)
  const unit = getFieldUnit(entity, fieldId)
  return unit ? `${formattedValue}${unit}` : formattedValue
}

// 格式化字段值
const formatFieldValue = (value) => {
  if (value === null || value === undefined) return '-'
  
  // 如果是日期时间字符串（ISO 格式）
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
    try {
      const date = new Date(value)
      // 格式化为 YYYY-MM-DD HH:mm:ss
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      const seconds = String(date.getSeconds()).padStart(2, '0')
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
    } catch (error) {
      return value
    }
  }
  
  // 如果是日期字符串（YYYY-MM-DD 格式）
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value
  }
  
  return String(value)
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

// 加载分类树
const loadCategoryTree = async () => {
  try {
    const params = {
      businessTypeCode: currentBusinessType.value
    }
    const res = await CategoryApi.getCategoryTree(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    // 规范化数据，确保 children 不会是 null
    let treeData = normalizeTreeData(list)
    
    // 如果是按分类视图，需要将模型数据添加到对应分类下
    if (viewType.value === 'category' && modelList.value.length > 0) {
      treeData = addModelsToCategoryTree(treeData, modelList.value)
    }
    
    categoryTree.value = treeData
  } catch (error) {
    console.error('获取分类树失败', error)
    categoryTree.value = []
  }
}

// 将模型数据添加到分类树中
const addModelsToCategoryTree = (treeData, models) => {
  // 创建一个映射，key 是 categoryId，value 是该分类下的模型列表
  const categoryModelMap = new Map()
  
  models.forEach(model => {
    if (model.categoryId) {
      if (!categoryModelMap.has(model.categoryId)) {
        categoryModelMap.set(model.categoryId, [])
      }
      categoryModelMap.get(model.categoryId).push({
        ...model,
        id: `model_${model.id}`, // 使用特殊前缀避免与分类ID冲突
        originalModelId: model.id, // 保存原始模型ID，方便后续使用
        name: model.name,
        isModel: true, // 标记为模型节点
        children: undefined // 模型节点没有子节点
      })
    }
  })
  
  // 递归处理树节点，将模型添加到对应分类的 children 中
  const processNode = (node) => {
    const processedNode = { ...node }
    
    // 如果该分类有模型，添加到 children 中
    if (categoryModelMap.has(node.id)) {
      const models = categoryModelMap.get(node.id)
      if (!processedNode.children) {
        processedNode.children = []
      }
      // 将模型添加到 children 的开头或末尾
      processedNode.children = [...models, ...processedNode.children]
    }
    
    // 递归处理子节点
    if (processedNode.children && processedNode.children.length > 0) {
      processedNode.children = processedNode.children.map(child => {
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

// 加载模型列表（用于选择设备型号）
const loadModelList = async () => {
  try {
    const params = {
      businessTypeCode: currentBusinessType.value
    }
    const res = await BusinessModelApi.getBusinessModelList(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    modelList.value = list
  } catch (error) {
    console.error('获取模型列表失败', error)
    modelList.value = []
  }
}

// 加载实体列表
const loadEntityList = async (modelId = null) => {
  try {
    const params = {
      businessTypeCode: 3 // 始终使用 businessTypeCode 为 3 加载实体列表
    }
    // 如果传入了modelId，则添加到参数中
    if (modelId) {
      params.modelId = modelId
    }
    const res = await BusinessEntityApi.getBusinessEntityList(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    
    // 为每个实体加载模型信息和字段配置
    const entitiesWithModel = await Promise.all(
      list.map(async (entity) => {
        let modelName = ''
        let fieldMap = {} // 字段ID到字段名称的映射
        
        if (entity.modelId) {
          try {
            const modelRes = await BusinessModelApi.getBusinessModel(entity.modelId)
            const model = (Array.isArray(modelRes) && modelRes) || modelRes?.data || modelRes || {}
            modelName = model.name || ''
            
            // 加载字段配置
            try {
              const fieldsRes = await BusinessModelApi.getModelFields(entity.modelId)
              const fields = (Array.isArray(fieldsRes) && fieldsRes) || fieldsRes?.list || fieldsRes?.records || fieldsRes?.data || []
              // 创建字段ID到字段信息的映射（包含名称和单位）
              fields.forEach((fieldConfig) => {
                if (fieldConfig.field && fieldConfig.field.id) {
                  fieldMap[fieldConfig.field.id] = {
                    name: fieldConfig.field.name || '',
                    unit: fieldConfig.field.unit || ''
                  }
                }
              })
            } catch (error) {
              console.error(`加载实体 ${entity.id} 的字段配置失败`, error)
            }
          } catch (error) {
            console.error(`加载实体 ${entity.id} 的模型信息失败`, error)
          }
        }
        
        return { ...entity, modelName, fieldMap }
      })
    )
    
    entityList.value = entitiesWithModel
  } catch (error) {
    console.error('获取实体列表失败', error)
    entityList.value = []
  }
}


// 判断是否为叶子节点
const isLeafNode = (data) => {
  // 模型节点始终是叶子节点
  if (data.isModel) {
    return true
  }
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

// 视图类型切换
const handleViewTypeChange = async (type) => {
  // 根据视图类型设置业务类型：按区域=4，按分类=3
  currentBusinessType.value = type === 'region' ? 4 : 3
  // 重置选中状态
  selectedCategoryId.value = null
  selectedCategoryName.value = ''
  selectedModelId.value = null
  // 重新加载数据
  // 先加载模型列表（如果是按分类视图需要用到），再加载分类树
  await loadModelList()
  await loadCategoryTree()
  await loadEntityList()
}

// 业务类型切换（已固定为3，此方法保留但不再使用）
const handleBusinessTypeChange = async (value) => {
  await loadCategoryTree()
  await loadModelList()
  await loadEntityList()
  selectedCategoryId.value = null
  selectedCategoryName.value = ''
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
  // 如果是按分类视图，需要先加载模型列表
  if (viewType.value === 'category') {
    await loadModelList()
  }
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
  // 如果是模型节点，按分类视图时查询该模型下的实体
  if (data.isModel) {
    // 只在按分类视图时处理模型节点点击
    if (viewType.value === 'category') {
      // 使用保存的原始模型ID，如果没有则从节点id中提取
      const modelId = data.originalModelId || (data.id.toString().startsWith('model_') 
        ? parseInt(data.id.toString().replace('model_', '')) 
        : data.id)
      selectedModelId.value = modelId
      selectedCategoryId.value = null
      selectedCategoryName.value = ''
      // 调用接口查询该模型下的实体
      loadEntityList(modelId)
    }
    return
  }
  // 非模型节点的处理
  if (isLeafNode(data)) {
    selectedCategoryId.value = data.id
    selectedCategoryName.value = data.name
    selectedModelId.value = null
    // 重置实体列表，显示全部实体
    loadEntityList()
  }
}

// 创建实体
const handleCreateEntity = () => {
  if (businessEntityDrawerRef.value) {
    businessEntityDrawerRef.value.open(currentBusinessType.value)
  }
}

// 查看实体详情
const handleViewEntity = (entity) => {
  if (businessEntityDetailDrawerRef.value) {
    businessEntityDetailDrawerRef.value.open(entity)
  }
}

// 编辑实体
const handleEditEntity = (entity) => {
  if (businessEntityDrawerRef.value) {
    businessEntityDrawerRef.value.openForEdit(entity)
  }
}

// 删除实体
const handleDeleteEntity = async (entity) => {
  try {
    await ElMessageBox.confirm(`确定要删除实体"${entity.name}"吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await BusinessEntityApi.deleteBusinessEntity(entity.id)
    ElMessage.success('删除成功')
    await loadEntityList()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除实体失败', error)
      ElMessage.error('删除失败')
    }
  }
}

// 实体保存成功回调
const handleEntitySaveSuccess = async () => {
  await loadEntityList()
}

// 实体搜索
const handleEntitySearch = () => {
  // 已通过 computed 自动过滤
}

// 切换"查看全部"
const toggleShowUnbound = () => {
  selectedCategoryId.value = null
  selectedCategoryName.value = ''
  selectedModelId.value = null
  loadEntityList()
}

// 实体搜索框展开 / 收起
const toggleEntitySearch = () => {
  entitySearchExpanded.value = !entitySearchExpanded.value
}

// 搜索框失焦时，如果没有关键字则自动收起
const handleEntitySearchBlur = () => {
  if (!entitySearchKeyword.value) {
    entitySearchExpanded.value = false
  }
}

// 批量导入实体
const handleBatchImportEntity = () => {
  if (batchImportEntityDialogRef.value) {
    batchImportEntityDialogRef.value.open()
  }
}

// 批量导出实体
const handleBatchExportEntity = async () => {
  try {
    // 导出的二次确认
    await message.exportConfirm()
    
    // 构建导出参数（实体列表始终使用 businessTypeCode 为 3）
    const params = {
      businessTypeCode: 3
    }
    
    // 如果选中了模型，添加模型ID参数
    if (selectedModelId.value) {
      params.modelId = selectedModelId.value
    }
    
    // 如果有搜索关键词，添加关键词参数
    if (entitySearchKeyword.value) {
      params.keyword = entitySearchKeyword.value
    }
    
    // 发起导出
    const data = await BusinessEntityApi.exportBusinessEntity(params)
    download.excel(data, '业务实体.xls')
    message.success('导出成功')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('导出失败', error)
      message.error('导出失败')
    }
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


// 初始化
onMounted(async () => {
  // 先加载模型列表（如果是按分类视图需要用到），再加载分类树
  await loadModelList()
  await loadCategoryTree()
  await loadEntityList()
  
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
  // 根据当前选中的业务类型刷新分类树、模型列表和实体列表
  if (currentBusinessType.value) {
    await Promise.all([loadCategoryTree(), loadModelList(), loadEntityList()])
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
    .center-panel {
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
        display: flex;
        align-items: center;
        gap: 12px;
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
      transition: opacity 0.2s ease;
    }

    .tree-action-btn {
      padding: 4px;
      font-size: 14px;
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

    // 模型节点样式
    &.is-model {
      // 不设置整行背景色
      .node-label {
        color: var(--el-color-primary);
        // font-weight: 500;
        // background-color: #f0f9ff;
        border-radius: 4px;
        padding: 4px 8px;
        display: inline-block;
        transition: background-color 0.2s ease;
        
        // &:hover {
        //   background-color: #e0f2fe;
        // }
      }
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
    height: 220px;
    background: #fff;
    border: 1px solid #e4e7ed;
    border-radius: 8px;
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

    .custom-fields-container {
      padding: 0px 16px;
      max-height: 80px;
      overflow-y: auto;
      // border-top: 1px solid #f0f0f0;
      // border-bottom: 1px solid #f0f0f0;
      flex-shrink: 0;
      display: flex;
      flex-wrap: wrap;
      gap: 8px 12px;

      .custom-field-item {
        display: flex;
        align-items: flex-start;
        flex: 0 0 calc(50% - 6px);
        font-size: 12px;
        line-height: 1.5;
        min-width: 0;

        .field-label {
          color: #909399;
          flex-shrink: 0;
          margin-right: 4px;
          white-space: nowrap;
        }

        .field-value {
          color: #606266;
          flex: 1;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          display: inline-block;
          cursor: pointer;

          .field-unit {
            color: #909399;
            margin-left: 2px;
          }
        }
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
  }

  .empty-container {
    width: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 300px;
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