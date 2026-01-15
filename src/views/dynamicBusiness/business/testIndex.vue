<template>
  <div class="test-index">
    <div class="category-container" v-if="viewMode !== 'list'" :class="{ 'full-width': viewMode === 'categoryOnly' }">
      <div class="search">
        <el-input v-model="categorySearchKeyword" placeholder="搜索分类" clearable size="small"
          @input="handleCategorySearch" @keyup.enter="handleCategorySearch">
          <template #prefix>
            <el-icon>
              <Search />
            </el-icon>
          </template>
        </el-input>
      </div>
      <div class="category" :class="{ 'is-collapsed': isRelatedBusinessActive }">
        <div class="category-title" :class="{ 'is-clickable': isRelatedBusinessActive }"
          @click="handleCategoryTitleClick">
          <span>
            <!-- <el-icon :style="{ transform:`${isRelatedBusinessActive ? 'rotate(-90deg)' : 'rotate(90deg)'}`, marginTop: '8px' }"><DArrowRight /></el-icon> -->
            分类
            <span style="font-size: 10px;color: #999;" v-if="isRelatedBusinessActive">
              点击展开
            </span></span>
          <span class="model-switch" v-if="!isRelatedBusinessActive">
            <span class="switch-label">显示模型</span>
            <el-switch v-model="showModel" />
            <el-button type="info" @click="openViewModeDialog" class="mr-4px" v-if="viewMode == 'categoryOnly'">
              视图模式
            </el-button>
          </span>
        </div>
        <div class="category-tree-wrapper" v-if="!isRelatedBusinessActive">
          <el-tree ref="categoryTreeRef" v-if="filteredCategoryTree && filteredCategoryTree.length > 0" :data="filteredCategoryTree"
            :props="{ children: 'children', label: 'name' }" :default-expand-all="true" :expand-on-click-node="false"
            :highlight-current="true" node-key="id" @node-click="handleCategoryNodeClick" class="category-tree">
            <template #default="{ node, data }">
              <div class="tree-node-content" :class="{ 'drag-over-category': dragOverCategoryId === data.id }"
                :draggable="data.isModel" @dragstart="handleModelNodeDragStart($event, data)"
                @dragend="handleModelNodeDragEnd($event, data)"
                @dragover.prevent="handleCategoryTreeDragOver($event, data)"
                @dragleave="handleCategoryTreeDragLeave($event, data)"
                @drop.prevent="handleCategoryTreeDrop($event, data)">
                <span class="node-label" :class="{ 'model-label': data.isModel }">
                  <el-tag v-if="data.isModel" type="primary" size="small" style="margin: 0;">
                    <i class="iconfont" style="font-size: 12px;margin-right: 4px;">&#xe615;</i>
                    {{ node.label }}
                  </el-tag>
                  <template v-else>
                    {{ node.label }}
                  </template>
                </span>
                <!-- 分类节点的操作图标（新增子节点、编辑、删除） -->
                <div
                  class="tree-node-actions category-actions"
                  @click.stop
                  v-if="!data.isModel"
                >
                  <el-icon
                    class="action-icon"
                    title="新增子节点"
                    @click.stop="handleAddChildCategory(data)"
                  >
                    <Plus />
                  </el-icon>
                  <el-icon
                    class="action-icon"
                    title="编辑"
                    @click.stop="handleEditCategory(data)"
                  >
                    <Edit />
                  </el-icon>
                  <el-icon
                    class="action-icon delete-icon"
                    title="删除"
                    @click.stop="handleDeleteCategory(data)"
                  >
                    <Delete />
                  </el-icon>
                </div>
                <!-- 模型节点的解除绑定操作（未分组模型不显示） -->
                <div
                  class="tree-node-actions model-unbind-action"
                  @click.stop
                  v-if="data.isModel && data.categoryId"
                >
                  <span class="unbind-text" @click.stop="handleUnbindModel(data)" title="解除绑定">
                    解除绑定
                  </span>
                </div>
              </div>
            </template>
          </el-tree>
          <el-empty v-else :description="categorySearchKeyword ? '未找到匹配的分类' : '暂无分类数据'" :image-size="80" />
        </div>
      </div>
      <div v-if="viewMode !== 'categoryOnly' && relatedBusinessTypeList && relatedBusinessTypeList.length > 0"
        class="related-business" :class="{ 'is-expanded': isRelatedBusinessActive }">
        <div class="related-business-title">
          <span>关联业务（{{ relatedBusinessTypeList.length }}）</span>
          <span class="model-switch" v-if="isRelatedBusinessActive">
            <span class="switch-label">显示模型</span>
            <el-switch v-model="showRelatedModel" />
            <span class="switch-label" style="margin-left: 12px;">显示实体</span>
            <el-switch v-model="showRelatedEntity" />
          </span>
        </div>
        <div class="related-business-list" :class="{ 'is-expanded': isRelatedBusinessActive }">
          <div v-for="businessType in relatedBusinessTypeList"
            :key="businessType.id || businessType.targetBusinessTypeCode" class="related-business-item"
            :class="{ 'is-active': activeBusinessType === businessType.targetBusinessTypeCode }"
            @click="handleRelatedBusinessClick(businessType)">
            <div class="business-type-name">{{ businessType.targetBusinessTypeName }}</div>
            <div v-if="activeBusinessType === businessType.targetBusinessTypeCode" class="related-category-tree">
              <el-tree v-if="relatedBusinessTypecategoryTree && relatedBusinessTypecategoryTree.length > 0"
                :data="relatedBusinessTypecategoryTree" :props="{ children: 'children', label: 'name' }"
                :default-expand-all="true" :expand-on-click-node="false" :highlight-current="true" node-key="id"
                @node-click="handleRelatedCategoryNodeClick" class="category-tree">
                <template #default="{ node, data }">
                  <div class="tree-node-content" :class="{
                    'drag-over-entity': dragOverEntityId === data.originalEntityId && data.isEntity,
                    'drag-over-category': dragOverCategoryId === data.id && !data.isEntity && !data.isModel
                  }" @dragover.prevent="handleRelatedCategoryTreeDragOver($event, data)"
                    @dragleave="handleRelatedCategoryTreeDragLeave($event, data)"
                    @drop.prevent="handleRelatedCategoryTreeDrop($event, data)">
                    <span class="node-label" :class="{ 'model-label': data.isModel, 'entity-label': data.isEntity }">
                      <el-tag v-if="data.isModel" type="primary" size="small" style="margin: 0;">
                        <i class="iconfont" style="font-size: 12px;margin-right: 4px;">&#xe615;</i>
                        {{ node.label }}
                      </el-tag>
                      <template v-else-if="data.isEntity">
                        <el-tag type="warning" size="small" style="margin: 0;">
                          <!-- <i class="iconfont" style="font-size: 12px;margin-right: 4px;">&#xe616;</i> -->
                          实体
                        </el-tag>
                        {{ node.label }}
                      </template>
                      <template v-else>
                        {{ node.label }}
                      </template>
                    </span>
                  </div>
                </template>
              </el-tree>
              <el-empty v-else description="暂无分类数据" :image-size="60" />
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="entity-container" v-if="viewMode !== 'categoryOnly'">
      <div class="proTableContentHeight">
        <!-- 搜索卡片 -->
        <el-card shadow="never" class="mb-16">
          <el-form ref="entitySearchFormRef" :inline="true" :model="entityQueryParams" class="search-form">
            <el-form-item label="实体名称" prop="name">
              <el-input v-model="entityQueryParams.name" placeholder="请输入实体名称" clearable
                @keyup.enter="handleEntitySearch" />
            </el-form-item>
            <el-form-item label="模型" prop="modelName">
              <el-input v-model="entityQueryParams.modelName" placeholder="请输入模型" clearable
                @keyup.enter="handleEntitySearch" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="handleEntitySearch">搜索</el-button>
              <el-button @click="handleEntityReset">重置</el-button>
            </el-form-item>
          </el-form>
        </el-card>

        <!-- 表格卡片 -->
        <el-card shadow="never" class="table-card">
          <template #header>
            <div class="card-header">
              <span>实体{{ isCategoryAndEntity&&!isRelatedBusinessActive ? '详情' : '列表' }}</span>
              <div>
                <el-button v-if="showViewAllButton" type="warning" @click="handleViewAll" class="mr-4px">
                  查看全部
                </el-button>
                <el-button type="info" @click="openViewModeDialog" class="mr-4px">
                  视图模式
                </el-button>
                <el-button type="primary" @click="handleOpenModelManage" class="mr-4px">
                  模型管理
                </el-button>
                <el-button type="primary" @click="handleCreateEntity">
                  <el-icon class="mr-4px">
                    <Plus />
                  </el-icon>
                  添加实体
                </el-button>
              </div>
            </div>
          </template>
          <el-table v-loading="entityLoading" :data="filteredEntities"
            :tree-props="{ children: 'children', hasChildren: 'hasChildren' }" :default-expand-all="true" row-key="id"
            border height="100%" style="width: 100%" v-if="!isCategoryAndEntity||isRelatedBusinessActive">
            <el-table-column prop="name" label="实体名称" min-width="150" show-overflow-tooltip>
              <template #default="{ row }">
                <div class="entity-name-cell">
                  <span class="entity-name-text">{{ row.name }}</span>
                  <el-tag v-if="row.modelId" type="primary" size="small" class="entity-model-tag">
                    <i class="iconfont" style="font-size: 12px; margin-right: 4px;">&#xe615;</i>
                    {{ getModelNameById(row.modelId) }}
                  </el-tag>
                  <span v-else class="entity-name-placeholder">—</span>
                </div>
              </template>
            </el-table-column>
            <template v-for="item in relatedBusinessTypeList" :key="item.id">
              <el-table-column :prop="item.targetBusinessTypeCode"
                v-if="activeBusinessType === item.targetBusinessTypeCode" :label="'关联的' + item.targetBusinessTypeName"
                min-width="150">
                <template #default="{ row }">
                  <div class="related-entities-cell" v-if="getRelatedBusinessTypeEntitie(row).length">
                    <div v-for="(relationInfo, index) in getRelatedBusinessTypeEntitie(row)" :key="index"
                      class="related-entity-item">
                      <el-popover :visible="getPopoverVisible(relationInfo, row)" placement="right" :width="400"
                        trigger="manual" popper-class="related-entity-popover" :popper-options="{ strategy: 'fixed' }"
                        @update:visible="(val) => setPopoverVisible(relationInfo, row, val)">
                        <template #reference>
                          <span class="related-entity-name" @click.stop="handleRelatedEntityClick(relationInfo, row)">
                            {{ relationInfo.name }}
                          </span>
                        </template>
                        <div v-loading="relatedEntityDetailLoading" class="detail-content">
                          <div v-if="relatedEntityDetail" class="detail-info">
                            <div class="detail-name">{{ relatedEntityDetail.name || '-' }}</div>
                            <div v-if="relatedEntityDetail.categoryName" class="detail-category">
                              <span class="detail-label">分类：</span>
                              <span>{{ relatedEntityDetail.categoryName }}</span>
                            </div>
                            <div v-if="relatedEntityDetail.modelFields && relatedEntityDetail.modelFields.length > 0"
                              class="detail-fields">
                              <el-row :gutter="8">
                                <el-col :span="12" v-for="field in relatedEntityDetail.modelFields"
                                  :key="field.field.id">
                                  <div class="detail-field-item">
                                    <span class="field-label">{{ field.field.name }}：</span>
                                    <span class="field-value">
                                      <template
                                        v-if="getRelatedEntityFieldValue(relatedEntityDetail, field.field.id) !== null && getRelatedEntityFieldValue(relatedEntityDetail, field.field.id) !== undefined">
                                        {{ formatRelatedEntityFieldValue(field,
                                          getRelatedEntityFieldValue(relatedEntityDetail, field.field.id)) }}
                                        <span v-if="getFieldUnit(field.field)" class="unit-text">{{
                                          getFieldUnit(field.field) }}</span>
                                      </template>
                                      <span v-else>-</span>
                                    </span>
                                  </div>
                                </el-col>
                              </el-row>
                            </div>
                          </div>
                        </div>
                      </el-popover>
                    </div>
                  </div>
                  <span v-else>—</span>
                </template>
              </el-table-column>
            </template>
            <el-table-column label="操作" width="300" align="center" fixed="right">
              <template #default="{ row }">
                <el-button type="primary" link size="small" @click="handleViewEntity(row)">
                  <el-icon class="mr-4px">
                    <Document />
                  </el-icon>
                  详情
                </el-button>
                <el-button type="primary" link size="small" @click="handleEditEntity(row)">
                  <el-icon class="mr-4px">
                    <Edit />
                  </el-icon>
                  编辑
                </el-button>
                <el-button type="danger" link size="small" @click="handleDeleteEntity(row)">
                  <el-icon class="mr-4px">
                    <Delete />
                  </el-icon>
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          <!-- 分页 -->
          <div class="pagination-wrap" v-if="!isCategoryAndEntity||isRelatedBusinessActive">
            <el-pagination background :layout="'total, sizes, prev, pager, next, jumper'" :total="entityTotal"
              :page-size="entityQueryParams.pageSize" :page-sizes="[10, 20, 50, 100]"
              :current-page="entityQueryParams.pageNo" @size-change="handleEntityPageSizeChange"
              @current-change="handleEntityPageChange" />
          </div>
          
          <div v-if="isCategoryAndEntity&&!isRelatedBusinessActive" class="categoryAndEntityBoxClass" v-loading="categoryEntityDetailLoading">
            <el-empty v-if="!categoryEntityDetail" description="点击左侧分类加载实体数据" :image-size="60" />
            <div v-else class="entity-detail-wrapper">
              <div class="detail-header">
                <div class="detail-title">
                  <span class="detail-name">{{ categoryEntityDetail.name || '未命名实体' }}</span>
                  <!-- <el-tag
                    v-if="categoryEntityDetail.modelName"
                    type="info"
                    size="small"
                    class="ml-8"
                  >
                    {{ categoryEntityDetail.modelName }}
                  </el-tag> -->
                </div>
                <el-tag
                  v-if="categoryEntityDetail.status !== undefined && categoryEntityDetail.status !== null"
                  :type="categoryEntityDetail.status === 1 ? 'success' : 'info'"
                  size="small"
                >
                  {{ categoryEntityDetail.status === 1 ? '启用' : '禁用' }}
                </el-tag>
              </div>

              <div class="basic-info-wrapper">
                <el-descriptions
                  :column="2"
                  border
                  size="small"
                  class="basic-info"
                >
                  <el-descriptions-item label="实体名称">
                    {{ categoryEntityDetail.name || '-' }}
                  </el-descriptions-item>
                  <el-descriptions-item label="模型">
                    {{ categoryEntityDetail.modelName || categoryEntityDetail.entityModelId || '未关联模型' }}
                  </el-descriptions-item>
                  <el-descriptions-item
                    v-for="(value, fieldId) in getParsedCustomFields(categoryEntityDetail.customFields)"
                    :key="fieldId"
                    :label="getCategoryEntityFieldName(categoryEntityDetail, fieldId)"
                  >
                    {{ formatCategoryEntityFieldValue(value) }}
                    <span v-if="getCategoryEntityFieldUnit(categoryEntityDetail, fieldId)" class="field-unit">
                      {{ getCategoryEntityFieldUnit(categoryEntityDetail, fieldId) }}
                    </span>
                  </el-descriptions-item>
                </el-descriptions>
              </div>
            </div>
          </div>
        </el-card>
      </div>
    </div>

    <!-- 业务实体创建/编辑抽屉（列表模式的实体） -->
    <BusinessEntityDrawer
      ref="businessEntityDrawerRef"
      :default-business-type-code="currentBusinessType"
      :model-list="modelList"
      :showCategoryTree="showCategoryTree"
      @success="handleEntitySaveSuccess"
    />

    <!-- 实体分类 isEntity=true 时使用的 easyIndex 抽屉 -->
    <EasyEntityDrawer
      ref="easyEntityDrawerRef"
      :default-business-type-code="currentBusinessType"
      :show-category="true"
      :isEasyIndex="true"
      @success="handleEasyEntitySaveSuccess"
    />

    <!-- 业务实体详情抽屉 -->
    <BusinessEntityDetailDrawer ref="businessEntityDetailDrawerRef" :showCategoryTree="showCategoryTree" />

    <!-- 选择设备类型弹窗 -->
    <DeviceTypeSelectDialog
      ref="deviceTypeSelectDialogRef"
      :business-type-code="currentBusinessType"
      @select="handleDeviceTypeSelect"
    />

    <!-- 模型管理抽屉 -->
    <ModelManageDrawer
      ref="modelManageDrawerRef"
      :current-business-type="currentBusinessType"
      @close="handleModelManageDrawerClose"
    />

    <!-- 视图模式选择弹窗 -->
    <el-dialog v-model="viewModeDialogVisible" title="选择展示模式" width="400px">
      <el-radio-group v-model="tempViewMode">
        <el-radio label="category">分类数据视图（左侧分类，右侧列表）</el-radio>
        <el-radio label="list">纯列表视图（只有列表）</el-radio>
        <el-radio label="categoryOnly">纯分类（只有分类，展示结构）</el-radio>
      </el-radio-group>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="viewModeDialogVisible = false">取 消</el-button>
          <el-button type="primary" @click="confirmViewMode">确 定</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 分类编辑/新增对话框 -->
    <el-dialog
      v-model="categoryDialogVisible"
      :title="categoryDialogMode === 'add' ? '新增子分类' : '编辑分类'"
      width="500px"
      destroy-on-close
    >
      <el-form :model="categoryForm" label-width="100px">
        <el-form-item label="分类名称" required>
          <el-input
            v-model="categoryForm.name"
            placeholder="请输入分类名称"
            clearable
          />
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="categoryForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入分类描述"
            clearable
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="categoryDialogVisible = false">取 消</el-button>
          <el-button type="primary" @click="handleSaveCategory" :loading="categorySaving">
            确 定
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, reactive, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Edit, Delete, Document, Search, Plus } from '@element-plus/icons-vue'
import * as CategoryApi from '@/api/system/category'
import * as BusinessEntityApi from '@/api/businessEntities'
import * as BusinessModelApi from '@/api/businessModels'
import { BusinessTypeRelationApi, type BusinessTypeRelationRespVO } from '@/api/system/businessType'
import BusinessEntityDrawer from './BusinessEntityDrawer.vue'
import BusinessEntityDetailDrawer from './BusinessEntityDetailDrawer.vue'
import DeviceTypeSelectDialog from './DeviceTypeSelectDialog.vue'
import ModelManageDrawer from './ModelManageDrawer.vue'
import EasyEntityDrawer from './easyEntityDrawer.vue'

