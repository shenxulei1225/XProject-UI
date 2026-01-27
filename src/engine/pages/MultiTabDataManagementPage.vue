<!--
  多Tab数据管理页面
  
  实现多Tab页面布局，支持视图切换、左侧树和右侧列表
  
  @see .kiro/specs/动态业务管理/页面模板引擎/design.md
-->

<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import ProTable from '@/components/ProTable/index.vue'
import ViewSelector from '@/views/dynamicBusiness/business/components/ViewSelector.vue'
import CategoryTreeContent from '@/views/dynamicBusiness/business/components/tree/CategoryTreeContent.vue'
import BusinessEntityDrawer from '@/views/dynamicBusiness/business/BusinessEntityDrawer.vue'
import BusinessEntityDetailDrawer from '@/views/dynamicBusiness/business/BusinessEntityDetailDrawer.vue'
import ModelSelectDialog from '@/views/dynamicBusiness/business/ModelTypeSelectDialog.vue'
import ModelManageDrawer from '@/views/dynamicBusiness/business/ModelManageDrawer.vue'
import CategoryDrawer from '@/views/system/category/CategoryDrawer.vue'
import type { ParsedPageConfig } from '../types'
import { usePatternStrategy } from '@/hooks/web/usePatternStrategy'
import { useCategoryTree } from '@/views/dynamicBusiness/business/hooks/useCategoryTree'
import { useEntityList } from '@/views/dynamicBusiness/business/hooks/useEntityList'
import { useDragDrop } from '@/views/dynamicBusiness/business/hooks/useDragDrop'

import type { PatternConfig } from '@/types/pattern-config'

interface Props {
  config: ParsedPageConfig
  patternConfig?: PatternConfig
  /** 原始配置中的业务类型（优先级高于路由参数） */
  businessType?: string | null
}
const props = defineProps<Props>()
const route = useRoute()
console.log('props :', props.config)

/**
 * 路由携带的业务类型
 * 优先级： 
 * 1. route.params.code（动态路由参数，如 /dynamicBusiness/equipment）
 * 2. route.query.query（查询参数）
 * 3. route.meta.query.query（meta 中的查询参数）
 */
const routeBusinessType = computed(() => {
  if (route.params.code) {
    return String(route.params.code)
  }
  if (route.query.query) {
    return String(route.query.query)
  }
  return (route.meta as any)?.query?.query || ''
})

/**
 * 从路由获取 menuId
 * 优先级：
 * 1. route.query.menuId（动态路由跳转时传递）
 * 2. route.meta.id（标准路由配置）
 */
const menuId = computed(() => {
  if (route.query.menuId) {
    return Number(route.query.menuId)
  }
  const metaId = (route.meta as any)?.id
  return metaId ? Number(metaId) : undefined
})

// 当前激活的视图ID（单一数据源）
// 兼容单视图页面：如果 views 为空，使用配置中的 pattern 等信息创建一个默认视图
const activeViewId = ref<string>(props.config.defaultViewId || props.config.views[0]?.id || 'default')

// 使用模式策略
// 直接使用传入的 patternConfig，不再调用 API
const patternStrategy = usePatternStrategy(
  computed(() => routeBusinessType.value || ''),
  {
    // 直接使用传入的 patternConfig
    patternConfig: computed(() => props.patternConfig || {
      pattern: 'B',
      leftTreeType: 'category-model',
      rightContentType: 'entity-list',
      dragBehavior: 'model-category',
      addChildBehavior: 'category',
      showModelManage: true,
      showDeviceTypeSelect: true,
      categoryDrawerEntityMode: false
    }),
    // 传入模板引擎管理的 activeViewId，确保单一数据源
    templateActiveViewId: activeViewId,
    // 传入模板引擎解析的视图列表
    templateViews: computed(() => props.config.views)
  }
)

// 当前激活的视图配置（从 patternStrategy.activeView 获取，已统一管理）
// 兼容单视图页面：如果 views 为空，创建一个默认视图配置
const activeView = computed(() => {
  if (patternStrategy.activeView.value) {
    return patternStrategy.activeView.value
  }
  if (props.config.views && props.config.views.length > 0) {
    return props.config.views[0]
  }
  // 单视图页面兼容：创建一个默认视图配置
  return {
    id: 'default',
    name: '默认视图',
    pattern: props.patternConfig?.pattern || 'B',
    leftTreeBusinessType: undefined,
    isDefault: true
  }
})

