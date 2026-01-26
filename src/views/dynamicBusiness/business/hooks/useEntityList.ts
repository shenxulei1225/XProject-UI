/**
 * 实体列表 Hook
 * 
 * 负责实体列表数据的加载、过滤和操作
 * 
 */

import { ref, computed, reactive, watch, nextTick } from 'vue'
import type { Ref, ComputedRef } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as BusinessEntityApi from '@/api/businessEntities'
import type { UsePatternStrategyReturn } from '@/hooks/web/usePatternStrategy'
import type { ProColumn } from '@/components/ProTable/index.vue'
import { EntityQueryScene, type EntityQueryParams as EntityQuerySceneParams } from '@/types/entity-query-scene'

// 全局加载锁：防止多个 hook 实例之间的重复调用
const globalLoadingPromises = new Map<string, Promise<void>>()
const globalEntityNamesLoadingPromises = new Map<string, Promise<void>>()

/**
 * 解析 API 响应数据为数组
 * 支持多种响应格式：直接数组、{ list }、{ records }、{ data }
 */
const parseApiResponse = (res: any): any[] => {
  if (Array.isArray(res)) return res
  if (res?.list && Array.isArray(res.list)) return res.list
  if (res?.records && Array.isArray(res.records)) return res.records
  if (res?.data && Array.isArray(res.data)) return res.data
  return []
}

/**
 * 解析分页 API 响应数据
 * 支持格式：{ list, total }、{ records, total }、{ data, total }、PageResult
 * 返回 { list, total }
 */
const parsePageResponse = (res: any): { list: any[], total: number } => {
  // 如果是数组，直接返回（兼容旧格式）
  if (Array.isArray(res)) {
    return { list: res, total: res.length }
  }
  
  // 如果是 PageResult 格式 { list, total }
  if (res?.list && Array.isArray(res.list) && typeof res.total === 'number') {
    return { list: res.list, total: res.total }
  }
  
  // 如果是其他格式 { records, total } 或 { data, total }
  if (res?.records && Array.isArray(res.records) && typeof res.total === 'number') {
    return { list: res.records, total: res.total }
  }
  
  if (res?.data && Array.isArray(res.data) && typeof res.total === 'number') {
    return { list: res.data, total: res.total }
  }
  
  // 兼容旧格式：只有 list，没有 total
  const list = parseApiResponse(res)
  return { list, total: list.length }
}

/**
 * 实体查询参数
 */
export interface EntityQueryParams {
  pageNo: number
  pageSize: number
  name?: string
  modelName?: string
  status?: number
}

/**
 * useEntityList 返回值类型
 */
export interface UseEntityListReturn {
  /** 实体列表数据 */
  entityList: Ref<any[]>
  /** 过滤后的实体列表 */
  filteredEntities: ComputedRef<any[]>
  /** 实体加载状态 */
  entityLoading: Ref<boolean>
  /** 实体总数 */
  entityTotal: Ref<number>
  /** 实体查询参数 */
  entityQueryParams: EntityQueryParams
  /** 实体列配置 */
  entityColumns: Ref<ProColumn[]>
  /** 模型列表 */
  modelList: Ref<any[]>
  /** 选中的模型ID */
  selectedModelId: Ref<string | number | null>
  /** 模型信息缓存 */
  modelInfoCache: Ref<Record<string | number, { name: string }>>
  /** 模型字段缓存 */
  modelFieldsCache: Ref<Record<string | number, Record<string, any>>>
  /** 实体名称缓存 */
  entityNameCache: Ref<Record<string, string>>
  /** 加载实体列表 */
  loadEntityList: (modelId?: string | number | null, categoryId?: string | number | null, forceRefresh?: boolean) => Promise<void>
  /** 加载模型列表 */
  loadModelList: () => Promise<void>
  /** 处理创建实体 */
  handleCreateEntity: () => void
  /** 处理编辑实体 */
  handleEditEntity: (entity: any) => void
  /** 处理删除实体 */
  handleDeleteEntity: (entity: any) => Promise<void>
  /** 处理查看实体详情 */
  handleViewEntity: (entity: any) => void
  /** 处理添加子实体 */
  handleAddChildEntity: (row: any) => void
  /** 处理实体搜索 */
  handleEntitySearch: (searchParams: Record<string, any>) => void
  /** 处理实体重置 */
  handleEntityReset: () => void
  /** 处理分页变化 */
  handleEntityPageChange: (page: number) => void
  /** 处理每页数量变化 */
  handleEntityPageSizeChange: (size: number) => void
  /** 处理实体保存成功 */
  handleEntitySaveSuccess: () => Promise<void>
  /** 丰富实体树数据 */
  enrichEntityTree: (tree: any[]) => Promise<any[]>
  /** 获取字段名称 */
  getFieldName: (entity: any, fieldId: string | number) => string
  /** 获取字段单位 */
  getFieldUnit: (entity: any, fieldId: string | number) => string
  /** 获取字段信息 */
  getFieldInfo: (entity: any, fieldId: string | number) => any
  /** 格式化字段值 */
  formatFieldValue: (value: any, fieldInfo?: any) => string
  /** 解析自定义字段 */
  getParsedCustomFields: (customFieldsStr: any) => Record<string, any>
}

