<template>
  <div class="proTableContentHeight">
    <ProTable
      :data="list"
      :columns="columns"
      :loading="loading"
      :pagination="true"
      :pageNo="queryParams.pageNo"
      :pageSize="queryParams.pageSize"
      :total="total"
      rowKey="id"
      addButtonText="新增预案"
      @search="handleSearch"
      @reset="handleReset"
      @page-change="handlePageChange"
      @page-size-change="handlePageSizeChange"
      @add="handleAdd"
    >
      <template #status="{ row }">
        <el-switch
          v-model="row.status"
          :active-value="1"
          :inactive-value="0"
          @change="handleStatusChange(row)"
        />
      </template>
      <template #createTime="{ row }">
        {{ formatCreateTime(row.createTime) }}
      </template>
      <template #planTypeName="{ row }">
        {{ findCategoryNameById(row.planType, planCategoryTreeOptions) }}
      </template>
      <template #action="{ row }">
        <el-button
          link
          type="primary"
          @click="openForm('update', row.id)"
          v-hasPermi="['system:dept:update']"
          :icon="Edit"
          size="small"
        >
          修改
        </el-button>
        <el-button
          link
          type="danger"
          @click="handleDelete(row.id)"
          v-hasPermi="['system:dept:delete']"
          :icon="Delete"
          size="small"
          >
          删除
        </el-button>
      </template>
      <template #left-panel>
        <div class="plan-type-tree">
          <div class="tree-title">
            <span style="color: #929eae;">预案类型</span>
            <div class="tree-title-actions">
              <el-button
                link
                type="primary"
                size="small"
                :icon="Plus"
                @click="handleOpenCategoryManage"
              >
              新增分类
              </el-button>
            </div>
          </div>
          <el-tree
            ref="treeRef"
            :data="planCategoryTreeOptions"
            :props="{ label: 'name', children: 'children' }"
            :highlight-current="true"
            :expand-on-click-node="false"
            node-key="id"
            :default-expanded-keys="expandedKeys"
            :default-expand-all="true"
            @node-click="handleTreeClick"
          >
            <template #default="{ data }">
              <div
                class="custom-tree-node"
                @mouseenter="hoveredNodeId = data.id"
                @mouseleave="hoveredNodeId = null"
              >
                <span class="node-label">{{ data.name }}</span>
                <span
                  class="node-actions"
                  v-if="data.id !== 'all'"
                  :class="{ visible: hoveredNodeId === data.id }"
                >
                  <el-tooltip content="新增子分类" placement="top">
                    <el-icon class="action-icon" @click.stop="handleCategoryAddChild(data)">
                      <Plus />
                    </el-icon>
                  </el-tooltip>
                  <el-tooltip content="编辑" placement="top">
                    <el-icon class="action-icon" @click.stop="handleCategoryEdit(data)">
                      <Edit />
                    </el-icon>
                  </el-tooltip>
                  <el-tooltip content="删除" placement="top">
                    <el-icon class="action-icon danger" @click.stop="handleCategoryDelete(data)">
                      <Delete />
                    </el-icon>
                  </el-tooltip>
                </span>
              </div>
            </template>
          </el-tree>
        </div>
      </template>
    </ProTable>
  </div>

  <!-- 表单弹窗：添加/修改 -->
  <PlanForm ref="formRef" :planCategoryTreeOptions="planCategoryTreeOptions" @success="getList" @refresh-category="getPlanCategoryTreeOptions" />

  <!-- 分类管理抽屉 -->
  <CategoryDrawer
    ref="categoryDrawerRef"
    :fixed-business-type-code="'emergency_event'"
    @success="handleCategoryManageSuccess"
  />

  <!-- 新增分类提示对话框 ，带图标-->
  <el-dialog
    v-model="categoryTipDialogVisible"
    title="提示"
    width="400px"
    :close-on-click-modal="false"
    :icon="QuestionFilled"
  >
    <div style="padding: 10px 0;">
      <p style="margin: 0 0 5px 0; line-height: 1.6;">
        这是快速添加入口，可以前往"
        <el-link type="primary" @click="router.push('/system/category')" style="cursor: pointer;">
          菜单管理->分类管理
        </el-link>
        "里去编辑删除或修改。
      </p>
      <el-checkbox v-model="categoryTipDontShowAgain">
        不再提示
      </el-checkbox>
    </div>
    <template #footer>
      <el-button @click="categoryTipDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleCategoryTipConfirm">确定</el-button>
    </template>
  </el-dialog>

  <!-- 操作指引按钮 -->
  <GuideButton page-key="planManage" :auto-start="false" />
