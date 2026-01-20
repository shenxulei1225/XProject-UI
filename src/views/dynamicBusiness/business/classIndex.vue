<template>
  <div class="model-manage-container">
    <div class="main-content">
      <div class="proTableContentHeight">
        <!-- 统一使用 ProTable 布局 -->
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
          :hideToolbarAddButton="true"
        >
          <!-- 左侧树面板顶部固定区域（Tab选择器） -->
          <template v-if="showCategoryTree" #left-panel-top>
            <!-- <ViewSelector
              v-model:active-view="currentActiveViewId"
              :views="patternStrategy.views.value"
              @view-change="handleViewChange"
            /> -->
            <!-- 调试信息：检查 views 是否正确 -->
            <!-- <div style="padding: 8px; font-size: 12px; color: #999;">
              Views: {{ patternStrategy.views.value.length }}, 
              Active: {{ currentActiveViewId }},
              HasMultiple: {{ patternStrategy.hasMultipleViews.value }}
            </div> -->
          </template>
          <!-- 左侧树面板内容区域（可滚动） -->
          <template v-if="showCategoryTree" #left-panel>
            <CategoryTreeContent
              v-model:active-business-type-code="leftTreeBusinessType"
              :tree-data="filteredCategoryTree"
              :current-business-type="currentBusinessType"
              :has-related-business="hasRelatedBusiness"
              :related-business-relations="relatedBusinessRelations"
              :has-selection="hasSelection"
              :default-expand-all="categoryTreeExpanded"
              :drag-over-category-id="dragOverCategoryId"
              @node-click="handleCategoryNodeClick"
              @add="handleAddCategory"
              @add-child="handleAddChildCategory"
              @edit="handleEditCategory"
              @delete="handleDeleteCategory"
              @unbind-model="handleUnbindModel"
              @view-all="handleViewAll"
              @search="handleCategorySearch"
              @business-type-change="handleBusinessTypeChange"
              @dragstart="handleTreeNodeDragStart"
              @dragend="handleTreeNodeDragEnd"
              @dragover="handleCategoryTreeDragOver"
              @dragleave="handleCategoryTreeDragLeave"
              @drop="handleCategoryTreeDrop"
            />
          </template>

          <!-- 工具栏 -->
          <template #toolbar-left>
            <!-- 左侧留空 -->
          </template>

          <!-- 搜索区域后的插槽 - 添加实体按钮和模型管理按钮放在这里 -->
          <template #toolbar-after-search>
            <el-button type="primary" @click="handleCreateEntity">
              添加实体
            </el-button>
            <el-button v-if="patternStrategy.showModelManage.value" @click="handleOpenModelManage">
              模型管理
            </el-button>
            <el-button type="success" @click="handleAddPage">
              <el-icon><Plus /></el-icon>
              添加页面
            </el-button>
          </template>

          <!-- 工具栏右侧 - 操作按钮 -->
          <template #toolbar-right>
            <!-- 显示全部/未分类 切换按钮 -->
            <el-button-group v-if="showCategoryTree" class="filter-btn-group">
              <el-button :type="!hasSelection && !showUncategorized ? 'primary' : 'default'" @click="handleShowAll">
                显示全部
              </el-button>
              <el-button :type="showUncategorized ? 'primary' : 'default'" @click="handleShowUncategorized">
                未分类
              </el-button>
            </el-button-group>
          </template>

          <!-- 右侧面板：区域管理页面显示分类详情 -->
          <template v-if="isRegionPage && showCategoryTree" #right-panel>
            <div class="category-detail-panel">
              <CategoryDetailPanel
                v-if="selectedCategoryDetail"
                :category="selectedCategoryDetail"
                :parent-name="selectedCategoryParentName"
                :field-map="categoryFieldMap"
                @edit="handleEditCategory"
                @delete="handleDeleteCategory"
              />
              <el-empty v-else description="请选择一个分类查看详情" />
            </div>
          </template>

          <!-- 表格列插槽 -->

          <template #customFields="{ row }">
            <CustomFieldsDisplay
              :custom-fields="row.customFields"
              :field-map="row.fieldMap"
              :get-field-name="(fieldId) => getFieldName(row, fieldId)"
              :get-field-unit="(fieldId) => getFieldUnit(row, fieldId)"
              :get-field-info="(fieldId) => getFieldInfo(row, fieldId)"
              :format-field-value="formatFieldValue"
            />
          </template>

          <template #action="{ row }">
            <el-button v-if="showCategoryTree" type="primary" link size="small" @click="handleAddChildEntity(row)">
              添加子实体
            </el-button>
            <el-button type="primary" link size="small" @click="handleViewEntity(row)">详情</el-button>
            <el-button type="primary" link size="small" @click="handleEditEntity(row)">编辑</el-button>
            <el-button type="danger" link size="small" @click="handleDeleteEntity(row)">删除</el-button>
          </template>
        </ProTable>
      </div>
    </div>

    <!-- 弹窗和抽屉组件 -->
    <BusinessEntityDrawer ref="businessEntityDrawerRef" :default-business-type-code="currentBusinessType" :model-list="modelList" :showCategoryTree="showCategoryTree" @success="handleEntitySaveSuccess" />
    <BusinessEntityDetailDrawer ref="businessEntityDetailDrawerRef" :showCategoryTree="showCategoryTree" />
    <CategoryDrawer ref="categoryDrawerRef" :fixed-business-type-code="currentBusinessType" @success="handleCategoryRefresh" />
    <ModelManageDrawer ref="modelManageDrawerRef" :current-business-type="currentBusinessType" @close="handleModelManageDrawerClose" />
    <DeviceTypeSelectDialog ref="deviceTypeSelectDialogRef" :business-type-code="currentBusinessType" @select="handleDeviceTypeSelect" @create-model="handleCreateModelFromSelect" />
    
    <!-- Pattern 配置对话框 -->
    <PatternConfigDialog
      v-model="patternConfigDialogVisible"
      :current-pattern="patternStrategy.currentPattern.value"
      :menu-id="menuId"
      @success="handlePatternConfigSuccess"
    />
  </div>
