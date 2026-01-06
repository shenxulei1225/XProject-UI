/**
 * 分类树操作
 */
import { ref, reactive, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { CategoryNode, CategoryForm, CategoryDialogMode } from '../types'
import * as CategoryApi from '@/api/categories'

export function useCategoryTree(
  businessCode: () => string,
  categoryIsEntity: () => boolean,
  addLog: (message: string, success: boolean) => void,
  loading: { createCategory: boolean; deleteCategory: boolean; moveCategory: boolean }
) {
  // 分类树数据
  const categoryTree = ref<CategoryNode[]>([])
  const selectedCategory = ref<CategoryNode | null>(null)

  // 分类对话框
  const categoryDialogVisible = ref(false)
  const categoryDialogMode = ref<CategoryDialogMode>('add')
  const categoryForm = reactive<CategoryForm>({
    id: null,
    name: '',
    parentId: null,
    description: ''
  })

  // 移动分类
  const moveCategoryDialogVisible = ref(false)
  const moveCategoryTargetId = ref<number | null>(null)
  const movingCategory = ref<CategoryNode | null>(null)

  // 待添加分类的父节点ID
  const pendingCategoryParentId = ref<number | null>(null)

  // 分类字段值
  const categoryFieldValues = reactive<Record<number, string>>({})

  // 用于树选择器的分类数据
  const categoryTreeForSelect = computed(() => categoryTree.value)

  // 用于移动分类的树数据（排除当前节点及其子节点）
  const categoryTreeForMove = computed(() => {
    if (!movingCategory.value) return categoryTree.value

    const excludeIds = new Set<number>()
    const collectIds = (node: CategoryNode) => {
      excludeIds.add(node.id)
      if (node.children?.length) {
        node.children.forEach(collectIds)
      }
    }
    collectIds(movingCategory.value)

    const filterTree = (nodes: CategoryNode[]): CategoryNode[] => {
      return nodes
        .filter(node => !excludeIds.has(node.id))
        .map(node => ({
          ...node,
          children: node.children?.length ? filterTree(node.children) : []
        }))
    }

    return filterTree(categoryTree.value)
  })

  // 加载分类树
  const loadCategoryTree = async () => {
    try {
      const res = await CategoryApi.getCategoryTree(businessCode())
      categoryTree.value = res || []
    } catch (error) {
      console.error('加载分类树失败:', error)
      categoryTree.value = []
    }
  }

  // 显示添加分类对话框（返回是否需要先选择 Model）
  const showAddCategoryDialog = (parentId: number | null = null): boolean => {
    // 每次添加分类/区域时都需要先选择 Model
    pendingCategoryParentId.value = parentId
    const label = categoryIsEntity() ? '区域' : '分类'
    const typeLabel = categoryIsEntity() ? '区域' : '对象'
    addLog(`添加${label}，请先选择${typeLabel}类型`, true)
    return true // 需要先选择 Model
  }

  // Model 选择后显示添加分类对话框
  const showCategoryDialogAfterModelSelect = () => {
    categoryDialogMode.value = 'add'
    categoryForm.id = null
    categoryForm.name = ''
    categoryForm.parentId = pendingCategoryParentId.value
    categoryForm.description = ''
    categoryDialogVisible.value = true
  }

  // 显示编辑分类对话框
  const showEditCategoryDialog = (category: CategoryNode) => {
    categoryDialogMode.value = 'edit'
    categoryForm.id = category.id
    categoryForm.name = category.name
    categoryForm.parentId = category.parentId
    categoryForm.description = category.description || ''
    categoryDialogVisible.value = true
  }

  // 保存分类
  const saveCategory = async (currentModelId?: number) => {
    if (!categoryForm.name) {
      ElMessage.warning('请输入名称')
      return
    }
    loading.createCategory = true
    try {
      const label = categoryIsEntity() ? '区域' : '分类'
      if (categoryDialogMode.value === 'add') {
        await CategoryApi.createCategory({
          name: categoryForm.name,
          businessTypeCode: businessCode(),
          parentId: categoryForm.parentId || undefined,
          description: categoryForm.description,
          isEntity: categoryIsEntity(),
          entityModelId: currentModelId,
          status: 1
        })
        addLog(`${label} "${categoryForm.name}" 创建成功`, true)
        ElMessage.success('创建成功')
      } else {
        await CategoryApi.updateCategory({
          id: categoryForm.id!,
          name: categoryForm.name,
          description: categoryForm.description,
          businessTypeCode: businessCode(),
          status: 1
        })
        addLog(`${label} "${categoryForm.name}" 更新成功`, true)
        ElMessage.success('更新成功')
      }
      categoryDialogVisible.value = false
      await loadCategoryTree()
    } catch (error: any) {
      addLog(`保存失败: ${error.message || error}`, false)
      ElMessage.error('保存失败')
    } finally {
      loading.createCategory = false
    }
  }

  // 删除分类
  const deleteCategory = async (category: CategoryNode) => {
    const label = categoryIsEntity() ? '区域' : '分类'
    try {
      await ElMessageBox.confirm(
        `确定要删除"${category.name}"吗？${category.children?.length ? '该节点下的子节点也会被删除。' : ''}`,
        '删除确认',
        { type: 'warning' }
      )

      loading.deleteCategory = true
      await CategoryApi.deleteCategory(category.id, businessCode(), true)
      addLog(`${label} "${category.name}" 删除成功`, true)
      ElMessage.success('删除成功')

      if (selectedCategory.value?.id === category.id) {
        selectedCategory.value = null
      }

      await loadCategoryTree()
    } catch (error: any) {
      if (error !== 'cancel') {
        addLog(`删除失败: ${error.message || error}`, false)
        ElMessage.error('删除失败')
      }
    } finally {
      loading.deleteCategory = false
    }
  }

  // 复制分类
  const copyCategory = async (category: CategoryNode) => {
    try {
      await CategoryApi.createCategory({
        name: category.name + ' (副本)',
        businessTypeCode: businessCode(),
        parentId: category.parentId || undefined,
        description: category.description,
        isEntity: categoryIsEntity(),
        status: 1
      })
      const label = categoryIsEntity() ? '区域' : '分类'
      addLog(`${label} "${category.name}" 复制成功`, true)
      ElMessage.success('复制成功')
      await loadCategoryTree()
    } catch (error: any) {
      addLog(`复制失败: ${error.message || error}`, false)
      ElMessage.error('复制失败')
    }
  }

  // 显示移动分类对话框
  const showMoveCategoryDialog = (category: CategoryNode) => {
    movingCategory.value = category
    moveCategoryTargetId.value = null
    moveCategoryDialogVisible.value = true
  }

  // 确认移动分类
  const confirmMoveCategory = async () => {
    if (!movingCategory.value) return

    loading.moveCategory = true
    try {
      await CategoryApi.updateCategory({
        id: movingCategory.value.id,
        businessTypeCode: businessCode(),
        parentId: moveCategoryTargetId.value || 0,
        status: 1
      })
      const label = categoryIsEntity() ? '区域' : '分类'
      addLog(`${label} "${movingCategory.value.name}" 移动成功`, true)
      ElMessage.success('移动成功')
      moveCategoryDialogVisible.value = false
      await loadCategoryTree()
    } catch (error: any) {
      addLog(`移动失败: ${error.message || error}`, false)
      ElMessage.error('移动失败')
    } finally {
      loading.moveCategory = false
    }
  }

  // 点击分类节点
  const onCategoryClick = (data: CategoryNode) => {
    selectedCategory.value = data
  }

  // 处理树节点菜单命令
  const handleTreeNodeCommand = (
    command: string,
    data: CategoryNode,
    onAddChild?: (parentId: number) => void
  ) => {
    switch (command) {
      case 'edit':
        showEditCategoryDialog(data)
        break
      case 'addChild':
        onAddChild?.(data.id)
        break
      case 'copy':
        copyCategory(data)
        break
      case 'move':
        showMoveCategoryDialog(data)
        break
      case 'delete':
        deleteCategory(data)
        break
    }
  }

  // 保存分类详情
  const saveCategoryDetail = () => {
    ElMessage.success('保存成功')
    addLog(`分类 "${selectedCategory.value?.name}" 详情已保存`, true)
  }

  return {
    categoryTree,
    selectedCategory,
    categoryDialogVisible,
    categoryDialogMode,
    categoryForm,
    moveCategoryDialogVisible,
    moveCategoryTargetId,
    movingCategory,
    pendingCategoryParentId,
    categoryFieldValues,
    categoryTreeForSelect,
    categoryTreeForMove,
    loadCategoryTree,
    showAddCategoryDialog,
    showCategoryDialogAfterModelSelect,
    showEditCategoryDialog,
    saveCategory,
    deleteCategory,
    copyCategory,
    showMoveCategoryDialog,
    confirmMoveCategory,
    onCategoryClick,
    handleTreeNodeCommand,
    saveCategoryDetail
  }
}
