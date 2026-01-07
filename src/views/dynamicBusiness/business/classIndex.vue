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

    <!-- 实体列表（使用 ProTable 的左侧树功能） -->
    <div class="main-content">
      <div class="proTableContentHeight">
        <ProTable
          ref="proTableRef"
          :data="filteredEntities"
          :columns="entityColumns"
          :loading="entityLoading"
          :pagination="true"
          :pageNo="entityQueryParams.pageNo"
          :pageSize="entityQueryParams.pageSize"
          :total="entityTotal"
          :leftPanelWidth="showCategoryTree ? 280 : 0"
          :treeProps="{ children: 'children', hasChildren: 'hasChildren' }"
          :defaultExpandAll="true"
          rowKey="id"
          @search="handleEntitySearch"
          @reset="handleEntityReset"
          @page-change="handleEntityPageChange"
          @page-size-change="handleEntityPageSizeChange"
          @add="handleCreateEntity"
          add-button-text="添加实体"
        >
          <!-- 左侧树面板插槽 -->
          <template v-if="showCategoryTree" #left-panel>
            <div class="header-title">
              <el-button type="primary" plain @click="handleAddCategory" size="small" style="align-items: right;margin-bottom: 10px;">
                <el-icon class="mr-4px"><Plus /></el-icon>
                新增分类
              </el-button>
            </div>
            <el-tree
              v-if="categoryTree && categoryTree.length > 0"
              ref="categoryTreeRef"
              :data="categoryTree"
              :props="{ children: 'children', label: 'name' }"
              :default-expand-all="categoryTreeExpanded"
              :highlight-current="true"
              :expand-on-click-node="false"
              node-key="id"
              @node-click="handleCategoryNodeClick"
            >
              <template #default="{ node, data }">
                <div class="tree-node-content">
                  <span class="tree-node-main">
                    <span class="node-label">
                      {{ node.label }}
                    </span>
                  </span>
                  <div class="tree-node-actions" @click.stop>
                    <el-button
                      type="primary"
                      link
                      size="small"
                      @click.stop="handleAddChildCategory(data)"
                      title="新增子分类"
                    >
                      <el-icon><Plus /></el-icon>
                    </el-button>
                    <el-button
                      type="primary"
                      link
                      size="small"
                      @click.stop="handleEditCategory(data)"
                      title="编辑"
                    >
                      <el-icon><Edit /></el-icon>
                    </el-button>
                    <el-button
                      type="danger"
                      link
                      size="small"
                      @click.stop="handleDeleteCategory(data)"
                      title="删除"
                    >
                      <el-icon><Delete /></el-icon>
                    </el-button>
                  </div>
                </div>
              </template>
            </el-tree>
            <!-- 树数据为空时显示空状态 -->
            <el-empty
              v-else
              description="暂无分类数据"
              :image-size="80"
              style="padding: 20px 0;"
            >
            <span style="color: #909399; font-size: 14px;">
              点击上方按钮添加分类
            </span>
            </el-empty>
          </template>
          <template #toolbar-left>
            <!-- <el-button type="primary" @click="handleBatchImportEntity">
              批量导入实体
            </el-button>
            <el-button type="primary" @click="handleBatchExportEntity">
              导出实体数据
            </el-button> -->
            <el-button type="primary" @click="handleOpenModelManage">
              模型管理
            </el-button>
          </template>
          <template #status="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
          <template #customFields="{ row }">
            <div v-if="row.customFields" class="custom-fields-display">
              <div 
                v-for="(value, fieldId) in getParsedCustomFields(row.customFields)" 
                :key="fieldId"
                class="custom-field-row"
              >
                <el-tooltip
                  :content="getFieldDisplayValue(row, fieldId, value)"
                  placement="top"
                  effect="dark"
                >
                  <span class="field-text">
                    <span class="field-label">{{ getFieldName(row, fieldId) }}：</span>
                    <span class="field-value">{{ formatFieldValue(value) }}</span>
                    <span v-if="getFieldUnit(row, fieldId)" class="field-unit">{{ getFieldUnit(row, fieldId) }}</span>
                  </span>
                </el-tooltip>
              </div>
            </div>
            <span v-else>-</span>
          </template>
          <template #action="{ row }">
            <el-button type="primary" link size="small" @click="handleAddChildEntity(row)">
              <el-icon class="mr-4px"><Plus /></el-icon>
              添加子实体
            </el-button>
            <el-button type="primary" link size="small" @click="handleViewEntity(row)">
              <el-icon class="mr-4px"><Document /></el-icon>
              详情
            </el-button>
            <el-button type="primary" link size="small" @click="handleEditEntity(row)">
              <el-icon class="mr-4px"><Edit /></el-icon>
              编辑
            </el-button>
            <el-button type="danger" link size="small" @click="handleDeleteEntity(row)">
              <el-icon class="mr-4px"><Delete /></el-icon>
              删除
            </el-button>
          </template>
        </ProTable>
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

    <!-- 业务类型字典数据表单 -->
    <!-- <DictDataForm ref="dictDataFormRef" @success="handleBusinessTypeCreated" /> -->

    <!-- 分类新增/编辑抽屉 -->
    <CategoryDrawer
      ref="categoryDrawerRef"
      :fixed-business-type-code="currentBusinessType"
      @success="handleCategoryRefresh"
    />

    <!-- 批量导入实体弹窗 -->
    <!-- <BatchImportEntityDialog
      ref="batchImportEntityDialogRef"
      :model-list="modelList"
      @success="handleEntitySaveSuccess"
    /> -->

    <!-- 模型管理抽屉 -->
    <ModelManageDrawer
      ref="modelManageDrawerRef"
      :current-business-type="currentBusinessType"
      @close="handleModelManageDrawerClose"
    />

    <!-- 选择设备类型弹窗 -->
    <DeviceTypeSelectDialog
      ref="deviceTypeSelectDialogRef"
      :business-type-code="currentBusinessType"
      @select="handleDeviceTypeSelect"
    />

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Edit, Delete, Document, Plus } from '@element-plus/icons-vue'
import * as CategoryApi from '@/api/system/category'
import * as BusinessModelApi from '@/api/businessModels'
import * as BusinessEntityApi from '@/api/businessEntities'
import { getDictDataPage } from '@/api/system/dict/dict.data'
import { DICT_TYPE } from '@/utils/dict'
import { useDictStoreWithOut } from '@/store/modules/dict'
// import DictDataForm from '@/views/system/dict/data/DictDataForm.vue'
// import BusinessEntityDrawer from './BusinessEntityDrawer.vue'
import BusinessEntityDetailDrawer from './BusinessEntityDetailDrawer.vue'
import CategoryDrawer from '@/views/system/category/CategoryDrawer.vue'
// import BatchImportEntityDialog from '@/views/equipmentManage/regionEquipment/BatchImportEntityDialog.vue'
import ModelManageDrawer from './ModelManageDrawer.vue'
import DeviceTypeSelectDialog from './DeviceTypeSelectDialog.vue'
import BusinessEntityDrawer from './BusinessEntityDrawer.vue'
import { useMessage } from '@/hooks/web/useMessage'
import { treeToString } from '@/utils/tree'
import download from '@/utils/download'
import { TemplateModelApi } from '@/api/template'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import { useRouter } from 'vue-router'
import * as DynamicTableApi from '@/api/system/dynamicTable'

