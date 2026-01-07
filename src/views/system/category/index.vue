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
      :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
      :default-expand-all="true"
      add-button-text="新增分类名称"
      @search="handleSearch"
      @reset="handleReset"
      @page-change="handlePageChange"
      @page-size-change="handlePageSizeChange"
      @add="handleAdd"
    >
      <template #left-panel>
        <div class="business-type-filter">
          <div class="filter-title">
            <span>业务分类</span>
            <el-button
              type="primary"
              
              size="small"
              :icon="Plus"
              @click="handleCreateBusinessType"
            >
              新增
            </el-button>
          </div>
          <div class="business-type-list">
            <div
              v-for="item in businessTypeOptions"
              :key="item.value"
              :class="[
                'business-type-item',
                queryParams.businessTypeCode === item.value ? 'is-active' : ''
              ]"
              @click="handleBusinessTypeChange(item.value)"
            >
              {{ item.label }}
            </div>
          </div>
        </div>
      </template>
      <template #parentId="{ row }">
        {{ getParentName(row.parentId) }}
      </template>
      <template #status="{ row }">
        <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="row.status" />
      </template>
      <template #createTime="{ row }">
        {{ formatCreateTime(row.createTime) }}
      </template>
      <template #action="{ row }">
        <el-button link type="primary" @click="handleAddChild(row)">新增子类</el-button>
        <el-button
          link
          type="primary"
          @click="openForm('update', row.id, row.businessTypeCode)"
        >
          编辑
        </el-button>
        <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
      </template>
    </ProTable>
  </div>

  <CategoryDrawer
    ref="drawerRef"
    :business-type-options="businessTypeOptions"
    :default-business-type="queryParams.businessTypeCode as string"
    @success="handleRefresh"
  />

  <DictDataForm ref="dictDataFormRef" @success="handleBusinessTypeCreated" />
</template>

<script lang="ts" setup>
defineOptions({ name: 'Category' })
import { formatDate } from '@/utils/formatTime'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { useDictStoreWithOut } from '@/store/modules/dict'
import * as CategoryApi from '@/api/system/category'
import CategoryDrawer from './CategoryDrawer.vue'
import DictDataForm from '@/views/system/dict/data/DictDataForm.vue'
import { Plus } from '@element-plus/icons-vue'
import { BusinessTypeApi } from '@/api/system/businessType'
import type { BusinessTypeRespVO } from '@/api/system/businessType'

interface CategoryVO {
  id?: number
  name: string
  parentId?: number | null
  businessTypeCode: string | number
  sort?: number
  description?: string
  status?: number
  createTime?: string | number | Date
  children?: CategoryVO[]
}

const message = useMessage()
const { t } = useI18n()

const loading = ref(false)
const list = ref<CategoryVO[]>([])
const total = ref(0)
const queryParams = reactive<{
  pageNo: number
  pageSize: number
  name: string
  businessTypeCode: string | number
  status: string | number
}>({
  pageNo: 1,
  pageSize: 10,
  name: '',
  businessTypeCode: '',
  status: ''
})

const dictStore = useDictStoreWithOut()
const statusOptions = getIntDictOptions(DICT_TYPE.COMMON_STATUS)
// 业务类型选项（从 system_businesstype 表获取）
const businessTypeOptions = ref<any[]>([])

// 加载业务类型选项（从 system_businesstype 表获取）
const loadBusinessTypeOptions = async () => {
  try {
    const res = await BusinessTypeApi.getList()
    businessTypeOptions.value = res.map((item: BusinessTypeRespVO) => ({
      label: item.label,
      value: item.value
    }))
  } catch (error) {
    console.error('加载业务类型失败:', error)
    businessTypeOptions.value = []
  }
}

const columns = ref<ProColumn[]>([
  {
    prop: 'name',
    label: '分类名称',
    minWidth: 180,
    search: true,
    searchType: 'input',
    placeholder: '请输入分类名称'
  },
  
  {
    prop: 'description',
    label: '描述',
    minWidth: 220,
    showOverflowTooltip: true
  },
 
  {
    prop: 'action',
    label: '操作',
    width: 200,
    align: 'center',
    fixed: 'right',
  }
])

const categoryTree = ref<any[]>([])
const parentNameMap = ref<Record<string | number, string>>({})

const buildParentNameMap = (tree: any[]) => {
  const map: Record<string | number, string> = {}
  const dfs = (nodes: any[]) => {
    nodes.forEach((node) => {
      map[node.id] = node.name
      if (node.children?.length) {
        dfs(node.children)
      }
    })
  }
  dfs(tree)
  parentNameMap.value = map
}