/**
 * 右侧实体列表的业务类型代码
 * 
 * 用途：确定右侧实体列表应该加载哪个业务类型的数据
 * 
 * 取值逻辑（优先级从高到低）：
 * 1. 视图配置中的 rightContentBusinessType（新增：支持视图级别的右侧业务对象配置）
 * 2. Props 中传递的 businessType（从原始配置中提取，作为默认值）
 * 3. 路由参数中的业务类型（routeBusinessType）
 * 4. 如果都没有，返回空字符串
 * 
 * 问题分析：
 * - 如果创建任务关联页面时，路由参数可能指向维修页面（maintenance）
 * - 但页面配置中应该存储了正确的业务类型（task）
 * - 优先使用配置中的业务类型可以避免路由参数错误导致的数据混淆
 * 
 * 新功能：
 * - 支持视图级别的 rightContentBusinessType，允许不同视图使用不同的右侧业务对象
 * - 例如：左侧"区域视图"（task）+ 右侧"设备对象"（equipment）
 * 
 * 注意：不应该使用 leftTreeBusinessType，因为那是左侧树的业务类型
 */
const rightContentBusinessType = computed<string>(() => {
  // 优先级1：视图配置中的 rightContentBusinessType（新增）
  if (activeView.value?.rightContentBusinessType) {
    console.log('[MultiTabDataManagementPage] ✅ 使用视图配置的右侧业务类型:', {
      viewName: activeView.value.name,
      rightContentBusinessType: activeView.value.rightContentBusinessType,
      source: 'view.rightContentBusinessType'
    })
    return String(activeView.value.rightContentBusinessType)
  }
  
  // 优先级2：Props 中传递的 businessType（从原始配置中提取，作为默认值）
  console.log('[MultiTabDataManagementPage] 检查业务类型:', {
    propsBusinessType: props.businessType,
    routeBusinessType: routeBusinessType.value,
    activeViewRightContentBusinessType: activeView.value?.rightContentBusinessType,
    allProps: Object.keys(props)
  })
  
  if (props.businessType) {
    console.log('[MultiTabDataManagementPage] ✅ 使用页面配置的业务类型（默认值）:', props.businessType)
    return String(props.businessType)
  }
  
  // 优先级3：如果配置中没有，使用路由参数
  if (routeBusinessType.value) {
    console.log('[MultiTabDataManagementPage] 使用路由参数中的业务类型:', routeBusinessType.value, {
      routeParams: route.params,
      routeQuery: route.query,
      routeMeta: route.meta,
      warning: '路由参数可能不正确，建议检查页面配置中的 businessType'
    })
    return routeBusinessType.value
  }
  
  console.warn('[MultiTabDataManagementPage] 未找到业务类型，可能导致数据加载错误', {
    routeBusinessType: routeBusinessType.value,
    propsBusinessType: props.businessType,
    activeViewRightContentBusinessType: activeView.value?.rightContentBusinessType,
    routeParams: route.params,
    routeQuery: route.query,
    routeMeta: route.meta
  })
  return ''
})

/**
 * 左侧树使用的业务类型代码
 * 
 * 【优化】直接使用 patternStrategy.currentLeftTreeBusinessType
 * 移除冗余的 viewBusinessTypeCode 和 activeBusinessTypeCodeForTree
 * CategoryTreeContent 现在支持 computed prop，可以直接传入
 */

// 分类树相关
const categoryDrawerRef = ref()
const categoryTreeRef = ref()
/**
 * 【优化】是否显示左侧分类树
 * 当前所有模式都显示分类树，使用 computed 保持类型一致性
 * 如果将来需要动态控制，可以基于 patternStrategy 或其他配置计算
 */
const showCategoryTree = computed(() => true)