</template>

<script setup lang="ts">
/**
 * 业务管理主组件
 * 支持 4 种架构模式：A/B/C/D
 */
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getBusinessList } from '@/api/system/businessPortal'
import ProTable from '@/components/ProTable/index.vue'
import { CategoryTreeContent, CustomFieldsDisplay, PatternConfigDialog, CategoryDetailPanel, ViewSelector } from './components'
import BusinessEntityDrawer from './BusinessEntityDrawer.vue'
import BusinessEntityDetailDrawer from './BusinessEntityDetailDrawer.vue'
import CategoryDrawer from '@/views/system/category/CategoryDrawer.vue'
import ModelManageDrawer from './ModelManageDrawer.vue'
import DeviceTypeSelectDialog from './DeviceTypeSelectDialog.vue'
import { usePatternStrategy } from '@/hooks/web/usePatternStrategy'
import { useCategoryTree } from './hooks/useCategoryTree'
import { useEntityList } from './hooks/useEntityList'
import { useDragDrop } from './hooks/useDragDrop'

const route = useRoute()
const router = useRouter()

// 路由参数
const currentBusinessType = computed(() => {
  // 优先从路径参数获取（动态路由）
  // console.log('[classIndex] currentBusinessType---->>>:', route.meta.query?.businessType)
  if (route.params.code) {
    return String(route.params.code)
  }
  // 其次从 route.query 获取（标准方式）
  if (route.query.businessType) {
    return String(route.query.businessType)
  }
  // 兼容旧的 meta.query 方式
  return (route.meta as any)?.query?.businessType || ''
})
const menuId = computed(() => {
  // 对于动态业务（通过路径参数 :code 访问），不使用 menuId
  // 只有通过标准菜单访问的页面才使用 menuId
  if (route.params.code) {
    return undefined
  }
  
  // 优先从 query 参数获取（动态路由跳转时传递）
  if (route.query.menuId) {
    return Number(route.query.menuId)
  }
  // 其次从 meta 获取（标准路由配置）
  const metaId = (route.meta as any)?.id
  return metaId ? Number(metaId) : undefined
})
const routeQuery = computed(() => (route.meta as any)?.query || {})
const showCategoryTree = computed(() => routeQuery.value.showCategoryTree !== '0')

// 是否为区域管理页面
const isRegionPage = computed(() => currentBusinessType.value === 'region')

// 模式策略 - 通过 menuId 获取配置
// console.log('[classIndex] 初始化模式策略:', {
//   currentBusinessType: currentBusinessType.value,
//   menuId: menuId.value,
//   routePath: route.path,
//   routeParams: route.params,
//   routeQuery: route.query
// })

// 关联业务关系
const relatedBusinessRelations = ref<any[]>([])

