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
            <!-- 当存在关联业务时，在左侧树上方展示业务类型切换 Tab -->
            <!-- <el-tabs
              v-if="hasRelatedBusiness"
              v-model="activeBusinessTypeCode"
              type="card"
              size="small"
              class="business-type-tabs"
            >
              <el-tab-pane
                :label="'当前业务'"
                :name="String(currentBusinessType || '')"
              />
              <el-tab-pane
                v-for="rel in relatedBusinessRelations"
                :key="rel.id"
                :label="rel.targetBusinessTypeName || rel.targetBusinessTypeCode"
                :name="rel.targetBusinessTypeCode"
              />
            </el-tabs> -->

            <div class="header-title">
              <div class="header-title-left" :class="{ 'search-expanded': categorySearchExpanded }">
                <el-button type="primary" plain @click="handleAddCategory" size="small" class="add-category-btn">
                  <el-icon class="mr-4px"><Plus /></el-icon>
                  <span class="btn-text">新增分类</span>
                </el-button>
                <div
                  class="category-search-wrapper"
                  :class="{ 'is-expanded': categorySearchExpanded }"
                >
                  <el-input
                    v-model="categorySearchKeyword"
                    placeholder="搜索分类"
                    clearable
                    size="small"
                    class="category-search-input"
                    @input="handleCategorySearch"
                    @keyup.enter="handleCategorySearch"
                    @blur="handleCategorySearchBlur"
                    style="max-width: 150px"
                  >
                    <template #prefix>
                      <el-icon><Search /></el-icon>
                    </template>
                  </el-input>
                  <el-button
                    class="category-search-toggle"
                    circle
                    size="small"
                    @click="toggleCategorySearch"
                  >
                    <el-icon><Search /></el-icon>
                  </el-button>
                </div>
              </div>
              <el-button
                v-if="hasSelection"
                type="primary"
                plain
                @click="handleViewAll"
                size="small"
              >
                查看全部
              </el-button>
            </div>
            <el-tree
              v-if="filteredCategoryTree && filteredCategoryTree.length > 0"
              ref="categoryTreeRef"
              :data="filteredCategoryTree"
              :props="{ children: 'children', label: 'name' }"
              :default-expand-all="categoryTreeExpanded"
              :highlight-current="true"
              :expand-on-click-node="false"
              node-key="id"
              @node-click="handleCategoryNodeClick"
              class="category-tree-with-divider"
            >
              <template #default="{ node, data }">
                <!-- 分割线节点 -->
                <div v-if="data.isDivider" class="tree-divider">
                  <!-- <div class="divider-line"></div> -->
                   <el-divider >未分类模型</el-divider>
                </div>
                <!-- 普通节点 -->
                <div 
                  v-else
                  class="tree-node-content"
                  :class="{ 
                    'is-leaf': isLeafNode(data), 
                    'drag-over-category': dragOverCategoryId === data.id,
                    'is-model-node': data.isModel,
                    'is-entity-node': !data.isModel && data.modelId && !data.id?.toString().startsWith('model_') && activeBusinessTypeCode !== String(currentBusinessType || '')
                  }"
                  :draggable="data.isModel"
                  @dragstart="handleTreeNodeDragStart($event, data)"
                  @dragend="handleTreeNodeDragEnd($event, data)"
                  @dragover.prevent="handleCategoryTreeDragOver($event, data)"
                  @dragleave="handleCategoryTreeDragLeave($event, data)"
                  @drop.prevent="handleCategoryTreeDrop($event, data)"
                >
                  <span class="tree-node-main">
                    <!-- 模型节点显示图标 -->
                    <!-- <el-icon v-if="data.isModel" class="model-icon" style="margin-right: 4px; color: #409eff;">
                      <Document />
                    </el-icon> -->


                    <!-- 分类节点显示图标 -->
                    <!-- <el-icon v-else class="category-icon" style="margin-right: 4px; color: #67c23a;">
                      <Folder />
                    </el-icon> -->
                    <span class="node-label" :class="{ 'model-label': data.isModel, 'entity-label': !data.isModel && data.modelId && !data.id?.toString().startsWith('model_') && activeBusinessTypeCode !== String(currentBusinessType || '') }">
                      <el-tag v-if="data.isModel" type="primary" size="small" style="margin: 0;">
                        <i class="iconfont" style="font-size: 12px;margin-right: 4px;">&#xe615;</i>
                        {{ node.label }}
                      </el-tag>
                      <template v-else-if="!data.isModel && data.modelId && !data.id?.toString().startsWith('model_') && activeBusinessTypeCode !== String(currentBusinessType || '')">
                        <!-- 实体节点显示 -->
                        <el-icon style="margin-right: 4px; color: #909399;"><Document /></el-icon>
                        {{ node.label }}
                      </template>
                      <template v-else>
                        {{ node.label }}
                      </template>
                    </span>
                  </span>
                  <!-- 模型节点的解除绑定操作（仅当前业务显示） -->
                  <div class="tree-node-actions model-unbind-action" @click.stop v-if="data.isModel && activeBusinessTypeCode === String(currentBusinessType || '')">
                    <span 
                      class="unbind-text" 
                      @click.stop="handleUnbindModel(data)"
                      title="解除绑定"
                    >
                      解除绑定
                    </span>
                  </div>
                  <!-- 分类节点的操作按钮（仅当前业务显示） -->
                  <div class="tree-node-actions" @click.stop v-if="!data.isModel && !data.modelId && activeBusinessTypeCode === String(currentBusinessType || '')">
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
              :description="categorySearchKeyword ? '未找到匹配的分类' : '暂无分类数据'"
              :image-size="80"
              style="padding: 20px 0;"
            >
            <span style="color: #909399; font-size: 14px;">
              {{ categorySearchKeyword ? '请尝试其他关键词' : '点击上方按钮添加分类' }}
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
          <template #categoryToModelPath="{ row }">
            <div v-if="row.categoryToModelPaths && row.categoryToModelPaths.length > 0" style="color: #606266;">
              <div 
                v-for="(path, index) in row.categoryToModelPaths" 
                :key="index"
                style="margin-bottom: 4px;"
              >
                <template v-if="path.includes(' > ')">
                  <span>{{ path.split(' > ')[0] }}</span>
                  <span style="margin: 0 4px;">></span>
                  <el-tag type="primary" size="small" style="margin-left: 0;">
                    <i class="iconfont" style="color: var(--el-color-primary);font-size: 12px;margin-right: 4px;">&#xe615;</i>
                    {{ path.split(' > ')[1] }}
                  </el-tag>
                </template>
                <template v-else>
                  <el-tag type="primary" size="small">
                    <i class="iconfont" style="color: var(--el-color-primary);font-size: 12px;margin-right: 4px;">&#xe615;</i>
                    {{ path }}
                  </el-tag>
                </template>
              </div>
            </div>
            <span v-else-if="row.categoryToModelPath" style="color: #606266;">
              <template v-if="row.categoryToModelPath.includes(' > ')">
                <span>{{ row.categoryToModelPath.split(' > ')[0] }}</span>
                <span style="margin: 0 4px;">></span>
                <el-tag type="primary" size="small" style="margin-left: 0;">
                  <i class="iconfont" style="color: var(--el-color-primary);font-size: 12px;margin-right: 4px;">&#xe615;</i>
                  {{ row.categoryToModelPath.split(' > ')[1] }}
                </el-tag>
              </template>
              <template v-else>
                <el-tag type="primary" size="small">
                  <i class="iconfont" style="color: var(--el-color-primary);font-size: 12px;margin-right: 4px;">&#xe615;</i>
                  {{ row.categoryToModelPath }}
                </el-tag>
              </template>
            </span>
            <span v-else style="color: #909399;">-</span>
          </template>
          <template #customFields="{ row }">
            <el-tooltip
              v-if="row.customFields"
              placement="top"
              effect="dark"
            >
              <template #content>
                <div class="tooltip-content">
                  <div 
                    v-for="(value, fieldId) in getParsedCustomFields(row.customFields)" 
                    :key="fieldId"
                    class="tooltip-field-item"
                  >
                    <span class="tooltip-field-label">{{ getFieldName(row, fieldId) }}：</span>
                    <span class="tooltip-field-value">{{ formatFieldValue(value, getFieldInfo(row, fieldId)) }}</span>
                    <span v-if="getFieldUnit(row, fieldId)" class="tooltip-field-unit">{{ getFieldUnit(row, fieldId) }}</span>
                  </div>
                </div>
              </template>
              <div class="custom-fields-display">

                <span style="color: #2f365b; cursor: pointer;text-decoration: underline;" @click="handleViewEntity(row)">查看</span>
                <!-- <div 
                  v-for="(value, fieldId) in getParsedCustomFields(row.customFields)" 
                  :key="fieldId"
                  class="custom-field-row"
                >
                  <span class="field-text">
                    <span class="field-label">{{ getFieldName(row, fieldId) }}：</span>
                    <span class="field-value">{{ formatFieldValue(value, getFieldInfo(row, fieldId)) }}</span>
                    <span v-if="getFieldUnit(row, fieldId)" class="field-unit">{{ getFieldUnit(row, fieldId) }}</span>
                  </span>
                </div> -->
              </div>
            </el-tooltip>
            <span v-else>-</span>
          </template>
          <template #action="{ row }">
            <el-button type="primary" link size="small" @click="handleAddChildEntity(row)" v-if="showCategoryTree">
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
      :showCategoryTree="showCategoryTree"
      @success="handleEntitySaveSuccess"
    />

    <!-- 业务实体详情抽屉 -->
    <BusinessEntityDetailDrawer ref="businessEntityDetailDrawerRef" :showCategoryTree="showCategoryTree" />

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
import { ref, computed, onMounted, onUnmounted, nextTick, reactive, watch, triggerRef } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Edit, Delete, Document, Plus, Folder, Search } from '@element-plus/icons-vue'
import * as CategoryApi from '@/api/system/category'
import * as BusinessModelApi from '@/api/businessModels'
import * as BusinessEntityApi from '@/api/businessEntities'
// import DictDataForm from '@/views/system/dict/data/DictDataForm.vue'
// import BusinessEntityDrawer from './BusinessEntityDrawer.vue'
import BusinessEntityDetailDrawer from './BusinessEntityDetailDrawer.vue'
import CategoryDrawer from '@/views/system/category/CategoryDrawer.vue'
// import BatchImportEntityDialog from './BatchImportEntityDialog.vue'
import ModelManageDrawer from './ModelManageDrawer.vue'
import DeviceTypeSelectDialog from './DeviceTypeSelectDialog.vue'
import BusinessEntityDrawer from './BusinessEntityDrawer.vue'
import { useMessage } from '@/hooks/web/useMessage'
import { treeToString } from '@/utils/tree'
import download from '@/utils/download'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import { useRoute } from 'vue-router'
import { BusinessTypeRelationApi, type BusinessTypeRelationRespVO } from '@/api/system/businessType'
import { DICT_TYPE, getDictOptions } from '@/utils/dict'
import { TemplateModelApi } from '@/api/template'