</template>
<script lang="ts" setup>
import { formatDate } from '@/utils/formatTime'
import * as PlanApi from '@/api/emergency/plan'
import * as CategoryApi from '@/api/system/category'
import PlanForm from './PlanForm.vue'
import CategoryDrawer from '@/views/system/category/CategoryDrawer.vue'
import GuideButton from '../components/GuideButton.vue'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { handleTree } from '@/utils/tree'
import { Edit, Delete, Plus,QuestionFilled } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化
const router = useRouter() // 路由

const BUSINESS_TYPE_CODE = 'emergency_event'

// 新增分类提示的 localStorage key
const CATEGORY_ADD_TIP_KEY = 'planManage_categoryAddTip_dontShow'

// 新增分类提示对话框
const categoryTipDialogVisible = ref(false)
const categoryTipDontShowAgain = ref(false)

const loading = ref(true) // 列表的加载中
const list = ref<any[]>([]) // 列表的数据
const total = ref(0) // 总条数
const isInitializing = ref(true) // 是否正在初始化，用于防止初始化时触发状态切换
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  planNo: undefined,
  planName: undefined,
  planType: undefined,
  planLevel: undefined,
  status: undefined
})

const statusOptions = ref(getIntDictOptions(DICT_TYPE.START_STOP_STATUS))  

// 预案分类树选项
const planCategoryTreeOptions = ref<any[]>([])
const treeRef = ref()
const hoveredNodeId = ref<string | number | null>(null)
// 展开的节点 keys
const expandedKeys = ref<string[]>(['all'])

/** 获取预案分类树数据（使用业务分类 businessTypeCode = 'emergency_event'） */
const getPlanCategoryTreeOptions = async () => {
  try {
    const data = await CategoryApi.getCategoryTree({ businessTypeCode: BUSINESS_TYPE_CODE })
    // 如果返回的是树形数据，直接使用；否则使用 handleTree 转换
    let treeData: any[] = []
    if (Array.isArray(data) && data.length > 0 && data[0].children) {
      treeData = data
    } else {
      const list = (data as any)?.list || data || []
      treeData = handleTree(list, 'id', 'parentId', 'children')
    }
    // 添加"全部"总节点作为根节点
    planCategoryTreeOptions.value = [
      {
        id: 'all',
        name: '全部',
        children: treeData
      }
    ]
  } catch (error) {
    console.error('获取预案分类树数据失败:', error)
    // 即使出错也显示"全部"节点
    planCategoryTreeOptions.value = [
      {
        id: 'all',
        name: '全部',
        children: []
      }
    ]
  }
}

/** 树节点点击事件 */
const handleTreeClick = (data: any) => {
  queryParams.pageNo = 1
  // 如果点击的是"全部"节点，清除预案类型筛选
  if (data.id === 'all') {
    queryParams.planType = undefined
  } else {
    // 设置预案类型并搜索
    queryParams.planType = data.id
  }
  // 设置树节点为当前选中
  treeRef.value?.setCurrentKey(data.id)
  getList()
}

/** 递归查找分类树中指定ID的节点完整路径 */
const findCategoryNameById = (id: any, tree: any[]): string => {
  if (!id || !tree || tree.length === 0) return ''
  
  // 递归函数：查找节点并收集路径
  const findPath = (nodes: any[], targetId: any, path: string[]): string[] | null => {
    for (const node of nodes) {
      const currentPath = [...path, node.name || '']
      
      if (node.id == targetId) {
        return currentPath
      }
      
      if (node.children && node.children.length > 0) {
        const result = findPath(node.children, targetId, currentPath)
        if (result) return result
      }
    }
    return null
  }
  
  const path = findPath(tree, id, [])
  // 过滤掉"全部"节点
  const filteredPath = path ? path.filter(name => name !== '全部') : []
  return filteredPath.length > 0 ? filteredPath.join('/') : ''
}

// ProTable 列配置
const columns = ref<ProColumn[]>([
  {
    prop: 'planNo',
    label: '预案编号',
    minWidth: 120,
    // search: true,
    searchType: 'input',
    placeholder: '请输入预案编号'
  },
  {
    prop: 'planName',
    label: '预案名称',
    minWidth: 150,
    search: true,
    searchType: 'input',
    placeholder: '请输入预案名称'
  },
  {
    prop: 'planTypeName',
    label: '预案类型',
    minWidth: 120,
    // search: false,
    // searchType: 'select',
    // placeholder: '请选择预案类型',
    // options: planTypeOptions.value
  },
  // {
  //   prop: 'planType',
  //   label: '预案类型',
  //   minWidth: 120,
  //   search: true,
  //   searchType: 'select',
  //   placeholder: '请选择预案类型',
  //   options: planTypeOptions.value
  // },
  // {
  //   prop: 'planLevel',
  //   label: '预案级别',
  //   minWidth: 100,
  //   search: true,
  //   searchType: 'select',
  //   placeholder: '请选择预案级别'
  // },
  {
    prop: 'status',
    label: '状态',
    width: 100,
    align: 'center',
    // search: true,
    searchType: 'select',
    placeholder: '请选择状态',
    options: statusOptions.value
  },
  {
    prop: 'createTime',
    label: '创建时间',
    width: 180,
    align: 'center'
  },
  {
    prop: 'action',
    label: '操作',
    width: 150,
    align: 'center',
    fixed: 'right',
    disableToggle: true
  }
])