// 加载关联业务关系
const loadRelatedBusinessRelations = async () => {
  // console.log('[classIndex] loadRelatedBusinessRelations---->>>:', currentBusinessType.value)
  if (!currentBusinessType.value) {
    relatedBusinessRelations.value = []
    return
  }
  try {
    // 从配置中的 views 提取关联业务关系，不再使用 API
    const views = patternStrategy.views.value || []
    // console.log('[classIndex] loadRelatedBusinessRelations views---->>>:', views)
    
    // 从 views 中提取关联业务视图（leftTreeBusinessType 不为空且不等于当前业务类型的视图）
    const relations = views
      .filter(view => {
        // 筛选出关联业务视图：leftTreeBusinessType 存在且不等于当前业务类型
        return view.leftTreeBusinessType && 
               view.leftTreeBusinessType !== currentBusinessType.value
      })
      .map((view, index) => ({
        id: index + 1, // 临时 ID
        sourceBusinessTypeCode: currentBusinessType.value,
        targetBusinessTypeCode: view.leftTreeBusinessType!,
        relationType: 'related', // 默认关系类型
        // 可以添加目标业务类型名称（如果 view 中有）
        targetBusinessTypeName: view.name
      }))
    
    // console.log('[classIndex] loadRelatedBusinessRelations relations---->>>:', relations)
    relatedBusinessRelations.value = relations
  } catch (error) {
    // console.error('[classIndex] 加载关联业务关系失败:', error)
    relatedBusinessRelations.value = []
  }
}

// 模式策略 - 通过 businessTypeCode 获取配置，传入关联业务关系
const patternStrategy = usePatternStrategy(currentBusinessType, { 
  menuId,
  relatedBusinessRelations 
})


watch(
  () => patternStrategy,
  () => {
    console.log('patternStrategy :', patternStrategy)
  },
  { immediate: true, deep: true }
)
// watch(
//   () => patternStrategy.currentLeftTreeBusinessType.value,
//   () => {
//     console.log('[classIndex] 模式策略 views.value :', patternStrategy.currentLeftTreeBusinessType.value)
//     console.log('[classIndex] 模式策略 views.value (已更新):', patternStrategy.views.value)
//   },
//   { immediate: true, deep: true }
// )

// 组件引用
const categoryTreeRef = ref<any>(null)
const businessEntityDrawerRef = ref<any>(null)
const businessEntityDetailDrawerRef = ref<any>(null)
const categoryDrawerRef = ref<any>(null)
const modelManageDrawerRef = ref<any>(null)
const deviceTypeSelectDialogRef = ref<any>(null)

// 左侧树的业务类型（视图切换时变化，分类视图用当前业务，区域视图用 region）
// 优先使用配置/视图给出的业务类型，其次用当前路由业务类型
const leftTreeBusinessType = ref(
  patternStrategy.currentLeftTreeBusinessType.value ||
  currentBusinessType.value ||
  ''
)
const hasRelatedBusiness = computed(() => relatedBusinessRelations.value.length > 0)
// console.log('[classIndex] leftTreeBusinessType:', leftTreeBusinessType.value)

// 监听模式策略的左树业务类型（从配置/视图而来），视图切换时同步
// 注意：初始化时的加载在 onMounted 中处理，这里只处理视图切换的情况
watch(
  () => patternStrategy.currentLeftTreeBusinessType.value,
  (newVal, oldVal) => {
    // 只在配置加载完成后才处理（避免初始化时使用错误的业务类型）
    if (patternStrategy.isLoading.value) {
      // console.log('[classIndex] 配置还在加载中，跳过 watch 处理')
      return
    }
    
    // 计算应该使用的业务类型：如果配置为 null，则使用当前业务类型
    const newCode = newVal !== null && newVal !== undefined 
      ? newVal 
      : (currentBusinessType.value || '')
    
    const needUpdate = newCode && newCode !== leftTreeBusinessType.value

    if (newCode && needUpdate) {
      leftTreeBusinessType.value = newCode
      // console.log('[classIndex] 视图切换：同步左树业务类型来自配置/视图:', {
        // from: 'patternStrategy.currentLeftTreeBusinessType',
        // oldVal,
        // newVal,
        // newCode,
        // currentBusinessType: currentBusinessType.value
      // })
      
      // 视图切换时重新加载分类树
      if (showCategoryTree.value) {
        loadCategoryTree().catch(err => {
          // console.error('[classIndex] 视图切换后加载分类树失败:', err)
        })
      }
    }
  }
)

// 监听数据管理配置里的业务类型变化（dmConfig.businessType）
// 当后端配置加载完成后，使用新的业务类型强制刷新右侧实体列表
const configBusinessType = ref('')
watch(
  () => patternStrategy.dmBusinessType.value,
  (newCode, oldCode) => {
    // console.log('[classIndex] dmBusinessType 变化:', { oldCode, newCode })
    configBusinessType.value = newCode || ''
    if (newCode && newCode !== oldCode) {
      // 使用最新的业务类型重新加载实体列表
      loadEntityList(null, null, true)
    }
  }
)