const loadCategoryTree = async () => {
  try {
    const data = await CategoryApi.getCategoryTree({ businessTypeCode: '' })
    const tree = Array.isArray(data) ? data : data?.list || []
    categoryTree.value = tree
    buildParentNameMap(tree)
  } catch (error) {
    console.error('获取分类树失败', error)
    categoryTree.value = []
    parentNameMap.value = {}
  }
}

const getParentName = (parentId?: number | null) => {
  if (parentId === undefined || parentId === null) return '—'
  if (parentId === 0) return '顶级分类'
  return parentNameMap.value[parentId] || parentId
}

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

const getList = async () => {
  loading.value = true
  try {
    const data = await CategoryApi.getCategoryTree(buildQueryParams())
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

const handleSearch = (params: Record<string, any>) => {
  queryParams.pageNo = 1
  Object.assign(queryParams, params)
  getList()
}

const handleReset = () => {
  queryParams.pageNo = 1
  queryParams.name = ''
  queryParams.businessTypeCode = businessTypeOptions.value?.[0]?.value || ''
  queryParams.status = ''
  getList()
}

const handlePageChange = (page: number) => {
  queryParams.pageNo = page
  getList()
}
const handlePageSizeChange = (size: number) => {
  queryParams.pageNo = 1
  queryParams.pageSize = size
  getList()
}

const drawerRef = ref()
const openForm = (
  type: 'create' | 'update',
  id?: number,
  businessTypeCode?: string | number,
  parentId?: number | null,
  sort?: number
) => {
  drawerRef.value?.open(type, id, businessTypeCode, parentId, sort)
}
const handleAdd = () => openForm('create', undefined, queryParams.businessTypeCode)
const handleAddChild = (row: CategoryVO) => {
  // 计算该父节点下所有子节点的最大sort值
  let maxSort = 0
  if (row.children && row.children.length > 0) {
    const sortValues = row.children.map((child: CategoryVO) => child.sort || 0)
    if (sortValues.length > 0) {
      maxSort = Math.max(...sortValues)
    }
  }
  // sort自增
  const nextSort = maxSort + 1
  openForm('create', undefined, row.businessTypeCode, (row.id ?? null) as number | null, nextSort)
}

const handleBusinessTypeChange = (value: string | number) => {
  queryParams.pageNo = 1
  queryParams.businessTypeCode = value
  getList()
}

const dictDataFormRef = ref()
const handleCreateBusinessType = () => {
  dictDataFormRef.value?.open('create', undefined, DICT_TYPE.BUSINESS_TYPE)
}
const handleBusinessTypeCreated = async () => {
  // 重新加载业务类型列表
  await loadBusinessTypeOptions()
  // 刷新列表
  handleRefresh()
}

const setDefaultBusinessType = () => {
  const defaultCode = businessTypeOptions.value?.[0]?.value
  if (defaultCode && !queryParams.businessTypeCode) {
    queryParams.businessTypeCode = defaultCode
  }
}

const handleDelete = async (row: CategoryVO) => {
  if (!row.id) return
  try {
    // 判断是否存在子节点
    const hasChildren = !!(row.children && row.children.length > 0)
    // 根据是否有子节点给出不同的删除提示
    const content = hasChildren
      ? '该分类存在子节点，继续删除将会同时删除其所有子节点，是否继续？'
      : undefined
    await message.delConfirm(content)
    const obj = {
      id: row.id,
      businessTypeCode: row.businessTypeCode,
      // 删除时显式传递是否级联删除
      cascade: hasChildren ? true : false
    }
    await CategoryApi.deleteCategory(obj)
    message.success(t('common.delSuccess'))
    await handleRefresh()
  } catch {}
}

const handleRefresh = async () => {
  await Promise.all([getList(), loadCategoryTree()])
}

const formatCreateTime = (val: any) => {
  if (!val) return ''
  try {
    return formatDate(new Date(val))
  } catch {
    return String(val)
  }
}

onMounted(async () => {
  // 先加载业务类型选项
  await loadBusinessTypeOptions()
  setDefaultBusinessType()
  await handleRefresh()
})
</script>

<style scoped lang="scss">
.business-type-filter {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.filter-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 500;
  color: #333;
}

.business-type-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.business-type-item {
  padding: 8px 10px;
  border-radius: 6px;
  cursor: pointer;
  background: #f7f8fa;
  color: #3c3c3c;
  font-size: 13px;
  transition: all 0.15s ease-in-out;
}

.business-type-item:hover {
  background: #eef1f6;
  color: #2f7ae5;
}

.business-type-item.is-active {
  background: #e6f0ff;
  color: #2f7ae5;
  font-weight: 500;
}
</style>