const { currentRoute } = useRouter() 
// 通过 meta.query 获取到参数
// 业务类型
const businessTypeOptions = ref<Array<{ label: string; value: any }>>([])
const currentBusinessType = ref((currentRoute.value.meta as any)?.query?.query) // 业务类型

// 是否显示分类树（从业务类型配置中获取）
const showCategoryTree = ref(true) // 默认显示

// 字典缓存
const dictStore = useDictStoreWithOut()

// 字典数据表单
const dictDataFormRef = ref<any>(null)

// 分类树（用于左侧显示）
const categoryTree = ref<any[]>([])
const categoryTreeExpanded = ref(true)
const categoryTreeRef = ref<any>(null) // 左侧树引用

// 模板模型树（保留用于新增实体时选择模型）
const templateModelTree = ref<any[]>([])

// 分类抽屉引用
const categoryDrawerRef = ref<any>(null)

// 消息提示
const message = useMessage()

// 模型列表（用于选择设备型号）
const modelList = ref<any[]>([])

// 实体列表
const entityList = ref<any[]>([])
const selectedCategoryId = ref<string | null>(null)
const selectedCategoryName = ref('')
const selectedModelId = ref<string | number | null>(null) // 当前选中的模型ID
// 实体列表加载状态
const entityLoading = ref(false)
// 实体列表总数
const entityTotal = ref(0)
// 实体查询参数
const entityQueryParams = reactive<{
  pageNo: number
  pageSize: number
  name?: string
  modelName?: string
  status?: number
}>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  modelName: undefined,
  status: undefined
})