const route = useRoute() 
// 通过 meta.query 获取到参数
// 业务类型（从路由参数获取，不再使用字典）
const currentBusinessType = computed(() => (route.meta as any)?.query?.query)

// 当前激活的业务类型编码（用于支持“关联业务” Tab 切换）
const activeBusinessTypeCode = ref<string>(currentBusinessType.value ? String(currentBusinessType.value) : '')

// 业务类型关联关系（以当前业务类型为源）
const relatedBusinessRelations = ref<BusinessTypeRelationRespVO[]>([])
const hasRelatedBusiness = computed(() => relatedBusinessRelations.value.length > 0)

// 是否显示业务类型提示框（只在切换到非当前业务时显示）
const showBusinessTypeTip = computed(() => {
  return activeBusinessTypeCode.value !== String(currentBusinessType.value || '')
})

// 获取当前激活业务类型的名称
const activeBusinessTypeName = computed(() => {
  if (!activeBusinessTypeCode.value) return ''
  
  // 先从关联关系中查找（如果是关联业务）
  const relation = relatedBusinessRelations.value.find(
    rel => rel.targetBusinessTypeCode === activeBusinessTypeCode.value
  )
  if (relation?.targetBusinessTypeName) {
    return relation.targetBusinessTypeName
  }
  
  // 如果当前激活的就是当前业务类型，从字典中获取
  if (activeBusinessTypeCode.value === String(currentBusinessType.value || '')) {
    try {
      const dictOptions = getDictOptions(DICT_TYPE.BUSINESS_TYPE)
      const option = dictOptions.find((item: any) => String(item.value) === String(currentBusinessType.value))
      return option?.label || String(currentBusinessType.value || '')
    } catch (error) {
      console.error('获取业务类型名称失败', error)
      return String(currentBusinessType.value || '')
    }
  }
  
  // 否则从字典中获取
  try {
    const dictOptions = getDictOptions(DICT_TYPE.BUSINESS_TYPE)
    const option = dictOptions.find((item: any) => String(item.value) === String(activeBusinessTypeCode.value))
    return option?.label || activeBusinessTypeCode.value
  } catch (error) {
    console.error('获取业务类型名称失败', error)
    return activeBusinessTypeCode.value
  }
})

// 加载当前业务类型的关联业务列表
const loadBusinessRelations = async () => {
  if (!currentBusinessType.value) {
    relatedBusinessRelations.value = []
    return
  }
  try {
    const res = await BusinessTypeRelationApi.getRelationsBySourceCode(String(currentBusinessType.value))
    const list =
      (Array.isArray(res) && res) ||
      // 兼容可能的 { data: [] } 结构
      (res as any)?.data ||
      []
    relatedBusinessRelations.value = Array.isArray(list) ? list : []
  } catch (error) {
    console.error('加载业务类型关联关系失败', error)
    relatedBusinessRelations.value = []
  }
}

// 是否显示分类树（从路由参数中获取）
const routeQuery = computed(() => (route.meta as any)?.query || {})
const showCategoryTree = computed(() => routeQuery.value.showCategoryTree !== '0') // 默认为 true，如果明确传了 '0' 则为 false
const categoryColumnLabel = computed(
  () => `模型${showCategoryTree.value ? '(拖拽到分类绑定)' : ''}`
)

// 分类树（用于左侧显示）
const categoryTree = ref<any[]>([])
// 原始分类树（不包含模型节点，用于获取分类路径）
const originalCategoryTree = ref<any[]>([])
const categoryTreeExpanded = ref(true)
const categoryTreeRef = ref<any>(null) // 左侧树引用

// 分类搜索相关状态
const categorySearchKeyword = ref('')
const categorySearchExpanded = ref(false)

