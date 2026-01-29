/**
 * 拖拽 Hook
 * 
 * 负责实体和模型的拖拽逻辑
 * 
 * @see XProject/.kiro/specs/architecture-pattern-alignment/design.md
 */

import { ref, computed, watch, nextTick } from 'vue'
import type { Ref, ComputedRef } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as BusinessModelApi from '@/api/businessModels'
import { EntityCategoryRelationApi } from '@/api/system/entityCategoryRelation'
import { dragCategory } from '@/api/categories'
import type { UsePatternStrategyReturn } from '@/hooks/web/usePatternStrategy'
import { getPatternConfig } from '@/config/pattern-config-map'

/**
 * useDragDrop 返回值类型
 */
export interface UseDragDropReturn {
  /** 被拖拽的实体 */
  draggedEntity: Ref<any>
  /** 被拖拽的模型节点 */
  draggedModelNode: Ref<any>
  /** 被拖拽的分类节点 */
  draggedCategoryNode: Ref<any>
  /** 拖拽悬停的分类ID */
  dragOverCategoryId: Ref<number | string | null>
  /** 处理实体拖拽开始 */
  handleEntityDragStart: (entity: any) => void
  /** 处理实体拖拽结束 */
  handleEntityDragEnd: () => void
  /** 处理树节点拖拽开始 */
  handleTreeNodeDragStart: (event: DragEvent, nodeData: any) => void
  /** 处理树节点拖拽结束 */
  handleTreeNodeDragEnd: (event?: DragEvent, nodeData?: any) => void
  /** 处理分类节点拖拽开始 */
  handleCategoryNodeDragStart: (event: DragEvent, nodeData: any) => void
  /** 处理分类节点拖拽结束 */
  handleCategoryNodeDragEnd: (event?: DragEvent, nodeData?: any) => void
  /** 处理分类树拖拽悬停 */
  handleCategoryTreeDragOver: (event: DragEvent, nodeData: any) => void
  /** 处理分类树拖拽离开 */
  handleCategoryTreeDragLeave: (event: DragEvent, nodeData: any) => void
  /** 处理分类树放置 */
  handleCategoryTreeDrop: (event: DragEvent, nodeData: any, dropPosition?: 'before' | 'after' | 'inner') => Promise<void>
  /** 处理表格行拖拽开始 */
  handleTableRowDragStart: (event: DragEvent) => void
  /** 处理表格行拖拽结束 */
  handleTableRowDragEnd: (event: DragEvent) => void
  /** 初始化表格行拖拽 */
  initTableRowDrag: () => void
  /** 处理解除模型绑定 */
  handleUnbindModel: (modelData: any) => Promise<void>
  /** 处理解除实体与分类的关联 */
  handleUnbindEntityFromCategory: (entity: any) => Promise<void>
}

/**
 * useDragDrop 选项
 */
export interface UseDragDropOptions {
  /** 右侧实体列表的业务类型代码 */
  rightContentBusinessType: Ref<string | undefined>
  /** 模式策略 */
  patternStrategy: UsePatternStrategyReturn
  /** 是否显示分类树 */
  showCategoryTree: ComputedRef<boolean>
  /** 过滤后的实体列表 */
  filteredEntities: ComputedRef<any[]>
  /** 选中的分类ID */
  selectedCategoryId: Ref<string | number | null>
  /** 选中的分类名称 */
  selectedCategoryName: Ref<string>
  /** 选中的模型ID */
  selectedModelId: Ref<string | number | null>
  /** 加载实体列表 */
  loadEntityList: (modelId?: string | number | null, categoryId?: string | number | null) => Promise<void>
  /** 加载模型列表 */
  loadModelList: () => Promise<void>
  /** 分类刷新回调 */
  onCategoryRefresh?: () => Promise<void>
}

/**
 * 拖拽 Hook
 */
