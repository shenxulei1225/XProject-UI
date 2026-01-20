<!--
  多Tab数据管理页面
  
  实现多Tab页面布局，支持视图切换、左侧树和右侧列表
  
  @see .kiro/specs/动态业务管理/页面模板引擎/design.md
-->

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import ProTable from '@/components/ProTable/index.vue'
import ViewSelector from '@/views/dynamicBusiness/business/components/ViewSelector.vue'
import CategoryTreeContent from '@/views/dynamicBusiness/business/components/tree/CategoryTreeContent.vue'
import type { ParsedPageConfig } from '../types'
import { useDataLoader } from '../hooks/useDataLoader'
import { usePatternStrategy } from '@/hooks/web/usePatternStrategy'
import { useCategoryTree } from '@/views/dynamicBusiness/business/hooks/useCategoryTree'
import { useEntityList } from '@/views/dynamicBusiness/business/hooks/useEntityList'

interface Props {
  config: ParsedPageConfig
}

const props = defineProps<Props>()
const route = useRoute()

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

// 当前激活的视图ID
const activeViewId = ref<string>(props.config.defaultViewId || props.config.views[0]?.id || '')

// 当前激活的视图配置
const activeView = computed(() => {
  return props.config.views.find(v => v.id === activeViewId.value) || props.config.views[0]
})

/**
 * 左侧树使用的业务类型代码
 * 
 * 用途：确定左侧分类树应该加载哪个业务类型的数据
 * 
 * 取值逻辑：
 * - 如果视图配置了 leftTreeBusinessType，使用该配置值（用于模式C等跨业务场景）
 *   - 例如：页面业务类型是 equipment，但视图配置 leftTreeBusinessType: 'region'
 *   - 此时左侧树会加载 region 业务类型的分类数据
 * - 否则，使用当前页面的业务类型（从路由获取，如 equipment）
 * 
 * 多Tab场景说明：
 * - 不同视图的左侧树可能使用不同的业务类型数据
 * - 例如：视图1的左侧树使用 equipment 数据，视图2的左侧树使用 region 数据
 */
const currentBusinessType = computed(() => {
  // 优先用路由提供的业务类型，缺失时用视图配置兜底（新页面常见）
  return routeBusinessType.value || activeView.value?.leftTreeBusinessType || ''
})

const viewBusinessTypeCode = computed(() => {
  return activeView.value?.leftTreeBusinessType || currentBusinessType.value
})

// 使用模式策略 - 传入业务类型和 menuId
const patternStrategy = usePatternStrategy(
  currentBusinessType,
  { menuId }
)

// 使用数据加载器
const {
  loading: dataLoading,
  error: dataError,
  loadViewData,
  reload
} = useDataLoader(activeView, currentBusinessType)

// 分类树相关
const categoryDrawerRef = ref()
const categoryTreeRef = ref()
/**
 * 是否显示左侧分类树
 * 
 * 当前设计：所有模式都显示分类树
 * - 模式A（Category-Entity）：显示纯分类树，用于手动分类管理
 * - 模式B（Category-Model-Entity）：显示分类+模型混合树，用于极速分类
 * - 模式C（Category即Entity）：显示分类树，分类即实体
 *   - 可以通过 leftTreeBusinessType 配置左侧树使用不同的业务类型
 *   - 例如：页面业务类型是 equipment，但左侧树显示 region 分类树
 *   - 点击区域节点，右侧显示该区域关联的设备
 * - 模式D（Entity-Entity 跨Model关联）：也显示分类树（简化设计）
 * 
 * 预留扩展：
 * - 此函数保留，以便将来根据业务需求动态控制是否显示分类树
 * - 例如：可以根据配置、权限或特定场景隐藏分类树
 * 
 * @returns {boolean} true-显示分类树，false-不显示分类树
 */
const showCategoryTree = computed(() => {
  // 当前实现：所有模式都显示分类树
  // 预留扩展：可以根据 pattern、配置或其他条件动态控制
  return true
})

// 使用分类树Hook
const {
  filteredCategoryTree,
  selectedCategoryId,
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
  currentBusinessType,
  viewBusinessTypeCode,
  patternStrategy,
  categoryDrawerRef,
  categoryTreeRef,
  showCategoryTree,
  onNodeClick: (data) => {
    // 当分类节点被点击时，加载对应的实体列表
    if (data.id) {
      loadEntityList(null, data.id)
    }
  }
})

// 实体列表相关
const businessEntityDrawerRef = ref()
const businessEntityDetailDrawerRef = ref()
const deviceTypeSelectDialogRef = ref()
const showUncategorized = ref(false)

// 使用实体列表Hook
const {
  filteredEntities,
  entityLoading,
  entityTotal,
  entityQueryParams,
  entityColumns,
  loadEntityList,
  handleCreateEntity,
  handleEntitySearch,
  handleEntityReset,
  handleEntityPageChange,
  handleEntityPageSizeChange
} = useEntityList({
  currentBusinessType,
  viewBusinessTypeCode,
  patternStrategy,
  showCategoryTree,
  businessEntityDrawerRef,
  businessEntityDetailDrawerRef,
  deviceTypeSelectDialogRef,
  selectedCategoryId,
  showUncategorized,
  onCategoryRefresh: handleCategoryRefresh
})