// 过滤后的分类树
const filteredCategoryTree = computed(() => {
  let tree = categoryTree.value || []

  if (categorySearchKeyword.value) {
    const keyword = categorySearchKeyword.value.toLowerCase()
    // 递归过滤树节点
    const filterTree = (nodes: any[]): any[] => {
      return nodes.map((node: any) => {
        // 分割线节点始终保留
        if (node.isDivider) {
          return node
        }
        
        // 模型节点只检查名称匹配
        if (node.isModel) {
          const matches = node.name?.toLowerCase().includes(keyword)
          return matches ? node : null
        }
        
        // 实体节点检查名称匹配
        if (node.modelId && !node.isModel && !node.id?.toString().startsWith('model_')) {
          const matches = node.name?.toLowerCase().includes(keyword)
          return matches ? node : null
        }
        
        // 分类节点检查名称和描述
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
    tree = filterTree(tree)
    
    // 过滤后，如果只剩下分割线节点，移除它
    // 或者如果分割线前后的节点都被过滤掉了，也移除分割线
    const filteredResult: any[] = []
    for (let i = 0; i < tree.length; i++) {
      const node = tree[i]
      if (node.isDivider) {
        // 检查分割线前后是否有未分类模型节点
        const hasUngroupedModelBefore = i > 0 && tree[i - 1]?.id?.toString().includes('ungrouped')
        const hasUngroupedModelAfter = i < tree.length - 1 && tree[i + 1]?.id?.toString().includes('ungrouped')
        
        // 只有当分割线前后都有未分类模型时才保留分割线
        if (hasUngroupedModelBefore || hasUngroupedModelAfter) {
          filteredResult.push(node)
        }
        // 否则跳过分割线
      } else {
        filteredResult.push(node)
      }
    }
    tree = filteredResult
  }

  return tree
})

// 模板模型树（保留用于新增实体时选择模型）
const templateModelTree = ref<any[]>([])

// 分类抽屉引用
const categoryDrawerRef = ref<any>(null)

// 消息提示
const message = useMessage()

// 模型列表（用于选择设备型号和右侧操作）
const modelList = ref<any[]>([])
// 左侧树专用的模型列表（切换tab时不影响右侧的modelList）
const leftTreeModelList = ref<any[]>([])

// 实体列表
const entityList = ref<any[]>([])
const selectedCategoryId = ref<string | null>(null)
const selectedCategoryName = ref('')
const selectedModelId = ref<string | number | null>(null) // 当前选中的模型ID
// 是否有选中的分类或模型（用于控制“查看全部”按钮显示）
const hasSelection = computed(() => !!selectedCategoryId.value || !!selectedModelId.value)

// 拖拽相关
const draggedEntity = ref<any>(null) // 正在拖拽的实体
const draggedModelNode = ref<any>(null) // 左侧树中正在拖拽的模型节点
const dragOverCategoryId = ref<number | string | null>(null) // 当前拖拽悬停的分类ID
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
// 当前待创建实体的父 ID（用于新增子数据时）
const pendingParentId = ref<string | number | null>(null)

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
  {
    prop: 'categoryToModelPath',
    label: '', // 由下方 watch 统一控制，避免直接使用 ref
    minWidth: 250,
    showOverflowTooltip: true
  },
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
    minWidth: 100,
    showOverflowTooltip: false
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

// 根据是否显示分类树动态调整模型列标题
watch(
  showCategoryTree,
  () => {
    const column = entityColumns.value.find(col => col.prop === 'categoryToModelPath')
    if (column) {
      column.label = categoryColumnLabel.value
    }
  },
  { immediate: true }
)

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

// 获取字段信息
const getFieldInfo = (entity, fieldId) => {
  if (entity.fieldMap && entity.fieldMap[fieldId]) {
    const fieldInfo = entity.fieldMap[fieldId]
    // 如果 fieldInfo 是对象，返回完整信息；如果是字符串，返回 undefined
    return typeof fieldInfo === 'object' ? fieldInfo : undefined
  }
  return undefined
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

// 加载关联实体的名字到缓存
const loadEntityNames = async (entityIds: (string | number)[], targetBusinessType: string, targetModelCode?: string, displayFieldCode?: string) => {
  if (!entityIds || entityIds.length === 0 || !targetBusinessType) {
    return
  }

  // 过滤掉已经缓存过的实体ID和正在加载的实体ID
  const uncachedIds = entityIds.filter(id => {
    const cacheKey = `${targetBusinessType}_${id}`
    return !entityNameCache.value[cacheKey] && !loadingEntityIds.has(cacheKey)
  })

  if (uncachedIds.length === 0) {
    return
  }

  // 标记这些实体ID为正在加载
  uncachedIds.forEach(id => {
    const cacheKey = `${targetBusinessType}_${id}`
    loadingEntityIds.add(cacheKey)
  })

  try {
    // 构建查询参数
    const params: any = {
      businessTypeCode: targetBusinessType,
      status: 1 // 只获取启用状态的实体
    }

   

    // 批量获取实体列表
    const res = await BusinessEntityApi.getBusinessEntityList(params)
    const entities = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []

    console.log('entities:', entities)
    // 将实体名字存入缓存
    entities.forEach((entity: any) => {
      const cacheKey = `${targetBusinessType}_${entity.id}`
      let displayName = entity.name // 默认使用 name 字段

      // 如果指定了展示字段，尝试从 customFields 中获取
      if (displayFieldCode && entity.customFields) {
        try {
          const customFields = typeof entity.customFields === 'string' 
            ? JSON.parse(entity.customFields) 
            : entity.customFields
          // 尝试通过字段编码查找值
          const displayValue = Object.values(customFields).find((v: any) => v !== null && v !== undefined)
          if (displayValue) {
            displayName = String(displayValue)
          }
        } catch (error) {
          console.error('解析 customFields 失败:', error)
        }
      }

      entityNameCache.value[cacheKey] = displayName
      // 从正在加载集合中移除
      loadingEntityIds.delete(cacheKey)
    })
    
    // 触发响应式更新（在循环外部调用一次即可）
    triggerRef(entityNameCache)
    
    // 对于未找到的实体ID，也需要从正在加载集合中移除（避免永久标记为加载中）
    // 不设置缓存，这样下次还可以尝试加载（如果数据更新了的话）
    const foundIds = new Set(entities.map((e: any) => String(e.id)))
    uncachedIds.forEach(id => {
      const cacheKey = `${targetBusinessType}_${id}`
      if (!foundIds.has(String(id))) {
        // 如果实体不在返回列表中，从正在加载集合中移除，但不设置缓存
        loadingEntityIds.delete(cacheKey)
      }
    })
  } catch (error) {
    console.error('加载关联实体名字失败:', error)
    // 发生错误时，也要从正在加载集合中移除
    uncachedIds.forEach(id => {
      const cacheKey = `${targetBusinessType}_${id}`
      loadingEntityIds.delete(cacheKey)
    })
  }
}

// 格式化字段值
const formatFieldValue = (value: any, fieldInfo?: { type?: string; targetBusinessType?: string; targetModelCode?: string; displayFieldCode?: string }) => {
  if (value === null || value === undefined) return '-'
  // console.log('formatFieldValue 被调用:', {
  //   value,
  //   fieldInfo: JSON.stringify(fieldInfo, null, 2)
  // })
  // 如果是关联字段（ENTITY_REF），显示实体名字
  if (fieldInfo?.type === 'ENTITY_REF' && fieldInfo?.targetBusinessType && value) {
    const cacheKey = `${fieldInfo.targetBusinessType}_${value}`
    const entityName = entityNameCache.value[cacheKey]
    // 如果缓存中有名字，返回名字；否则返回ID（应该在数据加载时批量加载）
    return entityName || String(value)
  }
  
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

// 将模型数据添加到分类树中
const addModelsToCategoryTree = (treeData: any[], models: any[], entities: any[] = [], includeEntities: boolean = false) => {
  // 创建一个映射，key 是 categoryId，value 是该分类下的模型列表
  const categoryModelMap = new Map()
  // 创建一个映射，key 是 modelId，value 是该模型下的实体列表
  const modelEntityMap = new Map()
  
  // 如果有实体数据且需要包含实体，按模型ID分组实体
  if (includeEntities && entities && entities.length > 0) {
    const groupEntitiesByModel = (entityList: any[]): void => {
      entityList.forEach(entity => {
        if (entity.modelId) {
          if (!modelEntityMap.has(entity.modelId)) {
            modelEntityMap.set(entity.modelId, [])
          }
          modelEntityMap.get(entity.modelId).push(entity)
        }
        // 递归处理子实体
        if (entity.children && entity.children.length > 0) {
          groupEntitiesByModel(entity.children)
        }
      })
    }
    groupEntitiesByModel(entities)
  }
  
  models.forEach(model => {
    // 支持 categoryIds 数组（多个分类）
    const categoryIds = model.categoryIds || (model.categoryId ? [model.categoryId] : [])
    
    categoryIds.forEach(categoryId => {
      if (categoryId) {
        if (!categoryModelMap.has(categoryId)) {
          categoryModelMap.set(categoryId, [])
        }
        
        // 获取该模型下的实体列表
        const modelEntities = includeEntities ? (modelEntityMap.get(model.id) || []) : []
        
        // 构建模型节点，如果包含实体，则添加实体子节点
        const modelNode = {
          ...model,
          id: `model_${model.id}_${categoryId}`, // 使用特殊前缀避免与分类ID冲突，包含分类ID以支持同一模型出现在多个分类
          originalModelId: model.id, // 保存原始模型ID，方便后续使用
          name: model.name,
          isModel: true, // 标记为模型节点
          categoryId: categoryId, // 保存当前分类ID，用于解绑时识别
          children: includeEntities && modelEntities.length > 0 ? modelEntities : undefined // 如果有实体，添加为子节点
        }
        
        categoryModelMap.get(categoryId).push(modelNode)
      }
    })
  })
  
  // 递归处理树节点，将模型添加到对应分类的 children 中
  const processNode = (node: any): any => {
    const processedNode = { ...node }
    
    // 如果该分类有模型，添加到 children 中
    if (categoryModelMap.has(node.id)) {
      const modelList = categoryModelMap.get(node.id)
      if (!processedNode.children) {
        processedNode.children = []
      }
      // 将模型添加到 children 的开头（模型显示在子分类之前）
      processedNode.children = [...modelList, ...processedNode.children]
    }
    
    // 递归处理子节点
    if (processedNode.children && processedNode.children.length > 0) {
      processedNode.children = processedNode.children.map((child: any) => {
        // 如果是模型节点，直接返回（实体已经作为模型的子节点添加了）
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

// 加载分类树（用于左侧显示）
const loadCategoryTree = async () => {
  try {
    // 检查业务类型是否有值
    if (!activeBusinessTypeCode.value) {
      console.warn('业务类型未设置，无法加载分类树')
      categoryTree.value = []
      return
    }
    
    const params = {
      businessTypeCode: activeBusinessTypeCode.value
    }
    const res = await CategoryApi.getCategoryTree(params)
    const treeData = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    // 规范化数据，确保 children 不会是 null
    let normalizedTree = normalizeTreeData(treeData)
    
    // 保存原始分类树（不包含模型节点）
    originalCategoryTree.value = normalizedTree
    
    // 判断是否是当前业务，如果不是当前业务，需要加载实体数据并构建完整的树形结构
    const isCurrentBusiness = activeBusinessTypeCode.value === String(currentBusinessType.value)
    
    let entities: any[] = []
    if (!isCurrentBusiness) {
      // 非当前业务，加载实体数据
      try {
        const entityParams: any = {
          businessTypeCode: activeBusinessTypeCode.value
        }
        const entityRes = await BusinessEntityApi.getBusinessEntityTree(entityParams)
        const entityList = (Array.isArray(entityRes) && entityRes) || entityRes?.list || entityRes?.records || entityRes?.data || []
        // 规范化实体数据
        entities = normalizeTreeData(entityList)
      } catch (error) {
        console.error('获取实体列表失败', error)
        entities = []
      }
    }
    
    // 加载模型列表并添加到分类树中（使用左侧树专用的模型列表）
    if (leftTreeModelList.value && leftTreeModelList.value.length > 0) {
      // 如果不是当前业务，需要包含实体数据
      normalizedTree = addModelsToCategoryTree(normalizedTree, leftTreeModelList.value, entities, !isCurrentBusiness)
    }
    
    // 如果不是当前业务，需要处理没有挂分类的模型
    if (!isCurrentBusiness && leftTreeModelList.value && leftTreeModelList.value.length > 0 && entities && entities.length > 0) {
      // 记录当前是否存在分类节点（用于决定是否显示分割线）
      const hasCategoryNodes = Array.isArray(normalizedTree) && normalizedTree.length > 0

      // 找出所有已挂分类的模型ID
      const modelsWithCategory = new Set()
      leftTreeModelList.value.forEach(model => {
        const categoryIds = model.categoryIds || (model.categoryId ? [model.categoryId] : [])
        if (categoryIds.length > 0) {
          modelsWithCategory.add(model.id)
        }
      })
      
      // 找出没有挂分类的模型
      const modelsWithoutCategory = leftTreeModelList.value.filter(model => !modelsWithCategory.has(model.id))
      
      if (modelsWithoutCategory.length > 0) {
        // 为没有分类的模型创建分组节点，并将实体添加到对应模型下
        const ungroupedModels: any[] = []
        
        modelsWithoutCategory.forEach(model => {
          // 获取该模型下的实体
          const getEntitiesByModel = (entityList: any[], targetModelId: number | string): any[] => {
            const result: any[] = []
            entityList.forEach(entity => {
              if (entity.modelId && String(entity.modelId) === String(targetModelId)) {
                result.push(entity)
              }
              // 递归处理子实体
              if (entity.children && entity.children.length > 0) {
                const childEntities = getEntitiesByModel(entity.children, targetModelId)
                result.push(...childEntities)
              }
            })
            return result
          }
          
          const modelEntities = getEntitiesByModel(entities, model.id)
          
          // 即使模型没有实体，也显示模型节点（如果模型有实体，实体作为子节点）
          ungroupedModels.push({
            ...model,
            id: `model_${model.id}_ungrouped`,
            originalModelId: model.id,
            name: model.name,
            isModel: true,
            children: modelEntities.length > 0 ? modelEntities : undefined,
            categoryId: null // 没有分类
          })
        })
        
        // 将没有分类的模型分组添加到树的最下方
        if (ungroupedModels.length > 0) {
          // 只有当“又有分类又有未绑定分类的模型”时才显示分割线
          if (hasCategoryNodes) {
            const dividerNode = {
              id: 'ungrouped_models_divider',
              name: '',
              isDivider: true,
              children: undefined
            }
            normalizedTree = [...normalizedTree, dividerNode, ...ungroupedModels]
          } else {
            // 只有未绑定分类的模型时，不显示分割线，直接追加模型
            normalizedTree = [...normalizedTree, ...ungroupedModels]
          }
        }
      }
    }
    
    categoryTree.value = normalizedTree
    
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
// const loadTemplateModelTree = async () => {
//   try {
//     // 检查业务类型是否有值
//     if (!currentBusinessType.value) {
//       console.warn('业务类型未设置，无法加载模板模型树')
//       templateModelTree.value = []
//       return
//     }
    
//     const businessCode = String(currentBusinessType.value)
//     const res = await TemplateModelApi.getModelTree(businessCode)
//     const treeData = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
//     // 规范化数据，确保 children 不会是 null
//     templateModelTree.value = normalizeTreeData(treeData)
//   } catch (error) {
//     console.error('获取模板模型树失败', error)
//     templateModelTree.value = []
//   }
// }

// 加载模型列表（用于选择设备型号和右侧操作）
const loadModelList = async () => {
  try {
    // 使用当前业务类型，而不是激活的业务类型编码（确保右侧操作不受影响）
    const businessTypeCode = currentBusinessType.value
    if (!businessTypeCode) {
      console.warn('业务类型未设置，无法加载模型列表')
      modelList.value = []
      return
    }
    const params = {
      businessTypeCode: businessTypeCode
    }
    const res = await BusinessModelApi.getBusinessModelList(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    modelList.value = list
  } catch (error) {
    console.error('获取模型列表失败', error)
    modelList.value = []
  }
}

// 加载左侧树专用的模型列表（切换tab时使用，不影响右侧的modelList）
const loadLeftTreeModelList = async () => {
  try {
    // 使用当前激活的业务类型编码
    const businessTypeCode = activeBusinessTypeCode.value
    if (!businessTypeCode) {
      console.warn('业务类型未设置，无法加载左侧树模型列表')
      leftTreeModelList.value = []
      return
    }
    const params = {
      businessTypeCode: businessTypeCode
    }
    const res = await BusinessModelApi.getBusinessModelList(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    leftTreeModelList.value = list
  } catch (error) {
    console.error('获取左侧树模型列表失败', error)
    leftTreeModelList.value = []
  }
}

// 获取分类到模型的路径
const getCategoryToModelPath = (categoryId: number | string | null | undefined, modelName: string): string => {
  if (!categoryId || !modelName) {
    return modelName || ''
  }
  
  // 获取分类路径
  const categoryPath = getCategoryPath(categoryId)
  if (categoryPath) {
    return `${categoryPath} > ${modelName}`
  }
  
  return modelName
}

// 实体名字缓存（用于关联字段显示）
const entityNameCache = ref<Record<string, string>>({})
// 正在加载的实体ID集合（避免重复加载）
const loadingEntityIds = new Set<string>()

// 模型信息缓存（避免重复请求同一个模型）
const modelInfoCache = ref<Record<string | number, {
  name: string
  categoryIds: (number | string)[]
}>>({})

// 模型字段缓存（避免重复请求同一个模型的字段）
const modelFieldsCache = ref<Record<string | number, Record<string, {
  name: string
  unit: string
  type?: string
  targetBusinessType?: string
  targetModelCode?: string
  displayFieldCode?: string
}>>>({})

// 批量预加载模型信息（使用批量接口）
const preloadModelInfoBatch = async (modelIds: (string | number)[]): Promise<void> => {
  // 过滤出未缓存的 modelId
  const uncachedIds = modelIds.filter(id => !modelInfoCache.value[id])
  if (uncachedIds.length === 0) return

  try {
    // 使用批量接口获取模型信息
    const res = await BusinessModelApi.getBusinessModelsBatch(uncachedIds.map(id => Number(id)))
    const models = (Array.isArray(res) && res) || res?.data || res || []
    
    // 存入缓存
    models.forEach((model: any) => {
      if (model && model.id) {
        modelInfoCache.value[model.id] = {
          name: model.name || '',
          categoryIds: model.categoryIds || (model.categoryId ? [model.categoryId] : [])
        }
      }
    })
    
    // 对于未返回的 modelId，设置空值避免重复请求
    uncachedIds.forEach(id => {
      if (!modelInfoCache.value[id]) {
        modelInfoCache.value[id] = { name: '', categoryIds: [] }
      }
    })
  } catch (error) {
    console.error('批量获取模型信息失败', error)
    // 失败时设置空值
    uncachedIds.forEach(id => {
      if (!modelInfoCache.value[id]) {
        modelInfoCache.value[id] = { name: '', categoryIds: [] }
      }
    })
  }
}

// 批量预加载模型字段（使用批量接口）
const preloadModelFieldsBatch = async (modelIds: (string | number)[]): Promise<void> => {
  // 过滤出未缓存的 modelId
  const uncachedIds = modelIds.filter(id => !modelFieldsCache.value[id])
  if (uncachedIds.length === 0) return

  try {
    // 使用批量接口获取模型字段
    const res = await BusinessModelApi.getModelFieldsBatch(uncachedIds.map(id => Number(id)))
    const fieldsMap = res?.data || res || {}
    
    // 处理返回的字段数据
    Object.entries(fieldsMap).forEach(([modelIdStr, fields]: [string, any]) => {
      const modelId = Number(modelIdStr)
      const fieldArray = Array.isArray(fields) ? fields : []
      
      const fieldMap: Record<string, {
        name: string
        unit: string
        type?: string
        targetBusinessType?: string
        targetModelCode?: string
        displayFieldCode?: string
      }> = {}
      
      fieldArray.forEach((fieldConfig: any) => {
        if (fieldConfig.field && fieldConfig.field.id) {
          fieldMap[fieldConfig.field.id] = {
            name: fieldConfig.field.name || '',
            unit: fieldConfig.field.unit || '',
            type: fieldConfig.field.type,
            targetBusinessType: fieldConfig.targetBusinessType,
            targetModelCode: fieldConfig.targetModelCode,
            displayFieldCode: fieldConfig.displayFieldCode || fieldConfig.targetNameFieldCode
          }
        }
      })
      
      modelFieldsCache.value[modelId] = fieldMap
    })
    
    // 对于未返回的 modelId，设置空值避免重复请求
    uncachedIds.forEach(id => {
      if (!modelFieldsCache.value[id]) {
        modelFieldsCache.value[id] = {}
      }
    })
  } catch (error) {
    console.error('批量获取模型字段失败', error)
    // 失败时设置空值
    uncachedIds.forEach(id => {
      if (!modelFieldsCache.value[id]) {
        modelFieldsCache.value[id] = {}
      }
    })
  }
}

// 获取模型信息（从缓存读取，需要先调用 preloadModelInfoBatch）
const getModelInfoFromCache = (modelId: string | number): {
  name: string
  categoryIds: (number | string)[]
} => {
  return modelInfoCache.value[modelId] || { name: '', categoryIds: [] }
}

// 获取模型字段（从缓存读取，需要先调用 preloadModelFieldsBatch）
const getModelFieldsFromCache = (modelId: string | number): Record<string, {
  name: string
  unit: string
  type?: string
  targetBusinessType?: string
  targetModelCode?: string
  displayFieldCode?: string
}> => {
  return modelFieldsCache.value[modelId] || {}
}

// 递归处理树形数据，为每个节点加载模型名称和字段配置
const enrichEntityTree = async (tree: any[]): Promise<any[]> => {
  // 第一步：收集所有需要查询的 modelId（去重）
  const modelIds = new Set<string | number>()
  const collectModelIds = (nodes: any[]) => {
    nodes.forEach(node => {
      if (node.modelId) {
        modelIds.add(node.modelId)
      }
      if (node.children && Array.isArray(node.children) && node.children.length > 0) {
        collectModelIds(node.children)
      }
    })
  }
  collectModelIds(tree)
  
  // 第二步：使用批量接口预加载所有模型信息和字段（只发起 2 个请求）
  const modelIdArray = Array.from(modelIds)
  if (modelIdArray.length > 0) {
    await Promise.all([
      preloadModelInfoBatch(modelIdArray),
      preloadModelFieldsBatch(modelIdArray)
    ])
  }
  
  // 第三步：处理树节点（此时所有数据都在缓存中，不会发起新请求）
  const processNode = (node: any): any => {
    let modelName = ''
    let modelCategoryIds: (number | string)[] = []
    let categoryToModelPaths: string[] = []
    let fieldMap = {} as Record<string, { 
      name: string
      unit: string
      type?: string
      targetBusinessType?: string
      targetModelCode?: string
      displayFieldCode?: string
    }>

    // 从缓存获取模型信息和字段（同步读取，数据已预加载）
    if (node.modelId) {
      const modelInfo = getModelInfoFromCache(node.modelId)
      modelName = modelInfo.name
      modelCategoryIds = modelInfo.categoryIds

      // 如果模型绑定了分类，获取所有分类到模型的路径
      if (modelCategoryIds.length > 0 && modelName) {
        categoryToModelPaths = modelCategoryIds.map(categoryId => 
          getCategoryToModelPath(categoryId, modelName)
        ).filter(path => path)
      } else {
        categoryToModelPaths = modelName ? [modelName] : []
      }

      fieldMap = getModelFieldsFromCache(node.modelId)
    }

    // 处理当前节点
    const categoryToModelPath = categoryToModelPaths.length > 0 ? categoryToModelPaths[0] : ''
    const enrichedNode = { ...node, modelName, categoryToModelPath, categoryToModelPaths, fieldMap }

    // 递归处理子节点（同步处理）
    if (node.children && Array.isArray(node.children) && node.children.length > 0) {
      enrichedNode.children = node.children.map(processNode)
    }

    return enrichedNode
  }

  const enrichedTree = tree.map(processNode)

  // 收集所有关联字段的值并批量加载实体名字
  const entityRefValueMap = new Map<string, {
    entityIds: Set<string | number>
    targetBusinessType: string
    targetModelCode?: string
    displayFieldCode?: string
  }>()

  const collectEntityRefValues = (nodes: any[]) => {
    nodes.forEach(node => {
      if (node.fieldMap && node.customFields) {
        const customFields = typeof node.customFields === 'string' 
          ? JSON.parse(node.customFields) 
          : node.customFields

        Object.keys(customFields).forEach(fieldIdStr => {
          const fieldInfo = node.fieldMap[fieldIdStr]
          if (fieldInfo?.type === 'ENTITY_REF' && fieldInfo?.targetBusinessType) {
            const value = customFields[fieldIdStr]
            if (value !== null && value !== undefined) {
              const key = `${fieldInfo.targetBusinessType}_${fieldInfo.targetModelCode || ''}_${fieldInfo.displayFieldCode || ''}`
              if (!entityRefValueMap.has(key)) {
                entityRefValueMap.set(key, {
                  entityIds: new Set(),
                  targetBusinessType: fieldInfo.targetBusinessType,
                  targetModelCode: fieldInfo.targetModelCode,
                  displayFieldCode: fieldInfo.displayFieldCode
                })
              }
              entityRefValueMap.get(key)!.entityIds.add(value)
            }
          }
        })
      }

      // 递归处理子节点
      if (node.children && Array.isArray(node.children) && node.children.length > 0) {
        collectEntityRefValues(node.children)
      }
    })
  }

  collectEntityRefValues(enrichedTree)

  // 批量加载实体名字
  const loadPromises = Array.from(entityRefValueMap.entries()).map(([_, config]) => {
    const entityIds = Array.from(config.entityIds)
    return loadEntityNames(
      entityIds,
      config.targetBusinessType,
      config.targetModelCode,
      config.displayFieldCode
    )
  })

  await Promise.all(loadPromises)

  return enrichedTree
}

// 加载实体列表（不强制依赖 modelId，不传 modelId 也能加载数据）
const loadEntityList = async (modelId: string | number | null = null, categoryId: string | number | null = null) => {
  entityLoading.value = true
  try {
    const params: any = {
      // 实体列表始终加载 currentBusinessType 的数据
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

    // 递归处理树形数据，为每个节点（包括子节点）加载模型名称和字段配置
    const enrichedTree = await enrichEntityTree(list)

    entityList.value = enrichedTree
  } catch (error) {
    console.error('获取实体列表失败', error)
    entityList.value = []
  } finally {
    entityLoading.value = false
  }
}


// 判断是否为叶子节点
const isLeafNode = (data) => {
  // 分割线节点始终是叶子节点
  if (data.isDivider) {
    return true
  }
  // 实体节点（有modelId但没有isModel标记的节点）始终是叶子节点
  if (data.modelId && !data.isModel && !data.id?.toString().startsWith('model_')) {
    return true
  }
  // 模型节点始终是叶子节点（除非它有实体子节点，但实体子节点本身会被识别为叶子节点）
  if (data.isModel) {
    // 如果模型节点有子节点，检查是否是实体节点
    if (data.children && data.children.length > 0) {
      // 有子节点，不是叶子节点
      return false
    }
    return true
  }
  // 分类节点：如果没有子节点（包括子分类和模型），则是叶子节点
  return !data.children || data.children.length === 0
}

// 获取分类路径（从原始分类树中获取，不包含模型节点）
const getCategoryPath = (categoryId) => {
  if (!categoryId) {
    return ''
  }
  
  // 从原始分类树中获取路径（不包含模型节点）
  if (!Array.isArray(originalCategoryTree.value) || !originalCategoryTree.value.length) {
    return ''
  }
  
  try {
    return treeToString(originalCategoryTree.value, categoryId) || ''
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
  // 重新加载数据（右侧和左侧都需要刷新）
  await loadModelList()
  if (showCategoryTree.value) {
    await loadLeftTreeModelList()
    await loadCategoryTree()
  }
  await loadEntityList()
}

// 业务类型切换（已废弃，现在使用 watch 监听 activeBusinessTypeCode）
const handleBusinessTypeChange = async (value) => {
  activeBusinessTypeCode.value = value ? String(value) : ''
  // 重新加载数据（右侧和左侧都需要刷新）
  await loadModelList()
  if (showCategoryTree.value) {
    await loadLeftTreeModelList()
    await loadCategoryTree()
  }
  await loadEntityList()
  selectedCategoryId.value = null
  selectedCategoryName.value = ''
}

// 分类搜索
const handleCategorySearch = () => {
  // 已通过 computed 自动过滤
}

// 分类搜索框展开 / 收起
const toggleCategorySearch = () => {
  categorySearchExpanded.value = !categorySearchExpanded.value
  if (!categorySearchExpanded.value) {
    categorySearchKeyword.value = ''
  }
}

// 分类搜索框失焦时，如果没有关键字则自动收起
const handleCategorySearchBlur = () => {
  if (!categorySearchKeyword.value) {
    categorySearchExpanded.value = false
  }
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
  // 先重新加载模型列表（右侧和左侧都需要刷新）
  await loadModelList()
  if (showCategoryTree.value) {
    await loadLeftTreeModelList()
    await loadCategoryTree()
  }
}


// 递归提取树中的所有实体ID
const extractEntityIdsFromTree = (nodes: any[]): number[] => {
  const entityIds: number[] = []
  
  const traverse = (nodeList: any[]) => {
    for (const node of nodeList) {
      // 如果是实体节点（有id且不是模型节点和分类节点）
      if (node.id && !node.isModel && !node.isDivider && !node.id.toString().startsWith('model_')) {
        entityIds.push(node.id)
      }
      // 递归处理子节点
      if (node.children && Array.isArray(node.children) && node.children.length > 0) {
        traverse(node.children)
      }
    }
  }
  
  traverse(nodes)
  return entityIds
}

// 批量查询关联实体并过滤出当前业务的实体
const filterRelatedEntitiesByCurrentBusiness = async (
  entityIds: number[],
  sourceBusinessTypeCode: string,
  targetBusinessTypeCode: string
): Promise<any[]> => {
  if (!entityIds || entityIds.length === 0) {
    return []
  }

  const allRelatedEntities: any[] = []
  
  // 批量查询关联实体
  try {
    const promises = entityIds.map(async (entityId) => {
      try {
        const relatedResult = await BusinessEntityApi.getRelatedEntities(entityId, { 
          businessTypeCode: sourceBusinessTypeCode 
        })
        
        // 兼容不同的返回格式
        const relatedEntities = (Array.isArray(relatedResult) && relatedResult) || 
          relatedResult?.list || 
          relatedResult?.records || 
          relatedResult?.data || 
          []
        
        return relatedEntities
      } catch (error) {
        console.error(`获取实体 ${entityId} 的关联实体失败:`, error)
        return []
      }
    })
    
    const results = await Promise.all(promises)
    
    // 合并所有结果
    results.forEach(entities => {
      if (Array.isArray(entities)) {
        allRelatedEntities.push(...entities)
      }
    })
    
    // 过滤出当前业务的实体（businessTypeCode 匹配）
    const currentBusinessEntities = allRelatedEntities.filter(
      entity => entity.businessTypeCode === targetBusinessTypeCode
    )
    
    // 去重（根据id）
    const uniqueEntities = Array.from(
      new Map(currentBusinessEntities.map(entity => [entity.id, entity])).values()
    )
    
    return uniqueEntities
  } catch (error) {
    console.error('批量查询关联实体失败:', error)
    return []
  }
}

// 分类节点点击
const handleCategoryNodeClick = async (data: any, node?: any) => {
  // 分割线节点不响应点击
  if (data.isDivider) {
    return
  }
  
  // 判断是否是当前业务
  const isCurrentBusiness = activeBusinessTypeCode.value === String(currentBusinessType.value)
  
  // 判断是否是实体节点（非当前业务时，实体节点有modelId但没有isModel标记）
  const isEntityNode = !isCurrentBusiness && data.modelId && !data.isModel && !data.id?.toString().startsWith('model_')
  
  // 如果是实体节点（其他业务），筛选与它有关联的当前业务下的实体
  if (isEntityNode) {
    selectedModelId.value = null
    selectedCategoryId.value = null
    selectedCategoryName.value = ''
    
    // 调用关联实体接口，筛选当前业务的实体
    if (data.id) {
      entityLoading.value = true
      try {
        const relatedResult = await BusinessEntityApi.getRelatedEntities(data.id, { 
          businessTypeCode: activeBusinessTypeCode.value 
        })
        
        // 兼容不同的返回格式
        const relatedEntities = (Array.isArray(relatedResult) && relatedResult) || 
          relatedResult?.list || 
          relatedResult?.records || 
          relatedResult?.data || 
          []
        
        // 过滤出当前业务的实体
        const currentBusinessEntities = relatedEntities.filter(
          (entity: any) => entity.businessTypeCode === String(currentBusinessType.value)
        )
        
        // 将结果转换为树形结构（每个实体作为顶级节点）
        // 需要获取这些实体的详细信息并构建树形结构
        if (currentBusinessEntities.length > 0) {
          // 获取实体ID列表
          const entityIds = currentBusinessEntities.map((e: any) => e.id)
          
          // 通过 getBusinessEntityTree 获取完整的实体树形结构
          const params: any = {
            businessTypeCode: currentBusinessType.value
          }
          
          const res = await BusinessEntityApi.getBusinessEntityTree(params)
          const allEntities = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
          
          // 递归过滤出匹配的实体及其子实体
          const filterEntitiesByIds = (entities: any[], targetIds: number[]): any[] => {
            const result: any[] = []
            for (const entity of entities) {
              if (targetIds.includes(entity.id)) {
                // 如果匹配，包含该实体及其所有子实体
                const filteredChildren = entity.children && entity.children.length > 0
                  ? filterEntitiesByIds(entity.children, targetIds)
                  : entity.children || []
                result.push({
                  ...entity,
                  children: filteredChildren.length > 0 ? filteredChildren : undefined
                })
              } else if (entity.children && entity.children.length > 0) {
                // 如果不匹配，检查子节点
                const filteredChildren = filterEntitiesByIds(entity.children, targetIds)
                if (filteredChildren.length > 0) {
                  result.push({
                    ...entity,
                    children: filteredChildren
                  })
                }
              }
            }
            return result
          }
          
          const filteredTree = filterEntitiesByIds(allEntities, entityIds)
          
          // 递归处理树形数据，为每个节点加载模型名称和字段配置
          const enrichedTree = await enrichEntityTree(filteredTree)
          entityList.value = enrichedTree
          
          message.success(`已筛选出 ${currentBusinessEntities.length} 个关联实体`)
        } else {
          entityList.value = []
          ElMessage.info('未找到与该实体有关联的当前业务实体')
        }
      } catch (error) {
        console.error('获取关联实体失败:', error)
        entityList.value = []
        message.error('获取关联实体失败')
      } finally {
        entityLoading.value = false
      }
    }
    
    // 显示实体详情
    if (businessEntityDetailDrawerRef.value && data.id) {
      businessEntityDetailDrawerRef.value.open(data)
    }
    return
  }
  
  // 如果是模型节点（其他业务），筛选与该模型下所有实体有关联的当前业务下的实体
  if (data.isModel && data.originalModelId && !isCurrentBusiness) {
    selectedModelId.value = null
    selectedCategoryId.value = null
    selectedCategoryName.value = ''
    entityQueryParams.pageNo = 1
    
    entityLoading.value = true
    try {
      // 1. 先获取该模型下的所有实体
      const params: any = {
        businessTypeCode: activeBusinessTypeCode.value,
        modelId: data.originalModelId
      }
      
      const res = await BusinessEntityApi.getBusinessEntityTree(params)
      const modelEntities = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
      
      // 2. 提取所有实体ID
      const entityIds = extractEntityIdsFromTree(modelEntities)
      
        if (entityIds.length === 0) {
          entityList.value = []
          ElMessage.info('该模型下暂无实体')
          return
        }
      
      // 3. 批量查询关联实体并过滤出当前业务的实体
      const relatedEntities = await filterRelatedEntitiesByCurrentBusiness(
        entityIds,
        activeBusinessTypeCode.value,
        String(currentBusinessType.value)
      )
      console.log('relatedEntities', relatedEntities)
      if (relatedEntities.length > 0) {
        // 4. 获取当前业务的完整实体树，并过滤出关联的实体
        const currentParams: any = {
          businessTypeCode: currentBusinessType.value
        }
        
        const currentRes = await BusinessEntityApi.getBusinessEntityTree(currentParams)
        console.log('currentRes', currentRes)
        const allCurrentEntities = (Array.isArray(currentRes) && currentRes) || 
          currentRes?.list || 
          currentRes?.records || 
          currentRes?.data || 
          []
        
        // 过滤出匹配的实体
        const targetIds = relatedEntities.map(e => e.id)
        const filterEntitiesByIds = (entities: any[], targetIds: number[]): any[] => {
          const result: any[] = []
          for (const entity of entities) {
            if (targetIds.includes(entity.id)) {
              const filteredChildren = entity.children && entity.children.length > 0
                ? filterEntitiesByIds(entity.children, targetIds)
                : entity.children || []
              result.push({
                ...entity,
                children: filteredChildren.length > 0 ? filteredChildren : undefined
              })
            } else if (entity.children && entity.children.length > 0) {
              const filteredChildren = filterEntitiesByIds(entity.children, targetIds)
              if (filteredChildren.length > 0) {
                result.push({
                  ...entity,
                  children: filteredChildren
                })
              }
            }
          }
          return result
        }
        
        const filteredTree = filterEntitiesByIds(allCurrentEntities, targetIds)
        
        // 5. 递归处理树形数据，为每个节点加载模型名称和字段配置
        const enrichedTree = await enrichEntityTree(filteredTree)
        entityList.value = enrichedTree
        
        message.success(`已筛选出 ${relatedEntities.length} 个与该模型关联的当前业务实体`)
      } else {
        entityList.value = []
        ElMessage.info('未找到与该模型下实体有关联的当前业务实体')
      }
    } catch (error) {
      console.error('获取模型关联实体失败:', error)
      entityList.value = []
      message.error('获取关联实体失败')
    } finally {
      entityLoading.value = false
    }
    return
  }
  
  // 如果是模型节点（当前业务），正常加载
  if (data.isModel && data.originalModelId && isCurrentBusiness) {
    selectedModelId.value = data.originalModelId
    selectedCategoryId.value = null
    selectedCategoryName.value = ''
    entityQueryParams.pageNo = 1
    
    // 根据模型ID加载实体列表
    await loadEntityList(data.originalModelId, null)
    return
  }
  
  // 如果是分类节点（其他业务），筛选与该分类下所有实体有关联的当前业务下的实体
  if (!data.isModel && !isEntityNode && !isCurrentBusiness && data.id) {
    // 判断是否是分类节点（通过是否有 children 或其他特征判断）
    selectedCategoryId.value = data.id
    selectedCategoryName.value = data.name
    selectedModelId.value = null
    entityQueryParams.pageNo = 1
    
    entityLoading.value = true
    try {
      // 1. 先获取该分类下的所有实体（包括子分类下的实体）
      const params: any = {
        businessTypeCode: activeBusinessTypeCode.value,
        categoryId: data.id
      }
      
      const res = await BusinessEntityApi.getBusinessEntityTree(params)
      console.log('res', res)
      const categoryEntities = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
      
      // 2. 提取所有实体ID（递归提取）
      const entityIds = extractEntityIdsFromTree(categoryEntities)
      
      if (entityIds.length === 0) {
        entityList.value = []
        ElMessage.info('该分类下暂无实体')
        return
      }
      
      // 3. 批量查询关联实体并过滤出当前业务的实体
      const relatedEntities = await filterRelatedEntitiesByCurrentBusiness(
        entityIds,
        activeBusinessTypeCode.value,
        String(currentBusinessType.value)
      )
      
      if (relatedEntities.length > 0) {
        // 4. 获取当前业务的完整实体树，并过滤出关联的实体
        const currentParams: any = {
          businessTypeCode: currentBusinessType.value
        }
        
        const currentRes = await BusinessEntityApi.getBusinessEntityTree(currentParams)
        const allCurrentEntities = (Array.isArray(currentRes) && currentRes) || 
          currentRes?.list || 
          currentRes?.records || 
          currentRes?.data || 
          []
        
        // 过滤出匹配的实体
        const targetIds = relatedEntities.map(e => e.id)
        const filterEntitiesByIds = (entities: any[], targetIds: number[]): any[] => {
          const result: any[] = []
          for (const entity of entities) {
            if (targetIds.includes(entity.id)) {
              const filteredChildren = entity.children && entity.children.length > 0
                ? filterEntitiesByIds(entity.children, targetIds)
                : entity.children || []
              result.push({
                ...entity,
                children: filteredChildren.length > 0 ? filteredChildren : undefined
              })
            } else if (entity.children && entity.children.length > 0) {
              const filteredChildren = filterEntitiesByIds(entity.children, targetIds)
              if (filteredChildren.length > 0) {
                result.push({
                  ...entity,
                  children: filteredChildren
                })
              }
            }
          }
          return result
        }
        
        const filteredTree = filterEntitiesByIds(allCurrentEntities, targetIds)
        
        // 5. 递归处理树形数据，为每个节点加载模型名称和字段配置
        const enrichedTree = await enrichEntityTree(filteredTree)
        entityList.value = enrichedTree
        
        message.success(`已筛选出 ${relatedEntities.length} 个与该分类关联的当前业务实体`)
      } else {
        entityList.value = []
        ElMessage.info('未找到与该分类下实体有关联的当前业务实体')
      }
    } catch (error) {
      console.error('获取分类关联实体失败:', error)
      entityList.value = []
      message.error('获取关联实体失败')
    } finally {
      entityLoading.value = false
    }
    return
  }
  
  // 如果是分类节点（当前业务），正常加载
  if (!data.isModel && !isEntityNode && isCurrentBusiness) {
    selectedCategoryId.value = data.id
    selectedCategoryName.value = data.name
    selectedModelId.value = null
    entityQueryParams.pageNo = 1
    
    // 根据分类ID加载实体列表
    await loadEntityList(null, data.id)
  } else {
    // 非当前业务且不是实体、模型、分类节点时，清空右侧实体列表
    entityList.value = []
  }
}

// 创建实体
const handleCreateEntity = () => {
  console.log('点击添加实体按钮')
  // 顶级实体，不存在父 ID
  pendingParentId.value = null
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
  const parentId = pendingParentId.value ?? undefined
  if (businessEntityDrawerRef.value) {
    businessEntityDrawerRef.value.open(currentBusinessType.value, parentId, type)
  }
  // 打开实体抽屉后，重置父 ID 状态
  pendingParentId.value = null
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
  if (!row || !row.id) return
  // 记录父实体 ID，后续在选择模型后打开实体抽屉时使用
  pendingParentId.value = row.id
  // 新增子数据时流程与 handleCreateEntity 一致：先选择模型再打开实体抽屉
  if (deviceTypeSelectDialogRef.value && deviceTypeSelectDialogRef.value.open) {
    deviceTypeSelectDialogRef.value.open()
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
    await BusinessEntityApi.deleteBusinessEntity(entity.id, activeBusinessTypeCode.value,false)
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
  await loadEntityList()
  // 重新初始化拖拽
  if (showCategoryTree.value) {
    // 先重新加载模型列表（右侧和左侧都需要刷新）
    await loadModelList()
    await loadLeftTreeModelList()
    await loadCategoryTree()
    setTimeout(() => {
      initTableRowDrag()
    }, 300)
  }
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

// 查看全部：清空分类和模型筛选，清除左侧树选中状态并加载全部实体
const handleViewAll = () => {
  selectedCategoryId.value = null
  selectedCategoryName.value = ''
  selectedModelId.value = null
  entityQueryParams.pageNo = 1
  // 清除左侧分类树的选中样式
  if (categoryTreeRef.value) {
    if (typeof categoryTreeRef.value.setCurrentKey === 'function') {
      categoryTreeRef.value.setCurrentKey(null)
    }
  }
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

// 业务类型 Tab 切换已改为使用 watch 监听 activeBusinessTypeCode 的变化
// 这样更可靠，避免 @tab-change 事件和 v-model 更新顺序问题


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




// 初始化表格行拖拽监听
const initTableRowDrag = () => {
  if (!showCategoryTree.value) return
  
  // 延迟执行，确保表格已经渲染
  setTimeout(() => {
    nextTick(() => {
      // 尝试多个选择器，因为 ProTable 的结构可能不同
      const tableEl = document.querySelector('.table-content .el-table__body-wrapper') || 
                      document.querySelector('.el-table__body-wrapper') ||
                      document.querySelector('.el-table__body')
      
      if (!tableEl) {
        console.warn('未找到表格元素，无法初始化拖拽功能')
        return
      }
      
      // 移除旧的监听器
      const oldRows = tableEl.querySelectorAll('.el-table__row')
      oldRows.forEach((row) => {
        const rowEl = row as HTMLElement
        rowEl.draggable = false
        rowEl.removeEventListener('dragstart', handleTableRowDragStart as EventListener)
        rowEl.removeEventListener('dragend', handleTableRowDragEnd as EventListener)
      })
      
      // 添加新的监听器并设置 draggable
      const rows = tableEl.querySelectorAll('.el-table__row')
      rows.forEach((row, index) => {
        const rowEl = row as HTMLElement
        // 关键：设置 draggable 属性为 true
        rowEl.setAttribute('draggable', 'true')
        rowEl.draggable = true
        rowEl.style.cursor = 'move'
        rowEl.style.userSelect = 'none'
        
        // 尝试从 filteredEntities 中获取对应的实体数据并存储到 data 属性
        if (filteredEntities.value && filteredEntities.value.length > 0) {
          const findEntityByIndex = (nodes: any[], targetIndex: number, currentIndex: { value: number }): any => {
            for (const node of nodes) {
              if (currentIndex.value === targetIndex) {
                return node
              }
              currentIndex.value++
              if (node.children && node.children.length > 0) {
                const found = findEntityByIndex(node.children, targetIndex, currentIndex)
                if (found) return found
              }
            }
            return null
          }
          
          const currentIndex = { value: 0 }
          const entity = findEntityByIndex(filteredEntities.value, index, currentIndex)
          if (entity) {
            rowEl.setAttribute('data-row-data', JSON.stringify(entity))
            rowEl.setAttribute('data-row-key', String(entity.id))
          }
        }
        
        rowEl.addEventListener('dragstart', handleTableRowDragStart as EventListener, true)
        rowEl.addEventListener('dragend', handleTableRowDragEnd as EventListener, true)
      })
      
      // console.log(`已为 ${rows.length} 行添加拖拽功能`)
    })
  }, 100)
}

// 处理表格行拖拽开始
const handleTableRowDragStart = (event: DragEvent) => {
  console.log('拖拽开始', event)
  const target = event.target as HTMLElement
  const rowEl = target.closest('.el-table__row') as HTMLElement
  
  if (!rowEl) {
    console.warn('未找到行元素')
    event.preventDefault()
    return
  }
  
  // 尝试从 data 属性获取实体数据（如果 ProTable 设置了的话）
  const rowDataStr = rowEl.getAttribute('data-row-data')
  let entity: any = null
  
  if (rowDataStr) {
    try {
      entity = JSON.parse(rowDataStr)
    } catch (e) {
      console.warn('解析行数据失败', e)
    }
  }
  
  // 如果没找到，尝试从 row-key 属性获取实体ID
  if (!entity) {
    const rowKey = rowEl.getAttribute('data-row-key') || 
                   rowEl.getAttribute('row-key') ||
                   rowEl.getAttribute('data-key')
    
    if (rowKey) {
      // 通过 row-key 查找实体
      const findEntityById = (nodes: any[], id: string | number): any => {
        for (const node of nodes) {
          if (String(node.id) === String(id)) {
            return node
          }
          if (node.children && node.children.length > 0) {
            const found = findEntityById(node.children, id)
            if (found) return found
          }
        }
        return null
      }
      entity = findEntityById(filteredEntities.value, rowKey)
    }
  }
  
  // 如果通过 row-key 没找到，尝试通过行索引查找
  if (!entity) {
    const tbody = rowEl.closest('tbody')
    if (tbody) {
      const allRows = Array.from(tbody.querySelectorAll('.el-table__row'))
      const rowIndex = allRows.indexOf(rowEl)
      
      // 从 filteredEntities 中获取对应的实体数据
      const findEntityByIndex = (nodes: any[], index: number, currentIndex: { value: number }): any => {
        for (const node of nodes) {
          if (currentIndex.value === index) {
            return node
          }
          currentIndex.value++
          if (node.children && node.children.length > 0) {
            const found = findEntityByIndex(node.children, index, currentIndex)
            if (found) return found
          }
        }
        return null
      }
      
      const currentIndex = { value: 0 }
      entity = findEntityByIndex(filteredEntities.value, rowIndex, currentIndex)
    }
  }
  
  if (entity && entity.modelId) {
    console.log('找到实体，开始拖拽:', entity.name, '模型ID:', entity.modelId)
    handleEntityDragStart(entity)
    event.dataTransfer!.effectAllowed = 'move'
    event.dataTransfer!.setData('text/plain', JSON.stringify(entity))
    rowEl.classList.add('dragging')
  } else {
    // 如果没有 modelId 或找不到实体，阻止拖拽
    console.warn('无法拖拽:', !entity ? '未找到实体' : '实体没有 modelId', entity)
    event.preventDefault()
    event.stopPropagation()
  }
}

// 处理表格行拖拽结束
const handleTableRowDragEnd = (event: DragEvent) => {
  const target = event.target as HTMLElement
  const rowEl = target.closest('.el-table__row') as HTMLElement
  if (rowEl) {
    rowEl.classList.remove('dragging')
  }
  handleEntityDragEnd()
}

// 监听 filteredEntities 变化，重新初始化拖拽
watch(
  () => filteredEntities.value,
  () => {
    if (showCategoryTree.value && filteredEntities.value.length > 0) {
      initTableRowDrag()
    }
  },
  { deep: true, immediate: false }
)

// 监听实体列表加载状态，数据加载完成后初始化拖拽
watch(
  () => entityLoading.value,
  (isLoading) => {
    if (!isLoading && showCategoryTree.value && filteredEntities.value.length > 0) {
      initTableRowDrag()
    }
  }
)

// 监听业务类型切换（使用 watch 而不是 @tab-change，避免事件触发顺序问题）
const isSwitchingBusinessType = ref(false)
watch(
  () => activeBusinessTypeCode.value,
  async (newCode, oldCode) => {
    // 防止初始化时触发
    if (!oldCode || !newCode) {
      return
    }
    
    // 防止重复触发
    if (isSwitchingBusinessType.value) {
      return
    }
    
    // 检查值是否真的有变化
    if (newCode === oldCode) {
      return
    }
    
    console.log('业务类型Tab切换（watch）：', oldCode, '->', newCode)
    
    // 设置切换标志，防止重复触发
    isSwitchingBusinessType.value = true
    
    try {
      // 清除模型信息和字段缓存（不同业务类型的模型不同）
      modelInfoCache.value = {}
      modelFieldsCache.value = {}
      
      // 清除左侧分类树的选中样式（不影响右侧数据）
      if (categoryTreeRef.value && typeof categoryTreeRef.value.setCurrentKey === 'function') {
        categoryTreeRef.value.setCurrentKey(null)
      }

      console.log('业务类型Tab切换：仅加载左侧树，不影响右侧数据')

      // 仅重新加载左侧分类树，不影响右侧数据
      if (showCategoryTree.value) {
        // 先加载左侧树专用的模型列表，再加载分类树（分类树依赖模型列表）
        // 注意：这里加载的模型列表仅用于构建左侧树，不会影响右侧的业务类型和操作
        console.log('业务类型Tab切换：开始加载左侧树模型列表')
        await loadLeftTreeModelList()
        console.log('业务类型Tab切换：左侧树模型列表加载完成，开始加载分类树')
        await loadCategoryTree()
        console.log('业务类型Tab切换：分类树加载完成')
      }
      
      // 不修改右侧的任何数据：
      // - 不重置 selectedCategoryId、selectedModelId（保持右侧的筛选状态）
      // - 不修改 entityList（保持右侧的实体列表）
      // - 不修改 entityQueryParams（保持右侧的查询条件）
      // - 不修改 currentBusinessType（保持右侧的业务类型）
      
      console.log('业务类型Tab切换：完成（仅更新左侧树）')
    } catch (error: any) {
      console.error('业务类型Tab切换失败', error)
      ElMessage.error('切换业务类型失败：' + (error?.message || '未知错误'))
    } finally {
      // 重置切换标志
      isSwitchingBusinessType.value = false
    }
  },
  { immediate: false }
)

// 初始化
onMounted(async () => {
  // 检查业务类型是否有值
  if (!currentBusinessType.value) {
    console.warn('业务类型未设置，无法加载数据。当前路由信息:', route.meta)
    ElMessage.warning('业务类型未设置，请检查路由参数')
    return
  }
  
  // 初始化激活业务类型为当前路由携带的业务类型
  activeBusinessTypeCode.value = String(currentBusinessType.value)

  console.log('初始化，业务类型:', currentBusinessType.value)
  console.log('是否显示分类树:', showCategoryTree.value)
  
  // 加载当前业务类型的关联业务
  await loadBusinessRelations()
  
  // 根据路由参数决定是否加载分类树
  // 注意：需要先加载模型列表，再加载分类树（因为分类树会合并模型数据）
  const loadPromises = [
    // loadTemplateModelTree()
  ]
  
  // 加载右侧操作使用的模型列表（始终使用当前业务类型）
  await loadModelList()
  
  // 如果需要显示分类树，先加载左侧树专用的模型列表，再加载分类树
  if (showCategoryTree.value) {
    await loadLeftTreeModelList() // 先加载左侧树专用的模型列表
    await loadCategoryTree() // 再加载分类树（会合并模型）
  }

  // 首次进入页面默认拉取实体列表（不传 modelId 也能加载）
  await loadEntityList()
  
  // 初始化表格行拖拽（延迟执行，确保表格已渲染）
  if (showCategoryTree.value) {
    // 使用 setTimeout 确保 DOM 已更新
    setTimeout(() => {
      initTableRowDrag()
    }, 300)
  }
})

// ==================== 实体拖拽到分类功能 ====================

// 左侧树模型节点拖拽开始
const handleTreeNodeDragStart = (event: DragEvent, nodeData: any) => {
  if (!nodeData?.isModel || !nodeData.originalModelId) return
  console.log('开始拖拽模型节点，nodeData:', nodeData)
  console.log('模型节点的categoryId:', nodeData.categoryId)
  draggedModelNode.value = nodeData
  draggedEntity.value = null // 保证两种拖拽互斥
  dragOverCategoryId.value = null
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', JSON.stringify({ type: 'model', modelId: nodeData.originalModelId }))
  }
}

// 左侧树模型节点拖拽结束
const handleTreeNodeDragEnd = (_event?: DragEvent, _nodeData?: any) => {
  draggedModelNode.value = null
  dragOverCategoryId.value = null
}

// 实体拖拽开始（通过监听 ProTable 的行拖拽事件）
const handleEntityDragStart = (entity: any) => {
  if (!entity || !entity.modelId) {
    console.warn('实体数据无效或没有 modelId，无法拖拽')
    return
  }
  draggedEntity.value = entity
  console.log('开始拖拽实体:', entity.name, '模型ID:', entity.modelId)
}

// 实体拖拽结束
const handleEntityDragEnd = () => {
  draggedEntity.value = null
  dragOverCategoryId.value = null
}

// 分类树节点拖拽悬停处理
const handleCategoryTreeDragOver = (event: DragEvent, nodeData: any) => {
  if (!draggedEntity.value && !draggedModelNode.value) return
  
  // 分类节点（非模型）均可作为绑定目标
  if (nodeData && !nodeData.isModel) {
    event.preventDefault()
    event.stopPropagation()
    dragOverCategoryId.value = nodeData.id
    
    const treeNode = event.currentTarget as HTMLElement
    if (treeNode) {
      treeNode.classList.add('drag-over-category')
    }
  }
}

// 分类树节点拖拽离开
const handleCategoryTreeDragLeave = (event: DragEvent, nodeData: any) => {
  const treeNode = event.currentTarget as HTMLElement
  if (treeNode) {
    treeNode.classList.remove('drag-over-category')
  }
  
  // 延迟清除悬停状态，避免快速移动时闪烁
  setTimeout(() => {
    if (dragOverCategoryId.value === nodeData?.id) {
      dragOverCategoryId.value = null
    }
  }, 100)
}

// 分类树节点放置（实体拖拽到分类）
const handleCategoryTreeDrop = async (event: DragEvent, nodeData: any) => {
  // 在函数开始时就保存引用，避免后续被清空
  const savedDraggedModelNode = draggedModelNode.value
  const savedDraggedEntity = draggedEntity.value
  
  if (!savedDraggedEntity && !savedDraggedModelNode) {
    return
  }
  
  event.preventDefault()
  event.stopPropagation()
  
  const treeNode = event.currentTarget as HTMLElement
  if (treeNode) {
    treeNode.classList.remove('drag-over-category')
  }
  
  // 不允许拖拽到模型节点，分类节点均可绑定
  if (!nodeData || nodeData.isModel) {
    ElMessage.warning('不能拖拽到模型节点')
    draggedEntity.value = null
    draggedModelNode.value = null
    dragOverCategoryId.value = null
    return
  }
  
  // 判断是拖动模型节点还是拖动实体（使用保存的引用）
  const isDraggingModel = !!savedDraggedModelNode
  
  // 检查实体是否有 modelId
  const modelId = savedDraggedEntity?.modelId || savedDraggedModelNode?.originalModelId
  if (!modelId) {
    ElMessage.warning('该实体没有关联模型，无法绑定分类')
    draggedEntity.value = null
    draggedModelNode.value = null
    dragOverCategoryId.value = null
    return
  }
  
  // 保存实体引用，避免在异步操作中被清空
  const entityToBind = savedDraggedEntity || savedDraggedModelNode
  const targetCategoryId = nodeData.id
  const targetCategoryName = nodeData.name
  const bindingModelId = modelId
  
  try {
    // 先获取完整的模型数据
    const modelDetailRes = await BusinessModelApi.getBusinessModel(bindingModelId)
    const modelDetail = modelDetailRes?.data || modelDetailRes || {}
    
    // 支持 categoryIds 数组，兼容旧的 categoryId
    const currentCategoryIds = modelDetail.categoryIds || (modelDetail.categoryId ? [modelDetail.categoryId] : [])
    
    console.log('拖动模型节点 - 判断结果:', isDraggingModel)
    console.log('拖动模型节点 - savedDraggedModelNode:', savedDraggedModelNode)
    
    // 如果是拖动模型节点，移除源分类，保留其他分类，添加目标分类
    // 如果是拖动实体，使用增量添加模式（保留原有分类，添加新分类）
    let newCategoryIds: (number | string)[]
    let replaceCategories = false
    
    if (isDraggingModel) {
      // 拖动模型：移除源分类，保留其他分类，添加目标分类
      const sourceCategoryId = savedDraggedModelNode?.categoryId
      
      console.log('拖动模型节点 - 源分类ID:', sourceCategoryId)
      console.log('拖动模型节点 - savedDraggedModelNode:', savedDraggedModelNode)
      console.log('拖动模型节点 - 当前分类IDs:', currentCategoryIds)
      console.log('拖动模型节点 - 目标分类ID:', targetCategoryId)
      
      // 如果目标分类已存在，提示并返回
      if (currentCategoryIds.includes(targetCategoryId)) {
        ElMessage.info('该模型已绑定到该分类')
        draggedEntity.value = null
        draggedModelNode.value = null
        dragOverCategoryId.value = null
        return
      }
      
      // 从当前分类列表中移除源分类，保留其他分类
      // 确保类型一致，都转换为数字进行比较
      let updatedCategoryIds: (number | string)[]
      
      if (sourceCategoryId !== undefined && sourceCategoryId !== null) {
        // 如果源分类ID存在，则移除它
        // 统一转换为数字进行比较，避免类型不匹配
        const sourceIdNum = Number(sourceCategoryId)
        updatedCategoryIds = currentCategoryIds.filter(
          id => {
            const idNum = Number(id)
            const shouldKeep = idNum !== sourceIdNum
            if (!shouldKeep) {
              console.log(`移除源分类ID: ${sourceIdNum} (匹配到 ${idNum})`)
            }
            return shouldKeep
          }
        )
      } else {
        // 如果源分类ID不存在，保留所有现有分类
        console.warn('源分类ID不存在，保留所有现有分类')
        updatedCategoryIds = [...currentCategoryIds]
      }
      
      console.log('拖动模型节点 - 移除源分类后的分类IDs:', updatedCategoryIds)
      
      // 添加目标分类（如果不存在）
      if (!updatedCategoryIds.includes(targetCategoryId)) {
        updatedCategoryIds.push(targetCategoryId)
      }
      
      console.log('拖动模型节点 - 最终分类IDs:', updatedCategoryIds)
      
      newCategoryIds = updatedCategoryIds
      replaceCategories = true
    } else {
      // 拖动实体：增量添加，保留原有分类
      if (currentCategoryIds.includes(targetCategoryId)) {
        ElMessage.info('该实体的模型已绑定到该分类')
        draggedEntity.value = null
        draggedModelNode.value = null
        dragOverCategoryId.value = null
        return
      }
      newCategoryIds = [...currentCategoryIds, targetCategoryId]
      replaceCategories = false
    }
    
    // 构建完整的更新数据
    const updateData = {
      id: bindingModelId,
      name: modelDetail.name || '',
      businessTypeCode: modelDetail.businessTypeCode || currentBusinessType.value,
      description: modelDetail.description || '',
      status: modelDetail.status !== undefined ? modelDetail.status : 1,
      categoryIds: newCategoryIds,  // 使用更新后的 categoryIds 数组
      replaceCategories: replaceCategories  // 拖动模型时完全替换，拖动实体时增量添加
    }
    
    // 调用接口更新模型的分类绑定
    await BusinessModelApi.updateBusinessModel(updateData)
    const displayName = entityToBind?.name || modelDetail?.name || '该模型'
    ElMessage.success(`已将实体/模型"${displayName}"绑定到分类"${targetCategoryName}"`)
    
    // 刷新模型列表和实体列表（右侧和左侧都需要刷新）
    await loadModelList()
    if (showCategoryTree.value) {
      await loadLeftTreeModelList()
      // 刷新分类树（会重新合并模型数据）
      await loadCategoryTree()
    }
    await loadEntityList(selectedModelId.value, selectedCategoryId.value)
    
    // 更新选中状态（如果当前选中的分类就是目标分类）
    if (selectedCategoryId.value === targetCategoryId) {
      selectedCategoryName.value = targetCategoryName
    }
  } catch (error: any) {
    console.error('绑定分类失败', error)
    ElMessage.error('绑定分类失败：' + (error?.message || '未知错误'))
  } finally {
    draggedEntity.value = null
    draggedModelNode.value = null
    dragOverCategoryId.value = null
  }
}

// 解除模型与当前分类的绑定（单个解绑）
const handleUnbindModel = async (modelData: any) => {
  if (!modelData || !modelData.originalModelId) {
    ElMessage.warning('模型数据无效')
    return
  }
  
  // 获取当前分类ID（从树节点数据中获取）
  const currentCategoryId = modelData.categoryId
  if (!currentCategoryId) {
    ElMessage.warning('无法获取当前分类信息')
    return
  }
  
  try {
    // 确认解除绑定
    await ElMessageBox.confirm(
      `确定要解除模型"${modelData.name}"与当前分类的绑定吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    // 获取完整的模型数据
    const modelDetailRes = await BusinessModelApi.getBusinessModel(modelData.originalModelId)
    const modelDetail = modelDetailRes?.data || modelDetailRes || {}
    
    // 支持 categoryIds 数组，兼容旧的 categoryId
    const currentCategoryIds = modelDetail.categoryIds || (modelDetail.categoryId ? [modelDetail.categoryId] : [])
    
    // 从 categoryIds 数组中移除当前分类ID
    const newCategoryIds = currentCategoryIds.filter(id => String(id) !== String(currentCategoryId))
    
    // 构建更新数据
    const updateData = {
      id: modelData.originalModelId,
      name: modelDetail.name || modelData.name || '',
      businessTypeCode: modelDetail.businessTypeCode || currentBusinessType.value,
      description: modelDetail.description || '',
      status: modelDetail.status !== undefined ? modelDetail.status : 1,
      categoryIds: newCategoryIds,  // 使用更新后的 categoryIds 数组
      replaceCategories: true  // 设置为 true 表示完全替换，而不是增量添加
    }
    
    // 调用接口解除绑定
    await BusinessModelApi.updateBusinessModel(updateData)
    ElMessage.success(`已解除模型"${modelData.name}"与分类的绑定`)
    
    // 刷新模型列表和分类树（右侧和左侧都需要刷新）
    await loadModelList()
    if (showCategoryTree.value) {
      await loadLeftTreeModelList()
      await loadCategoryTree()
    }
    
    // 如果当前选中的是该模型，清除选中状态
    if (selectedModelId.value === modelData.originalModelId) {
      selectedModelId.value = null
    }
    
    // 刷新实体列表
    await loadEntityList(selectedModelId.value, selectedCategoryId.value)
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('解除绑定失败', error)
      ElMessage.error('解除绑定失败：' + (error?.message || '未知错误'))
    }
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

// 头部标题区域样式
.header-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  
  .header-title-left {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: nowrap;
    
    &.search-expanded {
      .add-category-btn {
        .btn-text {
          display: none;
        }
        
        .mr-4px {
          margin-right: 0;
        }
      }
    }
  }
  
  .category-search-wrapper {
    display: flex;
    align-items: center;
    height: 32px; // 与按钮高度一致（size="small" 的按钮高度）

    .category-search-input {
      width: 0;
      overflow: hidden;
      transition: width 0.25s ease;
      margin-right: 8px;
    }

    &.is-expanded {
      .category-search-input {
        width: 200px;
      }
    }
  }
}

// 分割线节点样式
:deep(.category-tree-with-divider) {
  // 隐藏分割线节点的展开图标
  .el-tree-node__content {
    .tree-divider {
      width: 100%;
      pointer-events: none;
      padding: 8px 0;
      margin-left: -8px;
      
      .divider-line {
        width: calc(100% + 16px);
        height: 1px;
        background-color: #e4e7ed;
        margin: 0;
      }
    }
    
    // 如果包含分割线，调整样式
    &:has(.tree-divider) {
      padding-left: 8px !important;
      height: auto !important;
      min-height: auto !important;
      
      .el-tree-node__expand-icon {
        display: none !important;
      }
      
      .el-tree-node__label {
        width: 100% !important;
        padding: 0 !important;
      }
    }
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
      
      // 模型节点的解除绑定样式
      &.model-unbind-action {
        .unbind-text {
          color: #f56c6c;
          font-size: 12px;
          cursor: pointer;
          padding: 2px 4px;
          border-radius: 2px;
          transition: all 0.2s ease;
          
          &:hover {
            background-color: #fef0f0;
            color: #f56c6c;
          }
        }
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

// Tooltip 内容换行样式
:deep(.el-tooltip__popper) {
  .tooltip-content {
    max-width: 300px;
    line-height: 1.8;
    
    .tooltip-field-item {
      display: block;
      margin-bottom: 4px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      
      &:last-child {
        margin-bottom: 0;
      }
      
      .tooltip-field-label {
        color: #909399;
        margin-right: 4px;
      }
      
      .tooltip-field-value {
        color: #ffffff;
      }
      
      .tooltip-field-unit {
        color: #c0c4cc;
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

// 拖拽相关样式
:deep(.el-table__row) {
  &.dragging {
    opacity: 0.5;
    cursor: move;
  }
}

.tree-node-content {
  &.drag-over-category {
    background-color: #e6f7ff;
    border: 1px dashed #1890ff;
    border-radius: 4px;
  }
  
  &.is-model-node {
    &:hover {
      background-color: #f5f7fa;
    }
  }
}

// 业务类型提示框样式
.business-type-tip {
  margin-top: 16px;
  padding: 12px;
  background-color: #f5f7fa;
  border-radius: 4px;
  
  .tip-content {
    font-family: 'Courier New', monospace;
    font-size: 12px;
    line-height: 1.6;
    color: #606266;
    white-space: pre;
    word-break: break-all;
    
    .tip-line {
      margin: 0;
      padding: 0;
      white-space: pre;
    }
  }
}
</style>