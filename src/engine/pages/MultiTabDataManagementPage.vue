<!--
  多Tab数据管理页面
  
  实现多Tab页面布局，支持视图切换、左侧树和右侧列表
  
  @see .kiro/specs/动态业务管理/页面模板引擎/design.md
-->

<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { List, Grid } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import ProTable, { type ProColumn } from '@/components/ProTable/index.vue'
import ViewSelector from '@/views/dynamicBusiness/business/components/ViewSelector.vue'
import CategoryTreeContent from '@/views/dynamicBusiness/business/components/tree/CategoryTreeContent.vue'
import { EntityCardList } from '@/views/dynamicBusiness/business/components/list'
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
import { BusinessTypeBaseFieldApi } from '@/api/system/businessType'
import { getBusinessPagesByCode } from '@/api/system/businessPortal'
import { PageConfigApi } from '@/api/system/pageConfig'
import { clearPageConfigCache } from '@/engine/hooks/usePageConfigLoader'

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

// 当前视图的别名配置（单独维护一份，避免 views 浅响应式导致子组件拿到旧值）
const activeAliasOptions = ref<any[]>([])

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

// 当视图切换/配置变化时，同步更新当前视图别名配置
watch(
  () => [activeViewId.value, activeView.value] as const,
  () => {
    const v: any = activeView.value
    activeAliasOptions.value = Array.isArray(v?.aliasOption)
      ? JSON.parse(JSON.stringify(v.aliasOption))
      : []
  },
  { immediate: true, deep: true }
)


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
 
    return String(activeView.value.rightContentBusinessType)
  }
  
 
  
  if (props.businessType) {
    return String(props.businessType)
  }
  
  // 优先级3：如果配置中没有，使用路由参数
  if (routeBusinessType.value) {
  
    return routeBusinessType.value
  }
  
 
  return ''
})


// 当前实体的别名，根据 rightContentBusinessType 变化时调业务详情接口获取并更新
const currentEntityAlias = ref<string>('')

// rightContentBusinessType 变化时调业务详情接口，取别名赋给 currentEntityAlias
watch(
  rightContentBusinessType,
  async (code) => {
    if (!code) {
      currentEntityAlias.value = ''
      return
    }
    try {
      const res = await getBusinessPagesByCode(code)
      currentEntityAlias.value = res?.alias ?? ''
    } catch {
      currentEntityAlias.value = ''
    }
  },
  { immediate: true }
)

/**
 * 左侧树使用的分类类型代码
 * 
 * 取值逻辑（优先级从高到低）：
 * 1. 视图配置中的 leftTreeCategoryTypeCode
 * 2. 视图配置中的 categoryTypeCode
 * 3. 如果是设备管理相关页面，默认使用 'equipment'
 * 4. 如果都没有，在严格模式下将报错且不加载分类树
 */
