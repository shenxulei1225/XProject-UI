<template>
  <div class="proTableContentHeight">
    <ProTable
      :columns="tableColumns"
      :data="list"
      :loading="loading"
      :page-no="pagination.pageNo"
      :page-size="pagination.pageSize"
      :total="pagination.total"
      row-key="id"
      @add="handleAdd"
      @search="handleSearch"
      @reset="handleReset"
      @page-change="handlePageChange"
      @page-size-change="handlePageSizeChange"
      :default-expand-all="true"
      add-button-text="创建模板"
    >
      <template #status="{ row }">
        <el-tag :type="row.status === 1 ? 'success' : 'info'">
          {{ row.status === 1 ? '启用' : '禁用' }}
        </el-tag>
      </template>
      <template #name="{ row }">
        <span>{{ row.name }}</span>
        <el-tag :type="row.isTemplate ? 'warning' : 'primary'" style="margin-left: 10px;">
          {{ row.isTemplate ? '模板' : '模型' }}
        </el-tag>
      </template>
      <template #action="{ row }">
        <!-- 模板和模型下都可以创建子模型 -->
        <el-button link type="primary" size="small" @click="handleCreateChild(row)" v-if="row.isTemplate">
          创建子模型
        </el-button>
        <el-button link type="primary" size="small" @click="handleEdit(row)">
          编辑
        </el-button>
        <el-button link type="danger" size="small" @click="handleDelete(row)">
          删除
        </el-button>
      </template>
    </ProTable>

    <!-- 表单弹窗 -->
    <TemplateModelForm ref="formRef" @success="getList" />
  </div>
</template>

<script setup lang="ts">
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import { TemplateModelApi, type TemplateModelVO, type ModelPageReqVO } from '@/api/template'
import { ElMessageBox, ElMessage } from 'element-plus'
import TemplateModelForm from './TemplateModelForm.vue'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'TemplateList' })

const loading = ref(false)
const list = ref<TemplateModelVO[]>([])
const formRef = ref()

// 业务类型选项（使用字典）
const businessTypeOptions = ref<any[]>([])
const businessTypeCode = ref('6')

// 加载业务类型选项
const loadBusinessTypeOptions = async () => {
  try {
    // 先尝试从字典获取
    const dictOptions = getIntDictOptions(DICT_TYPE.BUSINESS_TYPE)
    if (dictOptions && dictOptions.length > 0) {
      businessTypeOptions.value = dictOptions
    } else {
      // 如果字典没有数据，尝试从API获取
      const res = await TemplateModelApi.getBusinessTypeList()
      if (res && res.data && res.data.length > 0) {
        businessTypeOptions.value = res.data.map((item: any) => ({
          label: item.name,
          value: item.code
        }))
      }
    }
  } catch (error) {
    console.error('加载业务类型失败:', error)
    // 如果都失败了，使用字典作为后备
    businessTypeOptions.value = getIntDictOptions(DICT_TYPE.BUSINESS_TYPE) || []
  }
}

// 分页参数
const pagination = reactive({
  pageNo: 1,
  pageSize: 10,
  total: 0
})

// 搜索参数
const queryParams = reactive<ModelPageReqVO>({
  keyword: '',
  status: undefined,
  businessTypeCode: '6',
  pageNo: 1,
  pageSize: 10
})

// 表格列配置
const tableColumns = computed<ProColumn[]>(() => [
  {
    prop: 'name',
    label: '名称',
    minWidth: 200,
    search: true,
    searchType: 'input',
    placeholder: '请输入名称'
  },
  // {
  //   prop: 'isTemplate',
  //   label: '类型',
  //   width: 100,
  //   align: 'center'
  // },
  {
    prop: 'code',
    label: '编码',
    minWidth: 150
  },
  

  // {
  //   prop: 'status',
  //   label: '状态',
  //   width: 100,
  //   align: 'center'
  // },
  {
    prop: 'description',
    label: '描述',
    minWidth: 200,
    showOverflowTooltip: true
  },
  // {
  //   prop: 'createTime',
  //   label: '创建时间',
  //   width: 180,
  //   align: 'center'
  // },
  {
    label: '操作',
    prop: 'action',
    width: 200,
    align: 'center',
    fixed: 'right',
    disableToggle: true
  }
])

// 将树形数据拍平成列表，方便 ProTable 渲染
const flattenTree = (nodes: any[] = []): any[] => {
  const result: any[] = []
  const dfs = (items: any[]) => {
    items.forEach((item) => {
      result.push(item)
      if (item.children && item.children.length) {
        dfs(item.children)
      }
    })
  }
  dfs(nodes)
  return result
}

// 获取列表数据（使用按业务类型的模型+模板树接口）
const getList = async () => {
  loading.value = true
  try {
    const businessCode = String(queryParams.businessTypeCode || businessTypeCode.value || '6')
    const res = await TemplateModelApi.getModelTree(businessCode)
    const treeData = res || []
    // 先拍平成列表，后续如果需要真正的树展示可以直接用 treeData
    // const flat = flattenTree(treeData)
    // list.value = flat
    // pagination.total = flat.length
    list.value = treeData
    pagination.total = treeData.length
  } catch (error) {
    console.error('获取列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = (params: Record<string, any>) => {
  queryParams.keyword = params.name || ''
  queryParams.status = params.status
  pagination.pageNo = 1
  getList()
}

// 重置
const handleReset = () => {
  queryParams.keyword = ''
  queryParams.status = undefined
  queryParams.businessTypeCode = '6'
  pagination.pageNo = 1
  getList()
}

// 分页变化
const handlePageChange = (page: number) => {
  pagination.pageNo = page
  getList()
}

// 每页数量变化
const handlePageSizeChange = (size: number) => {
  pagination.pageSize = size
  pagination.pageNo = 1
  getList()
}

// 新增
const handleAdd = () => {
  formRef.value?.open('create', undefined, queryParams.businessTypeCode, true)
}

// 编辑
const handleEdit = (row: TemplateModelVO) => {
  formRef.value?.open('update', row.id)
}

// 创建子模型
const handleCreateChild = (row: TemplateModelVO) => {
  formRef.value?.open('createChild', row.id)
}

// 删除
const handleDelete = async (row: TemplateModelVO) => {
  await ElMessageBox.confirm(
    `确定要删除${row.isTemplate ? '模板' : '模型'} "${row.name}" 吗？`,
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  )
  try {
    await TemplateModelApi.deleteModel(row.id)
    ElMessage.success('删除成功')
    getList()
  } catch (error) {
    console.error('删除失败:', error)
  }
}

// 处理业务类型切换
const handleBusinessTypeChange = (value: string | number) => {
  queryParams.pageNo = 1
  queryParams.businessTypeCode = value === '' ? undefined : String(value)
  getList()
}

// 初始化
onMounted(async () => {
  await loadBusinessTypeOptions()
  getList()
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