// 分类树 Hook - 使用 leftTreeBusinessType 加载左侧树
const {
  filteredCategoryTree, categorySearchKeyword, categoryTreeExpanded,
  selectedCategoryId, selectedCategoryName, selectedCategoryDetail,
  loadCategoryTree, loadLeftTreeModelList, handleCategoryNodeClick,
  handleAddCategory, handleAddChildCategory, handleEditCategory, handleDeleteCategory,
  handleCategoryRefresh, handleViewAll
} = useCategoryTree({
  currentBusinessType, 
  activeBusinessTypeCode: leftTreeBusinessType,  // 左侧树使用 leftTreeBusinessType
  patternStrategy,
  categoryDrawerRef, categoryTreeRef, showCategoryTree,
  onNodeClick: (data) => {
    // 点击分类节点后，重新加载实体列表
    if (data.isModel && data.originalModelId) {
      // 点击模型节点，按模型ID筛选
      loadEntityList(data.originalModelId, null)
    } else if (!data.isModel) {
      // 点击分类节点，按分类ID筛选
      loadEntityList(null, data.id)
    }
  }
})
watch(filteredCategoryTree, (newVal) => {
  // console.log('[classIndex] filteredCategoryTree 变化:', newVal)
}, { immediate: true, deep: true })

// 状态（需要在 hooks 之前声明）
const showUncategorized = ref(false)  // 是否显示未分类实体

// 实体列表 Hook - 始终使用 currentBusinessType，不受视图切换影响
const {
  filteredEntities, entityTotal, entityLoading, entityQueryParams, entityColumns, modelList,
  loadEntityList, handleEntitySearch, handleEntityReset, handleEntityPageChange, handleEntityPageSizeChange,
  handleEntitySaveSuccess, getFieldName, getFieldUnit, getFieldInfo, formatFieldValue
} = useEntityList({
  currentBusinessType,
  activeBusinessTypeCode: currentBusinessType,  // 实体列表始终使用当前页面业务类型
  patternStrategy, showCategoryTree,
  businessEntityDrawerRef, businessEntityDetailDrawerRef, deviceTypeSelectDialogRef,
  selectedCategoryId, showUncategorized
})

// 拖拽 Hook
const {
  dragOverCategoryId, handleTreeNodeDragStart, handleTreeNodeDragEnd,
  handleCategoryTreeDragOver, handleCategoryTreeDragLeave, handleCategoryTreeDrop,
  handleUnbindModel
} = useDragDrop({
  currentBusinessType, patternStrategy, showCategoryTree,
  filteredEntities, selectedCategoryId, selectedCategoryName,
  selectedModelId: ref(null),
  loadEntityList, loadModelList: async () => {},
  onCategoryRefresh: handleCategoryRefresh
})

// 状态
const hasSelection = computed(() => !!selectedCategoryId.value)
const patternConfigDialogVisible = ref(false)
const selectedCategoryParentName = ref('')  // 选中分类的父级名称
const categoryFieldMap = ref<Record<string, string>>({})  // 分类字段映射

// 多视图支持 - 当前激活的视图ID
const currentActiveViewId = computed({
  get: () => patternStrategy.activeViewId.value,
  set: (val: string) => patternStrategy.setActiveView(val)
})

/**
 * 处理视图切换
 * 
 * 当用户主动切换视图时：
 * 1. 更新左侧树业务类型
 * 2. 重新加载左侧分类树（如果需要合并模型，先加载模型列表）
 * 3. 清除分类筛选状态
 * 
 * 注意：实体列表的 businessType 不变，只有分类筛选被清除
 *
 * @param viewId 新的视图ID
 */