// 使用分类树Hook
const {
  filteredCategoryTree,
  selectedCategoryId,
  selectedCategoryName,
  leftTreeModelList,
  loadCategoryTree,
  loadLeftTreeModelList,
  handleCategoryNodeClick,
  handleAddCategory,
  handleAddChildCategory,
  handleEditCategory,
  handleDeleteCategory,
  handleCategoryRefresh,
  handleViewAll,
  toggleCategorySearch,
  categoryTreeExpanded
} = useCategoryTree({
  rightContentBusinessType: rightContentBusinessType,
  viewBusinessTypeCode: patternStrategy.currentLeftTreeBusinessType,
  patternStrategy,
  categoryDrawerRef,
  categoryTreeRef,
  showCategoryTree,
  // 统一分类节点点击逻辑，在 onNodeClick 中处理实体列表加载
  onNodeClick: (data: any) => {
    console.log('[MultiTabDataManagementPage] onNodeClick 被调用:', {
      data,
      isModel: data.isModel,
      hasId: !!data.id,
      hasOriginalModelId: !!data.originalModelId
    })

    try {
      // 加载对应的实体列表
      if (data.id && !data.isModel) {
        // 分类节点：只传 categoryId
        console.log('[MultiTabDataManagementPage] 点击分类节点:', data.id)
        loadEntityList(null, data.id)
      } else if (data.isModel && data.originalModelId) {
        // 模型节点：在模式B下，实体不直接关联分类，只有模型关联分类
        // 所以点击模型节点时，我们需要检查该模型是否关联到当前分类
        // 如果关联，就显示该模型的所有实体；如果不关联，就显示空
        const modelId = data.originalModelId
        const categoryId = data.parentCategoryId || data.categoryId || null

        console.log('[MultiTabDataManagementPage] 点击模型节点:', {
          modelId,
          categoryId,
          parentCategoryId: data.parentCategoryId,
          dataCategoryId: data.categoryId
        })

        // 模型节点：显示该模型的所有实体
        // 在模式B下，模型关联到分类，所以该模型的所有实体都应该显示
        // 不需要检查分类关联，因为点击模型节点就是为了查看该模型的实体
        console.log('[MultiTabDataManagementPage] 点击模型节点，显示该模型的所有实体:', {
          modelId,
          categoryId,
          parentCategoryId: data.parentCategoryId,
          dataCategoryId: data.categoryId
        })

        loadEntityList(modelId, null) // 只传递modelId，不传递categoryId
      } else {
        console.log('[MultiTabDataManagementPage] 点击其他节点，加载默认列表')
        loadEntityList()
      }
    } catch (error) {
      console.error('[MultiTabDataManagementPage] onNodeClick 处理出错:', error)
      // 即使出错也要确保UI能响应后续点击
    }
  }
})

// 实体列表相关
const businessEntityDrawerRef = ref()
const businessEntityDetailDrawerRef = ref()
const modelSelectDialogRef = ref()
const modelManageDrawerRef = ref()
const showUncategorized = ref(false)

// 使用实体列表Hook
const {
  filteredEntities,
  entityLoading,
  entityTotal,
  entityQueryParams,
  entityColumns,
  loadModelList,
  selectedModelId,
  loadEntityList,
  handleCreateEntity,
  handleViewEntity,
  handleEditEntity,
  handleDeleteEntity,
  handleEntitySearch,
  handleEntityReset,
  handleEntityPageChange,
  handleEntityPageSizeChange,
  handleEntitySaveSuccess
} = useEntityList({
  rightContentBusinessType: rightContentBusinessType,
  viewBusinessTypeCode: patternStrategy.currentLeftTreeBusinessType,
  patternStrategy,
  showCategoryTree,
  businessEntityDrawerRef,
  businessEntityDetailDrawerRef,
  deviceTypeSelectDialogRef: modelSelectDialogRef,
  selectedCategoryId,
  onCategoryRefresh: handleCategoryRefresh
})

// 复用通用拖拽/解绑逻辑
// 【优化】移除废弃变量（draggedEntity、draggedModelNode、draggedCategoryNode）
const {
  dragOverCategoryId,
  handleTreeNodeDragStart,
  handleTreeNodeDragEnd,
  handleCategoryNodeDragStart,
  handleCategoryNodeDragEnd,
  handleCategoryTreeDragOver,
  handleCategoryTreeDragLeave,
  handleCategoryTreeDrop,
  handleEntityDragStart,
  handleEntityDragEnd,
  handleUnbindModel
} = useDragDrop({
  rightContentBusinessType: rightContentBusinessType,
  patternStrategy,
  showCategoryTree,
  filteredEntities,
  selectedCategoryId,
  selectedCategoryName,
  selectedModelId,
  loadEntityList,
  loadModelList,
  onCategoryRefresh: handleCategoryRefresh
})

