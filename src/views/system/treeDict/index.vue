<template>
  <div class="tree-dict-page">
    <ProTable
      :data="list"
      :columns="columns"
      :loading="loading"
      :pagination="false"
      row-key="id"
      :left-panel-width="260"
      @search="handleSearch"
      @reset="handleReset"
      @add="handleAdd"
    >
      <template #left-panel>
        <el-input
          v-model="treeFilter"
          placeholder="输入分组名称过滤"
          clearable
          class="mb-10px"
          @input="filterTree"
        />
        <el-tree
          ref="treeRef"
          :data="treeData"
          node-key="id"
          default-expand-all
          highlight-current
          :props="treeProps"
          :filter-node-method="filterNode"
          @node-click="handleTreeSelect"
        >
          <template #default="{ data }">
            <span>{{ data.name }}</span>
          </template>
        </el-tree>
        <el-button text type="primary" class="mt-8px" @click="clearTreeSelection">清除选择</el-button>
      </template>

      <template #parentId="{ row }">
        {{ getParentName(row.parentId) || '-' }}
      </template>
      <template #status="{ row }">
        <dict-tag :type="DICT_TYPE.START_STOP_STATUS" :value="row.status" />
      </template>
      <template #createTime="{ row }">
        {{ formatCreateTime(row.createTime) }}
      </template>
      <template #action="{ row }">
        <el-button link type="primary" @click="openForm('update', row.id)">编辑</el-button>
        <el-button link type="danger" @click="handleDelete(row.id)">删除</el-button>
      </template>
    </ProTable>

    <TreeDictForm ref="formRef" :parent-tree="treeData" @success="handleSuccess" />
  </div>
</template>
<script lang="ts" setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import TreeDictForm from './TreeDictForm.vue'
import * as PlanGroupApi from '@/api/system/treeDict'

interface PlanGroupVO {
  id?: number
  name: string
  code: string
  parentId?: number | null
  sort?: number
  description?: string
  status?: number
  createTime?: string | number | Date
  children?: PlanGroupVO[]
}

const message = useMessage()
const { t } = useI18n()

const loading = ref(false)
const list = ref<PlanGroupVO[]>([])
const treeData = ref<PlanGroupVO[]>([])
const treeRef = ref()
const treeFilter = ref('')

const queryParams = reactive({
  name: '',
  code: '',
  status: undefined as number | undefined,
  parentId: undefined as number | undefined
})

const statusOptions = getIntDictOptions(DICT_TYPE.START_STOP_STATUS)

const columns = ref<ProColumn[]>([
  {
    prop: 'name',
    label: '分组名称',
    minWidth: 160,
    search: true,
    searchType: 'input',
    placeholder: '请输入分组名称'
  },
  {
    prop: 'code',
    label: '分组编码',
    minWidth: 140,
    search: true,
    searchType: 'input',
    placeholder: '请输入分组编码'
  },
  {
    prop: 'parentId',
    label: '父级分组',
    minWidth: 140,
    align: 'center'
  },
  {
    prop: 'sort',
    label: '显示顺序',
    width: 120,
    align: 'center'
  },
  {
    prop: 'description',
    label: '分组描述',
    minWidth: 220,
    showOverflowTooltip: true
  },
  {
    prop: 'status',
    label: '分组状态',
    width: 120,
    align: 'center',
    search: true,
    searchType: 'select',
    placeholder: '请选择分组状态',
    options: statusOptions
  },
  {
    prop: 'createTime',
    label: '创建时间',
    width: 160,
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

const treeProps = {
  children: 'children',
  label: 'name'
}

/** 获取列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await PlanGroupApi.getPlanGroupList({ ...queryParams })
    list.value = data || []
  } finally {
    loading.value = false
  }
}

/** 获取树 */
const getTree = async () => {
  const data = await PlanGroupApi.getPlanGroupTree({})
  treeData.value = data || []
}

/** 搜索 */
const handleSearch = (params: Record<string, any>) => {
  Object.assign(queryParams, params)
  getList()
}

/** 重置 */
const handleReset = () => {
  queryParams.name = ''
  queryParams.code = ''
  queryParams.status = undefined
  queryParams.parentId = undefined
  treeFilter.value = ''
  clearTreeSelection()
  getList()
}

/** 分组选择 */
const handleTreeSelect = (node: PlanGroupVO) => {
  queryParams.parentId = node?.id
  getList()
}

const clearTreeSelection = () => {
  queryParams.parentId = undefined
  treeRef.value?.setCurrentKey?.(null)
  treeRef.value?.filter?.('')
}

/** 树过滤 */
const filterNode = (value: string, data: PlanGroupVO) => {
  if (!value) return true
  return data.name?.includes(value)
}

const filterTree = (val: string) => {
  treeRef.value?.filter?.(val)
}

/** 新增 */
const handleAdd = () => {
  openForm('create')
}

/** 打开表单 */
const formRef = ref()
const openForm = (type: 'create' | 'update', id?: number) => {
  formRef.value?.open(type, id, queryParams.parentId ?? null)
}

/** 删除 */
const handleDelete = async (id?: number) => {
  if (!id) return
  try {
    await message.delConfirm()
    await PlanGroupApi.deletePlanGroup(id)
    message.success(t('common.delSuccess'))
    await handleSuccess()
  } catch {}
}

/** 操作成功后的刷新 */
const handleSuccess = async () => {
  await Promise.all([getTree(), getList()])
}

/** 格式化时间 */
const formatCreateTime = (val: any) => {
  if (!val) return ''
  try {
    return formatDate(new Date(val))
  } catch {
    return String(val)
  }
}

/** 父级名称映射 */
const parentNameMap = computed<Record<number, string>>(() => {
  const map: Record<number, string> = {}
  const travel = (nodes: PlanGroupVO[]) => {
    nodes?.forEach((item) => {
      if (item.id) map[item.id] = item.name
      if (item.children?.length) travel(item.children)
    })
  }
  travel(treeData.value || [])
  return map
})

const getParentName = (parentId?: number | null) => {
  if (!parentId) return ''
  return parentNameMap.value[parentId] || ''
}

onMounted(async () => {
  await Promise.all([getTree(), getList()])
})
</script>