/**
 * useEntityList 选项
 */
export interface UseEntityListOptions {
  /** 右侧实体列表的业务类型代码 */
  rightContentBusinessType: Ref<string | undefined>
  /** 视图的业务类型代码（用于左侧树，支持多视图切换） */
  viewBusinessTypeCode: Ref<string> | ComputedRef<string>
  /** 模式策略 */
  patternStrategy: UsePatternStrategyReturn
  /** 是否显示分类树 */
  showCategoryTree: ComputedRef<boolean>
  /** 业务实体抽屉引用 */
  businessEntityDrawerRef: Ref<any>
  /** 业务实体详情抽屉引用 */
  businessEntityDetailDrawerRef: Ref<any>
  /** 设备类型选择对话框引用 */
  deviceTypeSelectDialogRef: Ref<any>
  /** 选中的分类ID */
  selectedCategoryId: Ref<string | number | null>
  /** 分类刷新回调 */
  onCategoryRefresh?: () => Promise<void>
}

/**
 * 实体列表 Hook
 */
export function useEntityList(options: UseEntityListOptions): UseEntityListReturn {
  const {
    rightContentBusinessType,
    viewBusinessTypeCode,
    patternStrategy,
    showCategoryTree,
    businessEntityDrawerRef,
    businessEntityDetailDrawerRef,
    deviceTypeSelectDialogRef,
    selectedCategoryId,
    onCategoryRefresh
  } = options

  // 实体列表数据
  const entityList = ref<any[]>([])
  const entityLoading = ref(false)
  const entityTotal = ref(0)
  const isUsingPagination = ref(false) // 标记是否使用分页
  const entityQueryParams = reactive<EntityQueryParams>({
    pageNo: 1,
    pageSize: 20,
    name: undefined,
    modelName: undefined,
    status: undefined
  })

  // 模型相关
  const modelList = ref<any[]>([])
  const selectedModelId = ref<string | number | null>(null)
  const pendingParentId = ref<string | number | null>(null)

  // 缓存
  const modelInfoCache = ref<Record<string | number, { name: string }>>({})
  const modelFieldsCache = ref<Record<string | number, Record<string, any>>>({})
  const entityNameCache = ref<Record<string, string>>({})
  
  // 使用全局加载锁：防止多个 hook 实例之间的重复调用
  const loadingPromises = globalLoadingPromises
  const entityNamesLoadingPromises = globalEntityNamesLoadingPromises

  // 列配置
  const entityColumns = ref<ProColumn[]>([
    {
      prop: 'name',
      label: '实体名称',
      minWidth: 150,
      search: true,
      searchType: 'input',
      // @ts-expect-error: ProTable 支持自定义 label，但类型里未声明
      searchLabel: '',
      placeholder: '请输入实体名称'
    },
    // 暂时移除模型列，测试是否还会触发重复调用
    // {
    //   prop: 'modelName',
    //   label: '模型',
    //   minWidth: 150,
    //   showOverflowTooltip: true
    // },
    // {
    //   prop: 'customFields',
    //   label: '自定义字段',
    //   minWidth: 300,
    //   showOverflowTooltip: false
    // },
    {
      prop: 'action',
      label: '操作',
      width: 300,
      align: 'center',
      fixed: 'right',
      disableToggle: true
    }
  ])

  // 不再需要动态调整模型列标题

  /**
   * 解析 customFields JSON 字符串
   */
  const getParsedCustomFields = (customFieldsStr: any): Record<string, any> => {
    if (!customFieldsStr) return {}
    try {
      return typeof customFieldsStr === 'string' ? JSON.parse(customFieldsStr) : customFieldsStr
    } catch (error) {
      console.error('解析 customFields 失败', error)
      return {}
    }
  }

  /**
   * 获取字段信息
   */
  const getFieldInfo = (entity: any, fieldId: string | number): any => {
    const fieldIdStr = String(fieldId)
    if (entity.fieldMap && entity.fieldMap[fieldIdStr]) {
      const fieldInfo = entity.fieldMap[fieldIdStr]
      return typeof fieldInfo === 'object' ? fieldInfo : undefined
    }
    return undefined
  }

  /**
   * 获取字段名称
   */
  const getFieldName = (entity: any, fieldId: string | number): string => {
    const fieldIdStr = String(fieldId)
    if (entity.fieldMap && entity.fieldMap[fieldIdStr]) {
      const fieldInfo = entity.fieldMap[fieldIdStr]
      return typeof fieldInfo === 'string' ? fieldInfo : fieldInfo.name
    }
    return `字段${fieldIdStr}`
  }

  /**
   * 获取字段单位
   */
  const getFieldUnit = (entity: any, fieldId: string | number): string => {
    const fieldIdStr = String(fieldId)
    if (entity.fieldMap && entity.fieldMap[fieldIdStr]) {
      const fieldInfo = entity.fieldMap[fieldIdStr]
      if (typeof fieldInfo === 'object' && fieldInfo.unit) {
        const unit = fieldInfo.unit
        if (typeof unit === 'object') {
          return unit.label || unit.value || unit.name || ''
        }
        return unit
      }
    }
    return ''
  }

  /**
   * 格式化字段值
   */
  const formatFieldValue = (value: any, fieldInfo?: any): string => {
    if (value === null || value === undefined) return '-'

    if (fieldInfo?.type === 'ENTITY_REF' && fieldInfo?.targetBusinessType && value) {
      const cacheKey = `${fieldInfo.targetBusinessType}_${value}`
      const entityName = entityNameCache.value[cacheKey]
      return entityName || String(value)
    }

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

    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return value
    }

    return String(value)
  }

  // getCategoryToModelPath 已移除，不再需要拼接分类路径

  /**
   * 递归过滤树形数据
   */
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

  /**
   * 计算树形数据的总数
   */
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

  /**
   * 过滤后的实体列表
   */
  const filteredEntities = computed(() => {
    let entities: any[] = [...entityList.value]
    
    // 搜索过滤（暂时移除 modelName）
    if (entityQueryParams.name ||
        (entityQueryParams.status !== undefined && entityQueryParams.status !== null)) {
      entities = filterTree(entities)
    }
    return entities
  })

  // 更新实体总数（只在非分页场景下更新，分页场景使用后端返回的 total）
  watch(
    () => filteredEntities.value,
    (newEntities) => {
      // 只有在非分页场景下，才根据前端过滤结果更新总数
      // 分页场景的总数由后端返回，不应该被前端过滤影响
      if (!isUsingPagination.value) {
        entityTotal.value = countTreeNodes(newEntities)
      }
    },
    { immediate: true }
  )

  /**
   * 获取模型字段
   */
  const getModelFieldsFromCache = (modelId: string | number) => {
    return modelFieldsCache.value[modelId] || {}
  }

  /**
   * 加载关联实体的名字到缓存
   */
  const loadEntityNames = async (
    entityIds: (string | number)[],
    targetBusinessType: string,
    targetModelCode?: string,
    displayFieldCode?: string
  ) => {
    if (!entityIds || entityIds.length === 0 || !targetBusinessType) {
      return
    }

    const uncachedIds = entityIds.filter(id => {
      const cacheKey = `${targetBusinessType}_${id}`
      return !entityNameCache.value[cacheKey]
    })

    if (uncachedIds.length === 0) {
      return
    }

    // 生成加载锁的 key
    const lockKey = `entityNames_${targetBusinessType}_${targetModelCode || 'null'}_${displayFieldCode || 'null'}`
    
    // 调试日志
    const callStack = new Error().stack
    const callerInfo = callStack?.split('\n')[2]?.trim() || 'unknown'
    console.log('[loadEntityNames] 调用开始:', {
      lockKey,
      targetBusinessType,
      targetModelCode,
      displayFieldCode,
      entityIdsCount: entityIds.length,
      uncachedIdsCount: uncachedIds.length,
      hasLock: entityNamesLoadingPromises.has(lockKey),
      caller: callerInfo,
      timestamp: new Date().toISOString()
    })
    
    // 检查是否有正在进行的加载
    if (entityNamesLoadingPromises.has(lockKey)) {
      // 等待正在进行的请求完成
      console.warn('[loadEntityNames] ⚠️ 检测到重复调用，等待已有请求完成:', {
        lockKey,
        caller: callerInfo
      })
      try {
        await entityNamesLoadingPromises.get(lockKey)
        console.log('[loadEntityNames] ✅ 等待已有请求完成，跳过本次调用')
      } catch (error) {
        // 如果之前的请求失败，继续执行新的请求
        console.warn('[loadEntityNames] ⚠️ 之前的实体名称请求失败，重新加载', error)
      }
      return
    }

    // 创建加载 Promise
    console.log('[loadEntityNames] 🔒 设置锁并开始加载:', lockKey)
    const loadPromise = (async () => {
      try {
        const params: any = {
          businessTypeCode: targetBusinessType,
          status: 1
        }

        if (targetModelCode) {
          try {
            const { TemplateModelApi } = await import('@/api/template')
            const modelsRes = await TemplateModelApi.listModelsByBusinessType(targetBusinessType)
            const models = parseApiResponse(modelsRes)
            const targetModel = models?.find((m: any) => m.code === targetModelCode)
            if (targetModel) {
              params.modelId = targetModel.id
            }
          } catch (error) {
            console.error('获取目标模型失败:', error)
          }
        }

        const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        console.log('[loadEntityNames] 📡 发起 API 请求 (getBusinessEntityList):', {
          requestId,
          lockKey,
          params,
          uncachedIdsCount: uncachedIds.length,
          timestamp: new Date().toISOString(),
          callStack: new Error().stack?.split('\n').slice(0, 5).join('\n')
        })
        const res = await BusinessEntityApi.getBusinessEntityList(params)
        const entities = parseApiResponse(res)
        console.log('[loadEntityNames] 🔵 API 响应: getBusinessEntityList', {
          requestId,
          lockKey,
          entitiesCount: entities.length
        })

      entities.forEach((entity: any) => {
        const cacheKey = `${targetBusinessType}_${entity.id}`
        let displayName = entity.name

        if (displayFieldCode && entity.customFields) {
          try {
            const customFields = typeof entity.customFields === 'string'
              ? JSON.parse(entity.customFields)
              : entity.customFields
            const displayValue = Object.values(customFields).find((v: any) => v !== null && v !== undefined)
            if (displayValue) {
              displayName = String(displayValue)
            }
          } catch (error) {
            console.error('解析 customFields 失败:', error)
          }
        }

        entityNameCache.value[cacheKey] = displayName
      })
        console.log('[loadEntityNames] ✅ 加载完成:', {
          lockKey,
          entitiesCount: entities.length
        })
      } catch (error) {
        console.error('[loadEntityNames] ❌ 加载关联实体名字失败', error)
      } finally {
        entityNamesLoadingPromises.delete(lockKey)
        console.log('[loadEntityNames] 🔓 释放锁:', lockKey)
      }
    })()
    
    // 先设置锁，再执行
    entityNamesLoadingPromises.set(lockKey, loadPromise)
    await loadPromise
  }

  /**
   * 递归处理树形数据，为每个节点加载模型名称和字段配置
   * 
   * 注意：不再批量预加载模型信息，只使用缓存中的数据
   * 模型信息的加载应该在点击"模型管理"或"添加实体"时触发
   */
  const enrichEntityTree = async (tree: any[]): Promise<any[]> => {
    // 确保输入是数组
    if (!Array.isArray(tree)) {
      console.error('[enrichEntityTree] ❌ 输入数据不是数组:', tree)
      return []
    }

    const processNode = (node: any): any => {
      let fieldMap = {} as Record<string, any>

      if (node.modelId) {
        fieldMap = getModelFieldsFromCache(node.modelId) || {}
      }

      const enrichedNode = { ...node, fieldMap }

      if (node.children && Array.isArray(node.children) && node.children.length > 0) {
        enrichedNode.children = node.children.map(processNode)
      }

      return enrichedNode
    }

    const enrichedTree = tree.map(processNode)

    // 收集 ENTITY_REF 类型字段的值
    const entityRefValueMap = new Map<string, {
      entityIds: Set<string | number>
      targetBusinessType: string
      targetModelCode?: string
      displayFieldCode?: string
    }>()

    const collectEntityRefValues = (nodes: any[]) => {
      nodes.forEach(node => {
        // 只有当 fieldMap 存在且不为空时才处理 ENTITY_REF 字段
        // 避免在模型信息未加载时触发不必要的请求
        if (node.fieldMap && Object.keys(node.fieldMap).length > 0 && node.customFields) {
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

        if (node.children && Array.isArray(node.children) && node.children.length > 0) {
          collectEntityRefValues(node.children)
        }
      })
    }

    collectEntityRefValues(enrichedTree)

    // 只在有 ENTITY_REF 字段需要加载时才发起请求
    // 避免在 fieldMap 为空时触发不必要的 list 接口调用
    if (entityRefValueMap.size > 0) {
      console.log('[enrichEntityTree] 发现 ENTITY_REF 字段，准备加载实体名称:', {
        entityRefCount: entityRefValueMap.size,
        configs: Array.from(entityRefValueMap.entries()).map(([key, config]) => ({
          key,
          targetBusinessType: config.targetBusinessType,
          entityIdsCount: config.entityIds.size
        }))
      })
      const loadPromises = Array.from(entityRefValueMap.entries()).map(([key, config]) => {
        const entityIds = Array.from(config.entityIds)
        console.log('[enrichEntityTree] 调用 loadEntityNames:', {
          key,
          targetBusinessType: config.targetBusinessType,
          entityIdsCount: entityIds.length
        })
        return loadEntityNames(
          entityIds,
          config.targetBusinessType,
          config.targetModelCode,
          config.displayFieldCode
        )
      })

      await Promise.all(loadPromises)
    } else {
      console.log('[enrichEntityTree] 未发现 ENTITY_REF 字段，跳过实体名称加载')
    }

    console.log('[enrichEntityTree] 数据增强完成，返回树数据:', {
      inputCount: tree.length,
      outputCount: enrichedTree.length,
      isArray: Array.isArray(enrichedTree),
      sample: enrichedTree.slice(0, 3).map(n => ({ id: n.id, name: n.name, hasChildren: !!n.children }))
    })

    // 确保返回的是数组
    if (!Array.isArray(enrichedTree)) {
      console.error('[enrichEntityTree] ❌ 返回的数据不是数组:', enrichedTree)
      return []
    }

    return enrichedTree
  }

  /**
   * 加载模型列表
   * 
   * 注意：此函数已被废弃，模型列表应该通过 useCategoryTree 的 loadLeftTreeModelList 加载
   * 保留此函数是为了向后兼容，但实际不会被调用
   */
  const loadModelList = async () => {
    const businessTypeCode = rightContentBusinessType.value
    const callStack = new Error().stack
    const callerInfo = callStack?.split('\n')[2]?.trim() || 'unknown'
    console.warn('[loadModelList] ⚠️ 此函数已被废弃，不应被调用', {
      businessTypeCode,
      caller: callerInfo,
      timestamp: new Date().toISOString(),
      callStack: callStack?.split('\n').slice(0, 8).join('\n')
    })
    // 不再实际加载，避免重复请求
    return
  }

  /**
   * 加载实体列表
   * 
   * 根据模式判断调用不同的 API：
   * - 模式A/B：调用 getBusinessEntityTree，使用当前页面的 businessType
   * - 模式C：调用 getEntitiesByCategoryCrossBusiness，支持跨业务类型查询
   * 
   * @param modelId 模型ID（可选，用于过滤特定模型的实体）
   * @param categoryId 分类ID（可选，用于过滤特定分类下的实体）
   * @param forceRefresh 是否强制刷新（忽略缓存和加载锁）
   * 
   * @see XProject/.kiro/specs/multi-view-architecture/design.md
   * **Property 4: 模式C API调用正确性**
   * **Validates: Requirements 5.1, 5.2**
   */
  // 请求序号，用于避免并发请求导致旧数据覆盖新数据
  let loadSequence = 0

  const loadEntityList = async (modelId: string | number | null = null, categoryId: string | number | null = null, forceRefresh: boolean = false) => {
    // 计算本次加载实际使用的业务类型：
    // 1. 优先使用模式策略里的 dmBusinessType（即 dmConfig.businessType）
    // 2. 其次使用 rightContentBusinessType（路由上的业务类型）
    const effectiveBusinessType =
      patternStrategy.dmBusinessType.value ||
      rightContentBusinessType.value ||
      ''

    // 如果当前既没有 dmConfig.businessType，也没有路由业务类型，就不发请求
    // 避免请求一个没有 businessTypeCode 的全量数据
    if (!effectiveBusinessType) {
      console.warn('[loadEntityList] 跳过加载：暂无有效业务类型', {
        dmBusinessType: patternStrategy.dmBusinessType.value,
        rightContentBusinessType: rightContentBusinessType.value,
        modelId,
        categoryId
      })
      return
    }

    // 递增请求序号，并为本次调用记录当前序号
    const currentSequence = ++loadSequence

    // 生成加载锁的 key（使用更精确的 key，包括所有参数）
    const lockKey = `entity_${effectiveBusinessType}_${modelId || 'null'}_${categoryId || 'null'}`
    
    
    // 检查是否有正在进行的加载（非强制刷新时）
    // 注意：如果参数不同（modelId 或 categoryId 不同），应该允许并发请求
    // 因为 lockKey 包含了 modelId 和 categoryId，所以不同参数的请求不会冲突
    if (!forceRefresh && loadingPromises.has(lockKey)) {
      // 等待正在进行的请求完成（相同参数的请求）
      console.log('[loadEntityList] ⚠️ 检测到相同参数的重复调用，等待已有请求完成:', {
        lockKey,
        modelId,
        categoryId
      })
      try {
        await loadingPromises.get(lockKey)
        console.log('[loadEntityList] ✅ 等待已有请求完成，跳过本次调用')
        return
      } catch (error) {
        // 如果之前的请求失败，继续执行新的请求
        console.warn('[loadEntityList] ⚠️ 之前的请求失败，继续执行新的请求', error)
        // 清除失败的锁，继续执行新的请求
        loadingPromises.delete(lockKey)
      }
    }
    
    // 创建加载 Promise（先设置锁，再执行，避免并发问题）
    console.log('[loadEntityList] 🔒 开始加载实体列表:', {
      lockKey,
      modelId,
      categoryId,
      effectiveBusinessType,
      currentSequence,
      loadSequence
    })
    const loadPromise = (async () => {
      console.log('[loadEntityList] 🚀 开始执行加载任务:', lockKey)
      entityLoading.value = true
      try {
        const { isPatternC, currentPattern } = patternStrategy
        
        // 当前页面右侧列表实际使用的业务类型（可能来自 dmConfig.businessType）
        const rightListBusinessType = effectiveBusinessType

        // 打印当前业务类型和本次调用的入参情况
        console.log('[loadEntityList] 当前业务类型与查询参数:', {
          businessType: rightListBusinessType,
          isPatternC: isPatternC.value,
          currentPattern: currentPattern.value,
          modelId,
          categoryId
        })
        
        // 根据参数和模式确定 Scene
        let scene: EntityQueryScene
        const isPatternA = currentPattern.value === 'A'
        const isPatternB = currentPattern.value === 'B'
        const isPatternCValue = isPatternC.value
        
        if (isPatternCValue) {
          // 模式C
          if (categoryId) {
            scene = EntityQueryScene.PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS
          } else {
            scene = EntityQueryScene.PATTERN_ABC_ALL_ENTITIES
          }
        } else if (isPatternA) {
          // 模式A
          if (categoryId) {
            scene = EntityQueryScene.PATTERN_A_CATEGORY_ENTITIES
          } else {
            scene = EntityQueryScene.PATTERN_ABC_ALL_ENTITIES
          }
        } else if (isPatternB) {
          // 模式B
          if (modelId) {
            scene = EntityQueryScene.PATTERN_B_MODEL_ENTITIES
          } else if (categoryId) {
            scene = EntityQueryScene.PATTERN_B_CATEGORY_ENTITIES
          } else {
            scene = EntityQueryScene.PATTERN_ABC_ALL_ENTITIES
          }
        } else {
          // 默认：查看全部
          scene = EntityQueryScene.PATTERN_ABC_ALL_ENTITIES
        }
        
        // 构建请求参数
        const params: EntityQuerySceneParams = {
          scene,
          businessTypeCode: rightListBusinessType
        }
        
        // 判断是否为"查看全部"场景（没有 modelId、categoryId 和搜索关键词）
        const keyword = entityQueryParams.name?.trim() || ''
        const hasKeyword = keyword !== ''
        const isViewAll = scene === EntityQueryScene.PATTERN_ABC_ALL_ENTITIES && !modelId && !categoryId && !hasKeyword
        
        // 对于"查看全部"的场景，使用轻量级接口，避免性能问题
        // 对于其他场景（包括有搜索关键词的情况），使用统一查询接口
        let res
        if (isViewAll) {
          // 使用轻量级分页接口（只返回必要字段，不包含字段定义信息）
          const lightweightParams: any = {
            businessTypeCode: rightListBusinessType,
            pageNo: entityQueryParams.pageNo || 1,
            pageSize: entityQueryParams.pageSize || 20
          }
          if (modelId) {
            lightweightParams.modelId = modelId
          }
          if (entityQueryParams.status !== undefined && entityQueryParams.status !== null) {
            lightweightParams.status = entityQueryParams.status
          }
          
          console.log('[loadEntityList] 🚀 使用轻量级分页接口 page-lightweight（查看全部场景）', {
            params: lightweightParams,
            businessTypeCode: rightListBusinessType
          })
          
          res = await BusinessEntityApi.getBusinessEntityPageLightweight(lightweightParams)
        } else {
          // 对于其他场景，使用统一查询接口
          // 对于其他场景（包括有搜索关键词的情况），使用分页参数
          params.pageNo = entityQueryParams.pageNo || 1
          params.pageSize = entityQueryParams.pageSize || 20
          
          // 如果有搜索关键词，传递给后端进行过滤
          if (hasKeyword) {
            params.keyword = keyword
          }
          
          if (modelId) {
            params.modelId = modelId
          }
          
          if (categoryId) {
            params.categoryId = categoryId
          }
          
          // 模式C：跨业务类型查询必须传递 entitySourceBusinessType
          // 优先使用 patternStrategy.entitySourceBusinessType，否则使用 rightListBusinessType
          if (scene === EntityQueryScene.PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS) {
            const entitySourceBusinessType = patternStrategy.entitySourceBusinessType.value || rightListBusinessType
            if (!entitySourceBusinessType) {
              console.error('[loadEntityList] ❌ 模式C查询跨业务类型实体时，entitySourceBusinessType 参数不能为空', {
                patternStrategyEntitySourceBusinessType: patternStrategy.entitySourceBusinessType.value,
                rightListBusinessType,
                categoryId
              })
              entityList.value = []
              entityLoading.value = false
              return
            }
            params.entitySourceBusinessType = entitySourceBusinessType
            console.log('[loadEntityList] 📋 模式C参数设置:', {
              categoryId,
              entitySourceBusinessType,
              source: patternStrategy.entitySourceBusinessType.value ? 'patternStrategy' : 'rightListBusinessType'
            })
          }
          
          console.log('[loadEntityList] 🔵 调用新统一接口 queryEntities', {
            params,
            scene,
            businessTypeCode: rightListBusinessType,
            modelId,
            categoryId,
            entitySourceBusinessType: params.entitySourceBusinessType
          })
          
          // 调用新接口
          res = await BusinessEntityApi.queryEntities(params)
        }
        
        // 轻量级分页接口返回的是分页格式 { list, total }
        let list: any[]
        let total: number
        if (isViewAll) {
          // 轻量级分页接口返回的是分页格式
          const pageResult = parsePageResponse(res)
          list = pageResult.list
          total = pageResult.total
        } else {
          // 统一查询接口返回的是分页格式
          const pageResult = parsePageResponse(res)
          list = pageResult.list
          total = pageResult.total
        }
        
        console.log('[loadEntityList] 🔵 API 响应:', {
          resultCount: list.length,
          total,
          scene,
          hasPagination: true,
          isLightweight: isViewAll
        })

        // 打印接口原始返回数据（只截取前 10 条，避免控制台卡顿）
        console.log('[loadEntityList] 接口返回原始数据:', {
          businessType: rightListBusinessType,
          total: Array.isArray(list) ? list.length : 0,
          sample: Array.isArray(list) ? list.slice(0, 10) : list,
          isArray: Array.isArray(list),
          listType: typeof list
        })
        
        const enrichedTree = await enrichEntityTree(list)
        
        console.log('[loadEntityList] 数据增强完成:', {
          originalCount: Array.isArray(list) ? list.length : 0,
          enrichedCount: Array.isArray(enrichedTree) ? enrichedTree.length : 0,
          isArray: Array.isArray(enrichedTree),
          currentSequence,
          loadSequence,
          willUpdate: currentSequence === loadSequence
        })

        // 只在这是当前最新的一次请求时才更新列表，避免旧请求覆盖新数据
        if (currentSequence === loadSequence) {
          // 确保 enrichedTree 是数组
          if (!Array.isArray(enrichedTree)) {
            console.error('[loadEntityList] ❌ enrichedTree 不是数组，无法更新:', enrichedTree)
            entityList.value = []
            entityTotal.value = 0
          } else {
            entityList.value = enrichedTree
            // 设置是否使用分页标记（轻量级接口也支持分页了）
            isUsingPagination.value = true
            // 使用后端返回的 total
            if (typeof total === 'number') {
              entityTotal.value = total
            } else {
              // 如果后端没有返回 total，使用前端计算的总数作为降级方案
              entityTotal.value = countTreeNodes(enrichedTree)
            }
            console.log('[loadEntityList] ✅ 数据已更新到 entityList:', {
              entityListLength: entityList.value.length,
              enrichedTreeLength: enrichedTree.length,
              entityTotal: entityTotal.value,
              backendTotal: total,
              isViewAll,
              modelId,
              categoryId
            })
          }
        } else {
          console.warn('[loadEntityList] ⚠️ 忽略过期结果：有更新的请求已完成', {
            currentSequence,
            latestSequence: loadSequence,
            businessType: rightListBusinessType,
            modelId,
            categoryId
          })
        }
      } catch (error) {
        console.error('[loadEntityList] ❌ 获取实体列表失败', error)
        entityList.value = []
      } finally {
        entityLoading.value = false
        loadingPromises.delete(lockKey)
      }
    })()
    
    // 立即设置锁，防止在 await 之前有新的调用进来
    loadingPromises.set(lockKey, loadPromise)
    await loadPromise
  }

  /**
   * 处理创建实体
   */
  const handleCreateEntity = () => {
    pendingParentId.value = null

    if (patternStrategy.showDeviceTypeSelect.value && deviceTypeSelectDialogRef.value) {
      deviceTypeSelectDialogRef.value.open()
    } else {
      if (businessEntityDrawerRef.value) {
        businessEntityDrawerRef.value.open(rightContentBusinessType.value || '', undefined, undefined)
      }
    }
  }

  /**
   * 处理添加子实体
   */
  const handleAddChildEntity = (row: any) => {
    if (!row || !row.id) return
    pendingParentId.value = row.id
    if (deviceTypeSelectDialogRef.value && deviceTypeSelectDialogRef.value.open) {
      deviceTypeSelectDialogRef.value.open()
    }
  }

  /**
   * 处理查看实体详情
   */
  const handleViewEntity = (entity: any) => {
    if (businessEntityDetailDrawerRef.value) {
      businessEntityDetailDrawerRef.value.open(entity)
    }
  }

  /**
   * 处理编辑实体
   */
  const handleEditEntity = (entity: any) => {
    if (businessEntityDrawerRef.value) {
      businessEntityDrawerRef.value.openForEdit(entity)
    }
  }

  /**
   * 处理删除实体
   */
  const handleDeleteEntity = async (entity: any) => {
    try {
      await ElMessageBox.confirm(`确定要删除实体"${entity.name}"吗？`, '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      await BusinessEntityApi.deleteBusinessEntity(entity.id, viewBusinessTypeCode.value || '', false)
      ElMessage.success('删除成功')
      await loadEntityList(selectedModelId.value, selectedCategoryId.value)
    } catch (error) {
      if (error !== 'cancel') {
        console.error('删除实体失败', error)
        ElMessage.error('删除失败')
      }
    }
  }

  /**
   * 处理实体搜索
   */
  const handleEntitySearch = async (searchParams: Record<string, any>) => {
    Object.assign(entityQueryParams, searchParams)
    entityQueryParams.pageNo = 1
    // 重新加载数据
    await loadEntityList(selectedModelId.value, selectedCategoryId.value)
  }

  /**
   * 处理实体重置
   */
  const handleEntityReset = async () => {
    entityQueryParams.name = undefined
    entityQueryParams.status = undefined
    entityQueryParams.pageNo = 1
    // 重新加载数据
    await loadEntityList(selectedModelId.value, selectedCategoryId.value)
  }

  /**
   * 处理分页变化
   */
  const handleEntityPageChange = async (page: number) => {
    entityQueryParams.pageNo = page
    // 重新加载数据
    await loadEntityList(selectedModelId.value, selectedCategoryId.value)
  }

  /**
   * 处理每页数量变化
   */
  const handleEntityPageSizeChange = async (size: number) => {
    entityQueryParams.pageSize = size
    entityQueryParams.pageNo = 1
    // 重新加载数据
    await loadEntityList(selectedModelId.value, selectedCategoryId.value)
  }

  /**
   * 处理实体保存成功
   */
  const handleEntitySaveSuccess = async () => {
    await loadEntityList()
    if (showCategoryTree.value) {
      // 注意：不再自动加载模型列表，模型列表应该在打开模型管理或添加实体时加载
      await onCategoryRefresh?.()
    }
  }

  return {
    entityList,
    filteredEntities,
    entityLoading,
    entityTotal,
    entityQueryParams,
    entityColumns,
    modelList,
    selectedModelId,
    modelInfoCache,
    modelFieldsCache,
    entityNameCache,
    loadEntityList,
    loadModelList,
    handleCreateEntity,
    handleEditEntity,
    handleDeleteEntity,
    handleViewEntity,
    handleAddChildEntity,
    handleEntitySearch,
    handleEntityReset,
    handleEntityPageChange,
    handleEntityPageSizeChange,
    handleEntitySaveSuccess,
    enrichEntityTree,
    getFieldName,
    getFieldUnit,
    getFieldInfo,
    formatFieldValue,
    getParsedCustomFields
  }
}