const handleViewChange = async (viewId: string) => {
  // 设置激活视图
  patternStrategy.setActiveView(viewId)
  
  // 性能监控：记录视图切换总耗时
  const viewChangeStartTime = performance.now()
  
  // 等待 Vue 响应式更新完成
  await nextTick()
  
  // 获取新视图的左侧树业务类型
  const newLeftTreeBusinessType = patternStrategy.currentLeftTreeBusinessType.value
  const newBusinessTypeCode = newLeftTreeBusinessType || currentBusinessType.value || ''
  
  // 清除选中状态
  selectedCategoryId.value = null
  selectedCategoryName.value = ''
  selectedCategoryDetail.value = null
  
  // 更新左侧树业务类型
  leftTreeBusinessType.value = newBusinessTypeCode
  
  // 加载左侧分类树
  const treeLoadStartTime = performance.now()
  if (showCategoryTree.value) {
    // 判断新视图是否需要合并模型
    const isCurrentBusiness = newBusinessTypeCode === currentBusinessType.value
    const shouldMergeModel = isCurrentBusiness && patternStrategy.shouldMergeModelToTree.value
    
    if (shouldMergeModel) {
      // 先加载模型列表，再加载分类树
      const modelListStartTime = performance.now()
      await loadLeftTreeModelList()
      const modelListEndTime = performance.now()
      if (modelListEndTime - modelListStartTime > 10) {
        // console.log('[handleViewChange] ⏱️ 加载模型列表耗时:', {
        //   duration: `${(modelListEndTime - modelListStartTime).toFixed(2)} ms`
        // })
      }
      
      const categoryTreeStartTime = performance.now()
      await loadCategoryTree()
      const categoryTreeEndTime = performance.now()
      if (categoryTreeEndTime - categoryTreeStartTime > 10) {
        // console.log('[handleViewChange] ⏱️ 加载分类树耗时:', {
        //   duration: `${(categoryTreeEndTime - categoryTreeStartTime).toFixed(2)} ms`
        // })
      }
    } else {
      // 直接加载分类树
      const categoryTreeStartTime = performance.now()
      await loadCategoryTree()
      const categoryTreeEndTime = performance.now()
      if (categoryTreeEndTime - categoryTreeStartTime > 10) {
        // console.log('[handleViewChange] ⏱️ 加载分类树耗时:', {
        //   duration: `${(categoryTreeEndTime - categoryTreeStartTime).toFixed(2)} ms`
        // })
      }
    }
  }
  const treeLoadEndTime = performance.now()
  const treeLoadDuration = treeLoadEndTime - treeLoadStartTime
  
  // 性能优化：让树先渲染，实体列表异步加载（不阻塞 UI）
  // 使用 nextTick 确保树组件已经更新，然后异步加载实体列表
  await nextTick()
  
  // 记录树加载完成时间
  const treeRenderStartTime = performance.now()
  
  // 使用 setTimeout 进一步延迟，让浏览器有机会渲染树
  setTimeout(() => {
    loadEntityList()
  }, 0)
  
  // 性能监控：记录总耗时
  requestAnimationFrame(() => {
    nextTick(() => {
      const viewChangeEndTime = performance.now()
      const totalDuration = viewChangeEndTime - viewChangeStartTime
      const treeRenderDuration = viewChangeEndTime - treeRenderStartTime
      
      if (totalDuration > 100) {
        // console.log('[handleViewChange] ⏱️ 视图切换总耗时:', {
        //   totalDuration: `${totalDuration.toFixed(2)} ms`,
        //   treeLoadDuration: `${treeLoadDuration.toFixed(2)} ms`,
        //   treeRenderDuration: `${treeRenderDuration.toFixed(2)} ms`,
        //   newBusinessTypeCode
        // })
      }
    })
  })
}

// 监听选中分类变化，加载字段映射和实体数据
watch(selectedCategoryDetail, async (category) => {
  if (!category) {
    categoryFieldMap.value = {}
    selectedCategoryParentName.value = ''
    return
  }
  
  // 设置父级名称
  if (category.parentId) {
    const findParent = (nodes: any[], targetId: number): any => {
      for (const node of nodes) {
        if (node.id === targetId) {
          return node
        }
        if (node.children) {
          const found = findParent(node.children, targetId)
          if (found) return found
        }
      }
      return null
    }
    const parent = findParent(filteredCategoryTree.value, Number(category.parentId))
    selectedCategoryParentName.value = parent?.name || ''
  } else {
    selectedCategoryParentName.value = ''
  }
  
  // 如果分类是实体，加载模型字段信息和实体数据
  if (category.entityModelId) {
    try {
      const [templateModule, businessEntitiesModule] = await Promise.all([
        import('@/api/template'),
        import('@/api/businessEntities')
      ])
      const TemplateModelApi = templateModule.TemplateModelApi || (templateModule as any).default
      const BusinessEntityApi = businessEntitiesModule as any
      
      // 加载模型字段信息
      const modelRes = await TemplateModelApi.getModel(category.entityModelId)
      const model = modelRes?.data || modelRes
      
      if (model?.fieldAssignments) {
        const fieldMap: Record<string, string> = {}
        model.fieldAssignments.forEach((assignment: any) => {
          if (assignment.field) {
            fieldMap[String(assignment.field.id)] = assignment.field.name
          }
        })
        categoryFieldMap.value = fieldMap
      } else {
        categoryFieldMap.value = {}
      }
      
      // 如果分类关联了实体，加载实体数据并合并到 category 对象中
      if (category.entityId) {
        try {
          const entityRes = await BusinessEntityApi.getBusinessEntity({
            id: category.entityId,
            businessTypeCode: currentBusinessType.value
          })
          const entity = entityRes?.data || entityRes
          if (entity && entity.customFields) {
            // 将实体的 customFields 合并到 category 对象中
            selectedCategoryDetail.value = {
              ...category,
              customFields: entity.customFields
            }
          }
        } catch (error) {
          // console.error('加载实体数据失败:', error)
        }
      }
    } catch (error) {
      // console.error('加载字段映射失败:', error)
      categoryFieldMap.value = {}
    }
  } else {
    categoryFieldMap.value = {}
  }
}, { immediate: true, deep: true })

