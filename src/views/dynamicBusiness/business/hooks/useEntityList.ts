/**
 * 实体列表 Hook
 * 
 * 负责实体列表数据的加载、过滤和操作
 * 
 * @see XProject/.kiro/specs/architecture-pattern-alignment/design.md
 */

import { ref, computed, reactive, watch, nextTick } from 'vue'
import type { Ref, ComputedRef } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as BusinessEntityApi from '@/api/businessEntities'
import * as BusinessModelApi from '@/api/businessModels'
import type { UsePatternStrategyReturn } from '@/hooks/web/usePatternStrategy'
import type { ProColumn } from '@/components/ProTable/index.vue'

// 全局加载锁：防止多个 hook 实例之间的重复调用
const globalLoadingPromises = new Map<string, Promise<void>>()
const globalEntityNamesLoadingPromises = new Map<string, Promise<void>>()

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
  /** 当前业务类型代码 */
  currentBusinessType: Ref<string | undefined>
  /** 视图的业务类型代码（用于左侧树，支持多视图切换） */
  viewBusinessTypeCode: Ref<string>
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
  /** 是否显示未分类实体 */
  showUncategorized?: Ref<boolean>
  /** 分类刷新回调 */
  onCategoryRefresh?: () => Promise<void>
}

/**
 * 实体列表 Hook
 */
