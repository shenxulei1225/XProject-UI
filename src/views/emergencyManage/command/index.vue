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
      @search="handleSearch"
      @reset="handleReset"
      @page-change="handlePageChange"
      @page-size-change="handlePageSizeChange"
      @add="handleAdd"
      @filter="handleFilter"
      @filter-reset="handleFilterReset"
    >
      <template #createTime="{ row }">
        {{ formatCreateTime(row.createTime) }}
      </template>
      <template #category="{ row }">
          {{ categoryOptions.find(item => item.value === row.category)?.label }}
      </template>
      <template #stage="{ row }">
        {{ stageOptions.find(item => item.value === row.stage)?.label }}
      </template>
      <template #priority="{ row }">
        <el-tag :type="getColorType(row.priority)">{{ priorityOptions.find(item => item.value === row.priority)?.label }}</el-tag>
      </template>

      <template #action="{ row }">
        <el-button link type="primary" @click="openForm('update', row.id)">编辑</el-button>
        <el-button link type="danger" @click="handleDelete(row.id)">删除</el-button>
      </template>
      <template #left-panel>
        <div class="applicable-scenario-tree">
          <div class="tree-title">
            <span style="color: #929eae;">适用场景</span>
            <div class="tree-title-actions">
              <el-button
                link
                type="primary"
                size="small"
                @click="handleOpenCategoryManage"
              >
                管理
              </el-button>
              <el-button
                link
                type="primary"
                size="small"
                @click="handleViewAll"
              >
                查看全部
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
            default-expand-all
            @node-click="handleTreeClick"
          />
        </div>
      </template>
    </ProTable>
  </div>

  <!-- 抽屉表单：新增 / 编辑 -->
  <CommandDrawer ref="drawerRef" @success="getList" />

  <!-- 分类管理抽屉 -->
  <CategoryDrawer
    ref="categoryDrawerRef"
    :fixed-business-type-code="'emergency_event'"
    @success="handleCategoryManageSuccess"
  />
</template>

<script lang="ts" setup>
import { formatDate } from '@/utils/formatTime'
import * as CommandApi from '@/api/emergency/command'
import * as CategoryApi from '@/api/system/category'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import { DICT_TYPE, getStrDictOptions } from '@/utils/dict'
import { handleTree } from '@/utils/tree'
import CommandDrawer from './CommandDrawer.vue'
import CategoryDrawer from '@/views/system/category/CategoryDrawer.vue'

interface CommandTemplateVO {
  id?: number
  // 业务字段
  name: string
  category: string
  titleTemplate: string
  contentTemplate: string
  applicableScenarios: string[]
  stage: string
  priority: string
  // 公共字段
  createTime?: string | number | Date
}

const message = useMessage()
const { t } = useI18n()

const loading = ref(false)
const list = ref<CommandTemplateVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: '',
  category: '',
  stage: '',
  priority: '',
  applicableScenario: undefined as number | undefined
})

const stageOptions = ref(getStrDictOptions(DICT_TYPE.PHASE_CATEGORY))
const priorityOptions = ref(getStrDictOptions(DICT_TYPE.PRIORITY))
const categoryOptions = ref(getStrDictOptions(DICT_TYPE.COMMAND_CATEGORY))

// 预案分类树选项（用于适用场景）
const planCategoryTreeOptions = ref<any[]>([])
const treeRef = ref()

/** 获取预案分类树数据（使用业务分类 businessTypeCode = 'emergency_event'） */
const getPlanCategoryTreeOptions = async () => {
  try {
    const data = await CategoryApi.getCategoryTree({ businessTypeCode: 'emergency_event' })
    // 如果返回的是树形数据，直接使用；否则使用 handleTree 转换
    let treeData: any[] = []
    if (Array.isArray(data) && data.length > 0 && data[0].children) {
      treeData = data
    } else {
      const list = (data as any)?.list || data || []
      treeData = handleTree(list, 'id', 'parentId', 'children')
    }
    planCategoryTreeOptions.value = treeData
  } catch (error) {
    console.error('获取预案分类树数据失败:', error)
    planCategoryTreeOptions.value = []
  }
}

// 通过 provide 提供给子组件
provide('planCategoryTreeOptions', planCategoryTreeOptions)

/** 树节点点击事件 */
const handleTreeClick = (data: any) => {
  // 设置适用场景并搜索
  queryParams.pageNo = 1
  queryParams.applicableScenario = data.id
  // 设置树节点为当前选中
  treeRef.value?.setCurrentKey(data.id)
  getList()
}

/** 查看全部 - 清除适用场景筛选 */
const handleViewAll = () => {
  queryParams.pageNo = 1
  queryParams.applicableScenario = undefined
  // 清除树选中状态
  treeRef.value?.setCurrentKey(null)
  getList()
}

/** 分类管理相关 */
const categoryDrawerRef = ref()
const handleOpenCategoryManage = () => {
  categoryDrawerRef.value?.open('create', undefined, 1)
}