export function useDragDrop(options: UseDragDropOptions): UseDragDropReturn {
  const {
    rightContentBusinessType,
    patternStrategy,
    showCategoryTree,
    filteredEntities,
    selectedCategoryId,
    selectedCategoryName,
    selectedModelId,
    loadEntityList,
    loadModelList,
    onCategoryRefresh
  } = options

  const isDragEnabled = computed(() => patternStrategy.isDragEnabled.value)

  // 拖拽状态
  const draggedEntity = ref<any>(null)
  const draggedModelNode = ref<any>(null)
  const draggedCategoryNode = ref<any>(null)
  const dragOverCategoryId = ref<number | string | null>(null)

  /**
   * 处理实体拖拽开始
   */
  const handleEntityDragStart = (entity: any) => {
    if (!entity || !entity.modelId) {
      console.warn('[handleEntityDragStart] 实体无效或没有 modelId:', { entity })
      return
    }
    console.log('[handleEntityDragStart] 开始拖拽实体:', {
      entityId: entity.id,
      entityName: entity.name,
      modelId: entity.modelId,
      businessType: rightContentBusinessType.value
    })
    draggedEntity.value = entity
  }

  /**
   * 处理实体拖拽结束
   */
  const handleEntityDragEnd = () => {
    draggedEntity.value = null
    dragOverCategoryId.value = null
  }

  /**
   * 处理树节点拖拽开始
   */
  const handleTreeNodeDragStart = (event: DragEvent, nodeData: any) => {
    if (!nodeData?.isModel || !nodeData.originalModelId || !isDragEnabled.value) {
      console.warn('[handleTreeNodeDragStart] 无效的模型节点或拖拽未启用:', {
        isModel: nodeData?.isModel,
        originalModelId: nodeData?.originalModelId,
        isDragEnabled: isDragEnabled.value
      })
      return
    }
    console.log('[handleTreeNodeDragStart] 开始拖拽模型节点:', {
      modelId: nodeData.originalModelId,
      modelName: nodeData.name,
      categoryId: nodeData.categoryId,
      businessType: rightContentBusinessType.value
    })
    draggedModelNode.value = nodeData
    draggedEntity.value = null
    draggedCategoryNode.value = null
    dragOverCategoryId.value = null
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', JSON.stringify({ type: 'model', modelId: nodeData.originalModelId }))
    }
  }

  /**
   * 处理树节点拖拽结束
   */
  const handleTreeNodeDragEnd = (_event?: DragEvent, _nodeData?: any) => {
    draggedModelNode.value = null
    dragOverCategoryId.value = null
  }

  /**
   * 处理分类节点拖拽开始
   */
  const handleCategoryNodeDragStart = (event: DragEvent, nodeData: any) => {
    // 只允许拖拽分类节点（不是模型节点）
    if (!nodeData || nodeData.isModel || !nodeData.id) {
      console.warn('[handleCategoryNodeDragStart] 无效的分类节点:', { nodeData })
      return
    }
    
    console.log('[handleCategoryNodeDragStart] 开始拖拽分类节点:', {
      categoryId: nodeData.id,
      categoryName: nodeData.name,
      businessType: rightContentBusinessType.value
    })
    
    draggedCategoryNode.value = nodeData
    draggedEntity.value = null
    draggedModelNode.value = null
    dragOverCategoryId.value = null
    
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', JSON.stringify({ type: 'category', categoryId: nodeData.id }))
    }
  }

  /**
   * 处理分类节点拖拽结束
   */
  const handleCategoryNodeDragEnd = (_event?: DragEvent, _nodeData?: any) => {
    draggedCategoryNode.value = null
    dragOverCategoryId.value = null
  }

  /**
   * 处理分类树拖拽悬停
   */
  const handleCategoryTreeDragOver = (event: DragEvent, nodeData: any) => {
    // 支持实体、模型节点、分类节点三种拖拽
    if (!draggedEntity.value && !draggedModelNode.value && !draggedCategoryNode.value) return
    
    // 分类节点拖拽不需要检查 isDragEnabled（分类排序是独立功能）
    if (draggedCategoryNode.value && !nodeData?.isModel) {
      event.preventDefault()
      event.stopPropagation()
      dragOverCategoryId.value = nodeData.id
      const treeNode = event.currentTarget as HTMLElement
      if (treeNode) {
        treeNode.classList.add('drag-over-category')
      }
      return
    }
    
    // 实体和模型节点拖拽需要检查 isDragEnabled
    if (!isDragEnabled.value) return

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

  /**
   * 处理分类树拖拽离开
   */
  const handleCategoryTreeDragLeave = (event: DragEvent, nodeData: any) => {
    const treeNode = event.currentTarget as HTMLElement
    if (treeNode) {
      treeNode.classList.remove('drag-over-category')
    }

    setTimeout(() => {
      if (dragOverCategoryId.value === nodeData?.id) {
        dragOverCategoryId.value = null
      }
    }, 100)
  }

  /**
   * 处理分类树放置
   * 
   * @param event 拖拽事件
   * @param nodeData 目标节点数据
   * @param dropPosition 拖拽位置：'before' | 'after' | 'inner'（可选，默认 'inner'）
   */
  const handleCategoryTreeDrop = async (event: DragEvent, nodeData: any, dropPosition: 'before' | 'after' | 'inner' = 'inner') => {
    const savedDraggedModelNode = draggedModelNode.value
    const savedDraggedEntity = draggedEntity.value
    const savedDraggedCategoryNode = draggedCategoryNode.value

    // 如果拖的是分类节点，走分类排序逻辑
    if (savedDraggedCategoryNode) {
      console.log('[handleCategoryTreeDrop] 检测到分类节点拖拽，走分类排序逻辑')
      await handleCategoryDragDrop(event, nodeData, savedDraggedCategoryNode, dropPosition)
      return
    }

    if (!savedDraggedEntity && !savedDraggedModelNode) {
      console.warn('[handleCategoryTreeDrop] 没有检测到有效的拖拽对象')
      return
    }

    console.log('[handleCategoryTreeDrop] 检测到实体/模型拖拽:', {
      isDraggingEntity: !!savedDraggedEntity,
      isDraggingModel: !!savedDraggedModelNode,
      targetCategoryId: nodeData?.id,
      targetCategoryName: nodeData?.name
    })

    event.preventDefault()
    event.stopPropagation()

    const treeNode = event.currentTarget as HTMLElement
    if (treeNode) {
      treeNode.classList.remove('drag-over-category')
    }

    if (!nodeData || nodeData.isModel) {
      ElMessage.warning('不能拖拽到模型节点')
      draggedEntity.value = null
      draggedModelNode.value = null
      draggedCategoryNode.value = null
      dragOverCategoryId.value = null
      return
    }

    const isDraggingModel = !!savedDraggedModelNode
    const isDraggingEntity = !!savedDraggedEntity
    
    // 根据实际拖拽的对象类型和模式配置，确定拖拽类型
    let dragResult: { type: 'model-category' | 'entity-category', modelId?: number, entityId?: number, categoryId: number | string } | null = null
    
    if (isDraggingModel) {
      // 拖拽模型节点：只支持 model-category 模式
      const modelId = savedDraggedModelNode?.originalModelId
      if (!modelId) {
        ElMessage.warning('无法获取模型ID')
        draggedEntity.value = null
        draggedModelNode.value = null
        draggedCategoryNode.value = null
        dragOverCategoryId.value = null
        return
      }
      
      // 根据左侧树的业务类型和当前激活视图动态判断拖拽行为
      // 设计原则：
      // 1. 优先使用当前视图的有效拖拽行为（如果视图配置了 pattern，会自动使用对应的默认配置）
      // 2. 如果左侧树业务类型与页面不同，且视图未配置 pattern，使用左侧树业务类型的默认配置
      // 3. 否则使用页面级别的配置
      const leftTreeBusinessType = patternStrategy.currentLeftTreeBusinessType.value || rightContentBusinessType.value
      
      let dragBehavior: 'model-category' | 'entity-category' | 'none'
      
      // 优先使用当前视图的有效拖拽行为（usePatternStrategy 已经根据视图的 pattern 计算好了）
      // 如果视图配置了 pattern，effectiveDragBehavior 会自动使用该 pattern 的默认 dragBehavior
      if (patternStrategy.activeView.value?.pattern) {
        // 视图配置了独立的 pattern，使用视图的有效拖拽行为
        dragBehavior = patternStrategy.effectiveDragBehavior.value
        console.log('[handleCategoryTreeDrop] 使用视图配置的 pattern 对应的拖拽行为:', {
          viewId: patternStrategy.activeView.value.id,
          viewPattern: patternStrategy.activeView.value.pattern,
          dragBehavior,
          leftTreeBusinessType
        })
      } else if (leftTreeBusinessType && leftTreeBusinessType !== rightContentBusinessType.value) {
        // 视图未配置 pattern，但左侧树是其他业务类型，使用左侧树业务类型的默认配置
        const leftTreeConfig = getPatternConfig(leftTreeBusinessType)
        dragBehavior = leftTreeConfig.dragBehavior
        console.log('[handleCategoryTreeDrop] 左侧树业务类型与页面不同，使用左侧树业务类型的配置:', {
          leftTreeBusinessType,
          currentBusinessType: rightContentBusinessType.value,
          dragBehavior,
          leftTreePattern: leftTreeConfig.pattern
        })
      } else {
        // 使用页面级别的配置（或视图的有效配置，如果没有配置 pattern）
        dragBehavior = patternStrategy.effectiveDragBehavior.value
      }
      
      // 检查是否支持 model-category
      if (dragBehavior !== 'model-category') {
        ElMessage.warning(`拖拽模型节点需要 model-category 模式，但当前配置是 ${dragBehavior}。请检查页面配置或视图配置。`)
        draggedEntity.value = null
        draggedModelNode.value = null
        draggedCategoryNode.value = null
        dragOverCategoryId.value = null
        return
      }
      
      dragResult = {
        type: 'model-category',
        modelId,
        categoryId: nodeData.id
      }
    } else if (isDraggingEntity) {
      // 拖拽实体：使用模式策略判断
      // 跨业务场景处理：如果左侧树业务类型与页面不同，应该根据左侧树业务类型的模式来决定拖拽行为
      const leftTreeBusinessType = patternStrategy.currentLeftTreeBusinessType.value || rightContentBusinessType.value
      const isCrossBusiness = leftTreeBusinessType && leftTreeBusinessType !== rightContentBusinessType.value
      
      console.log('[handleCategoryTreeDrop] 实体拖拽，检查跨业务场景:', {
        entityId: savedDraggedEntity?.id,
        entityName: savedDraggedEntity?.name,
        modelId: savedDraggedEntity?.modelId,
        targetCategoryId: nodeData.id,
        currentBusinessType: rightContentBusinessType.value,
        leftTreeBusinessType,
        isCrossBusiness,
        pagePattern: patternStrategy.patternConfig.value.pattern,
        effectiveDragBehavior: patternStrategy.effectiveDragBehavior.value,
        currentPattern: patternStrategy.currentPattern.value
      })
      
      let result: { type: 'model-category' | 'entity-category', modelId?: number, entityId?: number, categoryId: number | string } | null = null
      
      // 【修复】优先使用当前视图的模式，而不是左侧树业务类型的默认模式
      // 设计原则：
      // 1. 如果当前视图配置了 pattern，使用视图的 pattern（通过 patternStrategy.handleDragDrop）
      // 2. 如果视图没有配置 pattern，且是跨业务场景，才使用左侧树业务类型的默认模式
      // 3. 这样可以确保模式C视图（区域视图）使用模式C的拖拽行为，而不是左侧树业务类型的默认模式
      const currentViewPattern = patternStrategy.activeView.value?.pattern
      
      if (isCrossBusiness && !currentViewPattern) {
        // 跨业务场景 + 视图未配置pattern：使用左侧树业务类型的模式来决定拖拽行为
        const leftTreeConfig = getPatternConfig(leftTreeBusinessType)
        const leftTreePattern = leftTreeConfig.pattern
        
        console.log('[handleCategoryTreeDrop] 跨业务场景（视图未配置pattern），使用左侧树业务类型的模式:', {
          leftTreeBusinessType,
          leftTreePattern,
          leftTreeDragBehavior: leftTreeConfig.dragBehavior,
          currentViewPattern
        })
        
        // 根据左侧树业务类型的模式强制决定拖拽行为
        if (leftTreePattern === 'A' || leftTreePattern === 'C') {
          // 模式A/C：实体关联分类
          result = {
            type: 'entity-category',
            entityId: savedDraggedEntity.id,
            categoryId: nodeData.id
          }
          console.log('[handleCategoryTreeDrop] 跨业务场景（模式A/C），返回 entity-category:', result)
        } else if (leftTreePattern === 'B') {
          // 模式B：模型绑定分类
          if (!savedDraggedEntity.modelId) {
            console.warn('[handleCategoryTreeDrop] 跨业务场景（模式B），但实体没有 modelId')
            ElMessage.warning('该实体没有关联模型，无法绑定分类')
            draggedEntity.value = null
            draggedModelNode.value = null
            draggedCategoryNode.value = null
            dragOverCategoryId.value = null
            return
          }
          result = {
            type: 'model-category',
            modelId: savedDraggedEntity.modelId,
            categoryId: nodeData.id
          }
          console.log('[handleCategoryTreeDrop] 跨业务场景（模式B），返回 model-category:', result)
        } else {
          console.warn('[handleCategoryTreeDrop] 跨业务场景，但左侧树模式不支持拖拽:', leftTreePattern)
          ElMessage.warning('当前模式不支持拖拽操作')
          draggedEntity.value = null
          draggedModelNode.value = null
          draggedCategoryNode.value = null
          dragOverCategoryId.value = null
          return
        }
      } else {
        // 同业务场景 或 跨业务场景但视图配置了pattern：使用当前视图的模式策略
        // 这样模式C视图（区域视图）会使用模式C的拖拽行为（entity-category），而不是左侧树业务类型的默认模式
        console.log('[handleCategoryTreeDrop] 准备使用当前视图的模式策略:', {
          isCrossBusiness,
          currentViewPattern,
          currentPattern: patternStrategy.currentPattern.value,
          activeViewId: patternStrategy.activeViewId.value,
          activeView: patternStrategy.activeView.value,
          effectiveDragBehavior: patternStrategy.effectiveDragBehavior.value
        })
        result = patternStrategy.handleDragDrop(
          savedDraggedEntity,
          { id: nodeData.id }
        )
        console.log('[handleCategoryTreeDrop] 使用当前视图的模式策略，返回结果:', {
          isCrossBusiness,
          currentViewPattern,
          currentPattern: patternStrategy.currentPattern.value,
          result,
          resultType: result?.type
        })
      }
      
      if (!result) {
        console.warn('[handleCategoryTreeDrop] 拖拽操作返回 null，当前模式不支持拖拽操作')
        ElMessage.warning('当前模式不支持拖拽操作')
        draggedEntity.value = null
        draggedModelNode.value = null
        draggedCategoryNode.value = null
        dragOverCategoryId.value = null
        return
      }
      
      // 【关键修复】在模式C下，强制使用 entity-category，不允许使用 model-category
      // 这样可以确保模式C下只关联单个实体，而不是关联整个模型（导致同模型的所有实体都显示）
      const finalPattern = patternStrategy.currentPattern.value
      if (finalPattern === 'C' && result.type === 'model-category') {
        console.warn('[handleCategoryTreeDrop] ⚠️ 模式C下检测到 model-category，强制转换为 entity-category:', {
          originalResult: result,
          currentPattern: finalPattern,
          activeViewId: patternStrategy.activeViewId.value,
          activeViewPattern: patternStrategy.activeView.value?.pattern
        })
        // 强制转换为 entity-category
        dragResult = {
          type: 'entity-category',
          entityId: savedDraggedEntity?.id,
          categoryId: nodeData.id
        }
        console.log('[handleCategoryTreeDrop] ✅ 已强制转换为 entity-category:', dragResult)
      } else {
      dragResult = result
        console.log('[handleCategoryTreeDrop] 确定拖拽类型:', {
          dragResult,
          currentPattern: finalPattern,
          resultType: result.type
        })
      }
    } else {
      ElMessage.warning('无法确定拖拽对象类型')
      draggedEntity.value = null
      draggedModelNode.value = null
      draggedCategoryNode.value = null
      dragOverCategoryId.value = null
      return
    }

    const modelId = savedDraggedEntity?.modelId || savedDraggedModelNode?.originalModelId

    if (!modelId && dragResult.type === 'model-category') {
      ElMessage.warning('该实体没有关联模型，无法绑定分类')
      draggedEntity.value = null
      draggedModelNode.value = null
      draggedCategoryNode.value = null
      dragOverCategoryId.value = null
      return
    }

    const entityToBind = savedDraggedEntity || savedDraggedModelNode
    const targetCategoryId = nodeData.id
    const targetCategoryName = nodeData.name
    const bindingModelId = modelId

    try {
      if (dragResult.type === 'model-category') {
        // 模式B：关联模型到分类
        console.log('[handleCategoryTreeDrop] 开始处理 model-category 拖拽:', {
          bindingModelId,
          isDraggingModel,
          isDraggingEntity,
          targetCategoryId,
          targetCategoryName
        })
        
        const modelDetailRes = await BusinessModelApi.getBusinessModel(bindingModelId)
        const modelDetail = (modelDetailRes as any)?.data || modelDetailRes || {}
        
        console.log('[handleCategoryTreeDrop] 获取模型详情:', {
          modelId: bindingModelId,
          modelDetail,
          response: modelDetailRes
        })

        const currentCategoryIds = modelDetail.categoryIds || (modelDetail.categoryId ? [modelDetail.categoryId] : [])
        console.log('[handleCategoryTreeDrop] 当前模型已绑定的分类:', currentCategoryIds)

        let newCategoryIds: (number | string)[]
        let replaceCategories = false

        if (isDraggingModel) {
          const sourceCategoryId = savedDraggedModelNode?.categoryId

          // 统一转换为字符串进行比较，避免类型不匹配
          const targetCategoryIdStr = String(targetCategoryId)
          const isAlreadyBound = currentCategoryIds.some(
            (id: number | string) => String(id) === targetCategoryIdStr
          )

          if (isAlreadyBound) {
            ElMessage.info('该模型已绑定到该分类')
            draggedEntity.value = null
            draggedModelNode.value = null
            draggedCategoryNode.value = null
            dragOverCategoryId.value = null
            return
          }

          let updatedCategoryIds: (number | string)[]

          if (sourceCategoryId !== undefined && sourceCategoryId !== null) {
            // 从当前分类列表中移除源分类（如果存在）
            const sourceIdStr = String(sourceCategoryId)
            updatedCategoryIds = currentCategoryIds.filter(
              (id: number | string) => String(id) !== sourceIdStr
            )
            console.log('[handleCategoryTreeDrop] 从源分类移除后:', {
              sourceCategoryId,
              before: currentCategoryIds,
              after: updatedCategoryIds
            })
          } else {
            updatedCategoryIds = [...currentCategoryIds]
          }

          // 添加目标分类（如果不存在）
          const targetExists = updatedCategoryIds.some(
            (id: number | string) => String(id) === targetCategoryIdStr
          )
          if (!targetExists) {
            updatedCategoryIds.push(targetCategoryId)
            console.log('[handleCategoryTreeDrop] 添加目标分类:', {
              targetCategoryId,
              updatedCategoryIds
            })
          }

          newCategoryIds = updatedCategoryIds
          replaceCategories = true
        } else {
          // 实体拖拽：追加模式（给模型追加一个分类）
          console.log('[handleCategoryTreeDrop] 实体拖拽模式，追加分类到模型')

          // 统一转换为字符串进行比较，避免类型不匹配
          const targetCategoryIdStr = String(targetCategoryId)
          const isAlreadyBound = currentCategoryIds.some(
            (id: number | string) => String(id) === targetCategoryIdStr
          )

          if (isAlreadyBound) {
            console.log('[handleCategoryTreeDrop] 模型已绑定到该分类，跳过')
            ElMessage.info('该实体的模型已绑定到该分类')
            draggedEntity.value = null
            draggedModelNode.value = null
            draggedCategoryNode.value = null
            dragOverCategoryId.value = null
            return
          }

          newCategoryIds = [...currentCategoryIds, targetCategoryId]
          replaceCategories = false

          console.log('[handleCategoryTreeDrop] 准备追加分类:', {
            currentCategoryIds,
            targetCategoryId,
            newCategoryIds,
            replaceCategories
          })
        }

        const updateData = {
          id: bindingModelId,
          name: modelDetail.name || '',
          businessTypeCode: modelDetail.businessTypeCode || rightContentBusinessType.value,
          description: modelDetail.description || '',
          status: modelDetail.status !== undefined ? modelDetail.status : 1,
          categoryIds: newCategoryIds,
          replaceCategories: replaceCategories
        }
        
        console.log('[handleCategoryTreeDrop] 准备更新模型:', updateData)

        const updateResult = await BusinessModelApi.updateBusinessModel(updateData)
        console.log('[handleCategoryTreeDrop] 模型更新结果:', updateResult)
          const displayName = entityToBind?.name || modelDetail?.name || '该模型'
          console.log('[handleCategoryTreeDrop] 模型绑定分类成功:', {
            modelId: bindingModelId,
            modelName: displayName,
            targetCategoryId,
            targetCategoryName,
            newCategoryIds
          })
          ElMessage.success(`已将实体/模型"${displayName}"绑定到分类"${targetCategoryName}"`)
        
        // 模式B：关联模型后，需要先重新加载模型列表，确保获取最新的categoryIds
        // 然后再刷新分类树，这样模型才能正确显示在分类树下
        // 先刷新模型列表，确保数据是最新的
        await loadModelList()
        // 然后刷新分类树（清除缓存并强制刷新），确保显示最新的关联关系
        if (onCategoryRefresh) {
          await onCategoryRefresh()
        }
        // 最后刷新实体列表
        await loadEntityList(selectedModelId.value, selectedCategoryId.value)
      } else if (dragResult.type === 'entity-category') {
        // 模式A/C：关联实体到分类
        // 注意：只有拖拽实体时才能进入此分支，拖拽模型节点不应该进入（已在上面检查）
        const entityId = savedDraggedEntity?.id
        if (!entityId) {
          ElMessage.warning('无法获取实体ID')
          draggedEntity.value = null
          draggedModelNode.value = null
          draggedCategoryNode.value = null
          dragOverCategoryId.value = null
          return
        }

        try {
          const currentCategoryIds = await EntityCategoryRelationApi.getEntityCategoryIds(entityId)
          const currentPattern = patternStrategy.currentPattern.value
          
          // 【修复】模式C下应该使用替换操作（一拖一），模式A下可以使用追加操作（一拖多）
          // 模式C：分类即实体，一个实体应该只关联一个分类（替换）
          // 模式A：一个实体可以关联多个分类（追加）
          const isPatternC = currentPattern === 'C'
          
          console.log('[handleCategoryTreeDrop] 实体关联分类，检查模式:', {
            entityId,
            currentPattern,
            isPatternC,
            currentCategoryIds,
            targetCategoryId,
            operation: isPatternC ? 'replace（替换）' : 'append（追加）'
          })

          if (currentCategoryIds.includes(targetCategoryId)) {
            ElMessage.info('该实体已关联到该分类')
            draggedEntity.value = null
            draggedModelNode.value = null
            draggedCategoryNode.value = null
            dragOverCategoryId.value = null
            return
          }
          
          // 【修复】仅在模式 C（跨业务分类实体视图）下使用 entitySourceBusinessType；
          // 模式 A/B 下应始终使用当前页面右侧业务类型（rightContentBusinessType），
          // 否则会导致后端用错误的 businessTypeCode 校验实体存在性，从而不写入关联关系，
          // 表现为前端提示“关联成功”但点击分类看不到任何实体。
          const entityBusinessType =
            currentPattern === 'C'
              ? (patternStrategy.entitySourceBusinessType.value || String(rightContentBusinessType.value))
              : String(rightContentBusinessType.value)
          
          if (isPatternC) {
            // 模式C：替换操作（一拖一）- 只关联一个分类
            await EntityCategoryRelationApi.replaceEntityCategories(
              entityId,
              [targetCategoryId],
              entityBusinessType
            )
            console.log('[handleCategoryTreeDrop] 模式C：替换实体分类关联（一拖一）:', {
              entityId,
              targetCategoryId,
              replacedCategoryIds: currentCategoryIds,
              newCategoryIds: [targetCategoryId]
            })
          } else {
            // 模式A：追加操作（一拖多）- 可以关联多个分类
          await EntityCategoryRelationApi.batchAssociateEntityToCategories(
            entityId,
            [targetCategoryId],
            entityBusinessType
          )
            console.log('[handleCategoryTreeDrop] 模式A：追加实体分类关联（一拖多）:', {
              entityId,
              targetCategoryId,
              currentCategoryIds,
              newCategoryIds: [...currentCategoryIds, targetCategoryId]
            })
          }

          const displayName = savedDraggedEntity?.name || '该实体'
          console.log('[handleCategoryTreeDrop] 实体关联分类成功:', {
            entityId,
            entityName: displayName,
            targetCategoryId,
            targetCategoryName,
            entityBusinessType,
            pattern: currentPattern,
            operation: isPatternC ? 'replace' : 'append'
          })
          ElMessage.success(`已将实体"${displayName}"关联到分类"${targetCategoryName}"`)
        } catch (error: any) {
          console.error('关联实体到分类失败', error)
          ElMessage.error('关联失败：' + (error?.message || '未知错误'))
          draggedEntity.value = null
          draggedModelNode.value = null
          draggedCategoryNode.value = null
          dragOverCategoryId.value = null
          return
        }

        // 模式A/C：关联实体后刷新
        // 先刷新分类树（清除缓存并强制刷新），确保显示最新的关联关系
        if (onCategoryRefresh) {
          await onCategoryRefresh()
        }
        // 然后刷新模型列表和实体列表
        await loadModelList()
        await loadEntityList(selectedModelId.value, selectedCategoryId.value)
      }

      if (selectedCategoryId.value === targetCategoryId) {
        selectedCategoryName.value = targetCategoryName
      }
    } catch (error: any) {
      console.error('绑定分类失败', error)
      ElMessage.error('绑定分类失败：' + (error?.message || '未知错误'))
    } finally {
      draggedEntity.value = null
      draggedModelNode.value = null
      draggedCategoryNode.value = null
      dragOverCategoryId.value = null
    }
  }

  /**
   * 处理分类节点拖拽排序
   * 
   * @param event 拖拽事件
   * @param targetNodeData 目标节点数据
   * @param draggedCategoryNodeData 被拖拽的分类节点数据
   * @param dropPosition 拖拽位置：'before' | 'after' | 'inner'
   */
  const handleCategoryDragDrop = async (
    event: DragEvent,
    targetNodeData: any,
    draggedCategoryNodeData: any,
    dropPosition: 'before' | 'after' | 'inner'
  ) => {
    event.preventDefault()
    event.stopPropagation()

    const treeNode = event.currentTarget as HTMLElement
    if (treeNode) {
      treeNode.classList.remove('drag-over-category')
    }

    // 校验：不能拖到模型节点
    if (!targetNodeData || targetNodeData.isModel) {
      ElMessage.warning('不能拖拽到模型节点')
      draggedCategoryNode.value = null
      dragOverCategoryId.value = null
      return
    }

    // 校验：不能拖到自己
    if (draggedCategoryNodeData.id === targetNodeData.id) {
      ElMessage.warning('不能拖拽到自身')
      draggedCategoryNode.value = null
      dragOverCategoryId.value = null
      return
    }

    const dragId = draggedCategoryNodeData.id
    const targetId = targetNodeData.id
    const businessTypeCode = rightContentBusinessType.value

    if (!businessTypeCode) {
      ElMessage.warning('业务类型不能为空')
      draggedCategoryNode.value = null
      dragOverCategoryId.value = null
      return
    }

    try {
      // 根据 dropPosition 转换为后端需要的 position
      let position: 'BEFORE' | 'AFTER' | 'INNER'
      let targetParentId: number | undefined

      if (dropPosition === 'inner') {
        // INNER：拖入目标节点内部，成为其子节点
        position = 'INNER'
        targetParentId = targetId
      } else {
        // BEFORE/AFTER：与目标节点同父级内重排
        position = dropPosition === 'before' ? 'BEFORE' : 'AFTER'
        // targetParentId 由后端自动从 targetId 的父节点获取，可以不传
        targetParentId = undefined
      }

      // 调用后端 API
      await dragCategory({
        dragId,
        targetId,
        targetParentId,
        position,
        businessTypeCode
      })

      ElMessage.success('分类排序成功')

      // 刷新分类树
      if (onCategoryRefresh) {
        await onCategoryRefresh()
      }

      // 如果当前选中的分类被移动了，可能需要更新选中状态
      // 这里不强制更新，让用户自己点击新的位置
    } catch (error: any) {
      console.error('分类拖拽排序失败', error)
      ElMessage.error('分类排序失败：' + (error?.message || '未知错误'))
    } finally {
      draggedCategoryNode.value = null
      dragOverCategoryId.value = null
    }
  }

  /**
   * 处理表格行拖拽开始
   */
  const handleTableRowDragStart = (event: DragEvent) => {
    const target = event.target as HTMLElement
    const rowEl = target.closest('.el-table__row') as HTMLElement

    if (!rowEl) {
      event.preventDefault()
      return
    }

    const rowDataStr = rowEl.getAttribute('data-row-data')
    let entity: any = null

    if (rowDataStr) {
      try {
        entity = JSON.parse(rowDataStr)
      } catch (e) {
        console.warn('解析行数据失败', e)
      }
    }

    if (!entity) {
      const rowKey = rowEl.getAttribute('data-row-key') ||
                     rowEl.getAttribute('row-key') ||
                     rowEl.getAttribute('data-key')

      if (rowKey) {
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

    if (!entity) {
      const tbody = rowEl.closest('tbody')
      if (tbody) {
        const allRows = Array.from(tbody.querySelectorAll('.el-table__row'))
        const rowIndex = allRows.indexOf(rowEl)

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

    if (entity && entity.modelId && event.dataTransfer) {
      handleEntityDragStart(entity)

      const dt = event.dataTransfer
      dt.effectAllowed = 'move'
      dt.setData('text/plain', JSON.stringify(entity))

      // 自定义一个较小的拖拽预览，避免整行遮挡左侧分类树的落点指示
      const preview = document.createElement('div')
      preview.className = 'entity-drag-preview'
      preview.style.position = 'fixed'
      preview.style.top = '-1000px'
      preview.style.left = '-1000px'
      preview.style.zIndex = '9999'
      preview.style.padding = '4px 8px'
      preview.style.borderRadius = '4px'
      preview.style.background = 'rgba(64, 158, 255, 0.9)'
      preview.style.color = '#fff'
      preview.style.fontSize = '12px'
      preview.style.boxShadow = '0 2px 6px rgba(0, 0, 0, 0.25)'
      preview.style.pointerEvents = 'none'
      preview.textContent = entity.name || '实体'

      document.body.appendChild(preview)

      // 使用 setDragImage 指定小预览，而不是整行 DOM
      // 这样在跨区域拖拽时不会遮挡左侧分类节点
      const offsetX = preview.offsetWidth / 2
      const offsetY = preview.offsetHeight / 2
      dt.setDragImage(preview, offsetX, offsetY)

      rowEl.classList.add('dragging')
    } else {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  /**
   * 处理表格行拖拽结束
   */
  const handleTableRowDragEnd = (event: DragEvent) => {
    const target = event.target as HTMLElement
    const rowEl = target.closest('.el-table__row') as HTMLElement
    if (rowEl) {
      rowEl.classList.remove('dragging')
    }
    // 清理自定义拖拽预览
    const previews = document.querySelectorAll('.entity-drag-preview')
    previews.forEach((preview) => {
      const el = preview as HTMLElement
      if (el.parentNode) {
        el.parentNode.removeChild(el)
      }
    })
    handleEntityDragEnd()
  }

  /**
   * 初始化表格行拖拽监听
   */
  const initTableRowDrag = () => {
    if (!showCategoryTree.value || !isDragEnabled.value) return

    setTimeout(() => {
      nextTick(() => {
        const tableEl = document.querySelector('.table-content .el-table__body-wrapper') ||
                        document.querySelector('.el-table__body-wrapper') ||
                        document.querySelector('.el-table__body')

        if (!tableEl) {
          console.warn('未找到表格元素，无法初始化拖拽功能')
          return
        }

        const oldRows = tableEl.querySelectorAll('.el-table__row')
        oldRows.forEach((row) => {
          const rowEl = row as HTMLElement
          rowEl.draggable = false
          rowEl.removeEventListener('dragstart', handleTableRowDragStart as EventListener)
          rowEl.removeEventListener('dragend', handleTableRowDragEnd as EventListener)
        })

        const rows = tableEl.querySelectorAll('.el-table__row')
        rows.forEach((row, index) => {
          const rowEl = row as HTMLElement
          rowEl.setAttribute('draggable', 'true')
          rowEl.draggable = true
          rowEl.style.cursor = 'move'
          rowEl.style.userSelect = 'none'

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
      })
    }, 100)
  }

  /**
   * 处理解除模型绑定
   */
  const handleUnbindModel = async (modelData: any) => {
    if (!modelData || !modelData.originalModelId) {
      ElMessage.warning('模型数据无效')
      return
    }

    const currentCategoryId = modelData.categoryId
    if (!currentCategoryId) {
      ElMessage.warning('无法获取当前分类信息')
      return
    }

    try {
      await ElMessageBox.confirm(
        `确定要解除模型"${modelData.name}"与当前分类的绑定吗？`,
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )

      const modelDetailRes = await BusinessModelApi.getBusinessModel(modelData.originalModelId)
      const modelDetail = (modelDetailRes as any)?.data || modelDetailRes || {}

      const currentCategoryIds = modelDetail.categoryIds || (modelDetail.categoryId ? [modelDetail.categoryId] : [])

      const newCategoryIds = currentCategoryIds.filter((id: number | string) => String(id) !== String(currentCategoryId))

      const updateData = {
        id: modelData.originalModelId,
        name: modelDetail.name || modelData.name || '',
        businessTypeCode: modelDetail.businessTypeCode || rightContentBusinessType.value,
        description: modelDetail.description || '',
        status: modelDetail.status !== undefined ? modelDetail.status : 1,
        categoryIds: newCategoryIds,
        replaceCategories: true
      }

      await BusinessModelApi.updateBusinessModel(updateData)
      ElMessage.success(`已解除模型"${modelData.name}"与分类的绑定`)

      // 先刷新模型列表，确保数据是最新的
      await loadModelList()
      // 然后刷新分类树（清除缓存并强制刷新），确保显示最新的关联关系
      if (onCategoryRefresh) {
        await onCategoryRefresh()
      }
      // 最后刷新实体列表
      if (selectedModelId.value === modelData.originalModelId) {
        selectedModelId.value = null
      }
      await loadEntityList(selectedModelId.value, selectedCategoryId.value)
    } catch (error: any) {
      if (error !== 'cancel') {
        console.error('解除绑定失败', error)
        ElMessage.error('解除绑定失败：' + (error?.message || '未知错误'))
      }
    }
  }

  /**
   * 处理解除实体与分类的关联
   */
  const handleUnbindEntityFromCategory = async (entity: any) => {
    if (!selectedCategoryId.value) {
      ElMessage.warning('请先选择一个分类')
      return
    }

    try {
      await ElMessageBox.confirm(
        `确定要解除实体"${entity.name}"与分类"${selectedCategoryName.value}"的关联吗？`,
        '解除关联',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )

      await EntityCategoryRelationApi.batchDisassociateEntityFromCategories(
        entity.id,
        [Number(selectedCategoryId.value)]
      )

      ElMessage.success('解除关联成功')

      // 先刷新分类树，确保显示最新的关联关系
      if (onCategoryRefresh) {
        await onCategoryRefresh()
      }
      // 然后刷新实体列表
      await loadEntityList(null, selectedCategoryId.value)
    } catch (error) {
      if (error !== 'cancel') {
        console.error('解除关联失败:', error)
        ElMessage.error('解除关联失败')
      }
    }
  }

  // 监听 filteredEntities 变化，重新初始化拖拽
  watch(
    () => filteredEntities.value,
    () => {
      if (showCategoryTree.value && filteredEntities.value.length > 0 && isDragEnabled.value) {
        initTableRowDrag()
      }
    },
    { deep: true, immediate: false }
  )

  return {
    draggedEntity,
    draggedModelNode,
    draggedCategoryNode,
    dragOverCategoryId,
    handleEntityDragStart,
    handleEntityDragEnd,
    handleTreeNodeDragStart,
    handleTreeNodeDragEnd,
    handleCategoryNodeDragStart,
    handleCategoryNodeDragEnd,
    handleCategoryTreeDragOver,
    handleCategoryTreeDragLeave,
    handleCategoryTreeDrop,
    handleTableRowDragStart,
    handleTableRowDragEnd,
    initTableRowDrag,
    handleUnbindModel,
    handleUnbindEntityFromCategory
  }
}