const leftTreeCategoryTypeCode = computed<string>(() => {
  const view: any = activeView.value
  let code = view?.leftTreeCategoryTypeCode || view?.categoryTypeCode
  
  // 补丁：如果代码为空且显示分类树，尝试从右侧业务类型推断或使用默认值
  if (!code && showCategoryTree.value) {
    const businessType = rightContentBusinessType.value
    if (businessType === 'equipment' || routeBusinessType.value === 'equipment') {
      code = 'equipment'
    }
  }

  if (!code && showCategoryTree.value) {
    console.error('[MultiTabDataManagementPage] 严格模式错误：当前视图未配置 leftTreeCategoryTypeCode 或 categoryTypeCode', {
      viewId: activeViewId.value,
      viewName: activeView.value?.name
    })
  }
  
  return code || ''
})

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
  categoryTypeCode: leftTreeCategoryTypeCode,
  patternStrategy,
  categoryDrawerRef,
  categoryTreeRef,
  showCategoryTree,
  // 统一分类节点点击逻辑，在 onNodeClick 中处理实体列表加载
  onNodeClick: (data: any) => {
    try {
      // 加载对应的实体列表
      if (data.id && !data.isModel) {
        // 分类节点：只传 categoryId
        loadEntityList(null, data.id)
      } else if (data.isModel && data.originalModelId) {
        // 模型节点：在模式B下，实体不直接关联分类，只有模型关联分类
        // 所以点击模型节点时，我们需要检查该模型是否关联到当前分类
        // 如果关联，就显示该模型的所有实体；如果不关联，就显示空
        const modelId = data.originalModelId
        const categoryId = data.parentCategoryId || data.categoryId || null

       
        // 模型节点：显示该模型的所有实体
        // 在模式B下，模型关联到分类，所以该模型的所有实体都应该显示
        // 不需要检查分类关联，因为点击模型节点就是为了查看该模型的实体
    

        loadEntityList(modelId, null) // 只传递modelId，不传递categoryId
      } else {
        loadEntityList()
      }
    } catch (error) {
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

/** 列表/卡片视图模式：仅动态业务列表页使用 */
const viewMode = ref<'table' | 'card'>('table')

// 使用实体列表Hook
const {
  filteredEntities,
  entityLoading,
  entityTotal,
  entityQueryParams,
  entityColumns,
  getParsedCustomFields,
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

// currentEntityAlias 变化时，更新 entityColumns 中 name 列的 label
watch(
  currentEntityAlias,
  (alias) => {
    const nameColumn = entityColumns.value.find((c) => c.prop === 'name')
    if (nameColumn) {
      nameColumn.label = alias ? `${alias}名称` : '实体名称'
    }
  },
  { immediate: true }
)

// 重写 handleDeleteEntity，使用别名显示删除确认框
const handleDeleteEntityWithAlias = async (entity: any) => {
  try {
    const alias = currentEntityAlias.value || '实体'
    await ElMessageBox.confirm(`确定要删除${alias}"${entity.name}"吗？`, `删除${alias}`, {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    // 跳过 handleDeleteEntity 内部的确认弹框，因为已经在这里确认过了
    await handleDeleteEntity(entity, true)
  } catch (error) {
    // 取消操作不显示错误
  }
}

// ==================== 业务基础字段列处理 ====================
/**
 * 根据当前视图配置和右侧业务类型，
 * 为实体列表动态添加「业务基础字段」列，
 * 并根据视图中的 defaultDisplayFields 控制默认显示的字段。
 *
 * 约定：
 * - BusinessTypeBaseFieldApi 返回的字段使用 fieldCode 作为实体上的属性名
 * - 视图配置中的 defaultDisplayFields 存储的是基础字段的 ID（字符串或数字）
 */
const baseFieldColumnsLoadedBusinessType = ref<string | null>(null)
/** 上次加载列配置时的视图 ID，用于左侧切换视图时强制重新读取 */
const baseFieldColumnsLoadedViewId = ref<string | null>(null)
/** 当前加载的基础字段数组，用于别名配置 */
const currentBaseFieldsArray = ref<any[]>([])

const updateEntityColumnsWithBaseFields = async () => {
  const businessType = rightContentBusinessType.value
  if (!businessType) {
    return
  }

  try {
    // 获取当前视图配置中的默认显示字段 ID 列表
    // 优先从 activeView 获取，如果获取不到则从 props.config.views 中查找
    const activeViewId = activeView.value?.id ?? ''
    let rawDefaultDisplayFields: any[] | undefined

    // 方法1：从 activeView.value 获取
    const activeViewAny = activeView.value as any
    rawDefaultDisplayFields = activeViewAny?.defaultDisplayFields

    // 方法2：如果 activeView 中没有，从 props.config.views 中查找
    if (!rawDefaultDisplayFields && activeViewId && props.config.views) {
      const viewFromConfig = props.config.views.find((v: any) => v.id === activeViewId)
      rawDefaultDisplayFields = viewFromConfig?.defaultDisplayFields
    }

    // 获取当前视图的别名配置
    // 优先从 activeView 获取（可能包含最新配置），否则从 props.config.views 中查找
    let aliasOptions: any[] = []
    if (activeViewAny?.aliasOption && Array.isArray(activeViewAny.aliasOption)) {
      aliasOptions = activeViewAny.aliasOption
    } else if (activeViewId && props.config.views) {
      const currentViewConfig: any = props.config.views.find((v: any) => v.id === activeViewId)
      aliasOptions = (currentViewConfig?.aliasOption || []) as any[]
    }
    
    // 调试日志
    console.log('[updateEntityColumnsWithBaseFields] activeViewId:', activeViewId)
    console.log('[updateEntityColumnsWithBaseFields] aliasOptions:', aliasOptions)
    console.log('[updateEntityColumnsWithBaseFields] activeViewAny:', activeViewAny)

    const defaultDisplayFieldIds: string[] =
      Array.isArray(rawDefaultDisplayFields)
        ? rawDefaultDisplayFields.map((id: any) => String(id))
        : []

    // 左侧切换视图时：只要视图 ID 或业务类型变化，就必须重新读取列和默认显示字段
    const viewOrBusinessChanged =
      baseFieldColumnsLoadedViewId.value !== activeViewId ||
      baseFieldColumnsLoadedBusinessType.value !== businessType
    // 仅当「当前视图+业务类型」已加载过且本视图没有配置默认显示字段时才跳过
    const canSkip =
      !viewOrBusinessChanged &&
      baseFieldColumnsLoadedViewId.value === activeViewId &&
      baseFieldColumnsLoadedBusinessType.value === businessType &&
      defaultDisplayFieldIds.length === 0

    if (canSkip) {
      return
    }

    const baseFields = await BusinessTypeBaseFieldApi.listByBusinessTypeCode(businessType)
    const baseFieldsArray = baseFields || []
    // 保存基础字段数组，供别名配置使用
    currentBaseFieldsArray.value = baseFieldsArray

    // 将基础字段转换为 ProColumn：全部加入列配置，通过 defaultVisible 控制默认显示
    // 动态添加的基础字段值在 row 的 customFields（JSON）里，用 formatter 从 customFields 取数
    let baseFieldColumns: ProColumn[] = baseFieldsArray.map((field) => {
      const idKey = String(field.id)
      const codeKey = String(field.fieldCode)
      // 兼容两种配置方式：defaultDisplayFields 里既可能是字段 ID，也可能是字段编码
      const matchById = defaultDisplayFieldIds.includes(idKey)
      const matchByCode = defaultDisplayFieldIds.includes(codeKey)
      const isDefault = matchById || matchByCode

      // 查找是否有别名配置：按 fieldId 和 fieldCode 同时匹配
      const aliasOption = aliasOptions.find(
        (opt: any) =>
          opt.fieldCode === field.fieldCode && String(opt.fieldId) === String(field.id)
      )
      const displayLabel = aliasOption?.alias || field.fieldName
      
      // 调试日志：如果找到别名配置，打印出来
      if (aliasOption) {
        console.log(`[别名匹配成功] fieldCode: ${field.fieldCode}, fieldId: ${field.id}, alias: ${aliasOption.alias}`)
      }

      return {
        prop: field.fieldCode,
        label: displayLabel,
        minWidth: 140,
        showOverflowTooltip: true,
        // 在 defaultDisplayFields 里的字段默认显示，其余默认隐藏（仍可在列勾选里打开）
        defaultVisible: isDefault,
        // 动态基础字段值可能在 row 顶层，也可能在 row.customFields 中，优先用顶层再取 customFields
        formatter: (row: any, _col: ProColumn, value: any) => {
          if (value !== undefined && value !== null && value !== '') return value
          const cf = getParsedCustomFields(row?.customFields)
          return cf[field.fieldCode] ?? value
        }
      }
    })

    // 为了体验更好：默认显示的字段排在前面，按 defaultDisplayFields 顺序，其余保持原顺序
    baseFieldColumns.sort((a, b) => {
      const fa = baseFieldsArray.find((f) => f.fieldCode === a.prop)
      const fb = baseFieldsArray.find((f) => f.fieldCode === b.prop)
      const iaId = fa ? defaultDisplayFieldIds.indexOf(String(fa.id)) : -1
      const ibId = fb ? defaultDisplayFieldIds.indexOf(String(fb.id)) : -1
      const iaCode = fa ? defaultDisplayFieldIds.indexOf(String(fa.fieldCode)) : -1
      const ibCode = fb ? defaultDisplayFieldIds.indexOf(String(fb.fieldCode)) : -1

      const ia = iaId !== -1 ? iaId : iaCode
      const ib = ibId !== -1 ? ibId : ibCode

      if (ia === -1 && ib === -1) {
        // 都不是默认显示字段，按原 sortOrder 或 id 排序
        const faOrder =
          fa && typeof (fa as any).sortOrder === 'number'
            ? (fa as any).sortOrder
            : Number((fa as any)?.id ?? 0)
        const fbOrder =
          fb && typeof (fb as any).sortOrder === 'number'
            ? (fb as any).sortOrder
            : Number((fb as any)?.id ?? 0)
        return faOrder - fbOrder
      }

      if (ia === -1) return 1
      if (ib === -1) return -1
      return ia - ib
    })

    // 保留原有的「名称」和「操作」列，其它动态列全部基于基础字段重建
    const nameColumn = entityColumns.value.find((c) => c.prop === 'name')
    const actionColumn = entityColumns.value.find((c) => c.prop === 'action')

    // 如果有别名，更新 name 列的 label 为 别名+"名称"
    if (nameColumn) {
      nameColumn.label = currentEntityAlias.value ? `${currentEntityAlias.value}名称` : '实体名称'
    }

    const newColumns: ProColumn[] = []
    if (nameColumn) {
      newColumns.push(nameColumn)
    }
    newColumns.push(...baseFieldColumns)
    if (actionColumn) {
      newColumns.push(actionColumn)
    }

    // 如果没有找到任何基础字段，则保持原始列配置不变
    if (newColumns.length > 0) {
      // 使用 nextTick 确保 ProTable 的 watch 能正确响应列变化
      await nextTick()
      entityColumns.value = newColumns
      baseFieldColumnsLoadedBusinessType.value = businessType
      baseFieldColumnsLoadedViewId.value = activeViewId
      // 再次等待一个 tick，确保 ProTable 的 initState 执行完成
      await nextTick()
    }
  } catch (error) {
  }
}

// 当右侧业务类型或视图切换时，重新构建实体列表列
watch(
  () => ({
    businessType: rightContentBusinessType.value,
    viewId: activeView.value?.id,
    defaultDisplayFields: (activeView.value as any)?.defaultDisplayFields
  }),
  () => {
    updateEntityColumnsWithBaseFields()
  },
  { immediate: true, deep: true }
)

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

// 列别名修改（ProTable 编辑列标题确定后）
const handleEditAlias = async (payload: { prop: string; originalName: string; newAlias: string }) => {
  try {
    // 1. 获取当前视图ID和menuId
    const currentViewId = activeViewId.value
    const currentMenuId = menuId.value
    
    if (!currentMenuId) {
      ElMessage.warning('未获取到菜单ID，无法保存别名配置')
      return
    }
    
    if (!currentViewId) {
      ElMessage.warning('未获取到当前视图ID，无法保存别名配置')
      return
    }
    
    // 2. 从基础字段数组中查找字段信息
    const field = currentBaseFieldsArray.value.find(f => f.fieldCode === payload.prop)
    if (!field) {
      ElMessage.warning('未找到对应的字段信息')
      return
    }
    
    // 3. 获取当前页面配置（需要从后端获取最新配置）
    const pageConfig = await PageConfigApi.getPageConfigByMenuId(currentMenuId)
    if (!pageConfig || !pageConfig.config) {
      ElMessage.warning('未获取到页面配置')
      return
    }
    
    // 4. 深拷贝配置对象
    const updatedConfig = JSON.parse(JSON.stringify(pageConfig.config))
    
    // 5. 确保 views 数组存在
    if (!updatedConfig.views || !Array.isArray(updatedConfig.views)) {
      ElMessage.warning('页面配置中未找到视图列表')
      return
    }
    
    // 6. 找到当前视图
    const viewIndex = updatedConfig.views.findIndex((v: any) => v.id === currentViewId)
    if (viewIndex === -1) {
      ElMessage.warning('未找到当前视图配置')
      return
    }
    
    const currentView = updatedConfig.views[viewIndex]
    
    // 7. 初始化 aliasOption 数组（如果不存在）
    if (!currentView.aliasOption || !Array.isArray(currentView.aliasOption)) {
      currentView.aliasOption = []
    }
    
    // 8. 查找是否已存在该字段的别名配置
    const aliasIndex = currentView.aliasOption.findIndex(
      (item: any) => item.fieldCode === payload.prop
    )
    
    const aliasOption = {
      fieldCode: payload.prop,
      fieldId: field.id,
      fieldType: field.dataType || 'string',
      alias: payload.newAlias.trim()
    }
    
    if (aliasIndex !== -1) {
      // 如果别名为空，移除该项
      if (!payload.newAlias.trim()) {
        currentView.aliasOption.splice(aliasIndex, 1)
      } else {
        // 更新现有项
        currentView.aliasOption[aliasIndex] = aliasOption
      }
    } else {
      // 如果别名不为空，添加新项
      if (payload.newAlias.trim()) {
        currentView.aliasOption.push(aliasOption)
      }
    }
    
    // 9. 调用 API 更新配置
    await PageConfigApi.updatePageConfigContent({
      menuId: currentMenuId,
      config: updatedConfig
    })
    
    // 10. 更新本地配置（同步到 props.config.views，虽然 props 是只读的，但可以修改对象内部属性）
    // 需要更新所有可能的视图配置引用，确保响应式系统能检测到变化
    const localViewConfig = props.config.views?.find((v: any) => v.id === currentViewId)
    if (localViewConfig) {
      // 使用 Vue 的响应式更新方式：创建新数组，确保响应式更新
      localViewConfig.aliasOption = JSON.parse(JSON.stringify(currentView.aliasOption))
    }

    // 同步更新当前视图别名配置（给编辑抽屉用）
    activeAliasOptions.value = JSON.parse(JSON.stringify(currentView.aliasOption))
    
    // 11. 清除列加载缓存，强制下次重新加载（确保切换视图时也能正确应用别名）
    baseFieldColumnsLoadedViewId.value = null
    baseFieldColumnsLoadedBusinessType.value = null
    
    // 12. 立即更新 entityColumns 中对应列的 label
    const targetColumn = entityColumns.value.find((col) => col.prop === payload.prop)
    if (targetColumn) {
      if (payload.newAlias.trim()) {
        targetColumn.label = payload.newAlias.trim()
      } else {
        // 如果别名被清空，恢复为字段原名
        const field = currentBaseFieldsArray.value.find((f) => f.fieldCode === payload.prop)
        if (field) {
          targetColumn.label = field.fieldName
        }
      }
    }
    
    // 13. 清除页面配置缓存，确保切换菜单后再切回来时重新加载最新配置
    clearPageConfigCache(currentMenuId)
    
    // 14. 强制重新加载列配置，确保 activeView 中的 aliasOption 是最新的
    // 等待一个 tick 确保响应式更新完成
    await nextTick()
    // 重新触发列加载，这样会从更新后的 props.config.views 中读取最新的 aliasOption
    await updateEntityColumnsWithBaseFields()
    
    // 15. 获取当前视图名称
    const currentViewName = currentView.name || activeView.value?.name || '当前视图'
    const savedAlias = payload.newAlias.trim() || payload.originalName
    
    // 16. 使用确认框提示保存成功，重要文字使用红色
    await ElMessageBox.alert(
      `在<span style="color: red; font-weight: bold;">${currentViewName}</span>视图中，别名<span style="color: red; font-weight: bold;">${savedAlias}</span>已保存成功`,
      '别名配置保存成功',
      {
        confirmButtonText: '确定',
        dangerouslyUseHTMLString: true,
        type: 'success'
      }
    )
    
    // 17. 打印日志（按要求）
    console.log('edit-alias', payload)
    console.log('updated config:', updatedConfig)
    console.log('current view aliasOption:', currentView.aliasOption)
    
  } catch (error: any) {
    console.error('保存别名配置失败:', error)
    ElMessage.error('保存别名配置失败: ' + (error.message || '未知错误'))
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
    
    
    // 如果业务类型为空，等待路由更新
    if (!rightContentBusinessType.value) {
      return
    }
    
    // 加载分类树和模型列表
    if (showCategoryTree.value) {
      if (patternStrategy.shouldMergeModelToTree.value) {
        // 同时开始加载分类树和模型列表（并行加载，提升性能）
        const categoryTreePromise = loadCategoryTree()
        const modelListPromise = loadLeftTreeModelList()
        // 等待两者都完成（loadCategoryTree 内部会等待模型列表完成后合并）
        await Promise.all([categoryTreePromise, modelListPromise])
      } else {
        // 模式A/C：只需要加载分类树
        await loadCategoryTree()
      }
    }
    
    // 加载实体列表
    await loadEntityList()
    
    // 【优化】实体行拖拽已由 useDragDrop hook 统一管理，无需手动初始化
  } catch (error) {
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
    return
  }
  
  // 如果视图没有真正变化，也跳过
  if (newView?.id === oldView?.id) {
    return
  }
  

  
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
          :isDynamicBusiness="true"
          :custom-body-mode="viewMode === 'card'"
          rowKey="id"
          @search="handleEntitySearch"
          @reset="handleEntityReset"
          @page-change="handleEntityPageChange"
          @page-size-change="handleEntityPageSizeChange"
          @add="handleCreateEntity"
          @edit-alias="handleEditAlias"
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
              :active-category-type-code="leftTreeCategoryTypeCode"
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
            <el-button type="primary" @click="handleCreateEntityClick" size="small">
              添加{{ currentEntityAlias || '实体' }}
            </el-button>
            <el-button type="primary" @click="handleOpenModelManage" size="small">
              模型管理
            </el-button>
          </template>

          <!-- 工具栏右侧 - 操作按钮 -->
          <template #[`toolbar-right`]>
            <!-- 列表/卡片 视图切换 -->
            <el-button-group class="view-mode-btn-group mr-8px" size="small">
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
            <!-- 显示全部/未分类 切换按钮 -->
            <el-button-group v-if="showCategoryTree" class="filter-btn-group" size="small">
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
              :on-delete="handleDeleteEntityWithAlias"
            />
          </template>

          <!-- 操作列 -->
          <template #[`action`]="{ row }">
            <el-button link type="primary" @click="handleViewEntity(row)">
              查看
            </el-button>
            <el-button link type="primary" @click="handleEditEntity(row)">
              编辑
            </el-button>
            <el-button link type="danger" @click="handleDeleteEntityWithAlias(row)">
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
      :category-type-code="leftTreeCategoryTypeCode"
      :views="config.views || []"
      :active-view-id="activeViewId"
      :alias-options="activeAliasOptions"
      :entity-alias="currentEntityAlias"
      @success="handleEntitySaveSuccess"
    />

    <!-- 业务实体详情抽屉 -->
    <BusinessEntityDetailDrawer 
      ref="businessEntityDetailDrawerRef" 
      :showCategoryTree="showCategoryTree"
      :entity-alias="currentEntityAlias"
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
