<template>
  <el-dialog
    v-model="dialogVisible"
    title="选择页面模板"
    width="1000px"
    :close-on-click-modal="false"
  >
    <!-- 加载状态 -->
    <div v-if="loading" v-loading="loading" class="loading-container">
      <el-skeleton :rows="3" animated />
    </div>

    <!-- 模板网格 -->
    <div v-else class="template-grid">
      <TemplateCard
        v-for="template in templates"
        :key="template.templateId"
        :template="template"
        :selected="selectedTemplate?.templateId === template.templateId"
        @select="handleUseTemplate"
        @view-detail="handleViewDetail"
      />
    </div>

    <!-- 空状态 -->
    <el-empty
      v-if="!loading && templates.length === 0"
      description="暂无可用模板"
    />

    <!-- 模板详情对话框 -->
    <TemplateDetailDialog
      v-model:visible="detailDialogVisible"
      :template="detailTemplate"
      @use-template="handleUseTemplate"
    />
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import type { PageTemplate } from '@/api/system/pageTemplate'
import { useTemplateLoader } from '../hooks/useTemplateLoader'
import TemplateCard from './TemplateCard.vue'
import TemplateDetailDialog from './TemplateDetailDialog.vue'

/**
 * 组件属性
 */
interface Props {
  /** 是否显示对话框 */
  visible: boolean
}

/**
 * 组件事件
 */
interface Emits {
  /** 更新显示状态 */
  (e: 'update:visible', value: boolean): void
  /** 选择模板 */
  (e: 'select', template: PageTemplate): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// 对话框显示状态
const dialogVisible = ref(false)

// 使用模板加载 Hook
const { templates, loading, loadTemplates } = useTemplateLoader()

// 选中的模板
const selectedTemplate = ref<PageTemplate | null>(null)

// 详情对话框显示状态
const detailDialogVisible = ref(false)

// 详情对话框显示的模板
const detailTemplate = ref<PageTemplate | null>(null)

// 组件挂载时加载模板
onMounted(() => {
  loadTemplates()
})

// 监听 visible 变化
watch(
  () => props.visible,
  (val) => {
    dialogVisible.value = val
    if (!val) {
      // 关闭时重置选中状态
      selectedTemplate.value = null
    }
  },
  { immediate: true }
)

// 监听 dialogVisible 变化
watch(dialogVisible, (val) => {
  emit('update:visible', val)
})

/**
 * 处理选择模板
 */
const handleSelectTemplate = (template: PageTemplate) => {
  selectedTemplate.value = template
}

/**
 * 处理查看详情
 */
const handleViewDetail = (template: PageTemplate) => {
  detailTemplate.value = template
  detailDialogVisible.value = true
}

/**
 * 处理使用模板（直接使用，不打开详情）
 */
const handleUseTemplate = (template: PageTemplate) => {
  emit('select', template)
  dialogVisible.value = false
}
</script>

<style scoped lang="scss">
.loading-container {
  min-height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.template-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 24px;
  padding: 8px;
}

@media (max-width: 768px) {
  .template-grid {
    grid-template-columns: 1fr;
  }
}
</style>
