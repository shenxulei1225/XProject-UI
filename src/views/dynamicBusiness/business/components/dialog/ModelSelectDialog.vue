<template>
  <!-- 模型选择对话框 -->
  <el-dialog
    v-model="visible"
    title="选择模型"
    width="600px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <!-- 搜索 -->
    <div class="search-bar">
      <el-input
        v-model="searchKeyword"
        placeholder="搜索模型名称"
        clearable
        @input="handleSearch"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
    </div>

    <!-- 模型列表 -->
    <div class="model-list">
      <el-table
        ref="tableRef"
        :data="filteredModels"
        :loading="loading"
        highlight-current-row
        @current-change="handleCurrentChange"
        height="400"
      >
        <el-table-column prop="name" label="模型名称" min-width="150" />
        <el-table-column prop="code" label="模型编码" min-width="120" />
        <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />
      </el-table>
    </div>

    <template #footer>
      <el-button @click="handleClose">取消</el-button>
      <el-button type="primary" :disabled="!selectedModel" @click="handleConfirm">
        确定
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
/**
 * 模型选择对话框
 * 
 * 通用的模型选择组件，替代 DeviceTypeSelectDialog
 */
import { ref, computed, watch } from 'vue'
import { Search } from '@element-plus/icons-vue'

export interface ModelItem {
  id: number | string
  name: string
  code: string
  description?: string
}

const props = defineProps<{
  /** 模型列表 */
  models: ModelItem[]
  /** 业务类型编码 */
  businessTypeCode?: string
}>()

const emit = defineEmits<{
  (e: 'select', model: ModelItem): void
}>()

const visible = defineModel<boolean>({ default: false })

const tableRef = ref<any>(null)
const loading = ref(false)
const searchKeyword = ref('')
const selectedModel = ref<ModelItem | null>(null)

// 过滤后的模型列表
const filteredModels = computed(() => {
  if (!searchKeyword.value) {
    return props.models
  }
  const keyword = searchKeyword.value.toLowerCase()
  return props.models.filter(model => 
    model.name?.toLowerCase().includes(keyword) ||
    model.code?.toLowerCase().includes(keyword) ||
    model.description?.toLowerCase().includes(keyword)
  )
})

// 搜索
const handleSearch = () => {
  // 搜索时清除选中
  selectedModel.value = null
}

// 选中行变化
const handleCurrentChange = (row: ModelItem | null) => {
  selectedModel.value = row
}

// 关闭
const handleClose = () => {
  visible.value = false
  searchKeyword.value = ''
  selectedModel.value = null
}

// 确认选择
const handleConfirm = () => {
  if (selectedModel.value) {
    emit('select', selectedModel.value)
    handleClose()
  }
}

// 打开时重置状态
watch(visible, (val) => {
  if (val) {
    searchKeyword.value = ''
    selectedModel.value = null
  }
})
</script>

<style scoped lang="scss">
.search-bar {
  margin-bottom: 16px;
}

.model-list {
  border: 1px solid #ebeef5;
  border-radius: 4px;
}
</style>
