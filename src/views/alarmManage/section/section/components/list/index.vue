<template>
  <div class="section-list">
    <!-- 搜索表单 -->
    <Search
      v-model:keyword="queryParams.keyword"
      v-model:status="queryParams.status"
      :status-options="statusOptions"
      @search="handleSearch"
      @reset="handleReset"
    />

    <!-- 操作按钮 -->
    <div class="operation-container">
      <el-button type="primary" :icon="Plus" @click="handleAdd">
        {{ t('common.add') }}
      </el-button>
      <el-button :icon="Download" @click="handleExport">
        {{ t('common.export') }}
      </el-button>
    </div>

    <!-- 数据表格 -->
    <Table
      v-loading="loading"
      :data="sectionList"
      :pagination="pagination"
      :status-options="statusOptions"
      @size-change="handleSizeChange"
      @current-change="handleCurrentChange"
      @select="handleSelectSection"
      @edit="handleEdit"
      @delete="handleDelete"
    />
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { Plus, Download } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import Search from './Search.vue'
import Table from './Table.vue'
import type { Section, QueryParams, StatusOption } from '../types'

const { t } = useI18n()

// 状态选项
const statusOptions: StatusOption[] = [
  { value: 0, label: t('tunnel.section.status.normal'), type: 'success' },
  { value: 1, label: t('tunnel.section.status.warning'), type: 'warning' },
  { value: 2, label: t('tunnel.section.status.danger'), type: 'danger' },
  { value: 3, label: t('tunnel.section.status.disabled'), type: 'info' }
]

// 查询参数
const queryParams = reactive<QueryParams>({
  pageNo: 1,
  pageSize: 10,
  keyword: '',
  status: undefined,
  compartmentId: ''
})

// 加载状态
const loading = ref(false)
// 分区列表
const sectionList = ref<Section[]>([])
// 分页信息
const pagination = reactive({
  pageNo: 1,
  pageSize: 10,
  total: 0
})

// 获取分区列表
const getSectionList = async () => {
  try {
    loading.value = true
    // TODO: 替换为实际的API调用
    // const res = await getSectionList(queryParams)
    // sectionList.value = res.data.list || []
    // pagination.total = res.data.total || 0
    
    // 模拟数据
    sectionList.value = Array.from({ length: 15 }, (_, i) => ({
      id: `section-${i + 1}`,
      code: `FQ-${String(i + 1).padStart(3, '0')}`,
      name: `分区-${i + 1}`,
      compartmentName: i % 3 === 0 ? '电力舱' : i % 3 === 1 ? '水工舱' : '综合舱',
      startPoint: `K${i * 100}`,
      endPoint: `K${(i + 1) * 100}`,
      length: 100,
      temperature: 20 + Math.floor(Math.random() * 15),
      humidity: 50 + Math.floor(Math.random() * 30),
      o2Level: 18 + Math.floor(Math.random() * 5),
      co2Level: 0.3 + Math.random() * 0.7,
      status: Math.floor(Math.random() * 4) as 0 | 1 | 2 | 3
    }))
    pagination.total = 15
  } catch (error) {
    console.error('获取分区列表失败:', error)
    ElMessage.error('获取分区列表失败')
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  queryParams.pageNo = 1
  getSectionList()
}

// 重置查询
const handleReset = () => {
  queryParams.keyword = ''
  queryParams.status = undefined
  queryParams.pageNo = 1
  getSectionList()
}

// 分页大小改变
const handleSizeChange = (size: number) => {
  queryParams.pageSize = size
  queryParams.pageNo = 1
  pagination.pageSize = size
  pagination.pageNo = 1
  getSectionList()
}

// 当前页改变
const handleCurrentChange = (page: number) => {
  queryParams.pageNo = page
  pagination.pageNo = page
  getSectionList()
}

// 新增分区
const handleAdd = () => {
  console.log('新增分区')
  // TODO: 实现新增逻辑
}

// 编辑分区
const handleEdit = (row: Section) => {
  console.log('编辑分区:', row)
  // TODO: 实现编辑逻辑
}

// 删除分区
const handleDelete = (row: Section) => {
  ElMessageBox.confirm(
    `确定要删除分区 "${row.name}" 吗？`,
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      // TODO: 调用删除API
      // await deleteSection(row.id)
      ElMessage.success('删除成功')
      getSectionList()
    } catch (error) {
      console.error('删除失败:', error)
      ElMessage.error('删除失败')
    }
  }).catch(() => {
    // 用户取消删除
  })
}

// 导出分区
const handleExport = () => {
  console.log('导出分区')
  // TODO: 实现导出逻辑
}

// 选择分区
const handleSelectSection = (section: Section) => {
  emit('select', section)
}

const emit = defineEmits<{
  (e: 'select', section: Section): void
}>()

// 初始化加载数据
onMounted(() => {
  getSectionList()
})
</script>

<style scoped>
.operation-container {
  margin-bottom: 20px;
}
</style>