// 视图切换处理
const handleViewChange = async (viewId: string) => {
  // 【关键优化】直接更新 activeViewId（单一数据源），patternStrategy 会自动同步
  activeViewId.value = viewId
  console.log('[MultiTabDataManagementPage] 视图切换:', {
    viewId,
    activeViewId: activeViewId.value,
    currentPattern: patternStrategy.currentPattern.value,
    activeView: activeView.value,
    activeViewPattern: activeView.value?.pattern
  })
  // 重新加载分类树和实体列表
  if (showCategoryTree.value) {
    if (patternStrategy.shouldMergeModelToTree.value) {
      // 模式B：并行加载分类树和模型列表，然后合并
      const categoryTreePromise = loadCategoryTree()
      const modelListPromise = loadLeftTreeModelList()
      await Promise.all([categoryTreePromise, modelListPromise])
    } else {
      // 模式A/C：只需要加载分类树
      await loadCategoryTree()
    }
  }
  await loadEntityList()
}

// 显示全部
const handleShowAll = () => {
  handleViewAll()
  loadEntityList()
}

// 显示未分类
const handleShowUncategorized = () => {
  showUncategorized.value = !showUncategorized.value
}

// 选择模型后的处理
const handleModelSelect = (modelId: string | number) => {
  // 关闭模型选择弹窗
  if (modelSelectDialogRef.value?.close) {
    modelSelectDialogRef.value.close()
  }
  
  // 打开实体抽屉
  if (businessEntityDrawerRef.value) {
    businessEntityDrawerRef.value.open(rightContentBusinessType.value, undefined, modelId)
  }
}

// 点击“添加实体”：先弹出模型选择弹框
const handleCreateEntityClick = () => {
  if (!rightContentBusinessType.value) {
    ElMessage.warning('未获取到业务类型，无法创建实体')
    return
  }
  if (modelSelectDialogRef.value?.open) {
    modelSelectDialogRef.value.open()
  } else {
    ElMessage.warning('模型选择弹框未就绪')
  }
}

// 打开模型管理抽屉
const handleOpenModelManage = () => {
  if (modelManageDrawerRef.value?.open) {
    modelManageDrawerRef.value.open(rightContentBusinessType.value)
  }
}

// 从模型选择弹框点击“创建模型”：打开模型管理抽屉，并直接进入“新增模型”模式
const handleCreateModelFromDialog = () => {
  if (!rightContentBusinessType.value) {
    ElMessage.warning('未获取到业务类型，无法创建模型')
    return
  }
  if (modelManageDrawerRef.value?.open) {
    modelManageDrawerRef.value.open(rightContentBusinessType.value, 'create')
  }
}

// 处理模型管理抽屉关闭事件，刷新设备类型选择弹窗的数据
const handleModelManageDrawerClose = () => {
  // 刷新模型选择弹窗的数据
  if (modelSelectDialogRef.value?.refresh) {
    modelSelectDialogRef.value.refresh()
  }
  // 同时刷新分类树中的模型列表（如果是模式B，分类树会显示模型）
  if (patternStrategy.shouldMergeModelToTree.value) {
    loadLeftTreeModelList()
  }
}

// 初始化标志位：防止 watch 在初始化期间触发
const isInitializing = ref(false)