/** 分类管理成功后刷新分类树 */
const handleCategoryManageSuccess = async () => {
  await getPlanCategoryTreeOptions()
}


const getColorType = (value: string) => {
  const colorType = getStrDictOptions(DICT_TYPE.PRIORITY).find(item => item.value == value)?.colorType
  return colorType || undefined
}

const columns = ref<ProColumn[]>([
  {
    prop: 'name',
    label: '指令名称',
    minWidth: 160,
    search: true,
    searchType: 'input',
    placeholder: '请输入指令名称'
  },
  {
    prop: 'category',
    label: '分类',
    minWidth: 140,
    // 表头筛选配置
    filterable: true,
    filterType: 'radio',
    filterOptions: categoryOptions.value,
    filterPlaceholder: '请选择分类'
  },
  
  {
    prop: 'stage',
    label: '阶段',
    width: 120,
    align: 'center',
    // 表头筛选配置
    filterable: true,
    filterType: 'radio',
    filterOptions: stageOptions.value,
    filterPlaceholder: '请选择阶段'
  },
  {
    prop: 'priority',
    label: '优先级',
    width: 120,
    align: 'center',
    // search: true,
    // searchType: 'select',
    // placeholder: '请选择优先级',
    // options: priorityOptions.value
    filterable: true,
    filterType: 'radio',
    filterOptions: priorityOptions.value,
    filterPlaceholder: '请选择优先级'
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
    width: 160,
    align: 'center',
    fixed: 'right',
    disableToggle: true
  }
])

/** 组装查询参数：去掉空值字段 */
const buildQueryParams = () => {
  const { pageNo, pageSize, ...rest } = queryParams
  const filters: Record<string, any> = {}
  Object.keys(rest).forEach((key) => {
    const value = (rest as any)[key]
    if (
      value !== '' &&
      value !== undefined &&
      value !== null &&
      !(Array.isArray(value) && value.length === 0)
    ) {
      filters[key] = value
    }
  })
  return {
    pageNo,
    pageSize,
    ...filters
  }
}

/** 查询指令模板列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await CommandApi.getCommandTemplatePage(buildQueryParams())
    if (Array.isArray(data)) {
      list.value = data
      total.value = data.length
    } else if (data?.list) {
      list.value = data.list || []
      total.value = data.total || 0
    } else {
      list.value = data?.records || []
      total.value = data?.total || 0
    }
  } finally {
    loading.value = false
  }
}

/** 搜索 */
const handleSearch = (params: Record<string, any>) => {
  queryParams.pageNo = 1
  Object.assign(queryParams, params)
  getList()
}

/** 重置 */
const handleReset = () => {
  queryParams.pageNo = 1
  queryParams.name = ''
  queryParams.category = ''
  queryParams.stage = ''
  queryParams.priority = ''
  queryParams.applicableScenario = undefined
  // 重置树选中状态
  treeRef.value?.setCurrentKey(null)
  getList()
}

/** 表头筛选 */
const handleFilter = (filterParams: Record<string, any>) => {
  queryParams.pageNo = 1
  // 更新筛选参数
  // 如果字段在 filterParams 中，使用新值；如果不在，保持当前值（可能是被重置清空的）
  if (filterParams.category !== undefined) {
    queryParams.category = filterParams.category || ''
  }
  if (filterParams.stage !== undefined) {
    queryParams.stage = filterParams.stage || ''
  }
  getList()
}

/** 表头筛选重置 */
const handleFilterReset = (prop: string) => {
  // 注意：ProTable 组件在重置时会同时触发 filter-reset 和 filter 事件
  // 这里只清空对应字段，实际的筛选更新和列表刷新由 handleFilter 处理
  if (prop === 'category') {
    queryParams.category = ''
  } else if (prop === 'stage') {
    queryParams.stage = ''
  }
  // 不在这里调用 getList，因为 ProTable 会紧接着触发 filter 事件，由 handleFilter 统一处理
}

/** 分页变更 */
const handlePageChange = (page: number) => {
  queryParams.pageNo = page
  getList()
}
const handlePageSizeChange = (size: number) => {
  queryParams.pageNo = 1
  queryParams.pageSize = size
  getList()
}

/** 新增 */
const handleAdd = () => {
  openForm('create')
}

/** 打开表单 */
const drawerRef = ref()
const openForm = (type: 'create' | 'update', id?: number) => {
  drawerRef.value?.open(type, id)
}

/** 删除 */
const handleDelete = async (id?: number) => {
  if (!id) return
  try {
    await message.delConfirm()
    await CommandApi.deleteCommandTemplate(id)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

/** 时间格式化 */
const formatCreateTime = (val: any) => {
  if (!val) return ''
  try {
    return formatDate(new Date(val))
  } catch {
    return String(val)
  }
}

onMounted(async () => {
  await getPlanCategoryTreeOptions()
  await getList()
})
</script>

<style lang="scss" scoped>
.applicable-scenario-tree {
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
</style>