// 事件处理
const handleCategorySearch = (keyword: string) => { categorySearchKeyword.value = keyword }

// 处理业务类型切换（tab 切换时触发）
const handleBusinessTypeChange = async (newBusinessTypeCode: string) => {
  // console.log('[classIndex] 业务类型切换（tab）:', {
  //   from: leftTreeBusinessType.value,
  //   to: newBusinessTypeCode
  // })
  
  // leftTreeBusinessType 已经通过 v-model 自动更新了，这里只需要重新加载分类树
  if (showCategoryTree.value && newBusinessTypeCode) {
    // 判断是否需要合并模型
    const isCurrentBusiness = newBusinessTypeCode === currentBusinessType.value
    const shouldMergeModel = isCurrentBusiness && patternStrategy.shouldMergeModelToTree.value
    
    if (shouldMergeModel) {
      // 先加载模型列表，再加载分类树
      await loadLeftTreeModelList()
      await loadCategoryTree()
    } else {
      // 直接加载分类树
      await loadCategoryTree()
    }
    
    // 清除选中状态
    selectedCategoryId.value = null
    selectedCategoryName.value = ''
    selectedCategoryDetail.value = null
  }
}
const handleCreateEntity = () => {
  patternStrategy.showDeviceTypeSelect.value ? deviceTypeSelectDialogRef.value?.open() : businessEntityDrawerRef.value?.open(currentBusinessType.value)
}
const handleViewEntity = (row: any) => { businessEntityDetailDrawerRef.value?.open(row) }
const handleEditEntity = (row: any) => { businessEntityDrawerRef.value?.openForEdit(row) }
const handleDeleteEntity = async (row: any) => {
  const { deleteBusinessEntity } = await import('@/api/businessEntities')
  try {
    await ElMessageBox.confirm(`确定要删除实体"${row.name}"吗？`, '提示', { type: 'warning' })
    await deleteBusinessEntity(row.id, currentBusinessType.value, false)
    ElMessage.success('删除成功')
    await loadEntityList()
  } catch {}
}
const handleAddChildEntity = (row: any) => { businessEntityDrawerRef.value?.open(currentBusinessType.value, undefined, row.id) }
const handleOpenModelManage = () => { modelManageDrawerRef.value?.open() }

/**
 * 处理添加页面
 */
const handleAddPage = async () => {
  try {
    // 获取业务列表，找到当前业务类型的 menuId
    const businessList = await getBusinessList()
    const currentBusiness = businessList.find(b => b.code === currentBusinessType.value)
    
    if (!currentBusiness || !currentBusiness.menuId) {
      ElMessage.warning('该业务还没有创建菜单，无法添加页面')
      return
    }
    
    // 跳转到模板配置页面
    router.push({
      path: '/dynamicBusiness/templateConfig',
      query: {
        parentMenuId: currentBusiness.menuId,
        businessType: currentBusinessType.value,
        from: 'business'
      }
    })
  } catch (error) {
    // console.error('获取业务信息失败:', error)
    ElMessage.error('获取业务信息失败，请稍后重试')
  }
}
// 标记是否从模型选择对话框打开的模型管理
const isModelManageFromSelect = ref(false)

const handleModelManageDrawerClose = () => {
  handleCategoryRefresh()
  loadEntityList()
  // 如果是从模型选择对话框打开的，刷新模型列表
  if (isModelManageFromSelect.value) {
    deviceTypeSelectDialogRef.value?.refresh()
    isModelManageFromSelect.value = false
  }
}

// 从模型选择对话框点击创建模型
const handleCreateModelFromSelect = () => {
  isModelManageFromSelect.value = true
  modelManageDrawerRef.value?.open()
}

const handleDeviceTypeSelect = (model: any) => {
  // 先关闭模型选择对话框
  deviceTypeSelectDialogRef.value?.close()
  // 打开实体编辑抽屉
  businessEntityDrawerRef.value?.open(currentBusinessType.value, undefined, undefined, model)
}

// 显示全部：清除分类选择，显示所有实体
const handleShowAll = () => {
  selectedCategoryId.value = null
  selectedCategoryName.value = ''
  selectedCategoryDetail.value = null
  showUncategorized.value = false
  loadEntityList()
}

// 显示未分类实体
const handleShowUncategorized = () => {
  selectedCategoryId.value = null
  selectedCategoryName.value = ''
  selectedCategoryDetail.value = null
  showUncategorized.value = true
  loadEntityList()
}

// Pattern 配置相关
const handlePatternConfigSuccess = async () => {
  // 刷新配置并重新加载数据
  await patternStrategy.refreshConfig()
  if (showCategoryTree.value) {
    // 强制刷新分类树（会自动处理模型列表）
    await Promise.all([loadCategoryTree(), loadEntityList()])
  } else {
    await loadEntityList()
  }
}