// 初始化加载
onMounted(async () => {
  if (isInitializing.value) return
  isInitializing.value = true
  
  try {
    console.log('[MultiTabDataManagementPage] 初始化加载:', {
      rightContentBusinessType: rightContentBusinessType.value,
      leftTreeBusinessType: patternStrategy.currentLeftTreeBusinessType.value,
      menuId: menuId.value,
      activeView: activeView.value,
      activeViewId: activeViewId.value,
      activeViewLeftTreeBusinessType: activeView.value?.leftTreeBusinessType,
      pattern: activeView.value?.pattern,
      showCategoryTree: showCategoryTree.value,
      allViews: (props.config.views || []).map(v => ({
        id: v.id,
        name: v.name,
        leftTreeBusinessType: v.leftTreeBusinessType,
        pattern: v.pattern
      })),
      businessTypeSource: {
        fromProps: props.businessType,
        fromRoute: routeBusinessType.value,
        finalUsed: rightContentBusinessType.value,
        source: props.businessType ? 'props (配置)' : (routeBusinessType.value ? 'route (路由)' : 'none (未找到)')
      }
    })
    
    // 如果业务类型为空，等待路由更新
    if (!rightContentBusinessType.value) {
      console.warn('[MultiTabDataManagementPage] 右侧业务类型为空，等待路由更新')
      return
    }
    
    // 加载分类树和模型列表
    if (showCategoryTree.value) {
      if (patternStrategy.shouldMergeModelToTree.value) {
        console.log('[MultiTabDataManagementPage] 模式B：并行加载分类树和模型列表，然后合并')
        // 同时开始加载分类树和模型列表（并行加载，提升性能）
        const categoryTreePromise = loadCategoryTree()
        const modelListPromise = loadLeftTreeModelList()
        // 等待两者都完成（loadCategoryTree 内部会等待模型列表完成后合并）
        await Promise.all([categoryTreePromise, modelListPromise])
      } else {
        // 模式A/C：只需要加载分类树
        await loadCategoryTree()
      }
      console.log('[MultiTabDataManagementPage] 分类树加载完成，节点数:', filteredCategoryTree.value?.length || 0)
    }
    
    // 加载实体列表
    await loadEntityList()
    
    // 【优化】实体行拖拽已由 useDragDrop hook 统一管理，无需手动初始化
  } catch (error) {
    console.error('[MultiTabDataManagementPage] 初始化加载失败:', error)
    ElMessage.error('页面加载失败，请刷新重试')
  } finally {
    // 延迟设置，确保初始化完成后再允许 watch 触发
    await nextTick()
    isInitializing.value = false
  }
})

// 监听视图变化，重新加载数据
watch(() => activeView.value, async (newView, oldView) => {
  // 如果正在初始化，跳过（避免与 onMounted 重复加载）
  if (isInitializing.value) {
    console.log('[MultiTabDataManagementPage] 初始化中，跳过 watch 触发')
    return
  }
  
  // 如果视图没有真正变化，也跳过
  if (newView?.id === oldView?.id) {
    return
  }
  
  console.log('[MultiTabDataManagementPage] 视图变化，重新加载数据:', {
    oldViewId: oldView?.id,
    newViewId: newView?.id
  })
  
  if (showCategoryTree.value) {
    // 模式B需要合并模型到分类树
    if (patternStrategy.shouldMergeModelToTree.value) {
      // 先加载分类树，然后加载模型列表，loadCategoryTree 内部会等待模型列表加载完成后合并
      const categoryTreePromise = loadCategoryTree()
      const modelListPromise = loadLeftTreeModelList()
      await Promise.all([categoryTreePromise, modelListPromise])
    } else {
      // 模式A/C：只需要加载分类树
      await loadCategoryTree()
    }
  }
  await loadEntityList()
}, { deep: true })

</script>