// ProTable 引用
const proTableRef = ref<any>(null)
// 业务实体抽屉引用
const businessEntityDrawerRef = ref<any>(null)
// 业务实体详情抽屉引用
const businessEntityDetailDrawerRef = ref<any>(null)
// 批量导入实体弹窗引用
const batchImportEntityDialogRef = ref<any>(null)
// 模型管理抽屉引用
const modelManageDrawerRef = ref<any>(null)
// 选择设备类型弹窗引用
const deviceTypeSelectDialogRef = ref<any>(null)

// ProTable 列配置
const entityColumns = ref<ProColumn[]>([
  {
    prop: 'name',
    label: '实体名称',
    minWidth: 150,
    search: true,
    searchType: 'input',
    placeholder: '请输入实体名称'
  },
  // {
  //   prop: 'modelName',
  //   label: '模型',
  //   minWidth: 150,
  //   search: true,
  //   searchType: 'input',
  //   placeholder: '请输入模型'
  // },
  // {
  //   prop: 'status',
  //   label: '状态',
  //   width: 100,
  //   align: 'center',
  //   search: true,
  //   searchType: 'select',
  //   placeholder: '请选择状态',
  //   options: [
  //     { label: '启用', value: 1 },
  //     { label: '禁用', value: 0 }
  //   ]
  // },
  {
    prop: 'customFields',
    label: '自定义字段',
    minWidth: 300
  },
  {
    prop: 'action',
    label: '操作',
    width: 300,
    align: 'center',
    fixed: 'right',
    disableToggle: true
  }
])

// 递归过滤树形数据
const filterTree = (nodes: any[]): any[] => {
  const result: any[] = []
  
  for (const node of nodes) {
    // 检查当前节点是否匹配过滤条件
    let matches = true
    
    // 名称过滤
    if (entityQueryParams.name) {
      const keyword = entityQueryParams.name.toLowerCase()
      if (!node.name?.toLowerCase().includes(keyword)) {
        matches = false
      }
    }
    
    // 模型名称过滤
    if (entityQueryParams.modelName) {
      const keyword = entityQueryParams.modelName.toLowerCase()
      if (!node.modelName?.toLowerCase().includes(keyword)) {
        matches = false
      }
    }
    
    // 状态过滤
    if (entityQueryParams.status !== undefined && entityQueryParams.status !== null) {
      if (node.status !== entityQueryParams.status) {
        matches = false
      }
    }
    
    // 递归处理子节点
    let filteredChildren: any[] = []
    if (node.children && Array.isArray(node.children) && node.children.length > 0) {
      filteredChildren = filterTree(node.children)
    }
    
    // 如果当前节点匹配或有匹配的子节点，则保留该节点
    if (matches || filteredChildren.length > 0) {
      const filteredNode = { ...node }
      if (filteredChildren.length > 0) {
        filteredNode.children = filteredChildren
      } else if (!matches) {
        // 如果节点不匹配但子节点匹配，保留子节点但移除当前节点的children（如果子节点为空）
        filteredNode.children = filteredChildren
      }
      result.push(filteredNode)
    }
  }
  
  return result
}