/** 查询预案列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await PlanApi.getPlanPage(queryParams)
    // 确保 status 字段是数字类型，避免 el-switch 类型不匹配触发 change 事件
    const listData = (data.list || []).map((item: any) => ({
      ...item,
      status: item.status !== undefined && item.status !== null ? Number(item.status) : 0
    }))
    list.value = listData
    total.value = data.total || 0
  } finally {
    loading.value = false
    // 数据加载完成后，设置初始化标志为 false
    isInitializing.value = false
  }
}

/** 搜索操作 */
const handleSearch = (searchParams: Record<string, any>) => {
  queryParams.pageNo = 1
  Object.assign(queryParams, searchParams)
  getList()
}

/** 重置操作 */
const handleReset = () => {
  queryParams.pageNo = 1
  queryParams.planNo = undefined
  queryParams.planName = undefined
  queryParams.planType = undefined
  queryParams.planLevel = undefined
  queryParams.status = undefined
  // 重置树选中状态为"全部"节点
  treeRef.value?.setCurrentKey('all')
  getList()
}

/** 分页变化 */
const handlePageChange = (pageNo: number) => {
  queryParams.pageNo = pageNo
  getList()
}

/** 每页条数变化 */
const handlePageSizeChange = (pageSize: number) => {
  queryParams.pageSize = pageSize
  queryParams.pageNo = 1
  getList()
}

/** 判断节点是否是叶子节点 */
const isLeafNode = (nodeId: any, tree: any[]): boolean => {
  if (!nodeId || !tree || tree.length === 0) return false
  
  const findNode = (nodes: any[]): any => {
    for (const node of nodes) {
      if (node.id == nodeId) {
        return node
      }
      if (node.children && node.children.length > 0) {
        const found = findNode(node.children)
        if (found) return found
      }
    }
    return null
  }
  
  const node = findNode(tree)
  if (!node) return false
  
  // 叶子节点：没有子节点或子节点数组为空
  return !node.children || node.children.length === 0
}

/** 新增操作 */
const handleAdd = () => {
  // 获取当前选中的树节点
  const currentNode = treeRef.value?.getCurrentNode()
  let defaultPlanType: string | number | undefined = undefined
  
  if (currentNode && currentNode.id && currentNode.id !== 'all') {
    // 判断是否是叶子节点
    if (isLeafNode(currentNode.id, planCategoryTreeOptions.value)) {
      defaultPlanType = currentNode.id
    }
  }
  
  openForm('create', undefined, defaultPlanType)
}

/** 添加/修改操作 */
const formRef = ref()
const openForm = (type: string, id?: number, defaultPlanType?: string | number) => {
  formRef.value.open(type, id, defaultPlanType)
}

/** 分类管理相关 */
const categoryDrawerRef = ref()
const handleOpenCategoryManage = () => {
  // 检查是否已设置"不再提示"
  const dontShow = localStorage.getItem(CATEGORY_ADD_TIP_KEY)
  if (dontShow === 'true') {
    // 如果已设置不再提示，直接打开
    categoryDrawerRef.value?.open('create', undefined, BUSINESS_TYPE_CODE)
    return
  }

  // 显示提示对话框
  categoryTipDontShowAgain.value = false
  categoryTipDialogVisible.value = true
}

/** 确认新增分类提示 */
const handleCategoryTipConfirm = () => {
  // 如果用户勾选了"不再提示"，保存到 localStorage
  if (categoryTipDontShowAgain.value) {
    localStorage.setItem(CATEGORY_ADD_TIP_KEY, 'true')
  }
  // 关闭对话框
  categoryTipDialogVisible.value = false
  // 打开分类管理抽屉
  categoryDrawerRef.value?.open('create', undefined, BUSINESS_TYPE_CODE)
}

/** 分类管理成功后刷新分类树 */
const handleCategoryManageSuccess = async () => {
  await getPlanCategoryTreeOptions()
  // 刷新后默认选中"全部"节点，并展开"全部"节点
  await nextTick()
  expandedKeys.value = ['all']
  treeRef.value?.setCurrentKey('all')
}