// 视图切换处理
const handleViewChange = async (viewId: string) => {
  activeViewId.value = viewId
  // 重新加载视图数据
  await loadViewData()
  // 重新加载分类树和实体列表
  if (showCategoryTree.value) {
    await loadLeftTreeModelList()
    await loadCategoryTree()
  }
  await loadEntityList()
}

// 分类节点点击处理
const handleCategoryNodeClickWrapper = (data: any, node?: any) => {
  handleCategoryNodeClick(data, node)
  // 加载对应的实体列表
  if (data.id && !data.isModel) {
    loadEntityList(null, data.id)
  } else if (data.isModel && data.originalModelId) {
    loadEntityList(data.originalModelId, null)
  } else {
    loadEntityList()
  }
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

// 初始化加载
onMounted(async () => {
  try {
    console.log('[MultiTabDataManagementPage] 初始化加载:', {
      businessType: currentBusinessType.value,
      menuId: menuId.value,
      activeView: activeView.value,
      pattern: activeView.value?.pattern,
      viewBusinessTypeCode: viewBusinessTypeCode.value,
      showCategoryTree: showCategoryTree.value
    })
    
    // 如果业务类型为空，等待路由更新
    if (!currentBusinessType.value) {
      console.warn('[MultiTabDataManagementPage] 业务类型为空，等待路由更新')
      return
    }
    
    // 加载视图数据
    await loadViewData()
    
    // 加载分类树和模型列表
    if (showCategoryTree.value) {
      // 模式B需要合并模型到分类树
      // 
      // 【加载顺序说明】
      // 
      // 原来的写法（串行）：
      // ```typescript
      // if (patternStrategy.shouldMergeModelToTree.value) {
      //   await loadLeftTreeModelList()  // 先等待模型列表加载完成（假设耗时 200ms）
      // }
      // await loadCategoryTree()  // 然后加载分类树（假设耗时 300ms）
      // ```
      // - 执行流程：模型列表 → 分类树 → 合并
      // - loadCategoryTree 内部检查到 leftTreeModelList.value.length > 0，直接合并
      // - 总耗时 = 200ms + 300ms = 500ms（串行）
      // - 功能正常，但性能较差
      // 
      // 现在的写法（并行）：
      // ```typescript
      // const categoryTreePromise = loadCategoryTree()      // 同时开始加载分类树
      // const modelListPromise = loadLeftTreeModelList()    // 同时开始加载模型列表
      // await Promise.all([categoryTreePromise, modelListPromise])
      // ```
      // - 执行流程：分类树和模型列表并行加载 → loadCategoryTree 内部等待模型列表完成 → 合并
      // - loadCategoryTree 内部检测到模型列表正在加载（modelListLoadingPromises.has），等待完成
      // - 总耗时 = max(300ms, 200ms) = 300ms（并行）
      // - 性能提升：节省约 200ms（约 40% 的性能提升）
      // 
      // 【为什么两种写法都能工作？】
      // - loadCategoryTree 内部有两种合并逻辑：
      //   1. 如果模型列表正在加载（modelListLoadingPromises.has），会等待它完成
      //   2. 如果模型列表已有数据（leftTreeModelList.value.length > 0），直接合并
      // - 原来的写法触发第2种逻辑（模型列表已加载完成）
      // - 现在的写法触发第1种逻辑（模型列表正在加载，等待完成）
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
  } catch (error) {
    console.error('[MultiTabDataManagementPage] 初始化加载失败:', error)
    ElMessage.error('页面加载失败，请刷新重试')
  }
})

// 监听视图变化，重新加载数据
watch(() => activeView.value, async () => {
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
          ref="proTableRef"
          :data="filteredEntities"
          :columns="entityColumns"
          :loading="entityLoading || dataLoading"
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
            <ViewSelector
              v-model:active-view="activeViewId"
              :views="config.views"
              @view-change="handleViewChange"
            />
          </template>

          <!-- 左侧树面板内容区域（可滚动） -->
          <template v-if="showCategoryTree" #left-panel>
            <CategoryTreeContent
              v-model:active-business-type-code="activeView.leftTreeBusinessType"
              :tree-data="filteredCategoryTree"
              :current-business-type="currentBusinessType"
              :has-related-business="false"
              :related-business-relations="[]"
              :has-selection="!!selectedCategoryId"
              :default-expand-all="categoryTreeExpanded"
              @node-click="handleCategoryNodeClickWrapper"
              @add="handleAddCategory"
              @add-child="handleAddChildCategory"
              @edit="handleEditCategory"
              @delete="handleDeleteCategory"
              @view-all="handleShowAll"
              @search="toggleCategorySearch"
            />
          </template>

          <!-- 工具栏 -->
          <template #toolbar-left>
            <!-- 左侧留空 -->
          </template>

          <!-- 搜索区域后的插槽 - 添加实体按钮 -->
          <template #toolbar-after-search>
            <el-button type="primary" @click="handleCreateEntity">
              添加实体
            </el-button>
          </template>

          <!-- 工具栏右侧 - 操作按钮 -->
          <template #toolbar-right>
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
        </ProTable>
      </div>
    </div>

    <!-- 错误提示 -->
    <el-alert
      v-if="dataError"
      :title="dataError.message"
      type="error"
      :closable="true"
      show-icon
      style="margin: 20px"
    >
      <template #default>
        <div>
          <p>{{ dataError.message }}</p>
          <el-button type="primary" size="small" @click="reload">重试</el-button>
        </div>
      </template>
    </el-alert>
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
</style>
