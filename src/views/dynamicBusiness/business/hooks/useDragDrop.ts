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
import type { UsePatternStrategyReturn } from '@/hooks/web/usePatternStrategy'
import { getPatternConfig } from '@/config/pattern-config-map'
import type { CategoryTreeNode } from './useCategoryTree'

/**
 * useDragDrop 返回值类型
 */
export interface UseDragDropReturn {
  /** 被拖拽的实体 */
  draggedEntity: Ref<any>
  /** 被拖拽的模型节点 */
  draggedModelNode: Ref<any>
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
  /** 处理分类树拖拽悬停 */
  handleCategoryTreeDragOver: (event: DragEvent, nodeData: any) => void
  /** 处理分类树拖拽离开 */
  handleCategoryTreeDragLeave: (event: DragEvent, nodeData: any) => void
  /** 处理分类树放置 */
  handleCategoryTreeDrop: (event: DragEvent, nodeData: any) => Promise<void>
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
  /** 当前业务类型代码 */
  currentBusinessType: Ref<string | undefined>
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
    currentBusinessType,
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
  const dragOverCategoryId = ref<number | string | null>(null)

  /**
   * 处理实体拖拽开始
   */
  const handleEntityDragStart = (entity: any) => {
    if (!entity || !entity.modelId) {
      return
    }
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
    if (!nodeData?.isModel || !nodeData.originalModelId || !isDragEnabled.value) return
    draggedModelNode.value = nodeData
    draggedEntity.value = null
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
   * 处理分类树拖拽悬停
   */
  const handleCategoryTreeDragOver = (event: DragEvent, nodeData: any) => {
    if (!draggedEntity.value && !draggedModelNode.value) return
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
   */
  const handleCategoryTreeDrop = async (event: DragEvent, nodeData: any) => {
    const savedDraggedModelNode = draggedModelNode.value
    const savedDraggedEntity = draggedEntity.value

    if (!savedDraggedEntity && !savedDraggedModelNode) {
      return
    }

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
        dragOverCategoryId.value = null
        return
      }
      
      // 根据左侧树的业务类型和当前激活视图动态判断拖拽行为
      // 设计原则：
      // 1. 优先使用当前视图的有效拖拽行为（如果视图配置了 pattern，会自动使用对应的默认配置）
      // 2. 如果左侧树业务类型与页面不同，且视图未配置 pattern，使用左侧树业务类型的默认配置
      // 3. 否则使用页面级别的配置
      const leftTreeBusinessType = patternStrategy.currentLeftTreeBusinessType.value || currentBusinessType.value
      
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
      } else if (leftTreeBusinessType && leftTreeBusinessType !== currentBusinessType.value) {
        // 视图未配置 pattern，但左侧树是其他业务类型，使用左侧树业务类型的默认配置
        const leftTreeConfig = getPatternConfig(leftTreeBusinessType)
        dragBehavior = leftTreeConfig.dragBehavior
        console.log('[handleCategoryTreeDrop] 左侧树业务类型与页面不同，使用左侧树业务类型的配置:', {
          leftTreeBusinessType,
          currentBusinessType: currentBusinessType.value,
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
      const result = patternStrategy.handleDragDrop(
        savedDraggedEntity,
        { id: nodeData.id }
      )
      
      if (!result) {
        ElMessage.warning('当前模式不支持拖拽操作')
        draggedEntity.value = null
        draggedModelNode.value = null
        dragOverCategoryId.value = null
        return
      }
      
      dragResult = result
    } else {
      ElMessage.warning('无法确定拖拽对象类型')
      draggedEntity.value = null
      draggedModelNode.value = null
      dragOverCategoryId.value = null
      return
    }

    const modelId = savedDraggedEntity?.modelId || savedDraggedModelNode?.originalModelId

    if (!modelId && dragResult.type === 'model-category') {
      ElMessage.warning('该实体没有关联模型，无法绑定分类')
      draggedEntity.value = null
      draggedModelNode.value = null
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
        const modelDetailRes = await BusinessModelApi.getBusinessModel(bindingModelId)
        const modelDetail = (modelDetailRes as any)?.data || modelDetailRes || {}

        const currentCategoryIds = modelDetail.categoryIds || (modelDetail.categoryId ? [modelDetail.categoryId] : [])

        let newCategoryIds: (number | string)[]
        let replaceCategories = false

        if (isDraggingModel) {
          const sourceCategoryId = savedDraggedModelNode?.categoryId

          if (currentCategoryIds.includes(targetCategoryId)) {
            ElMessage.info('该模型已绑定到该分类')
            draggedEntity.value = null
            draggedModelNode.value = null
            dragOverCategoryId.value = null
            return
          }

          let updatedCategoryIds: (number | string)[]

          if (sourceCategoryId !== undefined && sourceCategoryId !== null) {
            const sourceIdNum = Number(sourceCategoryId)
            updatedCategoryIds = currentCategoryIds.filter(
              (id: number | string) => Number(id) !== sourceIdNum
            )
          } else {
            updatedCategoryIds = [...currentCategoryIds]
          }

          if (!updatedCategoryIds.includes(targetCategoryId)) {
            updatedCategoryIds.push(targetCategoryId)
          }

          newCategoryIds = updatedCategoryIds
          replaceCategories = true
        } else {
          if (currentCategoryIds.includes(targetCategoryId)) {
            ElMessage.info('该实体的模型已绑定到该分类')
            draggedEntity.value = null
            draggedModelNode.value = null
            dragOverCategoryId.value = null
            return
          }
          newCategoryIds = [...currentCategoryIds, targetCategoryId]
          replaceCategories = false
        }

        const updateData = {
          id: bindingModelId,
          name: modelDetail.name || '',
          businessTypeCode: modelDetail.businessTypeCode || currentBusinessType.value,
          description: modelDetail.description || '',
          status: modelDetail.status !== undefined ? modelDetail.status : 1,
          categoryIds: newCategoryIds,
          replaceCategories: replaceCategories
        }

        await BusinessModelApi.updateBusinessModel(updateData)
        const displayName = entityToBind?.name || modelDetail?.name || '该模型'
        ElMessage.success(`已将实体/模型"${displayName}"绑定到分类"${targetCategoryName}"`)
        
        // 模式B：关联模型后，需要先重新加载模型列表，确保获取最新的categoryIds
        // 然后再刷新分类树，这样模型才能正确显示在分类树下
        if (onCategoryRefresh) {
          // 等待一小段时间，确保后端数据已更新
          await new Promise(resolve => setTimeout(resolve, 100))
          await onCategoryRefresh()
        }
      } else if (dragResult.type === 'entity-category') {
        // 模式A/C：关联实体到分类
        // 注意：只有拖拽实体时才能进入此分支，拖拽模型节点不应该进入（已在上面检查）
        const entityId = savedDraggedEntity?.id
        if (!entityId) {
          ElMessage.warning('无法获取实体ID')
          draggedEntity.value = null
          draggedModelNode.value = null
          dragOverCategoryId.value = null
          return
        }

        try {
          const currentCategoryIds = await EntityCategoryRelationApi.getEntityCategoryIds(entityId)

          if (currentCategoryIds.includes(targetCategoryId)) {
            ElMessage.info('该实体已关联到该分类')
            draggedEntity.value = null
            draggedModelNode.value = null
            dragOverCategoryId.value = null
            return
          }

          const entityBusinessType = patternStrategy.entitySourceBusinessType.value || String(currentBusinessType.value)
          await EntityCategoryRelationApi.batchAssociateEntityToCategories(
            entityId,
            [targetCategoryId],
            entityBusinessType
          )

          const displayName = savedDraggedEntity?.name || '该实体'
          ElMessage.success(`已将实体"${displayName}"关联到分类"${targetCategoryName}"`)
        } catch (error: any) {
          console.error('关联实体到分类失败', error)
          ElMessage.error('关联失败：' + (error?.message || '未知错误'))
          draggedEntity.value = null
          draggedModelNode.value = null
          dragOverCategoryId.value = null
          return
        }
      }

      // 模式A/C：关联实体后刷新
      if (dragResult.type === 'entity-category') {
        await loadModelList()
        await onCategoryRefresh?.()
        await loadEntityList(selectedModelId.value, selectedCategoryId.value)
      } else {
        // 模式B：关联模型已在上面处理，这里只需要刷新实体列表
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

    if (entity && entity.modelId) {
      handleEntityDragStart(entity)
      event.dataTransfer!.effectAllowed = 'move'
      event.dataTransfer!.setData('text/plain', JSON.stringify(entity))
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
        businessTypeCode: modelDetail.businessTypeCode || currentBusinessType.value,
        description: modelDetail.description || '',
        status: modelDetail.status !== undefined ? modelDetail.status : 1,
        categoryIds: newCategoryIds,
        replaceCategories: true
      }

      await BusinessModelApi.updateBusinessModel(updateData)
      ElMessage.success(`已解除模型"${modelData.name}"与分类的绑定`)

      await loadModelList()
      await onCategoryRefresh?.()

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

      // 重新加载当前分类下的实体列表
      if (patternStrategy.showDualTabs.value && patternStrategy.entitySourceBusinessType.value) {
        const { getEntitiesByCategoryCrossBusiness } = await import('@/api/businessEntities')
        const res = await getEntitiesByCategoryCrossBusiness(
          selectedCategoryId.value,
          patternStrategy.entitySourceBusinessType.value
        )
        // 这里需要通过回调更新实体列表
        await loadEntityList(null, selectedCategoryId.value)
      }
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
    dragOverCategoryId,
    handleEntityDragStart,
    handleEntityDragEnd,
    handleTreeNodeDragStart,
    handleTreeNodeDragEnd,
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