const route = useRoute()

// 主业务的类型编码，不变
const currentBusinessType = computed(() => (route.meta as any)?.query?.query)
// const currentBusinessType = ref('task')
// const currentBusinessType = ref('Region')
// 当前选择的业务类型编码，可以切换
const activeBusinessType = ref<string>(currentBusinessType.value ? String(currentBusinessType.value) : '')

// 是否显示分类树（从路由参数中获取）
const routeQuery = computed(() => (route.meta as any)?.query || {})
const showCategoryTree = computed(() => routeQuery.value.showCategoryTree !== '0')

const isCategoryAndEntity = ref(false)

// 分类实体详情相关状态
const categoryEntityDetail = ref<any>(null)
const categoryEntityDetailLoading = ref(false)

// 是否点击了关联业务（用于隐藏分类树）
const isRelatedBusinessActive = computed(() => {
  return activeBusinessType.value && activeBusinessType.value !== String(currentBusinessType.value || '')
})

// 分类树（主业务）
const categoryTree = ref<any[]>([])
// 原始分类树（不包含模型节点）
const originalCategoryTree = ref<any[]>([])

// 分类搜索相关状态
const categorySearchKeyword = ref('')

// 关联的业务类型
const relatedBusinessTypeList = ref<BusinessTypeRelationRespVO[]>([])
// 当前关联业务加载的分类树
const relatedBusinessTypecategoryTree = ref<any[]>([])
// 关联业务的原始分类树（不包含模型和实体节点）
const originalRelatedBusinessCategoryTree = ref<any[]>([])
// 关联业务的模型列表
const relatedBusinessModelList = ref<any[]>([])
// 关联业务的实体列表
const relatedBusinessEntityList = ref<any[]>([])

// 模型列表（用于选择设备型号和右侧操作）
const modelList = ref<any[]>([])

// 是否显示模型开关
const showModel = ref<boolean>(false)
// 关联业务是否显示模型开关
const showRelatedModel = ref<boolean>(false)
// 关联业务是否显示实体开关
const showRelatedEntity = ref<boolean>(false)

// 实体列表
const entityList = ref<any[]>([])
const entityLoading = ref(false)
const entityTotal = ref(0)
const selectedCategoryId = ref<string | number | null>(null)
const selectedModelId = ref<string | number | null>(null)
const selectedRelatedEntityId = ref<string | number | null>(null) // 选中的关联实体ID（用于筛选）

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

// 抽屉引用
const businessEntityDrawerRef = ref<any>(null)
const businessEntityDetailDrawerRef = ref<any>(null)
const deviceTypeSelectDialogRef = ref<any>(null)
const modelManageDrawerRef = ref<any>(null)
const categoryTreeRef = ref<any>(null)
const easyEntityDrawerRef = ref<any>(null)

// isEntity 实体分类场景下新增实体时的状态
const isEntityCategoryCreateMode = ref(false)
const pendingEntityCategoryParentId = ref<string | number | null>(null)

// 拖拽相关状态
const draggedEntity = ref<any>(null) // 当前被拖拽的实体
const draggedModelNode = ref<any>(null) // 当前被拖拽的模型节点
const dragOverCategoryId = ref<string | number | null>(null) // 当前拖拽悬停的分类ID
const dragOverEntityId = ref<string | number | null>(null) // 当前拖拽悬停的实体ID（关联业务中的实体）

// 视图模式：
// category = 左侧分类 + 右侧列表
// list = 纯列表（只有列表）
// categoryOnly = 纯分类（只有分类结构）
const viewMode = ref<'category' | 'list' | 'categoryOnly'>('category')
const viewModeDialogVisible = ref(false)
const tempViewMode = ref<'category' | 'list' | 'categoryOnly'>('category')

// 分类编辑对话框相关
const categoryDialogVisible = ref(false)
const categoryDialogMode = ref<'add' | 'edit'>('add')
const categorySaving = ref(false)
const categoryForm = reactive({
  id: undefined as number | undefined,
  name: '',
  description: '',
  parentId: undefined as number | undefined
})

const openViewModeDialog = () => {
  tempViewMode.value = viewMode.value
  viewModeDialogVisible.value = true
}

const confirmViewMode = () => {
  viewMode.value = tempViewMode.value
  viewModeDialogVisible.value = false
}

// 搜索表单引用
const entitySearchFormRef = ref<any>(null)

// 是否显示查看全部按钮（当选中分类、模型或关联实体时显示）
const showViewAllButton = computed(() => {
  return selectedCategoryId.value !== null || selectedModelId.value !== null || selectedRelatedEntityId.value !== null
})