export function useEntityList(options: UseEntityListOptions): UseEntityListReturn {
  const {
    currentBusinessType,
    viewBusinessTypeCode,
    patternStrategy,
    showCategoryTree,
    businessEntityDrawerRef,
    businessEntityDetailDrawerRef,
    deviceTypeSelectDialogRef,
    selectedCategoryId,
    showUncategorized,
    onCategoryRefresh
  } = options

  // 实体列表数据
  const entityList = ref<any[]>([])
  const entityLoading = ref(false)
  const entityTotal = ref(0)
  const entityQueryParams = reactive<EntityQueryParams>({
    pageNo: 1,
    pageSize: 10,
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
      // 暂时移除 modelName 搜索过滤
      // if (entityQueryParams.modelName) {
      //   const keyword = entityQueryParams.modelName.toLowerCase()
      //   if (!node.modelName?.toLowerCase().includes(keyword)) {
      //     matches = false
      //   }
      // }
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
   * 递归过滤未分类的实体（没有绑定分类的实体）
   */
  const filterUncategorized = (nodes: any[]): any[] => {
    const result: any[] = []
    for (const node of nodes) {
      // 检查实体是否有分类绑定（通过 categoryToModelPath 或 categoryId 判断）
      const hasCategoryBinding = node.categoryToModelPaths && node.categoryToModelPaths.length > 0 && 
        node.categoryToModelPaths.some((path: string) => path.includes(' > '))
      
      let filteredChildren: any[] = []
      if (node.children && Array.isArray(node.children) && node.children.length > 0) {
        filteredChildren = filterUncategorized(node.children)
      }
      
      // 如果实体没有分类绑定，或者有未分类的子节点，则保留
      if (!hasCategoryBinding || filteredChildren.length > 0) {
        const filteredNode = { ...node }
        if (filteredChildren.length > 0) {
          filteredNode.children = filteredChildren
        } else if (hasCategoryBinding) {
          // 如果当前节点有分类但子节点有未分类的，不包含当前节点本身
          continue
        }
        result.push(filteredNode)
      }
    }
    return result
  }

  /**
   * 过滤后的实体列表
   */
  const filteredEntities = computed(() => {
    let entities: any[] = [...entityList.value]
    
    // 未分类过滤
    if (showUncategorized?.value) {
      entities = filterUncategorized(entities)
    }
    
    // 搜索过滤（暂时移除 modelName）
    if (entityQueryParams.name ||
        (entityQueryParams.status !== undefined && entityQueryParams.status !== null)) {
      entities = filterTree(entities)
    }
    return entities
  })

  // 更新实体总数
  watch(
    () => filteredEntities.value,
    (newEntities) => {
      entityTotal.value = countTreeNodes(newEntities)
    },
    { immediate: true }
  )

  /**
   * 批量预加载模型信息（只获取模型名称）
   */
  const preloadModelInfoBatch = async (modelIds: (string | number)[]): Promise<void> => {
    const uncachedIds = modelIds.filter(id => !modelInfoCache.value[id])
    if (uncachedIds.length === 0) return

    try {
      const res = await BusinessModelApi.getBusinessModelsBatch(uncachedIds.map(id => Number(id)))
      const models = (Array.isArray(res) && res) || (res as any)?.data || res || []

      models.forEach((model: any) => {
        if (model && model.id) {
          modelInfoCache.value[model.id] = {
            name: model.name || ''
          }
        }
      })

      uncachedIds.forEach(id => {
        if (!modelInfoCache.value[id]) {
          modelInfoCache.value[id] = { name: '' }
        }
      })
    } catch (error) {
      console.error('批量获取模型信息失败', error)
      uncachedIds.forEach(id => {
        if (!modelInfoCache.value[id]) {
          modelInfoCache.value[id] = { name: '' }
        }
      })
    }
  }

  /**
   * 批量预加载模型字段
   */
  const preloadModelFieldsBatch = async (modelIds: (string | number)[]): Promise<void> => {
    const uncachedIds = modelIds.filter(id => !modelFieldsCache.value[id])
    if (uncachedIds.length === 0) return

    try {
      const res = await BusinessModelApi.getModelFieldsBatch(uncachedIds.map(id => Number(id)))
      const fieldsMap = (res as any)?.data || res || {}

      Object.entries(fieldsMap).forEach(([modelIdStr, fields]: [string, any]) => {
        const modelId = Number(modelIdStr)
        const fieldArray = Array.isArray(fields) ? fields : []

        const fieldMap: Record<string, any> = {}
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

      uncachedIds.forEach(id => {
        if (!modelFieldsCache.value[id]) {
          modelFieldsCache.value[id] = {}
        }
      })
    } catch (error) {
      console.error('批量获取模型字段失败', error)
      uncachedIds.forEach(id => {
        if (!modelFieldsCache.value[id]) {
          modelFieldsCache.value[id] = {}
        }
      })
    }
  }

  /**
   * 获取模型信息
   */
  const getModelInfoFromCache = (modelId: string | number) => {
    return modelInfoCache.value[modelId] || { name: '' }
  }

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
            const models = (Array.isArray(modelsRes) && modelsRes) || (modelsRes as any)?.data || (modelsRes as any)?.list || []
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
        console.log('[loadEntityNames] 🔵 API 响应: getBusinessEntityList', {
          requestId,
          lockKey,
          entitiesCount: Array.isArray(res) ? res.length : (res as any)?.list?.length || (res as any)?.records?.length || (res as any)?.data?.length || 0
        })
      const entities = (Array.isArray(res) && res) || (res as any)?.list || (res as any)?.records || (res as any)?.data || []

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
    const processNode = (node: any): any => {
      // 暂时移除 modelName，只保留 fieldMap（自定义字段可能需要）
      // let modelName = ''
      let fieldMap = {} as Record<string, any>

      if (node.modelId) {
        // 只从缓存中获取，不主动加载
        // const modelInfo = getModelInfoFromCache(node.modelId)
        // modelName = modelInfo.name || '' // 如果缓存中没有，显示空字符串
        fieldMap = getModelFieldsFromCache(node.modelId) || {} // 如果缓存中没有，使用空对象
      }

      // 暂时不添加 modelName，测试是否还会触发重复调用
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

    return enrichedTree
  }

  /**
   * 加载模型列表
   * 
   * 注意：此函数已被废弃，模型列表应该通过 useCategoryTree 的 loadLeftTreeModelList 加载
   * 保留此函数是为了向后兼容，但实际不会被调用
   */
  const loadModelList = async () => {
    const businessTypeCode = currentBusinessType.value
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
    // 2. 其次使用 currentBusinessType（路由上的业务类型）
    const effectiveBusinessType =
      patternStrategy.dmBusinessType.value ||
      currentBusinessType.value ||
      ''

    // 如果当前既没有 dmConfig.businessType，也没有路由业务类型，就不发请求
    // 避免请求一个没有 businessTypeCode 的全量数据
    if (!effectiveBusinessType) {
      console.warn('[loadEntityList] 跳过加载：暂无有效业务类型', {
        dmBusinessType: patternStrategy.dmBusinessType.value,
        currentBusinessType: currentBusinessType.value,
        modelId,
        categoryId
      })
      return
    }

    // 递增请求序号，并为本次调用记录当前序号
    const currentSequence = ++loadSequence

    // 生成加载锁的 key（使用更精确的 key，包括所有参数）
    const lockKey = `entity_${effectiveBusinessType}_${modelId || 'null'}_${categoryId || 'null'}`
    
    // 调试日志：记录调用信息
    const callStack = new Error().stack
    const callerInfo = callStack?.split('\n')[2]?.trim() || 'unknown'
    // console.log('[loadEntityList] 调用开始:', {
    //   lockKey,
    //   modelId,
    //   categoryId,
    //   forceRefresh,
    //   businessType: currentBusinessType.value,
    //   hasLock: loadingPromises.has(lockKey),
    //   caller: callerInfo,
    //   timestamp: new Date().toISOString()
    // })
    
    // 检查是否有正在进行的加载（非强制刷新时）
    if (!forceRefresh && loadingPromises.has(lockKey)) {
      // 等待正在进行的请求完成
      // console.warn('[loadEntityList] ⚠️ 检测到重复调用，等待已有请求完成:', {
        // lockKey,
        // caller: callerInfo,
        // existingCaller: loadingPromises.get(lockKey)
      // })
      try {
        await loadingPromises.get(lockKey)
        // console.log('[loadEntityList] ✅ 等待已有请求完成，跳过本次调用')
      } catch (error) {
        // 如果之前的请求失败，继续执行新的请求
        // console.warn('[loadEntityList] ⚠️ 之前的请求失败，继续执行新的请求', error)
      }
      return
    }
    
    // 创建加载 Promise（先设置锁，再执行，避免并发问题）
    // console.log('[loadEntityList] 🔒 设置锁并开始加载:', lockKey)
    const loadPromise = (async () => {
      // 只在这是当前最新请求时设置 loading 状态
      if (currentSequence === loadSequence) {
        entityLoading.value = true
      }
      try {
        // console.log('[loadEntityList] 📡 发起 API 请求:', {
        //   lockKey,
        //   businessType: currentBusinessType.value,
        //   modelId,
        //   categoryId
        // })
        const { isPatternC, currentLeftTreeBusinessType } = patternStrategy
        
        // 当前页面右侧列表实际使用的业务类型（可能来自 dmConfig.businessType）
        const rightListBusinessType = effectiveBusinessType

        // 打印当前业务类型和本次调用的入参情况
        console.log('[loadEntityList] 当前业务类型与查询参数:', {
          businessType: rightListBusinessType,
          isPatternC: isPatternC.value,
          modelId,
          categoryId,
          from: callerInfo
        })
        
        let list: any[] = []
        
        if (isPatternC.value) {
          if (categoryId) {
            // 选中分类：获取该分类下关联的实体
            const res = await BusinessEntityApi.getEntitiesByCategoryCrossBusiness(
              categoryId as number,
              rightListBusinessType!
            )
            list = (Array.isArray(res) && res) || (res as any)?.list || (res as any)?.records || (res as any)?.data || []
          } else {
            // 未选中分类（"查看全部"）：获取当前业务类型的全部实体
            const params: any = {
              businessTypeCode: rightListBusinessType
            }
            if (modelId) {
              params.modelId = modelId
            }
            const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
            // console.log('[loadEntityList] 🔵 实际调用 API: getBusinessEntityTree', {
            //   requestId,
            //   lockKey,
            //   params,
            //   timestamp: new Date().toISOString(),
            //   callStack: new Error().stack?.split('\n').slice(0, 5).join('\n')
            // })
            const res = await BusinessEntityApi.getBusinessEntityTree(params)
            // console.log('[loadEntityList] 🔵 API 响应: getBusinessEntityTree', {
            //   requestId,
            //   lockKey,
            //   resultCount: Array.isArray(res) ? res.length : (res as any)?.list?.length || (res as any)?.records?.length || (res as any)?.data?.length || 0
            // })
            list = (Array.isArray(res) && res) || (res as any)?.list || (res as any)?.records || (res as any)?.data || []
          }
        } else {
          // 模式A/B：使用标准 API，自动使用当前页面的 businessType
          const params: any = {
            businessTypeCode: rightListBusinessType
          }

          if (modelId) {
            params.modelId = modelId
          }

          if (categoryId) {
            params.categoryId = categoryId
          }

          const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
          // console.log('[loadEntityList] 🔵 实际调用 API: getBusinessEntityTree', {
          //   requestId,
          //   lockKey,
          //   params,
          //   timestamp: new Date().toISOString(),
          //   callStack: new Error().stack?.split('\n').slice(0, 5).join('\n')
          // })
          const res = await BusinessEntityApi.getBusinessEntityTree(params)
          // console.log('[loadEntityList] 🔵 API 响应: getBusinessEntityTree', {
          //   requestId,
          //   lockKey,
          //   resultCount: Array.isArray(res) ? res.length : (res as any)?.list?.length || (res as any)?.records?.length || (res as any)?.data?.length || 0
          // })
          list = (Array.isArray(res) && res) || (res as any)?.list || (res as any)?.records || (res as any)?.data || []
        }

        // 打印接口原始返回数据（只截取前 10 条，避免控制台卡顿）
        console.log('[loadEntityList] 接口返回原始数据:', {
          businessType: rightListBusinessType,
          total: Array.isArray(list) ? list.length : 0,
          sample: Array.isArray(list) ? list.slice(0, 10) : list
        })
        
        // 在 enrichEntityTree 之前检查序号，如果已经过期就不需要继续处理
        if (currentSequence !== loadSequence) {
          console.warn('[loadEntityList] 请求已过期，跳过数据处理:', {
            currentSequence,
            latestSequence: loadSequence,
            businessType: rightListBusinessType
          })
          return
        }
        
        const enrichedTree = await enrichEntityTree(list)

        // 检查这是否是当前锁对应的请求
        const isCurrentLockRequest = loadingPromises.get(lockKey) === loadPromise
        
        // 再次检查序号，确保在 enrichEntityTree 执行期间没有新的请求
        // 如果序号匹配，或者是当前锁对应的请求，都应该更新数据
        // 这样可以避免因为序号检查失败导致数据不显示的问题
        if (currentSequence === loadSequence || isCurrentLockRequest) {
          // 使用 nextTick 确保响应式更新，并等待 DOM 更新完成
          await nextTick()
          entityList.value = enrichedTree
          // 再次等待一个 tick，确保 computed 属性更新
          await nextTick()
          console.log('[loadEntityList] ✅ 数据更新成功:', {
            currentSequence,
            latestSequence: loadSequence,
            isCurrentLockRequest,
            entityCount: enrichedTree.length,
            filteredCount: filteredEntities.value.length,
            businessType: rightListBusinessType
          })
        } else {
          console.warn('[loadEntityList] 忽略过期结果：有更新的请求已完成', {
            currentSequence,
            latestSequence: loadSequence,
            isCurrentLockRequest,
            businessType: rightListBusinessType
          })
        }
        // console.log('[loadEntityList] ✅ 加载完成:', {
        //   lockKey,
        //   entityCount: enrichedTree.length
        // })
      } catch (error) {
        console.error('[loadEntityList] ❌ 获取实体列表失败', error)
        // 只在这是当前最新的一次请求时才更新列表，避免旧请求覆盖新数据
        if (currentSequence === loadSequence) {
          await nextTick()
          entityList.value = []
          // 再次等待一个 tick，确保 computed 属性更新
          await nextTick()
        }
      } finally {
        // 确保 loading 状态正确更新
        // 注意：即使序号不匹配，如果这是当前锁对应的请求，也应该更新 loading 状态
        // 因为可能有其他请求正在等待这个锁
        const isCurrentLockRequest = loadingPromises.get(lockKey) === loadPromise
        if (isCurrentLockRequest || currentSequence === loadSequence) {
          entityLoading.value = false
        }
        // 只在这是当前锁对应的请求时才删除锁
        if (isCurrentLockRequest) {
          loadingPromises.delete(lockKey)
        }
        // console.log('[loadEntityList] 🔓 释放锁:', lockKey)
      }
    })()
    
    // 立即设置锁，防止在 await 之前有新的调用进来
    loadingPromises.set(lockKey, loadPromise)
    // console.log('[loadEntityList] 🔐 锁已设置:', lockKey, '当前所有锁:', Array.from(loadingPromises.keys()))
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
        businessEntityDrawerRef.value.open(currentBusinessType.value, undefined, undefined)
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
      await BusinessEntityApi.deleteBusinessEntity(entity.id, viewBusinessTypeCode.value, false)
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
  const handleEntitySearch = (searchParams: Record<string, any>) => {
    Object.assign(entityQueryParams, searchParams)
    entityQueryParams.pageNo = 1
  }

  /**
   * 处理实体重置
   */
  const handleEntityReset = () => {
    entityQueryParams.name = undefined
    // entityQueryParams.modelName = undefined // 暂时移除
    entityQueryParams.status = undefined
    entityQueryParams.pageNo = 1
  }

  /**
   * 处理分页变化
   */
  const handleEntityPageChange = (page: number) => {
    entityQueryParams.pageNo = page
  }

  /**
   * 处理每页数量变化
   */
  const handleEntityPageSizeChange = (size: number) => {
    entityQueryParams.pageSize = size
    entityQueryParams.pageNo = 1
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
