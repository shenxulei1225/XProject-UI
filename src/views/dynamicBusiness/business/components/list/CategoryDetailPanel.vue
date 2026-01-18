<template>
  <!-- 
    分类详情面板组件
    用于模式C（分类详情模式）的详情展示
    当分类本身需要记录详细信息时使用（如区域管理）
  -->
  <div class="category-detail-panel">
    <el-descriptions :column="2" border>
      <el-descriptions-item label="分类名称">
        {{ category?.name || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="分类编码">
        {{ category?.code || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="上级分类">
        {{ parentName || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="排序">
        {{ category?.sort ?? '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="状态">
        <el-tag :type="category?.status === 1 ? 'success' : 'info'" size="small">
          {{ category?.status === 1 ? '启用' : '禁用' }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">
        {{ formatDate(category?.createTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="描述" :span="2">
        {{ category?.description || '-' }}
      </el-descriptions-item>
    </el-descriptions>

    <!-- 自定义字段 -->
    <div v-if="hasCustomFields" class="custom-fields-section">
      <h4>自定义字段</h4>
      <el-descriptions :column="2" border>
        <el-descriptions-item
          v-for="(value, key) in parsedCustomFields"
          :key="key"
          :label="getFieldLabel(key)"
        >
          {{ formatFieldValue(value) }}
        </el-descriptions-item>
      </el-descriptions>
    </div>

    <!-- 操作按钮 -->
    <div class="action-buttons">
      <el-button type="primary" @click="handleEdit">
        <el-icon class="mr-4px"><Edit /></el-icon>
        编辑
      </el-button>
      <el-button type="danger" @click="handleDelete">
        <el-icon class="mr-4px"><Delete /></el-icon>
        删除
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 分类详情面板组件
 * 
 * 用于模式C（分类详情模式）场景，展示分类的详细信息
 * 当分类本身需要记录详细信息时使用（如区域管理、组织架构等）
 */
import { computed } from 'vue'
import { Edit, Delete } from '@element-plus/icons-vue'
import { formatDate } from '@/utils/formatTime'

const props = defineProps<{
  /** 分类数据 */
  category: any
  /** 上级分类名称 */
  parentName?: string
  /** 字段映射（fieldId -> fieldName） */
  fieldMap?: Record<string, string>
}>()

const emit = defineEmits<{
  (e: 'edit', category: any): void
  (e: 'delete', category: any): void
}>()

// 解析自定义字段
// 注意：分类作为实体时，customFields 存储在关联的 Entity 中，而不是 Category 中
const parsedCustomFields = computed(() => {
  // 优先使用 category.customFields（如果存在）
  if (props.category?.customFields) {
    try {
      return typeof props.category.customFields === 'string'
        ? JSON.parse(props.category.customFields)
        : props.category.customFields
    } catch {
      return {}
    }
  }
  
  // 如果分类是实体（isEntity=true），customFields 应该在关联的 Entity 中
  // 但前端通常从 category 对象中获取，这里返回空对象
  // 实际数据需要通过 API 获取 Entity 详情来获取
  return {}
})

// 是否有自定义字段
const hasCustomFields = computed(() => {
  return Object.keys(parsedCustomFields.value).length > 0
})

// 获取字段标签
const getFieldLabel = (fieldId: string) => {
  return props.fieldMap?.[fieldId] || `字段${fieldId}`
}

// 格式化字段值
const formatFieldValue = (value: any) => {
  if (value === null || value === undefined) return '-'
  if (typeof value === 'boolean') return value ? '是' : '否'
  if (Array.isArray(value)) return value.join(', ')
  return String(value)
}

// 编辑
const handleEdit = () => {
  emit('edit', props.category)
}

// 删除
const handleDelete = () => {
  emit('delete', props.category)
}
</script>

<style scoped lang="scss">
.category-detail-panel {
  padding: 16px;

  .custom-fields-section {
    margin-top: 20px;

    h4 {
      margin-bottom: 12px;
      font-size: 14px;
      color: #303133;
    }
  }

  .action-buttons {
    margin-top: 20px;
    display: flex;
    gap: 12px;
  }
}
</style>