// 过滤后的分类树
const filteredCategoryTree = computed(() => {
  let tree = categoryTree.value || []

  if (categorySearchKeyword.value) {
    const keyword = categorySearchKeyword.value.toLowerCase()
    // 递归过滤树节点
    const filterTree = (nodes: any[]): any[] => {
      return nodes.map((node: any) => {
        // 模型节点只检查名称匹配
        if (node.isModel) {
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
  }
  if(tree.length > 0&&tree[0].isEntity) {
    isCategoryAndEntity.value = true
  }else{
    isCategoryAndEntity.value = false
  }
  console.log('isCategoryAndEntity', isCategoryAndEntity.value)
  return tree
})

// 根据目标实体ID获取相关联的实体ID列表
const getRelatedEntityIdsByTargetEntity = (targetEntityId: string | number): (string | number)[] => {
  if (!targetEntityId || !activeBusinessType.value) {
    return []
  }
  
  const relatedEntityIds: (string | number)[] = []
  
  // 从所有关联关系中查找与目标实体相关的实体
  // targetEntityId是关联业务中的实体ID，activeBusinessType.value是关联业务的业务类型编码
  // 需要找到与当前业务类型（currentBusinessType.value）中的哪些实体相关联
  allRelationsList.value.forEach((relation: any) => {
    // 如果关联业务中的实体是targetEntityId（目标实体），那么sourceEntityId就是当前业务类型的实体ID
    if (relation.targetBusinessTypeCode === activeBusinessType.value && 
        String(relation.targetEntityId) === String(targetEntityId) &&
        relation.sourceBusinessTypeCode === currentBusinessType.value) {
      relatedEntityIds.push(relation.sourceEntityId)
    }
    // 如果关联业务中的实体是sourceEntityId（源实体），那么targetEntityId就是当前业务类型的实体ID
    else if (relation.sourceBusinessTypeCode === activeBusinessType.value && 
             String(relation.sourceEntityId) === String(targetEntityId) &&
             relation.targetBusinessTypeCode === currentBusinessType.value) {
      relatedEntityIds.push(relation.targetEntityId)
    }
  })
  
  return [...new Set(relatedEntityIds)] // 去重
}

// 根据实体ID列表筛选实体
const filterEntitiesByIds = (nodes: any[], entityIds: (string | number)[]): any[] => {
  const result: any[] = []
  const idSet = new Set(entityIds.map(id => String(id)))
  
  for (const node of nodes) {
    const nodeId = String(node.id)
    const isMatch = idSet.has(nodeId)
    
    let filteredChildren: any[] = []
    if (node.children && Array.isArray(node.children) && node.children.length > 0) {
      filteredChildren = filterEntitiesByIds(node.children, entityIds)
    }
    
    if (isMatch || filteredChildren.length > 0) {
      const filteredNode = { ...node }
      if (filteredChildren.length > 0) {
        filteredNode.children = filteredChildren
      } else if (!isMatch) {
        filteredNode.children = filteredChildren
      }
      result.push(filteredNode)
    }
  }
  
  return result
}

// 过滤后的实体列表
const filteredEntities = computed(() => {
  let entities: any[] = [...entityList.value]

  // 如果选中了关联实体，筛选相关联的实体
  if (selectedRelatedEntityId.value) {
    const relatedEntityIds = getRelatedEntityIdsByTargetEntity(selectedRelatedEntityId.value)
    if (relatedEntityIds.length > 0) {
      entities = filterEntitiesByIds(entities, relatedEntityIds)
    } else {
      entities = [] // 如果没有关联的实体，返回空数组
    }
  }

  // 应用搜索过滤
  if (entityQueryParams.name || entityQueryParams.modelName ||
    (entityQueryParams.status !== undefined && entityQueryParams.status !== null)) {
    entities = filterTree(entities)
  }

  // 更新总数
  entityTotal.value = countTreeNodes(entities)

  return entities
})

// 递归过滤树形数据
const filterTree = (nodes: any[]): any[] => {
  const result: any[] = []

  for (const node of nodes) {
    let matches = true

    if (entityQueryParams.name) {
      const keyword = entityQueryParams.name.toLowerCase()
      if (!node.name?.toLowerCase().includes(keyword)) {
        matches = false
      }
    }

    if (entityQueryParams.modelName) {
      const keyword = entityQueryParams.modelName.toLowerCase()
      if (!node.modelName?.toLowerCase().includes(keyword)) {
        matches = false
      }
    }

    if (entityQueryParams.status !== undefined && entityQueryParams.status !== null) {
      if (node.status !== entityQueryParams.status) {
        matches = false
      }
    }

    let filteredChildren: any[] = []
    if (node.children && Array.isArray(node.children) && node.children.length > 0) {
      filteredChildren = filterTree(node.children)
    }

    if (matches || filteredChildren.length > 0) {
      const filteredNode = { ...node }
      if (filteredChildren.length > 0) {
        filteredNode.children = filteredChildren
      } else if (!matches) {
        filteredNode.children = filteredChildren
      }
      result.push(filteredNode)
    }
  }

  return result
}

// 计算树形数据的总数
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
const addModelsToCategoryTree = (treeData: any[], models: any[]) => {
  // 创建一个映射，key 是 categoryId，value 是该分类下的模型列表
  const categoryModelMap = new Map()
  // 收集没有分类ID的模型
  const ungroupedModels: any[] = []

  models.forEach(model => {
    // 支持 categoryIds 数组（多个分类）
    const categoryIds = model.categoryIds || (model.categoryId ? [model.categoryId] : [])

    if (categoryIds.length === 0) {
      // 没有分类ID的模型，添加到未分组列表
      const modelNode = {
        ...model,
        id: `model_${model.id}_ungrouped`, // 使用特殊前缀避免与分类ID冲突
        originalModelId: model.id, // 保存原始模型ID，方便后续使用
        name: model.name,
        isModel: true, // 标记为模型节点
        categoryId: null, // 没有分类
        children: undefined
      }
      ungroupedModels.push(modelNode)
    } else {
      categoryIds.forEach(categoryId => {
        if (categoryId) {
          if (!categoryModelMap.has(categoryId)) {
            categoryModelMap.set(categoryId, [])
          }

          // 构建模型节点
          const modelNode = {
            ...model,
            id: `model_${model.id}_${categoryId}`, // 使用特殊前缀避免与分类ID冲突
            originalModelId: model.id, // 保存原始模型ID，方便后续使用
            name: model.name,
            isModel: true, // 标记为模型节点
            categoryId: categoryId, // 保存当前分类ID
            children: undefined
          }

          categoryModelMap.get(categoryId).push(modelNode)
        }
      })
    }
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
      // 分离现有的分类节点、模型节点和实体节点
      const existingCategories = processedNode.children.filter((c: any) => !c.isModel && !c.isEntity)
      const existingModels = processedNode.children.filter((c: any) => c.isModel)
      const existingEntities = processedNode.children.filter((c: any) => c.isEntity)

      // 合并新模型和已有模型，去重（基于originalModelId）
      const allModels = [...existingModels, ...modelList].filter((model, index, self) =>
        index === self.findIndex((m) => m.originalModelId === model.originalModelId)
      )

      // 按照 分类 > 模型 > 实体 的顺序重新组合
      processedNode.children = [...existingCategories, ...allModels, ...existingEntities]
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

  let result = treeData.map(node => processNode(node))

  // 如果有未分组的模型，创建一个"未分组"节点
  if (ungroupedModels.length > 0) {
    const ungroupedNode = {
      id: 'ungrouped_models',
      name: '未分组',
      description: '',
      isUngrouped: true, // 标记为未分组节点
      children: ungroupedModels
    }
    result = [...result, ungroupedNode]
  }

  return result
}

// 将实体添加到模型节点下（当显示模型时使用）
const addEntitiesToModels = (treeData: any[], entities: any[]) => {
  if (!entities || entities.length === 0) {
    return treeData
  }

  // 创建一个映射，key 是 modelId，value 是该模型下的实体列表
  const modelEntityMap = new Map()

  // 递归遍历实体树，根据modelId将实体分组
  const collectEntitiesByModel = (entityList: any[]) => {
    entityList.forEach(entity => {
      const modelId = entity.modelId

      if (modelId) {
        if (!modelEntityMap.has(modelId)) {
          modelEntityMap.set(modelId, [])
        }

        // 构建实体节点（移除categoryId，只保留modelId）
        const processEntityNode = (entityNode: any): any => {
          // 创建一个新对象，排除categoryId字段
          const { categoryId, ...restEntity } = entityNode
          const processedEntity = {
            ...restEntity,
            id: `entity_${entityNode.id}_${modelId}`, // 使用特殊前缀避免与分类ID冲突
            originalEntityId: entityNode.id, // 保存原始实体ID，方便后续使用
            name: entityNode.name,
            isEntity: true, // 标记为实体节点
            modelId: modelId, // 保留modelId
            // 递归处理子实体
            children: entityNode.children && entityNode.children.length > 0
              ? entityNode.children.map((child: any) => processEntityNode(child))
              : undefined
          }
          return processedEntity
        }

        modelEntityMap.get(modelId).push(processEntityNode(entity))
      }

      // 递归处理子实体
      if (entity.children && entity.children.length > 0) {
        collectEntitiesByModel(entity.children)
      }
    })
  }

  collectEntitiesByModel(entities)

  // 递归处理树节点，将实体添加到对应模型的 children 中
  const processNode = (node: any): any => {
    const processedNode = { ...node }

    // 如果是模型节点，检查是否有对应的实体
    if (processedNode.isModel && processedNode.originalModelId && modelEntityMap.has(processedNode.originalModelId)) {
      const entityList = modelEntityMap.get(processedNode.originalModelId)
      if (!processedNode.children) {
        processedNode.children = []
      }
      // 合并新实体和已有实体，去重（基于originalEntityId）
      const existingEntities = processedNode.children.filter((c: any) => c.isEntity)
      const allEntities = [...existingEntities, ...entityList].filter((entity, index, self) =>
        index === self.findIndex((e) => e.originalEntityId === entity.originalEntityId)
      )
      // 模型节点下只有实体，不需要排序
      processedNode.children = allEntities
    }

    // 递归处理子节点
    if (processedNode.children && processedNode.children.length > 0) {
      processedNode.children = processedNode.children.map((child: any) => {
        // 如果是模型节点，递归处理以添加实体
        if (child.isModel) {
          return processNode(child)
        }
        // 如果是实体节点，直接返回
        if (child.isEntity) {
          return child
        }
        // 否则递归处理分类节点
        return processNode(child)
      })
    }

    return processedNode
  }

  return treeData.map(node => processNode(node))
}

// 将实体数据添加到分类树中（当不显示模型时，实体添加到分类下）
// useModelCategoryOnly=true 时，仅通过 modelId 的分类放置实体，忽略实体自带的 categoryId
const addEntitiesToCategoryTree = (treeData: any[], entities: any[], models: any[] = [], useModelCategoryOnly = false) => {
  if (!entities || entities.length === 0) {
    return treeData
  }

  // 创建modelId到模型的映射，方便快速查找
  const modelMap = new Map()
  models.forEach(model => {
    if (model.id) {
      modelMap.set(model.id, model)
    }
  })

  // 创建一个映射，key 是 categoryId，value 是该分类下的实体列表
  const categoryEntityMap = new Map()

  // 递归遍历实体树，通过modelId找到模型，然后根据模型的分类ID将实体添加到对应分类
  const collectEntitiesByCategory = (entityList: any[]) => {
    entityList.forEach(entity => {
      // 通过实体的modelId找到对应的模型
      const modelId = entity.modelId
      let categoryIds: (string | number)[] = []

      if (modelId && modelMap.has(modelId)) {
        const model = modelMap.get(modelId)
        // 获取模型的分类ID（支持categoryIds数组或单个categoryId）
        categoryIds = model.categoryIds || (model.categoryId ? [model.categoryId] : [])
      }

      // 当未要求强制使用模型分类时，才使用实体自带的categoryId作为备选
      if (!useModelCategoryOnly && categoryIds.length === 0 && entity.categoryId) {
        categoryIds = [entity.categoryId]
      }

      // 将实体添加到对应的分类下
      categoryIds.forEach(categoryId => {
        if (categoryId) {
          if (!categoryEntityMap.has(categoryId)) {
            categoryEntityMap.set(categoryId, [])
          }

          // 构建实体节点（保持原有的children结构，递归处理子实体）
          const processEntityNode = (entityNode: any): any => {
            const processedEntity = {
              ...entityNode,
              id: `entity_${entityNode.id}_${categoryId}`, // 使用特殊前缀避免与分类ID冲突
              originalEntityId: entityNode.id, // 保存原始实体ID，方便后续使用
              name: entityNode.name,
              isEntity: true, // 标记为实体节点
              categoryId: categoryId, // 保存当前分类ID
              modelId: entityNode.modelId, // 保留modelId
              // 递归处理子实体
              children: entityNode.children && entityNode.children.length > 0
                ? entityNode.children.map((child: any) => processEntityNode(child))
                : undefined
            }
            return processedEntity
          }

          categoryEntityMap.get(categoryId).push(processEntityNode(entity))
        }
      })

      // 递归处理子实体
      if (entity.children && entity.children.length > 0) {
        collectEntitiesByCategory(entity.children)
      }
    })
  }

  collectEntitiesByCategory(entities)

  // 递归处理树节点，将实体添加到对应分类的 children 中
  const processNode = (node: any): any => {
    const processedNode = { ...node }

    // 如果该分类有实体，添加到 children 中
    if (categoryEntityMap.has(node.id)) {
      const entityList = categoryEntityMap.get(node.id)
      if (!processedNode.children) {
        processedNode.children = []
      }
      // 分离现有的分类节点、模型节点和实体节点
      const existingCategories = processedNode.children.filter((c: any) => !c.isModel && !c.isEntity)
      const existingModels = processedNode.children.filter((c: any) => c.isModel)
      const existingEntities = processedNode.children.filter((c: any) => c.isEntity)

      // 合并新实体和已有实体，去重（基于originalEntityId）
      const allEntities = [...existingEntities, ...entityList].filter((entity, index, self) =>
        index === self.findIndex((e) => e.originalEntityId === entity.originalEntityId)
      )

      // 按照 分类 > 模型 > 实体 的顺序重新组合
      processedNode.children = [...existingCategories, ...existingModels, ...allEntities]
    }

    // 递归处理子节点
    if (processedNode.children && processedNode.children.length > 0) {
      processedNode.children = processedNode.children.map((child: any) => {
        // 如果是模型节点或实体节点，直接返回
        if (child.isModel || child.isEntity) {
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

// 重新排序节点的 children，确保分类 > 模型 > 实体 的顺序
// 注意：当实体在模型下时，不需要对模型节点内的实体进行排序
const reorderTreeForDisplay = (nodes: any[]): any[] => {
  if (!Array.isArray(nodes) || nodes.length === 0) return []

  const reorderChildren = (node: any): any => {
    const reordered = { ...node }
    if (reordered.children && Array.isArray(reordered.children)) {
      // 如果是模型节点，其children应该是实体，不需要排序
      if (reordered.isModel) {
        reordered.children = reordered.children.map(reorderChildren)
      } else {
        // 分类节点：分类 > 模型 > 实体
        const categories = reordered.children.filter((c: any) => !c.isModel && !c.isEntity)
        const models = reordered.children.filter((c: any) => c.isModel)
        const entities = reordered.children.filter((c: any) => c.isEntity)

        reordered.children = [
          ...categories.map(reorderChildren),
          ...models.map(reorderChildren), // 模型节点也需要递归处理，因为模型下可能有实体
          ...entities
        ]
      }
    }
    return reordered
  }

  return nodes.map(reorderChildren)
}

// 加载主业务分类树
const loadCategoryTree = async () => {
  try {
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
    let normalizedTree = normalizeTreeData(treeData)

    // 保存原始分类树（不包含模型节点）
    originalCategoryTree.value = normalizedTree

    // 如果显示模型开关打开，将模型添加到分类树中
    if (showModel.value && modelList.value && modelList.value.length > 0) {
      normalizedTree = addModelsToCategoryTree(normalizedTree, modelList.value)
    }

    categoryTree.value = normalizedTree
  } catch (error) {
    console.error('获取分类树失败', error)
    ElMessage.error('加载分类树失败')
    categoryTree.value = []
  }
}

// 加载关联业务列表
const loadBusinessRelations = async () => {
  if (!currentBusinessType.value) {
    relatedBusinessTypeList.value = []
    return
  }
  try {
    const res = await BusinessTypeRelationApi.getRelationsBySourceCode(String(currentBusinessType.value))
    const list =
      (Array.isArray(res) && res) ||
      (res as any)?.data ||
      []
    relatedBusinessTypeList.value = Array.isArray(list) ? list : []
  } catch (error) {
    console.error('加载业务类型关联关系失败', error)
    relatedBusinessTypeList.value = []
  }
}

// 加载关联业务的模型列表
const loadRelatedBusinessModelList = async (businessTypeCode: string) => {
  try {
    if (!businessTypeCode) {
      relatedBusinessModelList.value = []
      return
    }
    const params = {
      businessTypeCode: businessTypeCode
    }
    const res = await BusinessModelApi.getBusinessModelList(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    relatedBusinessModelList.value = list
  } catch (error) {
    console.error('获取关联业务模型列表失败', error)
    relatedBusinessModelList.value = []
  }
}

// 加载关联业务的实体列表
const loadRelatedBusinessEntityList = async (businessTypeCode: string) => {
  try {
    if (!businessTypeCode) {
      relatedBusinessEntityList.value = []
      return
    }
    const params: any = {
      businessTypeCode: businessTypeCode
    }
    const res = await BusinessEntityApi.getBusinessEntityTree(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    console.log('list', list)
    relatedBusinessEntityList.value = normalizeTreeData(list)
  } catch (error) {
    console.error('获取关联业务实体列表失败', error)
    relatedBusinessEntityList.value = []
  }
}

// 加载关联业务的分类树
const loadRelatedBusinessCategoryTree = async (businessTypeCode: string) => {
  try {
    if (!businessTypeCode) {
      relatedBusinessTypecategoryTree.value = []
      originalRelatedBusinessCategoryTree.value = []
      return
    }

    const params = {
      businessTypeCode: businessTypeCode
    }
    const res = await CategoryApi.getCategoryTree(params)
    const treeData = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    // 规范化数据，确保 children 不会是 null
    let normalizedTree = normalizeTreeData(treeData)

    // 保存原始分类树（不包含模型和实体节点）
    originalRelatedBusinessCategoryTree.value = normalizedTree

    // 如果显示模型开关打开，将模型添加到分类树中
    if (showRelatedModel.value && relatedBusinessModelList.value && relatedBusinessModelList.value.length > 0) {
      normalizedTree = addModelsToCategoryTree(normalizedTree, relatedBusinessModelList.value)
    }

    // 如果显示实体开关打开
    if (showRelatedEntity.value && relatedBusinessEntityList.value && relatedBusinessEntityList.value.length > 0) {
      if (showRelatedModel.value) {
        // 如果显示模型，将实体添加到模型节点下（作为模型的子节点）
        normalizedTree = addEntitiesToModels(normalizedTree, relatedBusinessEntityList.value)
      } else {
        // 如果不显示模型，将实体添加到分类下
        normalizedTree = addEntitiesToCategoryTree(
          normalizedTree,
          relatedBusinessEntityList.value,
          relatedBusinessModelList.value,
          false // 不显示模型时，可以使用实体自带的categoryId
        )
      }
    }

    // 模型和实体都可能存在时，确保显示顺序为 分类 > 模型 > 实体（实体在模型下时不需要排序）
    if (!showRelatedModel.value || !showRelatedEntity.value) {
      normalizedTree = reorderTreeForDisplay(normalizedTree)
    }

    relatedBusinessTypecategoryTree.value = normalizedTree
    console.log('relatedBusinessTypecategoryTree', relatedBusinessTypecategoryTree.value)
  } catch (error) {
    console.error('获取关联业务分类树失败', error)
    relatedBusinessTypecategoryTree.value = []
    originalRelatedBusinessCategoryTree.value = []
  }
}

// 加载模型列表
const loadModelList = async () => {
  try {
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

// 加载实体列表
const loadEntityList = async (modelId: string | number | null = null, categoryId: string | number | null = null) => {
  entityLoading.value = true
  try {
    const params: any = {
      businessTypeCode: currentBusinessType.value
    }

    if (modelId) {
      params.modelId = modelId
    }

    if (categoryId) {
      params.categoryId = categoryId
    }

    const res = await BusinessEntityApi.getBusinessEntityTree(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    entityList.value = list
  } catch (error) {
    console.error('获取实体列表失败', error)
    entityList.value = []
  } finally {
    entityLoading.value = false
  }
}

// 查找树中第一个实体节点
const findFirstEntityNode = (nodes: any[]): any => {
  if (!nodes || nodes.length === 0) return null
  
  for (const node of nodes) {
    // 如果是实体节点，返回它
    if (node.isEntity) {
      return node
    }
    // 如果有子节点，递归查找
    if (node.children && node.children.length > 0) {
      const found = findFirstEntityNode(node.children)
      if (found) return found
    }
  }
  
  return null
}

// 加载分类实体详情
const loadCategoryEntityDetail = async (data: any) => {
  if (!data) {
    categoryEntityDetail.value = null
    return
  }
  
  // 获取实体ID（优先使用 originalEntityId，其次使用 entityId）
  const entityId = data.originalEntityId || data.entityId
  if (!entityId) {
    ElMessage.warning('该节点未关联实体，无法查看详情')
    categoryEntityDetail.value = null
    return
  }
  
  categoryEntityDetailLoading.value = true
  try {
    // 调用实体详情接口
    const res = await BusinessEntityApi.getBusinessEntity({ 
      businessTypeCode: currentBusinessType.value,
      id: entityId 
    })
    const baseEntity = (res && (res as any).data) || res || {}

    let modelName = ''
    let fieldMap: Record<string, any> = {}

    // 如果存在 modelId，加载模型信息和字段信息
    if (baseEntity.modelId) {
      try {
        // 加载模型信息获取模型名称
        const modelRes = await BusinessModelApi.getBusinessModel(baseEntity.modelId)
        const model = (Array.isArray(modelRes) && modelRes) || modelRes?.data || modelRes || {}
        modelName = model.name || ''

        // 加载模型字段信息构建 fieldMap
        const fieldsRes = await BusinessModelApi.getModelFields(baseEntity.modelId)
        const fields =
          (Array.isArray(fieldsRes) && fieldsRes) ||
          fieldsRes?.list ||
          fieldsRes?.records ||
          fieldsRes?.data ||
          []
        
        fields.forEach((fieldConfig: any) => {
          if (fieldConfig.field && fieldConfig.field.id) {
            const fieldId = fieldConfig.field.id
            // 同时存储为字符串和数字格式，确保能匹配
            fieldMap[String(fieldId)] = {
              name: fieldConfig.field.name || '',
              unit: fieldConfig.field.unit || ''
            }
            fieldMap[fieldId] = {
              name: fieldConfig.field.name || '',
              unit: fieldConfig.field.unit || ''
            }
          }
        })
      } catch (error) {
        console.error('加载模型信息失败', error)
      }
    }

    categoryEntityDetail.value = {
      ...baseEntity,
      modelName,
      fieldMap
    }
  } catch (error) {
    console.error('获取实体详情失败', error)
    ElMessage.error('加载实体详情失败，请稍后重试')
    categoryEntityDetail.value = null
  } finally {
    categoryEntityDetailLoading.value = false
  }
}

// 分类节点点击
const handleCategoryNodeClick = async (data: any) => {
  // 清除关联实体筛选
  selectedRelatedEntityId.value = null
  
  // 如果是 isCategoryAndEntity 模式且点击的是实体节点，加载实体详情
  if (isCategoryAndEntity.value && data.isEntity) {
    await loadCategoryEntityDetail(data)
    return
  }
  
  // 如果是模型节点，根据模型ID加载实体
  if (data.isModel && data.originalModelId) {
    selectedModelId.value = data.originalModelId
    selectedCategoryId.value = null
    entityQueryParams.pageNo = 1
    await loadEntityList(data.originalModelId, null)
    return
  }
  
  // 如果是分类节点，根据分类ID加载实体
  selectedCategoryId.value = data.id
  selectedModelId.value = null
  entityQueryParams.pageNo = 1
  await loadEntityList(null, data.id)
}

// 查看全部（清空选中状态并加载全部实体）
const handleViewAll = async () => {
  // 清空选中的分类和模型
  selectedCategoryId.value = null
  selectedModelId.value = null
  // 清除关联实体筛选
  selectedRelatedEntityId.value = null
  // 清除分类树的选中状态
  if (categoryTreeRef.value) {
    categoryTreeRef.value.setCurrentKey(null)
  }
  // 重置页码
  entityQueryParams.pageNo = 1
  // 加载全部实体
  await loadEntityList(null, null)
}

// 分类标题点击（切换回分类树）
const handleCategoryTitleClick = () => {
  if (isRelatedBusinessActive.value) {
    // 重置为当前业务类型，显示分类树
    activeBusinessType.value = String(currentBusinessType.value || '')
    // 清空关联业务的分类树
    relatedBusinessTypecategoryTree.value = []
    // 清空关联关系缓存
    allRelationsList.value = []
    // 清除关联实体筛选
    selectedRelatedEntityId.value = null
  }
}

// 存储所有关联关系数据（包括双向关联）
const allRelationsList = ref<any[]>([])
const businessTypeRelationsLoading = ref(false)

// 加载两个业务类型之间的所有关联关系
const loadBusinessTypeRelations = async (targetBusinessTypeCode: string) => {
  try {
    if (!currentBusinessType.value || !targetBusinessTypeCode) return

    businessTypeRelationsLoading.value = true
    const isSourceList = await BusinessEntityApi.getRelationsByBusinessTypes({
      sourceBusinessTypeCode: currentBusinessType.value,
      targetBusinessTypeCode: targetBusinessTypeCode
    })
    const notSourceList = await BusinessEntityApi.getRelationsByBusinessTypes({
      sourceBusinessTypeCode: targetBusinessTypeCode,
      targetBusinessTypeCode: currentBusinessType.value
    })
    // 两组数据合并
    allRelationsList.value = isSourceList.concat(notSourceList)
  } catch (error) {
    console.error('获取业务类型关联关系失败', error)
    allRelationsList.value = []
  } finally {
    businessTypeRelationsLoading.value = false
  }
}

// 根据模型ID获取模型名称
const getModelNameById = (modelId: string | number) => {
  if (!modelId) return '—'
  const model = modelList.value.find((m: any) => m.id === modelId)
  return model ? model.name : '未知模型'
}

// 通过计算属性获取实体的关联数据（返回包含名称和关联关系信息的对象数组）
const getRelatedBusinessTypeEntitie = (entity: any): Array<{ name: string, entityId: number | string, businessTypeCode: string, relation: any }> => {
  if (businessTypeRelationsLoading.value) {
    return [{ name: '加载中...', entityId: '', businessTypeCode: '', relation: null }]
  }

  console.log('entity', entity.id)
  console.log('allRelationsList', allRelationsList.value)

  // 从所有关联关系中筛选出与当前实体相关的
  const relations = allRelationsList.value.filter((relation: any) => {
    return relation[`${relation.sourceBusinessTypeCode === currentBusinessType.value ? 'sourceEntityId' : 'targetEntityId'}`] === entity.id
  })

  if (!relations || relations.length === 0) {
    return []
  }

  console.log('relations', relations)

  // 返回包含名称、实体ID、业务类型编码和关联关系的对象数组
  return relations
    .map((item: any) => {
      const isSource = item.sourceBusinessTypeCode === currentBusinessType.value
      return {
        name: item[`${isSource ? 'targetEntityName' : 'sourceEntityName'}`] || '',
        entityId: item[`${isSource ? 'targetEntityId' : 'sourceEntityId'}`],
        businessTypeCode: item[`${isSource ? 'targetBusinessTypeCode' : 'sourceBusinessTypeCode'}`],
        relation: item
      }
    })
    .filter((item: any) => item.name && item.entityId)
}

// 关联业务点击
const handleRelatedBusinessClick = async (businessType: BusinessTypeRelationRespVO) => {
  const businessTypeCode = businessType.targetBusinessTypeCode
  if (activeBusinessType.value === businessTypeCode) {
    return
  }
  activeBusinessType.value = businessTypeCode

  // 加载两个业务类型之间的所有关联关系
  await loadBusinessTypeRelations(businessTypeCode)

  // 加载关联业务的模型列表和实体列表（如果开关打开）
  // 注意：显示实体时也需要加载模型列表，因为实体需要通过modelId找到模型，再通过模型的categoryId找到分类
  if (showRelatedModel.value || showRelatedEntity.value) {
    await Promise.all([
      (showRelatedModel.value || showRelatedEntity.value) ? loadRelatedBusinessModelList(businessTypeCode) : Promise.resolve(),
      showRelatedEntity.value ? loadRelatedBusinessEntityList(businessTypeCode) : Promise.resolve()
    ])
  }

  await loadRelatedBusinessCategoryTree(businessTypeCode)
  // 切换关联业务时，可以清空实体列表或加载该业务的实体
  // entityList.value = []
  selectedCategoryId.value = null
  selectedModelId.value = null

}

// 关联业务分类节点点击
const handleRelatedCategoryNodeClick = async (data: any) => {
  console.log('data', data)
  // 如果是模型节点
  if (data.isModel && data.originalModelId) {
    ElMessage.info(`关联业务模型：${data.name}`)
    return
  }
  
  // 如果是实体节点
  if (data.isEntity && data.originalEntityId) {
    // 选中该关联实体，筛选右侧实体列表
    selectedRelatedEntityId.value = data.originalEntityId
    selectedCategoryId.value = null
    selectedModelId.value = null
    entityQueryParams.pageNo = 1
    return
  }
  // 分类即实体节点点击
  if (data.isEntity && data.entityId) {
    // 选中该关联实体，筛选右侧实体列表
    selectedRelatedEntityId.value = data.entityId
    selectedCategoryId.value = null
    selectedModelId.value = null
    entityQueryParams.pageNo = 1
    return
  }
  
  // 如果是分类节点
  ElMessage.info(`关联业务分类：${data.name}`)
}

// 当前激活的关联实体详情
const activeRelatedEntityDetail = ref<{ entityId: number | string, sourceEntityId: number | string } | null>(null)
const relatedEntityDetail = ref<any>(null)
const relatedEntityDetailLoading = ref(false)

// 存储每个popover的显示状态
const popoverVisibleMap = ref<Record<string, boolean>>({})

// 获取popover的显示状态
const getPopoverVisible = (relationInfo: any, sourceEntity: any): boolean => {
  const key = `${sourceEntity.id}_${relationInfo.entityId}`
  return popoverVisibleMap.value[key] || false
}

// 设置popover的显示状态
const setPopoverVisible = (relationInfo: any, sourceEntity: any, val: boolean) => {
  const key = `${sourceEntity.id}_${relationInfo.entityId}`
  popoverVisibleMap.value[key] = val
  if (!val) {
    // 关闭时清除详情数据
    if (activeRelatedEntityDetail.value &&
      activeRelatedEntityDetail.value.entityId === relationInfo.entityId &&
      activeRelatedEntityDetail.value.sourceEntityId === sourceEntity.id) {
      activeRelatedEntityDetail.value = null
      relatedEntityDetail.value = null
    }
  }
}

// 关联实体名称点击
const handleRelatedEntityClick = async (relationInfo: any, sourceEntity: any) => {
  const key = `${sourceEntity.id}_${relationInfo.entityId}`
  const isVisible = popoverVisibleMap.value[key]

  // 如果点击的是当前已展开的实体，则关闭
  if (isVisible) {
    setPopoverVisible(relationInfo, sourceEntity, false)
    return
  }

  // 关闭其他所有popover
  Object.keys(popoverVisibleMap.value).forEach(k => {
    if (k !== key) {
      popoverVisibleMap.value[k] = false
    }
  })

  // 设置当前激活的关联实体
  activeRelatedEntityDetail.value = {
    entityId: relationInfo.entityId,
    sourceEntityId: sourceEntity.id
  }

  // 打开当前popover
  setPopoverVisible(relationInfo, sourceEntity, true)

  // 加载关联实体详情
  relatedEntityDetailLoading.value = true
  try {
    const detail = await BusinessEntityApi.getBusinessEntity({
      id: relationInfo.entityId,
      businessTypeCode: relationInfo.businessTypeCode
    })
    const data = (Array.isArray(detail) && detail) || detail?.data || detail

    // 加载模型字段信息
    let modelFields: any[] = []
    if (data?.modelId) {
      try {
        const fieldsRes = await BusinessModelApi.getModelFields(data.modelId)
        modelFields = (Array.isArray(fieldsRes) && fieldsRes) ||
          fieldsRes?.list ||
          fieldsRes?.records ||
          fieldsRes?.data ||
          []
      } catch (error) {
        console.error('加载关联实体字段信息失败', error)
      }
    }

    relatedEntityDetail.value = {
      ...data,
      modelFields
    }
  } catch (error) {
    console.error('加载关联实体详情失败', error)
    ElMessage.error('加载关联实体详情失败')
    relatedEntityDetail.value = null
  } finally {
    relatedEntityDetailLoading.value = false
  }
}


// 获取关联实体的字段值
const getRelatedEntityFieldValue = (entity: any, fieldId: number) => {
  if (!entity || !entity.customFields) return null
  const customFields = typeof entity.customFields === 'string'
    ? JSON.parse(entity.customFields)
    : entity.customFields
  return customFields[fieldId] ?? null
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

// 格式化关联实体字段值
const formatRelatedEntityFieldValue = (fieldOrModelField: any, value: any) => {
  if (value === null || value === undefined) return '-'

  // 处理field对象（可能是field对象或modelField对象）
  const field = fieldOrModelField?.field || fieldOrModelField

  // 布尔类型
  if (field?.type === 'BOOLEAN') {
    return value ? '是' : '否'
  }

  // 枚举类型
  if (field?.type === 'ENUM') {
    const enumOptions = getEnumOptions(field)
    const option = enumOptions.find((opt: any) => opt.value === value)
    return option ? option.label : value
  }

  // 日期时间字符串（ISO 格式）
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
    try {
      const date = new Date(value)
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

  // 日期字符串（YYYY-MM-DD 格式）
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value
  }

  return String(value)
}

// 解析 customFields JSON 字符串
const getParsedCustomFields = (customFieldsStr: any) => {
  if (!customFieldsStr) return {}
  try {
    return typeof customFieldsStr === 'string' ? JSON.parse(customFieldsStr) : customFieldsStr
  } catch (error) {
    console.error('解析 customFields 失败', error)
    return {}
  }
}

// 获取字段名称（用于分类实体详情）
const getCategoryEntityFieldName = (entity: any, fieldId: string | number) => {
  if (!entity || !entity.fieldMap) {
    return `字段${fieldId}`
  }
  
  const keyStr = String(fieldId)
  const keyNum = Number(fieldId)
  
  if (entity.fieldMap[keyStr]) {
    const fieldInfo = entity.fieldMap[keyStr]
    return typeof fieldInfo === 'string' ? fieldInfo : (fieldInfo.name || `字段${fieldId}`)
  }
  
  if (!isNaN(keyNum) && entity.fieldMap[keyNum]) {
    const fieldInfo = entity.fieldMap[keyNum]
    return typeof fieldInfo === 'string' ? fieldInfo : (fieldInfo.name || `字段${fieldId}`)
  }
  
  return `字段${fieldId}`
}

// 获取字段单位（用于分类实体详情）
const getCategoryEntityFieldUnit = (entity: any, fieldId: string | number) => {
  if (!entity || !entity.fieldMap) {
    return ''
  }
  
  const keyStr = String(fieldId)
  const keyNum = Number(fieldId)
  
  let fieldInfo: any = null
  if (entity.fieldMap[keyStr]) {
    fieldInfo = entity.fieldMap[keyStr]
  } else if (!isNaN(keyNum) && entity.fieldMap[keyNum]) {
    fieldInfo = entity.fieldMap[keyNum]
  }
  
  if (fieldInfo && typeof fieldInfo === 'object' && fieldInfo.unit) {
    const unit = fieldInfo.unit
    if (typeof unit === 'object') {
      return unit.label || unit.value || unit.name || ''
    }
    return unit
  }
  
  return ''
}

// 格式化字段值（用于分类实体详情）
const formatCategoryEntityFieldValue = (value: any) => {
  if (value === null || value === undefined) return '-'

  // 日期时间字符串（ISO 格式）
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
    try {
      const date = new Date(value)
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

  // 日期字符串（YYYY-MM-DD 格式）
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value
  }

  return String(value)
}

// 实体搜索
const handleEntitySearch = () => {
  entityQueryParams.pageNo = 1
}

// 实体重置
const handleEntityReset = () => {
  if (entitySearchFormRef.value) {
    entitySearchFormRef.value.resetFields()
  }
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

// 创建实体
const handleCreateEntity = () => {
  if (deviceTypeSelectDialogRef.value) {
    deviceTypeSelectDialogRef.value.open()
  }
}

// 选择模型
const handleDeviceTypeSelect = (modelId: string | number) => {
  // 关闭选择弹窗
  if (deviceTypeSelectDialogRef.value?.close) {
    deviceTypeSelectDialogRef.value.close()
  }
  if (modelId === 'custom') {
    handleOpenModelManage()
    return
  }

  // isEntity 实体分类模式：打开 easyEntityDrawer
  if (isEntityCategoryCreateMode.value && easyEntityDrawerRef.value) {
    const parentId =
      pendingEntityCategoryParentId.value !== null ? pendingEntityCategoryParentId.value : undefined
    easyEntityDrawerRef.value.open(currentBusinessType.value, parentId as any, modelId)
    // 用完即重置状态
    isEntityCategoryCreateMode.value = false
    pendingEntityCategoryParentId.value = null
    return
  }

  // 普通实体模式：打开原来的 BusinessEntityDrawer
  if (businessEntityDrawerRef.value) {
    businessEntityDrawerRef.value.open(currentBusinessType.value, undefined, modelId)
  }
}

// 打开模型管理抽屉
const handleOpenModelManage = () => {
  if (modelManageDrawerRef.value) {
    modelManageDrawerRef.value.open(currentBusinessType.value)
  }
}

// 处理模型管理抽屉关闭事件，刷新设备类型选择弹窗的数据
const handleModelManageDrawerClose = () => {
  // 刷新设备类型选择弹窗的数据
  if (deviceTypeSelectDialogRef.value && typeof deviceTypeSelectDialogRef.value.refresh === 'function') {
    deviceTypeSelectDialogRef.value.refresh()
  }
  // 刷新模型列表
  loadModelList()
  // 如果显示模型开关打开，重新加载分类树
  if (showModel.value) {
    loadCategoryTree()
  }
}

// 查看实体详情
const handleViewEntity = (entity: any) => {
  if (businessEntityDetailDrawerRef.value) {
    businessEntityDetailDrawerRef.value.open(entity)
  }
}

// 编辑实体
const handleEditEntity = (entity: any) => {
  if (businessEntityDrawerRef.value) {
    businessEntityDrawerRef.value.openForEdit(entity)
  }
}

// 删除实体
const handleDeleteEntity = async (entity: any) => {
  try {
    await ElMessageBox.confirm(`确定要删除实体"${entity.name}"吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await BusinessEntityApi.deleteBusinessEntity(entity.id, currentBusinessType.value, false)
    ElMessage.success('删除成功')
    await loadEntityList(selectedModelId.value, selectedCategoryId.value)
    // 如果当前选中了关联业务，重新加载关联关系
    if (isRelatedBusinessActive.value && activeBusinessType.value) {
      await loadBusinessTypeRelations(activeBusinessType.value)
    }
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
  // 如果当前选中了关联业务，重新加载关联关系
  if (isRelatedBusinessActive.value && activeBusinessType.value) {
    await loadBusinessTypeRelations(activeBusinessType.value)
  }
}

// 分类搜索
const handleCategorySearch = () => {
  // 已通过 computed 自动过滤
}

// 新增子分类
const handleAddChildCategory = (data: any) => {
  // 实体分类（isEntity=true）时：先选择模型，再在 easyEntityDrawer 中新增实体
  if (data && data.isEntity) {
    isEntityCategoryCreateMode.value = true
    pendingEntityCategoryParentId.value = data.id
    if (deviceTypeSelectDialogRef.value && typeof deviceTypeSelectDialogRef.value.open === 'function') {
      deviceTypeSelectDialogRef.value.open()
    }
    return
  }
  categoryDialogMode.value = 'add'
  categoryForm.id = undefined
  categoryForm.name = ''
  categoryForm.description = ''
  categoryForm.parentId = data.id
  categoryDialogVisible.value = true
}

// 编辑分类
const handleEditCategory = async (data: any) => {
  // 实体分类（isEntity=true）编辑同样走 easyIndex / easyEntityDrawer 逻辑
  if (data && data.isEntity && easyEntityDrawerRef.value?.openForEdit) {
    const editData = {
      ...data,
      businessTypeCode: data.businessTypeCode || currentBusinessType.value
    }
    easyEntityDrawerRef.value.openForEdit(editData)
    return
  }
  categoryDialogMode.value = 'edit'
  categoryForm.id = data.id
  categoryForm.name = data.name || ''
  categoryForm.description = data.description || ''
  categoryForm.parentId = data.parentId
  
  // 如果需要获取完整的分类详情，可以调用API
  try {
    const res = await CategoryApi.getCategoryById({ id: data.id, businessTypeCode: currentBusinessType.value })
    const categoryDetail = (res && (res as any).data) || res || {}
    if (categoryDetail) {
      categoryForm.name = categoryDetail.name || data.name || ''
      categoryForm.description = categoryDetail.description || data.description || ''
      categoryForm.parentId = categoryDetail.parentId !== undefined ? categoryDetail.parentId : data.parentId
    }
  } catch (error) {
    console.error('获取分类详情失败', error)
    // 如果获取详情失败，使用当前节点的数据
  }
  
  categoryDialogVisible.value = true
}

// 删除分类
const handleDeleteCategory = async (data: any) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除分类"${data.name}"吗？${data.children && data.children.length > 0 ? '\n注意：删除后将同时删除该分类下的所有子分类。' : ''}`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await CategoryApi.deleteCategory({
      id: data.id,
      businessTypeCode: currentBusinessType.value
    })
    
    ElMessage.success('删除成功')
    await loadCategoryTree()
    
    // 如果当前选中的是该分类，清除选中状态并重新加载实体列表
    if (selectedCategoryId.value === data.id) {
      selectedCategoryId.value = null
      await loadEntityList(null, null)
    }
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除分类失败', error)
      ElMessage.error('删除失败：' + (error?.message || '未知错误'))
    }
  }
}

// 保存分类（新增或编辑）
const handleSaveCategory = async () => {
  if (!categoryForm.name || !categoryForm.name.trim()) {
    ElMessage.warning('请输入分类名称')
    return
  }
  
  categorySaving.value = true
  try {
    if (categoryDialogMode.value === 'add') {
      // 新增分类
      await CategoryApi.createCategory({
        name: categoryForm.name.trim(),
        businessTypeCode: currentBusinessType.value,
        parentId: categoryForm.parentId,
        description: categoryForm.description || '',
        status: 1
      })
      ElMessage.success('新增成功')
    } else {
      // 编辑分类
      if (!categoryForm.id) {
        ElMessage.warning('分类ID不能为空')
        return
      }
      await CategoryApi.updateCategory({
        id: categoryForm.id,
        name: categoryForm.name.trim(),
        businessTypeCode: currentBusinessType.value,
        description: categoryForm.description || '',
        status: 1
      })
      ElMessage.success('编辑成功')
    }
    
    categoryDialogVisible.value = false
    await loadCategoryTree()
    
    // 如果是编辑操作且当前选中的是该分类，重新加载实体列表
    if (categoryDialogMode.value === 'edit' && categoryForm.id && selectedCategoryId.value === categoryForm.id) {
      await loadEntityList(null, categoryForm.id)
    }
  } catch (error: any) {
    console.error('保存分类失败', error)
    ElMessage.error('保存失败：' + (error?.message || '未知错误'))
  } finally {
    categorySaving.value = false
  }
}

// easyIndex 实体分类抽屉保存成功
const handleEasyEntitySaveSuccess = async () => {
  // 刷新分类树
  await loadCategoryTree()
  // 按当前筛选条件刷新实体列表
  await loadEntityList(selectedModelId.value, selectedCategoryId.value)
}

// 解除模型与当前分类的绑定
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
    const modelDetail = (Array.isArray(modelDetailRes) && modelDetailRes) || modelDetailRes?.data || modelDetailRes || {}

    // 支持 categoryIds 数组，兼容旧的 categoryId
    const currentCategoryIds = modelDetail.categoryIds || (modelDetail.categoryId ? [modelDetail.categoryId] : [])

    // 从 categoryIds 数组中移除当前分类ID
    const newCategoryIds = currentCategoryIds.filter((id: any) => String(id) !== String(currentCategoryId))

    // 构建更新数据
    const updateData = {
      id: modelData.originalModelId,
      name: modelDetail.name || modelData.name || '',
      businessTypeCode: modelDetail.businessTypeCode || currentBusinessType.value,
      description: modelDetail.description || '',
      status: modelDetail.status !== undefined ? modelDetail.status : 1,
      categoryIds: newCategoryIds,
      replaceCategories: true // 设置为 true 表示完全替换，而不是增量添加
    }

    // 调用接口解除绑定
    await BusinessModelApi.updateBusinessModel(updateData)
    ElMessage.success(`已解除模型"${modelData.name}"与分类的绑定`)

    // 刷新数据
    await loadModelList()
    await loadCategoryTree()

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

// ========== 拖拽相关函数 ==========

// 表格行拖拽开始（通过事件监听器实现）
const handleTableRowDragStart = (event: DragEvent) => {
  const target = event.target as HTMLElement
  const rowEl = target.closest('.el-table__row') as HTMLElement

  if (!rowEl) {
    event.preventDefault()
    return
  }

  // 从 row-key 属性获取实体ID
  const rowKey = rowEl.getAttribute('data-row-key') || rowEl.getAttribute('row-key')

  if (!rowKey) {
    event.preventDefault()
    return
  }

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

  const entity = findEntityById(filteredEntities.value, rowKey)

  if (entity && entity.id) {
    draggedEntity.value = entity
    event.dataTransfer!.effectAllowed = 'move'
    event.dataTransfer!.setData('text/plain', JSON.stringify(entity))
    rowEl.classList.add('dragging')
  } else {
    event.preventDefault()
  }
}

// 表格行拖拽结束
const handleTableRowDragEnd = (event: DragEvent) => {
  const target = event.target as HTMLElement
  const rowEl = target.closest('.el-table__row') as HTMLElement
  if (rowEl) {
    rowEl.classList.remove('dragging')
  }
  draggedEntity.value = null
  dragOverCategoryId.value = null
  dragOverEntityId.value = null
}

// 模型节点拖拽开始
const handleModelNodeDragStart = (event: DragEvent, nodeData: any) => {
  if (!nodeData?.isModel || !nodeData.originalModelId) {
    event.preventDefault()
    return
  }
  draggedModelNode.value = nodeData
  draggedEntity.value = null // 保证两种拖拽互斥
  dragOverCategoryId.value = null
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', JSON.stringify({ type: 'model', modelId: nodeData.originalModelId }))
  }
}

// 模型节点拖拽结束
const handleModelNodeDragEnd = (_event: DragEvent, _nodeData?: any) => {
  draggedModelNode.value = null
  dragOverCategoryId.value = null
}

// 分类树节点拖拽悬停处理
const handleCategoryTreeDragOver = (event: DragEvent, nodeData: any) => {
  if (!draggedEntity.value && !draggedModelNode.value) return

  // 只有分类节点（非模型）可以作为目标
  if (nodeData && !nodeData.isModel) {
    event.preventDefault()
    event.stopPropagation()
    dragOverCategoryId.value = nodeData.id
  }
}

// 分类树节点拖拽离开
const handleCategoryTreeDragLeave = (_event: DragEvent, nodeData: any) => {
  setTimeout(() => {
    if (dragOverCategoryId.value === nodeData?.id) {
      dragOverCategoryId.value = null
    }
  }, 100)
}

// 分类树节点放置（实体或模型节点拖拽到分类）
const handleCategoryTreeDrop = async (event: DragEvent, nodeData: any) => {
  // 在函数开始时就保存引用，避免后续被清空
  const savedDraggedModelNode = draggedModelNode.value
  const savedDraggedEntity = draggedEntity.value

  if (!savedDraggedEntity && !savedDraggedModelNode) {
    return
  }

  event.preventDefault()
  event.stopPropagation()

  // 不允许拖拽到模型节点，只有分类节点可以作为目标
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
    ElMessage.warning('该实体/模型没有关联模型，无法绑定分类')
    draggedEntity.value = null
    draggedModelNode.value = null
    dragOverCategoryId.value = null
    return
  }

  // 保存实体/模型引用，避免在异步操作中被清空
  const entityToBind = savedDraggedEntity || savedDraggedModelNode
  const targetCategoryId = nodeData.id
  const targetCategoryName = nodeData.name
  const bindingModelId = modelId

  try {
    // 先获取完整的模型数据
    const modelDetailRes = await BusinessModelApi.getBusinessModel(bindingModelId)
    const modelDetail = (Array.isArray(modelDetailRes) && modelDetailRes) || modelDetailRes?.data || modelDetailRes || {}

    // 支持 categoryIds 数组，兼容旧的 categoryId
    const currentCategoryIds = modelDetail.categoryIds || (modelDetail.categoryId ? [modelDetail.categoryId] : [])

    // 如果是拖动模型节点，移除源分类，保留其他分类，添加目标分类
    // 如果是拖动实体，使用增量添加模式（保留原有分类，添加新分类）
    let newCategoryIds: (number | string)[]
    let replaceCategories = false

    if (isDraggingModel) {
      // 拖动模型：移除源分类，保留其他分类，添加目标分类
      const sourceCategoryId = savedDraggedModelNode?.categoryId

      // 如果目标分类已存在，提示并返回
      if (currentCategoryIds.some((id: any) => String(id) === String(targetCategoryId))) {
        ElMessage.info('该模型已绑定到该分类')
        draggedEntity.value = null
        draggedModelNode.value = null
        dragOverCategoryId.value = null
        return
      }

      // 从当前分类列表中移除源分类，保留其他分类
      let updatedCategoryIds: (number | string)[]
      if (sourceCategoryId !== undefined && sourceCategoryId !== null) {
        const sourceIdNum = Number(sourceCategoryId)
        updatedCategoryIds = currentCategoryIds.filter((id: any) => Number(id) !== sourceIdNum)
      } else {
        updatedCategoryIds = [...currentCategoryIds]
      }

      // 添加目标分类（如果不存在）
      if (!updatedCategoryIds.some((id: any) => String(id) === String(targetCategoryId))) {
        updatedCategoryIds.push(targetCategoryId)
      }

      newCategoryIds = updatedCategoryIds
      replaceCategories = true
    } else {
      // 拖动实体：增量添加，保留原有分类
      if (currentCategoryIds.some((id: any) => String(id) === String(targetCategoryId))) {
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
      categoryIds: newCategoryIds,
      replaceCategories: replaceCategories
    }

    // 调用接口更新模型的分类绑定
    await BusinessModelApi.updateBusinessModel(updateData)
    const displayName = entityToBind?.name || modelDetail?.name || '该模型'
    ElMessage.success(`已将实体/模型"${displayName}"绑定到分类"${targetCategoryName}"`)

    // 刷新数据
    await loadModelList()
    await loadCategoryTree()
    await loadEntityList(selectedModelId.value, selectedCategoryId.value)
  } catch (error: any) {
    console.error('绑定分类失败', error)
    ElMessage.error('绑定分类失败：' + (error?.message || '未知错误'))
  } finally {
    draggedEntity.value = null
    draggedModelNode.value = null
    dragOverCategoryId.value = null
  }
}

// 关联业务分类树节点拖拽悬停处理
const handleRelatedCategoryTreeDragOver = (event: DragEvent, nodeData: any) => {
  if (!draggedEntity.value) return

  // 实体节点可以作为目标
  if (nodeData && nodeData.isEntity && nodeData.originalEntityId) {
    event.preventDefault()
    event.stopPropagation()
    dragOverEntityId.value = nodeData.originalEntityId
  }
}

// 关联业务分类树节点拖拽离开
const handleRelatedCategoryTreeDragLeave = (_event: DragEvent, nodeData: any) => {
  setTimeout(() => {
    if (dragOverEntityId.value === nodeData?.originalEntityId) {
      dragOverEntityId.value = null
    }
  }, 100)
}

// 关联业务分类树节点放置（实体拖拽到关联业务的实体）
const handleRelatedCategoryTreeDrop = async (event: DragEvent, nodeData: any) => {
  const savedDraggedEntity = draggedEntity.value

  if (!savedDraggedEntity) {
    return
  }

  event.preventDefault()
  event.stopPropagation()

  // 只有实体节点可以作为目标
  if (!nodeData || !nodeData.isEntity || !nodeData.originalEntityId) {
    ElMessage.warning('只能拖拽到实体节点')
    draggedEntity.value = null
    dragOverEntityId.value = null
    return
  }

  const sourceEntityId = savedDraggedEntity.id
  const targetEntityId = nodeData.originalEntityId
  const targetEntityName = nodeData.name

  // 不能关联自己
  if (String(sourceEntityId) === String(targetEntityId)) {
    ElMessage.warning('不能关联自己')
    draggedEntity.value = null
    dragOverEntityId.value = null
    return
  }

  // 检查是否已经存在关联关系
  const existingRelations = allRelationsList.value.filter((relation: any) => {
    const isSource = relation.sourceBusinessTypeCode === currentBusinessType.value &&
      relation.sourceEntityId === sourceEntityId &&
      relation.targetBusinessTypeCode === activeBusinessType.value &&
      relation.targetEntityId === targetEntityId
    const isTarget = relation.targetBusinessTypeCode === currentBusinessType.value &&
      relation.targetEntityId === sourceEntityId &&
      relation.sourceBusinessTypeCode === activeBusinessType.value &&
      relation.sourceEntityId === targetEntityId
    return isSource || isTarget
  })

  if (existingRelations.length > 0) {
    ElMessage.info('这两个实体已经存在关联关系')
    draggedEntity.value = null
    dragOverEntityId.value = null
    return
  }

  try {
    // 创建关联关系
    await BusinessEntityApi.createEntityRelation({
      sourceEntityId: sourceEntityId,
      sourceBusinessTypeCode: currentBusinessType.value,
      targetEntityId: targetEntityId,
      targetBusinessTypeCode: activeBusinessType.value,
      relationType: 'ONE_TO_MANY',
      relationName: '关联'
    })

    ElMessage.success(`已创建实体"${savedDraggedEntity.name}"与"${targetEntityName}"的关联关系`)

    // 刷新关联关系列表
    if (activeBusinessType.value) {
      await loadBusinessTypeRelations(activeBusinessType.value)
    }

    // 刷新实体列表
    await loadEntityList(selectedModelId.value, selectedCategoryId.value)
  } catch (error: any) {
    console.error('创建关联关系失败', error)
    ElMessage.error('创建关联关系失败：' + (error?.message || '未知错误'))
  } finally {
    draggedEntity.value = null
    dragOverEntityId.value = null
  }
}

// 监听显示模型开关变化，重新加载分类树
watch(showModel, async () => {
  await loadCategoryTree()
})

// 监听模型列表变化，如果显示模型开关打开，重新加载分类树
watch(modelList, async () => {
  if (showModel.value) {
    await loadCategoryTree()
  }
}, { deep: true })

// 监听关联业务显示模型开关变化
watch(showRelatedModel, async (newVal) => {
  if (isRelatedBusinessActive.value && activeBusinessType.value) {
    // 如果开关打开，需要先加载模型列表
    if (newVal && (!relatedBusinessModelList.value || relatedBusinessModelList.value.length === 0)) {
      await loadRelatedBusinessModelList(activeBusinessType.value)
    }
    // 重新加载分类树
    await loadRelatedBusinessCategoryTree(activeBusinessType.value)
  }
})

// 监听关联业务显示实体开关变化
watch(showRelatedEntity, async (newVal) => {
  if (isRelatedBusinessActive.value && activeBusinessType.value) {
    // 如果开关打开，需要先加载实体列表和模型列表（实体需要通过modelId找到模型，再通过模型的categoryId找到分类）
    if (newVal) {
      await Promise.all([
        (!relatedBusinessEntityList.value || relatedBusinessEntityList.value.length === 0)
          ? loadRelatedBusinessEntityList(activeBusinessType.value)
          : Promise.resolve(),
        (!relatedBusinessModelList.value || relatedBusinessModelList.value.length === 0)
          ? loadRelatedBusinessModelList(activeBusinessType.value)
          : Promise.resolve()
      ])
    }
    // 重新加载分类树
    await loadRelatedBusinessCategoryTree(activeBusinessType.value)
  }
})

// 监听关联业务模型列表变化
watch(relatedBusinessModelList, async () => {
  if (showRelatedModel.value && isRelatedBusinessActive.value && activeBusinessType.value) {
    await loadRelatedBusinessCategoryTree(activeBusinessType.value)
  }
}, { deep: true })

// 监听关联业务实体列表变化
watch(relatedBusinessEntityList, async () => {
  if (showRelatedEntity.value && isRelatedBusinessActive.value && activeBusinessType.value) {
    // 如果模型列表还没有加载，先加载模型列表（实体需要通过modelId找到模型）
    if (!relatedBusinessModelList.value || relatedBusinessModelList.value.length === 0) {
      await loadRelatedBusinessModelList(activeBusinessType.value)
    }
    await loadRelatedBusinessCategoryTree(activeBusinessType.value)
  }
}, { deep: true })

// 监听关联业务模型列表变化（当显示实体时，模型列表变化也需要重新加载分类树）
watch(relatedBusinessModelList, async () => {
  if (showRelatedEntity.value && isRelatedBusinessActive.value && activeBusinessType.value) {
    await loadRelatedBusinessCategoryTree(activeBusinessType.value)
  }
}, { deep: true })

// 初始化表格行拖拽监听
const initTableRowDrag = () => {
  // 延迟执行，确保表格已经渲染
  setTimeout(() => {
    nextTick(() => {
      // 尝试多个选择器，因为表格的结构可能不同
      const tableEl = document.querySelector('.entity-container .el-table__body-wrapper') ||
        document.querySelector('.table-card .el-table__body-wrapper') ||
        document.querySelector('.el-table__body-wrapper') ||
        document.querySelector('.el-table__body')

      if (!tableEl) {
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
        // 设置 draggable 属性为 true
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
            rowEl.setAttribute('data-row-key', String(entity.id))
          }
        }

        rowEl.addEventListener('dragstart', handleTableRowDragStart as EventListener, true)
        rowEl.addEventListener('dragend', handleTableRowDragEnd as EventListener, true)
      })
    })
  }, 100)
}

// 监听 filteredEntities 变化，重新初始化表格行拖拽
watch(filteredEntities, () => {
  initTableRowDrag()
}, { deep: true, flush: 'post' })

// 监听 isCategoryAndEntity 和 filteredCategoryTree 变化，自动加载第一个实体节点详情
watch([isCategoryAndEntity, filteredCategoryTree], async ([isCategoryAndEntityVal, tree]) => {
  if (isCategoryAndEntityVal && tree && tree.length > 0 && !isRelatedBusinessActive.value) {
    // 查找第一个实体节点
    const firstEntityNode = findFirstEntityNode(tree)
    if (firstEntityNode && !categoryEntityDetail.value) {
      // 自动加载第一个实体节点的详情
      await loadCategoryEntityDetail(firstEntityNode)
      // 设置树节点为选中状态
      if (categoryTreeRef.value && firstEntityNode.id) {
        nextTick(() => {
          categoryTreeRef.value?.setCurrentKey(firstEntityNode.id)
        })
      }
    }
  } else if (!isCategoryAndEntityVal) {
    // 如果不是 isCategoryAndEntity 模式，清空详情
    categoryEntityDetail.value = null
  }
}, { immediate: false })

// 初始化
onMounted(async () => {
  if (!currentBusinessType.value) {
    console.warn('业务类型未设置，无法加载数据')
    ElMessage.warning('业务类型未设置，请检查路由参数')
    return
  }

  activeBusinessType.value = String(currentBusinessType.value)

  // 先加载模型列表（分类树需要依赖模型列表）
  await loadModelList()

  // 然后加载其他数据
  await Promise.all([
    loadCategoryTree(),
    loadBusinessRelations(),
    loadEntityList()
  ])

  // 如果是 isCategoryAndEntity 模式，加载第一个实体节点的详情
  if (isCategoryAndEntity.value && filteredCategoryTree.value && filteredCategoryTree.value.length > 0) {
    const firstEntityNode = findFirstEntityNode(filteredCategoryTree.value)
    if (firstEntityNode) {
      await loadCategoryEntityDetail(firstEntityNode)
      // 设置树节点为选中状态
      await nextTick()
      if (categoryTreeRef.value && firstEntityNode.id) {
        categoryTreeRef.value.setCurrentKey(firstEntityNode.id)
      }
    }
  }

  // 初始化表格行拖拽
  initTableRowDrag()
})
</script>

<style scoped lang="scss">
.test-index {
  width: 100%;
  height: calc(100vh - var(--logo-height) - 25px);
  display: flex;
  gap: 16px;
  // padding: 16px;
  overflow: hidden;

  .category-container {
    width: 400px;
    min-width: 300px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    background: #fff;
    border-radius: 4px;
    padding: 16px;
    overflow: hidden;

    >* {
      transition: flex 0.3s ease;
    }

    &.full-width {
      width: 100%;
      min-width: 0;
      flex: 1;
    }

    .search {
      height: 48px;
      display: flex;
      align-items: center;

      :deep(.el-input) {
        width: 100%;

        .el-input__wrapper {
          border-radius: 24px;
          height: 40px;
          padding: 0 16px;
        }

        .el-input__inner {
          height: 40px;
          line-height: 40px;
        }
      }
    }

    .category {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      border: 1px solid #e4e7ed;
      border-radius: 15px;
      padding: 12px;
      transition: flex 0.3s ease, overflow 0.3s ease;

      &.is-collapsed {
        flex: none;
        overflow: visible;
      }

      .category-title {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 14px;
        font-weight: 600;
        color: #303133;
        margin-bottom: 12px;
        padding-bottom: 8px;
        border-bottom: 1px solid #e4e7ed;

        &.is-clickable {
          cursor: pointer;
          user-select: none;
          border: none;
          margin-bottom: 0px;
          padding-bottom: 0px;

          &:hover {
            color: #409eff;
          }
        }

        .model-switch {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: normal;
          font-size: 13px;

          .switch-label {
            color: #606266;
          }
        }
      }

      .category-tree-wrapper {
        flex: 1;
        overflow-y: auto;

        .category-tree {
          :deep(.el-tree-node__content) {
            height: 32px;
            line-height: 32px;
          }

          :deep(.el-tree-node__content:hover) {
            background-color: #f5f7fa;
          }

          :deep(.el-tree-node__content:hover .tree-node-actions) {
            opacity: 1;
          }

          :deep(.el-tree-node.is-current > .el-tree-node__content) {
            background-color: #ecf5ff;
            color: #409eff;
          }
        }
      }
    }

    .related-business {
      display: flex;
      flex-direction: column;
      border: 1px solid #e4e7ed;
      padding: 12px;
      border-radius: 15px;
      transition: flex 0.3s ease, overflow 0.3s ease;

      &.is-expanded {
        flex: 1;
        overflow: hidden;
      }

      .related-business-title {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 14px;
        font-weight: 600;
        color: #303133;
        margin-bottom: 12px;
        padding-bottom: 8px;
        border-bottom: 1px solid #e4e7ed;
        flex-shrink: 0;

        .model-switch {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: normal;
          font-size: 13px;

          .switch-label {
            color: #606266;
          }
        }
      }

      .related-business-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        transition: flex 0.3s ease;

        &.is-expanded {
          flex: 1;
          overflow: hidden;
          min-height: 0;
        }

        .related-business-item {
          padding: 8px 12px;
          border-radius: 4px;
          cursor: pointer;
          transition: all 0.2s;
          border: 1px solid transparent;
          flex-shrink: 0;

          .business-type-name {
            font-size: 14px;
            color: #606266;
            font-weight: 500;
          }

          &:not(.is-active):hover {
            background-color: #f5f7fa;
            border-color: #dcdfe6;
          }

          &.is-active {
            // background-color: #ecf5ff;
            // border-color: #409eff;
            flex: 1;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            min-height: 0;

            .business-type-name {
              color: #409eff;
              font-weight: 600;
              flex-shrink: 0;
            }

            .related-category-tree {
              flex: 1;
              overflow-y: auto;
              min-height: 0;
            }
          }

          .related-category-tree {
            margin-top: 12px;
            padding-top: 12px;
            border-top: 1px solid #e4e7ed;

            .category-tree {
              :deep(.el-tree-node__content) {
                height: 28px;
                line-height: 28px;
              }

              :deep(.el-tree-node__content:hover) {
                background-color: #f5f7fa;
              }

              :deep(.el-tree-node.is-current > .el-tree-node__content) {
                background-color: #ecf5ff;
                color: #409eff;
              }
            }
          }
        }
      }
    }
  }

  .entity-container {
    flex: 1;
    display: flex;
    flex-direction: column;
    background: #fff;
    border-radius: 4px;
    padding: 16px;
    overflow: hidden;
    min-width: 0;

    .proTableContentHeight {
      height: 100%;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .mb-16 {
      margin-bottom: 16px;
    }

    .search-form {
      :deep(.el-form-item) {
        margin-bottom: 0;
      }
    }

    .table-card {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      min-height: 0;

      .card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      :deep(.el-card__body) {
        flex: 1;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        min-height: 0;
        padding: 16px;
      }

      :deep(.el-table) {
        flex: 1;
        overflow: auto;
      }

      .entity-name-cell {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        max-width: 100%;
        min-width: 0;
        white-space: nowrap;
      }

      .entity-name-text {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        min-width: 0;
        max-width: 100%;
      }

      .entity-model-tag,
      .entity-name-placeholder {
        flex-shrink: 0;
      }

      .entity-name-placeholder {
        color: #909399;
      }

      .pagination-wrap {
        display: flex;
        justify-content: flex-end;
        padding-top: 16px;
        margin-top: 16px;
        border-top: 1px solid #ebeef5;
      }

      .categoryAndEntityBoxClass {
        flex: 1;
        overflow-y: auto;
        min-height: 0;

        .entity-detail-wrapper {
          .detail-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 16px;
            padding-bottom: 12px;
            border-bottom: 1px solid #ebeef5;

            .detail-title {
              display: flex;
              align-items: center;
              gap: 8px;

              .detail-name {
                font-size: 18px;
                font-weight: 600;
                color: #303133;
              }

              .ml-8 {
                margin-left: 8px;
              }
            }
          }

          .basic-info-wrapper {
            .basic-info {
              :deep(.el-descriptions__label) {
                font-weight: 500;
                color: #606266;
              }

              :deep(.el-descriptions__content) {
                color: #303133;
              }

              .field-unit {
                color: #909399;
                margin-left: 4px;
                font-size: 12px;
              }
            }
          }
        }
      }
    }
  }
}

.mr-4px {
  margin-right: 4px;
}

.node-label {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &.model-label {
    font-weight: 500;
  }
}

.tree-node-content {
  display: flex;
  align-items: center;
  width: 100%;
  position: relative;

  &.drag-over-category {
    background-color: #e6f7ff;
    border: 1px dashed #1890ff;
    border-radius: 4px;
  }

  &.drag-over-entity {
    background-color: #fff7e6;
    border: 1px dashed #fa8c16;
    border-radius: 4px;
  }

  .tree-node-actions {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 4px;
    opacity: 0;
    transition: opacity 0.2s;

    &.category-actions {
      .action-icon {
        font-size: 14px;
        color: #606266;
        cursor: pointer;
        padding: 2px;
        border-radius: 2px;
        transition: all 0.2s;

        &:hover {
          color: #409eff;
          background-color: #ecf5ff;
        }

        &.delete-icon {
          &:hover {
            color: #f56c6c;
            background-color: #fef0f0;
          }
        }
      }
    }

    &.model-unbind-action {
      .unbind-text {
        font-size: 12px;
        color: #f56c6c;
        cursor: pointer;
        padding: 2px 8px;
        border-radius: 4px;
        user-select: none;

        &:hover {
          background-color: #fef0f0;
          color: #f78989;
        }
      }
    }
  }

  &:hover .tree-node-actions {
    opacity: 1;
  }
}

// 拖拽相关样式
:deep(.el-table__row) {
  &.dragging {
    opacity: 0.5;
    cursor: move;
  }
}

.related-entities-cell {
  position: relative;
}

.related-entity-item {
  margin-bottom: 8px;
  display: inline-block;
  width: 100%;

  .related-entity-name {
    color: #409eff;
    text-decoration: underline;
    cursor: pointer;
    display: inline-block;
    user-select: none;

    &:hover {
      color: #66b1ff;
    }
  }
}

// Popover内容样式
:deep(.related-entity-popover) {
  max-height: 500px;
  overflow-y: auto;

  .detail-content {
    min-height: 60px;
  }

  .detail-info {
    .detail-name {
      font-size: 16px;
      font-weight: 600;
      color: #303133;
      margin-bottom: 8px;
      word-break: break-all;
    }

    .detail-category {
      font-size: 14px;
      color: #606266;
      margin-bottom: 12px;

      .detail-label {
        color: #909399;
        margin-right: 4px;
      }
    }

    .detail-fields {
      .detail-field-item {
        font-size: 13px;
        margin-bottom: 8px;
        line-height: 1.5;

        .field-label {
          color: #909399;
          margin-right: 4px;
          white-space: nowrap;
        }

        .field-value {
          color: #303133;
          word-break: break-all;
        }

        .unit-text {
          color: #909399;
          margin-left: 4px;
          font-size: 12px;
        }
      }
    }
  }
}
</style>