<template>
  <div class="multi-tab-data-management-page">
    <div class="main-content">
      <div class="proTableContentHeight">
        <!-- 使用 ProTable 布局 -->
        <ProTable
          :data="filteredEntities"
          :row-class-name="() => 'draggable-entity-row'"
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
          <!-- 当 views.length > 1 时才显示 Tab，单视图时自动隐藏 -->
          <template v-if="showCategoryTree" #[`left-panel-top`]>
            <ViewSelector
              v-model:active-view="activeViewId"
              :views="config.views || []"
              @view-change="handleViewChange"
            />
          </template>

          <!-- 左侧树面板内容区域（可滚动） -->
          <template v-if="showCategoryTree" #[`left-panel`]>
            <CategoryTreeContent
              ref="categoryTreeRef"
              :active-business-type-code="patternStrategy.currentLeftTreeBusinessType.value"
              :tree-data="filteredCategoryTree"
              :page-business-type="routeBusinessType"
              :has-related-business="false"
              :related-business-relations="[]"
              :has-selection="!!selectedCategoryId"
              :default-expand-all="categoryTreeExpanded"
              :drag-over-category-id="dragOverCategoryId"
              @node-click="handleCategoryNodeClick"
              @unbind-model="handleUnbindModel"
              @add="handleAddCategory"
              @add-child="handleAddChildCategory"
              @edit="handleEditCategory"
              @delete="handleDeleteCategory"
              @view-all="handleShowAll"
              @search="toggleCategorySearch"
              @dragstart="handleCategoryNodeDragStart"
              @dragend="handleCategoryNodeDragEnd"
              @model-dragstart="handleTreeNodeDragStart"
              @model-dragend="handleTreeNodeDragEnd"
              @entity-dragstart="handleEntityDragStart"
              @entity-dragend="handleEntityDragEnd"
              @dragover="handleCategoryTreeDragOver"
              @dragleave="handleCategoryTreeDragLeave"
              @drop="handleCategoryTreeDrop"
            />
          </template>

          <!-- 工具栏 -->
          <template #[`toolbar-left`]>
            <!-- 左侧留空 -->
          </template>

          <!-- 搜索区域后的插槽 - 添加实体按钮 -->
          <template #[`toolbar-after-search`]>
            <el-button type="primary" @click="handleCreateEntityClick">
              添加实体
            </el-button>
            <el-button type="primary" @click="handleOpenModelManage">
              模型管理
            </el-button>
          </template>

          <!-- 工具栏右侧 - 操作按钮 -->
          <template #[`toolbar-right`]>
            <!-- 显示全部/未分类 切换按钮 -->
            <el-button-group v-if="showCategoryTree" class="filter-btn-group">
              <el-button 
                :type="!selectedCategoryId && !showUncategorized ? 'primary' : 'default'" 
                @click="handleShowAll"
              >
                显示全部
              </el-button>
              <el-button 
                :type="showUncategorized ? 'primary' : 'default'" 
                @click="handleShowUncategorized"
              >
                未分类
              </el-button>
            </el-button-group>
          </template>

          <!-- 操作列 -->
          <template #[`action`]="{ row }">
            <el-button link type="primary" @click="handleViewEntity(row)">
              查看
            </el-button>
            <el-button link type="primary" @click="handleEditEntity(row)">
              编辑
            </el-button>
            <el-button link type="danger" @click="handleDeleteEntity(row)">
              删除
            </el-button>
          </template>
        </ProTable>
      </div>
    </div>

    <!-- 业务实体创建/编辑抽屉 -->
    <BusinessEntityDrawer
      ref="businessEntityDrawerRef"
      :default-business-type-code="rightContentBusinessType"
      :model-list="leftTreeModelList"
      :showCategoryTree="showCategoryTree"
      :top-level-category-id="activeView?.topLevelCategoryId ?? null"
      :views="config.views || []"
      @success="handleEntitySaveSuccess"
    />

    <!-- 业务实体详情抽屉 -->
    <BusinessEntityDetailDrawer 
      ref="businessEntityDetailDrawerRef" 
      :showCategoryTree="showCategoryTree" 
    />

    <!-- 模型选择弹窗 -->
    <ModelSelectDialog
      ref="modelSelectDialogRef"
      :business-type-code="rightContentBusinessType"
      @create-model="handleCreateModelFromDialog"
      @select="handleModelSelect"
    />

    <!-- 模型管理抽屉 -->
    <ModelManageDrawer
      ref="modelManageDrawerRef"
      :current-business-type="rightContentBusinessType"
      @close="handleModelManageDrawerClose"
    />

    <!-- 分类创建/编辑抽屉 -->
    <CategoryDrawer
      ref="categoryDrawerRef"
      @success="handleCategoryRefresh"
    />
  </div>
</template>

<style scoped lang="scss">
.multi-tab-data-management-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;

  .main-content {
    flex: 1;
    overflow: hidden;
    display: flex;
    flex-direction: column;

    .proTableContentHeight {
      flex: 1;
      overflow: hidden;
    }
  }

  .filter-btn-group {
    margin-left: 12px;
  }
}

// 右侧实体表格行拖拽样式
:deep(.draggable-entity-row) {
  cursor: grab;
  user-select: none;
  transition: opacity 0.2s ease, background-color 0.2s ease;

  &:hover {
    background-color: var(--el-table-row-hover-bg-color);
  }

  &.dragging {
    opacity: 0.5;
    cursor: grabbing;
  }
}
</style>