// 计算树形数据的总数（递归计算所有节点）
const countTreeNodes = (nodes: any[]): number => {
  let count = 0
  for (const node of nodes) {
    count++
    if (node.children && Array.isArray(node.children) && node.children.length > 0) {
      count += countTreeNodes(node.children)
    }
  }
  return count
}

// 过滤后的实体列表（保持树形结构）
const filteredEntities = computed(() => {
  let entities: any[] = [...entityList.value]

  if (selectedCategoryId.value) {
    // 按当前选中的分类查看实体（如果实体有分类关联的话）
    // 注意：业务实体可能没有直接的分类关联，这里先不过滤
  }

  // 应用搜索过滤（递归过滤树形数据）
  if (entityQueryParams.name || entityQueryParams.modelName || 
      (entityQueryParams.status !== undefined && entityQueryParams.status !== null)) {
    entities = filterTree(entities)
  }

  // 更新总数（递归计算所有节点）
  entityTotal.value = countTreeNodes(entities)

  // 注意：树形数据的分页比较复杂，这里暂时返回全部过滤后的数据
  // 如果需要分页，需要实现更复杂的逻辑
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

// 加载分类树（用于左侧显示）
const loadCategoryTree = async () => {
  try {
    // 检查业务类型是否有值
    if (!currentBusinessType.value) {
      console.warn('业务类型未设置，无法加载分类树')
      categoryTree.value = []
      return
    }
    
    const params = {
      businessTypeCode: currentBusinessType.value
    }
    const res = await CategoryApi.getCategoryTree(params)
    const treeData = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    // 规范化数据，确保 children 不会是 null
    categoryTree.value = normalizeTreeData(treeData)
    
    // 如果数据为空，给出提示
    if (categoryTree.value.length === 0) {
      console.warn('分类树数据为空')
    }
  } catch (error) {
    console.error('获取分类树失败', error)
    ElMessage.error('加载分类树失败，请检查网络连接或联系管理员')
    categoryTree.value = []
  }
}

// 加载模板模型树（保留用于新增实体时选择模型）
const loadTemplateModelTree = async () => {
  try {
    // 检查业务类型是否有值
    if (!currentBusinessType.value) {
      console.warn('业务类型未设置，无法加载模板模型树')
      templateModelTree.value = []
      return
    }
    
    const businessCode = String(currentBusinessType.value)
    const res = await TemplateModelApi.getModelTree(businessCode)
    const treeData = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    // 规范化数据，确保 children 不会是 null
    templateModelTree.value = normalizeTreeData(treeData)
  } catch (error) {
    console.error('获取模板模型树失败', error)
    templateModelTree.value = []
  }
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

// 加载实体列表（不强制依赖 modelId，不传 modelId 也能加载数据）
const loadEntityList = async (modelId: string | number | null = null, categoryId: string | number | null = null) => {
  entityLoading.value = true
  try {
    const params: any = {
      // 按当前业务类型加载实体列表
      businessTypeCode: currentBusinessType.value
    }

    // 传了 modelId 就作为筛选条件；不传也可以正常加载
    if (modelId) {
      params.modelId = modelId
    }

    // 传了 categoryId 就作为筛选条件
    if (categoryId) {
      params.categoryId = categoryId
    }

    const res = await BusinessEntityApi.getBusinessEntityTree(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []

    // 为每个实体补充模型名称和字段配置（与设备管理里的实现保持一致）
    const entitiesWithModel = await Promise.all(
      list.map(async (entity) => {
        let modelName = ''
        let fieldMap = {} as Record<string, { name: string; unit: string }>

        if (entity.modelId) {
          try {
            const modelRes = await BusinessModelApi.getBusinessModel(entity.modelId)
            const model = (Array.isArray(modelRes) && modelRes) || modelRes?.data || modelRes || {}
            modelName = model.name || ''

            try {
              const fieldsRes = await BusinessModelApi.getModelFields(entity.modelId)
              const fields =
                (Array.isArray(fieldsRes) && fieldsRes) ||
                fieldsRes?.list ||
                fieldsRes?.records ||
                fieldsRes?.data ||
                []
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
  } finally {
    entityLoading.value = false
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

// 视图类型切换
const handleViewTypeChange = async (type) => {
  // 根据视图类型设置业务类型：按区域=4，按分类=3
  // 重置选中状态
  selectedCategoryId.value = null
  selectedCategoryName.value = ''
  selectedModelId.value = null
  // 重新加载数据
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
  await loadCategoryTree()
}


// 分类节点点击
const handleCategoryNodeClick = async (data: any, node?: any) => {
  // 设置选中的分类信息
  selectedCategoryId.value = data.id
  selectedCategoryName.value = data.name
  selectedModelId.value = null
  // 重置分页
  entityQueryParams.pageNo = 1
  // 根据分类ID加载实体列表
  await loadEntityList(null, data.id)
}

// 创建实体
const handleCreateEntity = () => {
  console.log('点击添加实体按钮')
  if (deviceTypeSelectDialogRef.value) {
    console.log('打开设备类型选择弹窗')
    deviceTypeSelectDialogRef.value.open()
  } else {
    console.error('deviceTypeSelectDialogRef 未找到')
  }
}

// 选择模板
const handleDeviceTypeSelect = (type: string) => {
  console.log('选择的设备类型:', type)
  // 新建模型时直接打开模型管理抽屉
  if (type === 'custom' && modelManageDrawerRef.value) {
    modelManageDrawerRef.value.open(currentBusinessType.value)
    return
  }
  // 选择已有模型时，关闭选择弹窗并打开实体抽屉加载模型字段
  if (deviceTypeSelectDialogRef.value?.close) {
    deviceTypeSelectDialogRef.value.close()
  }
  selectedModelId.value = type
  if (businessEntityDrawerRef.value) {
    businessEntityDrawerRef.value.open(currentBusinessType.value, undefined, type)
  }
}

// 处理模型管理抽屉关闭事件，刷新设备类型选择弹窗的数据
const handleModelManageDrawerClose = () => {
  // 刷新设备类型选择弹窗的数据
  if (deviceTypeSelectDialogRef.value && typeof deviceTypeSelectDialogRef.value.refresh === 'function') {
    deviceTypeSelectDialogRef.value.refresh()
  }
}

// 添加子实体
const handleAddChildEntity = (row) => {
  console.log('添加子实体，row数据:', row)
  console.log('modelId:', row.modelId)
  if (!businessEntityDrawerRef.value || !row.id) {
    return
  }
  if (!row.modelId) {
    ElMessage.warning('当前实体没有关联模型，无法添加子实体')
    return
  }
  businessEntityDrawerRef.value.open(currentBusinessType.value, row.id, row.modelId)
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
    await loadEntityList(selectedModelId.value, selectedCategoryId.value)
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除实体失败', error)
      ElMessage.error('删除失败')
    }
  }
}

// 实体保存成功回调
const handleEntitySaveSuccess = async () => {
  await loadEntityList(selectedModelId.value, selectedCategoryId.value)
}

// 实体搜索
const handleEntitySearch = (searchParams: Record<string, any>) => {
  Object.assign(entityQueryParams, searchParams)
  entityQueryParams.pageNo = 1
  // 过滤逻辑在 computed 中自动处理
}

// 实体重置
const handleEntityReset = () => {
  entityQueryParams.name = undefined
  entityQueryParams.modelName = undefined
  entityQueryParams.status = undefined
  entityQueryParams.pageNo = 1
}

// 实体分页变化
const handleEntityPageChange = (page: number) => {
  entityQueryParams.pageNo = page
}

// 实体每页数量变化
const handleEntityPageSizeChange = (size: number) => {
  entityQueryParams.pageSize = size
  entityQueryParams.pageNo = 1
}

// 切换"查看全部"
const toggleShowUnbound = () => {
  selectedCategoryId.value = null
  selectedCategoryName.value = ''
  selectedModelId.value = null
  entityQueryParams.pageNo = 1
  loadEntityList()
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
    
    // 构建导出参数（实体列表始终使用 businessTypeCode 为 6）
    const params: any = {
      businessTypeCode: 6
    }
    
    // 如果选中了模型，添加模型ID参数
    if (selectedModelId.value) {
      params.modelId = selectedModelId.value
    }
    
    // 如果有搜索关键词，添加关键词参数
    if (entityQueryParams.name) {
      params.keyword = entityQueryParams.name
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

// 打开模型管理抽屉
const handleOpenModelManage = () => {
  if (modelManageDrawerRef.value) {
    modelManageDrawerRef.value.open(currentBusinessType.value)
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



// 加载业务类型配置
const loadBusinessTypeConfig = async () => {
  try {
    if (!currentBusinessType.value) {
      return
    }
    const config = await DynamicTableApi.getBusinessTypeConfigByCode(String(currentBusinessType.value))
    // 根据配置决定是否显示分类树，默认显示（兼容旧数据）
    showCategoryTree.value = config?.showCategoryTree !== undefined ? config.showCategoryTree === 1 : true
  } catch (error) {
    console.error('获取业务类型配置失败:', error)
    // 如果获取失败，默认显示分类树（兼容旧数据）
    showCategoryTree.value = true
  }
}

// 初始化
onMounted(async () => {
  // 检查业务类型是否有值
  if (!currentBusinessType.value) {
    console.warn('业务类型未设置，无法加载数据。当前路由信息:', currentRoute.value.meta)
    ElMessage.warning('业务类型未设置，请检查路由参数')
    return
  }
  
  console.log('初始化，业务类型:', currentBusinessType.value)
  
  // 先加载业务类型配置，确定是否显示分类树
  await loadBusinessTypeConfig()
  
  // 根据配置决定是否加载分类树
  const loadPromises = [
    loadModelList(),
    loadTemplateModelTree()
  ]
  
  // 如果需要显示分类树，才加载分类树数据
  if (showCategoryTree.value) {
    loadPromises.push(loadCategoryTree())
  }
  
  await Promise.all(loadPromises)

  // 首次进入页面默认拉取实体列表（不传 modelId 也能加载）
  await loadEntityList()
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
  // 根据当前选中的业务类型刷新分类树、模板模型树、模型列表和实体列表
  if (currentBusinessType.value) {
    await Promise.all([loadCategoryTree(), loadTemplateModelTree(), loadModelList(), loadEntityList()])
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
    overflow: hidden;
    min-height: 0;
  }
}

// 树节点样式
:deep(.el-tree-node__content) {
  .tree-node-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding-right: 8px;
    
    .tree-node-main {
      display: flex;
      align-items: center;
      flex: 1;
      min-width: 0;
      overflow: hidden;
    }
    
    .tree-node-actions {
      display: flex;
      align-items: center;
      gap: 4px;
      opacity: 0;
      transition: opacity 0.2s ease;
      flex-shrink: 0;
      margin-left: 8px;
      
      .el-button {
        padding: 4px;
      }
    }
  }
  
  &:hover .tree-node-content .tree-node-actions {
    opacity: 1;
  }
}

.node-label {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

// ProTable 内容区域样式
.proTableContentHeight {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

// 自定义字段显示样式
.custom-fields-display {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 100px;
  overflow-y: auto;

  .custom-field-row {
    font-size: 12px;
    line-height: 1.5;

    .field-text {
      display: inline-block;
      cursor: pointer;

      .field-label {
        color: #909399;
        margin-right: 4px;
      }

      .field-value {
        color: #606266;
      }

      .field-unit {
        color: #909399;
        margin-left: 2px;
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