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
    >
      <template #status="{ row }">
        <el-tag :type="row.status == '1' ? 'success' : 'info'">
          {{ statusOptions.find((item) => item.value == row.status)?.label }}
        </el-tag>
      </template>
      <template #createTime="{ row }">
        {{ formatCreateTime(row.createTime) }}
      </template>
      <!-- <template #planTypeName="{ row }">
        {{ planTypeOptions.find((item) => item.value == row.planType)?.label }}
      </template> -->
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
            <el-button
              link
              type="primary"
              size="small"
              @click="handleViewAll"
            >
              查看全部
            </el-button>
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

  <!-- 表单弹窗：添加/修改 -->
  <PlanForm ref="formRef" @success="getList" />
</template>
<script lang="ts" setup>
import { formatDate } from '@/utils/formatTime'
import * as PlanApi from '@/api/emergency/plan'
import * as CategoryApi from '@/api/system/category'
import PlanForm from './PlanForm.vue'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { handleTree } from '@/utils/tree'
import { Edit, Delete } from '@element-plus/icons-vue'

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(true) // 列表的加载中
const list = ref<any[]>([]) // 列表的数据
const total = ref(0) // 总条数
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

/** 获取预案分类树数据（使用业务分类 businessTypeCode = 1） */
const getPlanCategoryTreeOptions = async () => {
  try {
    const data = await CategoryApi.getCategoryTree({ businessTypeCode: 1 })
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

/** 树节点点击事件 */
const handleTreeClick = (data: any) => {
  // 设置预案类型并搜索
  queryParams.pageNo = 1
  queryParams.planType = data.id
  // 设置树节点为当前选中
  treeRef.value?.setCurrentKey(data.id)
  getList()
}

/** 查看全部 - 清除预案类型筛选 */
const handleViewAll = () => {
  queryParams.pageNo = 1
  queryParams.planType = undefined
  // 清除树选中状态
  treeRef.value?.setCurrentKey(null)
  getList()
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
    list.value = data.list || []
    total.value = data.total || 0
  } finally {
    loading.value = false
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
  // 重置树选中状态
  treeRef.value?.setCurrentKey(null)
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

/** 新增操作 */
const handleAdd = () => {
  openForm('create')
}

/** 添加/修改操作 */
const formRef = ref()
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id)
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
