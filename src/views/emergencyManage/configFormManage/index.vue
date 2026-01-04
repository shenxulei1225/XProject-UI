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
        <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="row.status" />
      </template>
      <template #createTime="{ row }">
        {{ row.createTime ? formatDate(new Date(row.createTime)) : '' }}
      </template>
      <template #action="{ row }">
        <el-button link type="primary" @click="openForm('update', row.id)">
          编辑
        </el-button>
        <el-button link type="primary" @click="handlePreview(row.id)">
          预览
        </el-button>
        <el-button link type="danger" @click="handleDelete(row.id)">
          删除
        </el-button>
      </template>
    </ProTable>
  </div>

  <!-- 预览弹窗 -->
  <Dialog v-model="previewDialogVisible" title="表单预览" width="800">
    <div v-loading="previewLoading">
      <form-create
        v-model="previewForm.value"
        v-model:api="previewFormApi"
        :option="previewForm.option"
        :rule="previewForm.rule"
      />
    </div>
    <template #footer>
      <el-button @click="previewDialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>

  <!-- 表单编辑器抽屉 -->
  <FormEditorDrawer ref="formEditorDrawerRef" @success="handleFormSuccess" />
</template>
<script lang="ts" setup>
import { DICT_TYPE } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import * as FormApi from '@/api/bpm/form'
import { setConfAndFields2 } from '@/utils/formCreate'
import type { ApiAttrs } from '@form-create/element-ui/types/config'
import ProTable from '@/components/ProTable/index.vue'
import type { ProColumn } from '@/components/ProTable/index.vue'
import FormEditorDrawer from './FormEditorDrawer.vue'

defineOptions({ name: 'ConfigFormManage' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(true) // 列表的加载中
const total = ref(0) // 列表的总页数
const list = ref<FormApi.FormVO[]>([]) // 列表的数据
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: null
})

// ProTable 列配置
const columns = ref<ProColumn[]>([
  // {
  //   prop: 'id',
  //   label: '编号',
  //   width: 80,
  //   align: 'center'
  // },
  {
    prop: 'name',
    label: '表单名',
    minWidth: 150,
    align: 'center',
    search: true,
    searchType: 'input',
    placeholder: '请输入表单名'
  },
  {
    prop: 'status',
    label: '状态',
    width: 100,
    align: 'center'
  },
  {
    prop: 'remark',
    label: '备注',
    minWidth: 150,
    align: 'center',
    showOverflowTooltip: true
  },
  // {
  //   prop: 'createTime',
  //   label: '创建时间',
  //   width: 180,
  //   align: 'center'
  // },
  {
    prop: 'action',
    label: '操作',
    width: 200,
    align: 'center',
    fixed: 'right',
    disableToggle: true
  }
])

// 表单编辑器抽屉引用
const formEditorDrawerRef = ref<InstanceType<typeof FormEditorDrawer>>()

// 预览相关
const previewDialogVisible = ref(false) // 预览弹窗是否显示
const previewLoading = ref(false) // 预览加载状态
const previewFormApi = ref<ApiAttrs>() // 预览表单 API
const previewForm = ref({
  rule: [],
  option: {},
  value: {}
}) // 预览表单数据

/** 预览表单 */
const handlePreview = async (id: number) => {
  previewLoading.value = true
  previewDialogVisible.value = true
  try {
    const data = await FormApi.getForm(id)
    // 设置表单配置和字段
    setConfAndFields2(previewForm, data.conf, data.fields, {})
    // 禁用表单，预览模式
    await nextTick()
    previewFormApi.value?.btn.show(false)
    previewFormApi.value?.resetBtn.show(false)
    //@ts-ignore
    previewFormApi.value?.disabled(true)
  } catch (error) {
    message.error('加载表单失败')
  } finally {
    previewLoading.value = false
  }
}

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await FormApi.getFormPage(queryParams)
    list.value = data.list
    total.value = data.total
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
  queryParams.name = null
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
  formEditorDrawerRef.value?.open('create')
}

/** 添加/修改操作 */
const openForm = (type: string, id?: number) => {
  if (type === 'create') {
    formEditorDrawerRef.value?.open('create')
  } else if (type === 'update' && id) {
    formEditorDrawerRef.value?.open('update', id)
  }
}

/** 表单保存成功回调 */
const handleFormSuccess = () => {
  getList()
}

/** 删除按钮操作 */
const handleDelete = async (id: number) => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起删除
    await FormApi.deleteForm(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