// 生命周期
// 生命周期 - 添加防重复执行标志（使用模块级变量，防止组件实例重复创建时的问题）
let globalMountedFlag = false
const isMounted = ref(false)

onMounted(async () => {
  // 防止重复执行（双重检查：实例级 + 模块级）
  if (isMounted.value || globalMountedFlag) {
    return
  }
  isMounted.value = true
  globalMountedFlag = true
  
  console.log('[onMounted] 开始初始化，等待配置加载完成')
  
  // 步骤1: 等待配置加载完成（必须等待，确保能从 views 中提取关联业务关系）
  if (menuId.value) {
    // 如果有 menuId，配置会从后端异步加载，必须等待
    console.log('[onMounted] 等待后端配置加载完成，menuId:', menuId.value)
    const waitForConfig = () => {
      return new Promise<void>((resolve) => {
        // 如果已经加载完成，直接返回
        if (!patternStrategy.isLoading.value) {
          console.log('[onMounted] 配置已加载完成')
          resolve()
          return
        }
        
        // 监听 isLoading 变化
        const checkInterval = setInterval(() => {
          if (!patternStrategy.isLoading.value) {
            clearInterval(checkInterval)
            console.log('[onMounted] 配置加载完成')
            resolve()
          }
        }, 50)
        
        // 最多等待5秒（增加超时时间，确保配置能加载完成）
        setTimeout(() => {
          clearInterval(checkInterval)
          console.warn('[onMounted] 配置加载超时，继续执行')
          resolve()
        }, 5000)
      })
    }
    await waitForConfig()
  } else {
    // 没有 menuId，使用本地配置（同步的）
    console.log('[onMounted] 使用本地配置，无需等待')
  }
  
  // 步骤2: 从配置中的 views 加载关联业务关系（必须在配置加载完成后）
  await loadRelatedBusinessRelations()
  console.log('[onMounted] 关联业务关系加载完成')
  
  // 步骤3: 配置加载完成后，确保 leftTreeBusinessType 被正确设置
  // 等待 Vue 响应式更新完成
  await nextTick()
  
  // 从配置中获取业务类型
  // 优先级：
  // 1. patternStrategy.currentLeftTreeBusinessType（视图配置的左侧树业务类型）
  // 2. patternStrategy.dmBusinessType（配置的业务类型，非常重要！用于加载分类、新增模型、实体等）
  // 3. currentBusinessType（当前页面的业务类型，从路由获取）
  const configLeftTreeBusinessType = patternStrategy.currentLeftTreeBusinessType.value
  const dmBusinessType = patternStrategy.dmBusinessType.value
  console.log('[onMounted] 准备计算 finalBusinessType:', {
    configLeftTreeBusinessType,
    dmBusinessType,
    currentBusinessType: currentBusinessType.value,
    currentBusinessTypeType: typeof currentBusinessType.value,
    leftTreeBusinessType: leftTreeBusinessType.value
  })
  
  // 计算最终使用的业务类型
  // 优先使用配置的业务类型（dmBusinessType），这是配置的业务类型，用于加载分类、新增模型、实体等
  let finalBusinessType = ''
  if (configLeftTreeBusinessType !== null && configLeftTreeBusinessType !== undefined && configLeftTreeBusinessType !== '') {
    // 如果视图配置了 leftTreeBusinessType，使用它
    finalBusinessType = configLeftTreeBusinessType
    console.log('[onMounted] 使用视图配置的左侧树业务类型:', finalBusinessType)
  } else if (dmBusinessType) {
    // 优先使用配置的业务类型（dataManagementConfigRef.value.businessType）
    // 这个值很重要，用于加载当前业务分类、新增模型、实体等操作
    finalBusinessType = dmBusinessType
    console.log('[onMounted] 使用配置的业务类型 (dmBusinessType):', finalBusinessType)
  } else if (currentBusinessType.value) {
    // 回退到当前页面的业务类型
    finalBusinessType = currentBusinessType.value
    console.log('[onMounted] 使用当前页面的业务类型:', finalBusinessType)
  } else {
    console.error('[onMounted] ⚠️ 无法确定业务类型:', {
      configLeftTreeBusinessType,
      dmBusinessType,
      currentBusinessType: currentBusinessType.value,
      route: route.path,
      routeParams: route.params,
      routeQuery: route.query
    })
  }
  
  // 更新 leftTreeBusinessType（确保使用配置的业务类型）
  if (finalBusinessType && finalBusinessType !== leftTreeBusinessType.value) {
    leftTreeBusinessType.value = finalBusinessType
    console.log('[onMounted] 设置左侧树业务类型:', {
      from: configLeftTreeBusinessType !== null && configLeftTreeBusinessType !== undefined ? '配置' : '当前业务',
      finalBusinessType,
      configLeftTreeBusinessType,
      currentBusinessType: currentBusinessType.value
    })
  } else if (!finalBusinessType) {
    console.error('[onMounted] ❌ finalBusinessType 为空，无法设置 leftTreeBusinessType')
  }
  
  // 再次等待，确保 leftTreeBusinessType 已经同步到 useCategoryTree hook
  await nextTick()
  
  // 如果 finalBusinessType 还是为空，尝试从其他地方获取
  if (!finalBusinessType) {
    console.warn('[onMounted] ⚠️ finalBusinessType 为空，尝试从其他地方获取')
    // 尝试从 leftTreeBusinessType 获取（可能已经被 watch 设置过了）
    if (leftTreeBusinessType.value) {
      finalBusinessType = leftTreeBusinessType.value
      console.log('[onMounted] 从 leftTreeBusinessType 获取:', finalBusinessType)
    }
    // 如果还是为空，并且 currentBusinessType 也有值，使用 currentBusinessType
    else if (currentBusinessType.value) {
      finalBusinessType = currentBusinessType.value
      leftTreeBusinessType.value = finalBusinessType
      console.log('[onMounted] 使用 currentBusinessType:', finalBusinessType)
    }
  }
  
  console.log('[onMounted] 配置加载完成，开始加载数据:', {
    leftTreeBusinessType: leftTreeBusinessType.value,
    currentBusinessType: currentBusinessType.value,
    showCategoryTree: showCategoryTree.value,
    finalBusinessType,
    configLeftTreeBusinessType,
    shouldMergeModel: patternStrategy.shouldMergeModelToTree.value,
    isLoading: patternStrategy.isLoading.value,
    routePath: route.path,
    routeParams: route.params,
    routeQuery: route.query
  })
  
  // 步骤4: 加载分类树和其他数据（使用配置的业务类型）
  console.log('[onMounted] 检查是否需要加载分类树:', {
    showCategoryTree: showCategoryTree.value,
    finalBusinessType,
    shouldLoad: showCategoryTree.value && finalBusinessType
  })
  
  if (showCategoryTree.value && finalBusinessType) {
    console.log('[onMounted] ✅ 满足条件，开始加载分类树')
    if (patternStrategy.shouldMergeModelToTree.value) {
      // 模式B：需要合并模型到分类树，先加载模型列表，再加载分类树
      console.log('[onMounted] 模式B：先加载模型列表，再加载分类树')
      await loadLeftTreeModelList()
      await Promise.all([
        loadCategoryTree(),
        loadEntityList()
      ]).catch(err => {
        console.error('[classIndex] 数据加载失败:', err)
      })
    } else {
      // 其他模式：直接加载分类树和实体列表
      console.log('[onMounted] 直接加载分类树和实体列表')
      await Promise.all([
        loadCategoryTree(),
        loadEntityList()
      ]).catch(err => {
        console.error('[classIndex] 数据加载失败:', err)
      })
    }
  } else {
    // 无分类树：只加载实体列表
    console.log('[onMounted] ⚠️ 不满足加载分类树的条件，只加载实体列表:', {
      showCategoryTree: showCategoryTree.value,
      finalBusinessType,
      reason: !showCategoryTree.value ? 'showCategoryTree 为 false' : !finalBusinessType ? 'finalBusinessType 为空' : '未知原因'
    })
    await loadEntityList().catch(err => {
      console.error('[classIndex] 实体列表加载失败:', err)
    })
  }
  
  console.log('[onMounted] 初始化完成')
  
})

// 组件卸载时重置标志
onUnmounted(() => {
  globalMountedFlag = false
  isMounted.value = false
})
</script>

<style scoped lang="scss">
.model-manage-container { 
  // 使用固定高度，防止整个页面滚动
  // 计算公式：100vh - 顶部导航 - 标签页 - 内边距
  height: calc(100vh - var(--top-tool-height, 50px) - var(--tags-view-height, 34px) - var(--app-content-padding, 20px) * 2);
  display: flex; 
  flex-direction: column;
  overflow: hidden; /* 防止整个容器滚动 */
}
.main-content { 
  flex: 1; 
  overflow: hidden;
  min-height: 0; /* 重要：让 flex 子元素可以正确收缩 */
}
.proTableContentHeight { 
  height: 100%;
  overflow: hidden; /* 防止内容溢出 */
}

// 区域管理页面右侧分类详情面板样式
.category-detail-panel {
  height: 100%;
  padding: 16px;
  overflow: auto;
  background: var(--el-bg-color);
  border-left: 1px solid var(--el-border-color-light);
}
</style>