/** 树节点操作：新增子分类 */
const handleCategoryAddChild = (data: any) => {
  const parentId = data?.id === 'all' ? 0 : data?.id
  const sort = (data?.children?.length || 0) + 1
  categoryDrawerRef.value?.open('create', undefined, BUSINESS_TYPE_CODE, parentId, sort)
}

/** 树节点操作：编辑分类 */
const handleCategoryEdit = (data: any) => {
  if (!data || data.id === 'all') return
  categoryDrawerRef.value?.open('update', data.id, BUSINESS_TYPE_CODE)
}

/** 树节点操作：删除分类 */
const handleCategoryDelete = async (data: any) => {
  if (!data || data.id === 'all') return
  if (data.children?.length) {
    message.warning('请先删除该分类下的子分类')
    return
  }
  try {
    await message.delConfirm()
    await CategoryApi.deleteCategory({ id: data.id })
    message.success(t('common.delSuccess'))
    // 删除后重置为全部并刷新列表
    await getPlanCategoryTreeOptions()
    await nextTick()
    expandedKeys.value = ['all']
    treeRef.value?.setCurrentKey('all')
    queryParams.planType = undefined
    await getList()
  } catch {}
}

/** 删除按钮操作 */
const handleDelete = async (id: number) => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起删除
    await PlanApi.deletePlan(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 状态切换操作 */
const handleStatusChange = async (row: any) => {
  // 如果正在初始化，不处理状态切换
  if (isInitializing.value) {
    return
  }
  
  const newStatus = row.status
  const oldStatus = newStatus === 1 ? 0 : 1
  const statusText = newStatus === 1 ? '启用' : '停用'
  
  try {
    // 切换状态的二次确认
    await message.confirm(`确定要${statusText}该预案吗？`)
    // 调用编辑接口更新状态
    await PlanApi.updatePlan({
      id: row.id,
      status: newStatus
    })
    message.success(`${statusText}成功`)
    // 刷新列表前设置初始化标志，防止刷新时触发 change
    isInitializing.value = true
    await getList()
  } catch (error) {
    // 如果取消或失败，恢复原状态
    row.status = oldStatus
  }
}


/** 格式化创建时间 */
const formatCreateTime = (createTime: any) => {
  if (!createTime) return ''
  try {
    // 如果是对象，尝试提取时间戳或日期字符串
    if (typeof createTime === 'object') {
      // 如果对象有 timestamp 属性
      if (createTime.timestamp) {
        return formatDate(new Date(createTime.timestamp))
      }
      // 如果对象有 date 属性
      if (createTime.date) {
        return formatDate(new Date(createTime.date))
      }
      // 尝试直接转换对象
      return formatDate(new Date(createTime as any))
    }
    // 如果是字符串或数字，直接转换
    return formatDate(new Date(createTime))
  } catch (error) {
    console.error('时间格式化错误:', error, createTime)
    return String(createTime)
  }
}

/** 初始化 **/
onMounted(async () => {
  await getPlanCategoryTreeOptions()
  // 默认选中"全部"节点，并展开"全部"节点
  await nextTick()
  expandedKeys.value = ['all']
  treeRef.value?.setCurrentKey('all')
  await getList()
})
</script>

<style lang="scss" scoped>
.plan-type-tree {
  height: 100%;
  display: flex;
  flex-direction: column;

  .tree-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 14px;
    font-weight: 500;
    color: var(--el-text-color-primary);
    margin-bottom: 12px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--el-border-color-light);

    .tree-title-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    :deep(.el-button) {
      padding: 0;
      font-size: 12px;
      height: auto;
    }
  }

  :deep(.el-tree) {
    flex: 1;
    overflow: auto;
    background-color: transparent;

    .el-tree-node {
      .el-tree-node__content {
        height: 32px;
        padding: 0 4px;
        cursor: pointer;
        border-radius: 4px;
        margin-bottom: 2px;

        &:hover {
          background-color: var(--el-fill-color-light);
        }
      }

      &.is-current > .el-tree-node__content {
        background-color: var(--el-color-primary-light-9);
        color: var(--el-color-primary);
        font-weight: 500;
      }
    }
  }
}

.custom-tree-node {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding-right: 4px;
  box-sizing: border-box;
}

.node-label {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.node-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  opacity: 0;
  transition: opacity 0.2s ease;

  &.visible {
    opacity: 1;
  }
}

.action-icon {
  cursor: pointer;
  color: var(--el-text-color-regular);

  &:hover {
    color: var(--el-color-primary);
  }

  &.danger:hover {
    color: var(--el-color-danger);
  }
}
</style>
