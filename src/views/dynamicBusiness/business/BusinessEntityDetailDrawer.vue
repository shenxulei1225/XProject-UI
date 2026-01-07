<template>
  <el-drawer
    v-model="visible"
    title="实体详情"
    direction="rtl"
    size="600px"
    class="custom-drawer"
  >
    <div v-loading="loading" style="padding: 12px 20px 0">
      <el-descriptions :column="1" border v-if="entityData">
        <el-descriptions-item label="实体名称">
          {{ entityData.name || '-' }}
        </el-descriptions-item>
      
        <el-descriptions-item label="分类" v-if="props.showCategoryTree">
          {{ entityData.categoryName || '-' }}
        </el-descriptions-item>
        <el-descriptions-item 
          v-for="field in modelFields" 
          :key="field.field.id"
          :label="field.field.name"
        >
          <div v-if="getFieldValue(field.field.id) !== null && getFieldValue(field.field.id) !== undefined">
            {{ formatFieldValue(field.field, getFieldValue(field.field.id)) }}
            <span v-if="getFieldUnit(field.field)" class="unit-text">{{ getFieldUnit(field.field) }}</span>
          </div>
          <span v-else>-</span>
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="entityData.status === 1 ? 'success' : 'info'">
            {{ entityData.status === 1 ? '启用' : '禁用' }}
          </el-tag>
        </el-descriptions-item>
      </el-descriptions>
    </div>

    <template #footer>
      <div style="padding: 10px 20px">
        <el-button @click="visible = false">关 闭</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useMessage } from '@/hooks/web/useMessage'
import * as BusinessEntityApi from '@/api/businessEntities'
import * as BusinessModelApi from '@/api/businessModels'

defineOptions({ name: 'BusinessEntityDetailDrawer' })

interface ModelField {
  field: {
    id: number
    name: string
    type: string
    options?: any  // 选项列表（枚举类型等使用）
    enumOptions?: any  // 兼容旧字段名
    unit?: string | { label?: string; value?: string; name?: string }
  }
  required?: boolean
  defaultValue?: any
  validationRules?: string
}

const message = useMessage()

const props = withDefaults(
  defineProps<{
    // 是否显示分类字段/分类树
    showCategoryTree?: boolean
  }>(),
  {
    showCategoryTree: true
  }
)

const visible = ref(false)
const loading = ref(false)
const entityData = ref<any>(null)
const modelFields = ref<ModelField[]>([])

// 获取字段值
const getFieldValue = (fieldId: number) => {
  if (!entityData.value || !entityData.value.customFields) return null
  const customFields = typeof entityData.value.customFields === 'string' 
    ? JSON.parse(entityData.value.customFields) 
    : entityData.value.customFields
  return customFields[fieldId] ?? null
}

// 获取字段单位
const getFieldUnit = (field: any) => {
  const unit = field?.unit
  if (!unit) return ''
  
  // 如果是对象，优先使用 label，否则使用 value
  if (typeof unit === 'object') {
    return unit.label || unit.value || unit.name || ''
  }
  
  // 如果是字符串，直接返回
  return unit
}

// 获取枚举选项
const getEnumOptions = (field: any) => {
  if (field.type !== 'ENUM') return []
  
  // 优先使用 options 字段（新字段名），兼容 enumOptions（旧字段名）
  const optionsData = field.options || field.enumOptions
  
  if (optionsData && Array.isArray(optionsData)) {
    return optionsData
  }
  
  if (typeof optionsData === 'string') {
    try {
      return JSON.parse(optionsData)
    } catch (e) {
      console.error('解析枚举选项失败', e)
    }
  }
  
  return []
}

// 格式化字段值
const formatFieldValue = (field: any, value: any) => {
  if (value === null || value === undefined) return '-'
  
  // 布尔类型
  if (field.type === 'BOOLEAN') {
    return value ? '是' : '否'
  }
  
  // 枚举类型
  if (field.type === 'ENUM') {
    const enumOptions = getEnumOptions(field)
    const option = enumOptions.find((opt: any) => opt.value === value)
    return option ? option.label : value
  }
  
  // 日期时间字符串（ISO 格式）
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
    try {
      const date = new Date(value)
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      const seconds = String(date.getSeconds()).padStart(2, '0')
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
    } catch (error) {
      return value
    }
  }
  
  // 日期字符串（YYYY-MM-DD 格式）
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value
  }
  
  return String(value)
}

// 打开详情抽屉
const open = async (entity: any) => {
  visible.value = true
  loading.value = true
  entityData.value = null
  modelFields.value = []
  
  try {
    // 加载实体详情
    const detail = await BusinessEntityApi.getBusinessEntity({id: entity.id, businessTypeCode: entity.businessTypeCode})
    const data = (Array.isArray(detail) && detail) || detail?.data || detail
    
    // 加载模型信息
    let modelName = ''
    if (data.modelId) {
      try {
        const modelRes = await BusinessModelApi.getBusinessModel(data.modelId)
        const model = (Array.isArray(modelRes) && modelRes) || modelRes?.data || modelRes || {}
        modelName = model.name || ''
        
        // 加载字段配置
        const fieldsRes = await BusinessModelApi.getModelFields(data.modelId)
        const fields = (Array.isArray(fieldsRes) && fieldsRes) || fieldsRes?.list || fieldsRes?.records || fieldsRes?.data || []
        modelFields.value = fields
      } catch (error) {
        console.error('加载模型信息失败', error)
      }
    }
    
    entityData.value = {
      ...data,
      modelName
    }
  } catch (error) {
    console.error('加载实体详情失败', error)
    message.error('加载实体详情失败')
    // 使用传入的实体数据作为后备
    entityData.value = {
      ...entity,
      modelName: entity.modelName || ''
    }
  } finally {
    loading.value = false
  }
}

defineExpose({ open })
</script>

<style scoped>
.custom-drawer :deep(.el-drawer__header) {
  margin-bottom: 8px;
}

.unit-text {
  font-size: 14px;
  color: #909399;
  margin-left: 4px;
}
</style>

