<!--
  单模式页面
  
  实现单模式页面布局，左侧树和右侧面板
  
  @see .kiro/specs/动态业务管理/页面模板引擎/design.md
-->

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { List, Grid } from '@element-plus/icons-vue'
import ProTable from '@/components/ProTable/index.vue'
import CategoryTreeContent from '@/views/dynamicBusiness/business/components/tree/CategoryTreeContent.vue'
import { EntityCardList } from '@/views/dynamicBusiness/business/components/list'
import type { ParsedPageConfig } from '../types'
import { useDataLoader } from '../hooks/useDataLoader'
import { usePatternStrategy } from '@/hooks/web/usePatternStrategy'
import { useCategoryTree } from '@/views/dynamicBusiness/business/hooks/useCategoryTree'
import { useEntityList } from '@/views/dynamicBusiness/business/hooks/useEntityList'

interface Props {
  config: ParsedPageConfig
}

const props = defineProps<Props>()

// 当前激活的视图配置（单模式页面只有一个视图）
const activeView = computed(() => props.config.views[0])

// 当前业务类型（从配置中获取，可能需要从路由或菜单中获取）
const currentBusinessType = ref<string>('')

// 使用模式策略
const patternStrategy = usePatternStrategy(
  currentBusinessType,
  { menuId: computed(() => undefined) } // TODO: 从路由或配置中获取menuId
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
 * 
 * 预留扩展：
 * - 此函数保留，以便将来根据业务需求动态控制是否显示分类树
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
  rightContentBusinessType: computed(() => currentBusinessType.value),
    viewBusinessTypeCode: computed(() => activeView.value?.leftTreeBusinessType || currentBusinessType.value),
  patternStrategy,
  categoryDrawerRef,
  categoryTreeRef,
  showCategoryTree,
  onNodeClick: (data) => {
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

/** 列表/卡片视图模式：仅动态业务列表页使用 */
const viewMode = ref<'table' | 'card'>('table')

// 使用实体列表Hook
const {
  filteredEntities,
  entityLoading,
  entityTotal,
  entityQueryParams,
  entityColumns,
  loadEntityList,
  handleCreateEntity,
  handleViewEntity,
  handleEditEntity,
  handleDeleteEntity,
  handleEntitySearch,
  handleEntityReset,
  handleEntityPageChange,
  handleEntityPageSizeChange
} = useEntityList({
  rightContentBusinessType: computed(() => currentBusinessType.value),
    viewBusinessTypeCode: computed(() => activeView.value?.leftTreeBusinessType || currentBusinessType.value),
  patternStrategy,
  showCategoryTree,
  businessEntityDrawerRef,
  businessEntityDetailDrawerRef,
  deviceTypeSelectDialogRef,
  selectedCategoryId,
  showUncategorized,
  onCategoryRefresh: handleCategoryRefresh
})

// 分类节点点击处理
const handleCategoryNodeClickWrapper = (data: any, node?: any) => {
  handleCategoryNodeClick(data, node)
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
  showUncategorized.value = false
  handleViewAll()
  loadEntityList()
}

// 显示未分类
const handleShowUncategorized = () => {
  showUncategorized.value = !showUncategorized.value
  // 切换未分类状态时，需要重置选中的分类ID，确保状态正确
  // 无论是开启还是关闭未分类，都应该重置分类选择，回到显示全部状态
  handleViewAll()
  // 重新加载实体列表，确保数据刷新
  loadEntityList()
}

// 初始化加载
onMounted(async () => {
  try {
    await loadViewData()
    if (showCategoryTree.value) {
      await loadLeftTreeModelList()
      await loadCategoryTree()
    }
    await loadEntityList()
  } catch (error) {
    console.error('初始化加载失败:', error)
    ElMessage.error('页面加载失败，请刷新重试')
  }
})
</script>

<template>
  <div class="single-pattern-page">
    <div class="main-content">
      <div class="proTableContentHeight">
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
          :custom-body-mode="viewMode === 'card'"
          rowKey="id"
          @search="handleEntitySearch"
          @reset="handleEntityReset"
          @page-change="handleEntityPageChange"
          @page-size-change="handleEntityPageSizeChange"
          @add="handleCreateEntity"
          add-button-text="添加实体"
          :hideToolbarAddButton="true"
        >
          <!-- 左侧树面板内容区域 -->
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
          <template #toolbar-after-search>
            <el-button type="primary" @click="handleCreateEntity">
              添加实体
            </el-button>
          </template>

          <!-- 工具栏右侧 -->
          <template #toolbar-right>
            <!-- 列表/卡片 视图切换 -->
            <el-button-group class="view-mode-btn-group mr-8px">
              <el-button
                :type="viewMode === 'table' ? 'primary' : 'default'"
                @click="viewMode = 'table'"
              >
                <el-icon><List /></el-icon>
                列表
              </el-button>
              <el-button
                :type="viewMode === 'card' ? 'primary' : 'default'"
                @click="viewMode = 'card'"
              >
                <el-icon><Grid /></el-icon>
                卡片
              </el-button>
            </el-button-group>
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

          <!-- 卡片视图：customBodyMode 为 true 时渲染，与表格共用同一套 list 与操作 -->
          <template #custom-body="{ data, loading, displayColumns }">
            <EntityCardList
              :data="data"
              :loading="loading"
              :displayColumns="displayColumns"
              :on-view="handleViewEntity"
              :on-edit="handleEditEntity"
              :on-delete="handleDeleteEntity"
            />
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
.single-pattern-page {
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
