<!--
  多Tab数据管理页面
  
  实现多Tab页面布局，支持视图切换、左侧树和右侧列表
  
  @see .kiro/specs/动态业务管理/页面模板引擎/design.md
-->

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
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

// 当前激活的视图ID
const activeViewId = ref<string>(props.config.defaultViewId || props.config.views[0]?.id || '')

// 当前激活的视图配置
const currentView = computed(() => {
  return props.config.views.find(v => v.id === activeViewId.value) || props.config.views[0]
})

// 当前业务类型（从配置中获取，可能需要从路由或菜单中获取）
const currentBusinessType = ref<string>('')

// 使用模式策略 - 需要传入业务类型和选项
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
} = useDataLoader(currentView, currentBusinessType)

// 分类树相关
const categoryDrawerRef = ref()
const categoryTreeRef = ref()
const showCategoryTree = computed(() => {
  // 根据模式判断是否显示分类树
  const pattern = currentView.value?.pattern || 'A'
  return pattern !== 'D' // 模式D不显示分类树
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
  currentBusinessType: computed(() => currentBusinessType.value),
  activeBusinessTypeCode: computed(() => currentView.value?.leftTreeBusinessType || currentBusinessType.value),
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
  currentBusinessType: computed(() => currentBusinessType.value),
  activeBusinessTypeCode: computed(() => currentView.value?.leftTreeBusinessType || currentBusinessType.value),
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
    // 加载视图数据
    await loadViewData()
    // 加载分类树和模型列表
    if (showCategoryTree.value) {
      await loadLeftTreeModelList()
      await loadCategoryTree()
    }
    // 加载实体列表
    await loadEntityList()
  } catch (error) {
    console.error('初始化加载失败:', error)
    ElMessage.error('页面加载失败，请刷新重试')
  }
})

// 监听视图变化，重新加载数据
watch(() => currentView.value, async () => {
  if (showCategoryTree.value) {
    await loadLeftTreeModelList()
    await loadCategoryTree()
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
              v-model:active-business-type-code="currentView.leftTreeBusinessType"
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
