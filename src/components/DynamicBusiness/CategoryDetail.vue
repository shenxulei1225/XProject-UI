<template>
  <div class="category-detail-panel">
    <template v-if="selectedCategory">
      <!-- 显示选中区域的详情编辑 -->
      <div class="panel-header">
        <span>区域详情 - {{ selectedCategory.name }}</span>
        <div>
          <el-button type="primary" size="small" text @click="emit('edit', selectedCategory)">编辑</el-button>
          <el-button type="danger" size="small" text @click="emit('delete', selectedCategory)">删除</el-button>
        </div>
      </div>
      <el-form label-width="100px" class="detail-form">
        <el-form-item label="名称">
          <el-input :value="selectedCategory.name" disabled />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="localDescription" type="textarea" />
        </el-form-item>
        <!-- 动态字段 -->
        <el-form-item v-for="field in modelFields" :key="field.field.id" :label="field.field.name">
          <el-input 
            v-model="localFieldValues[field.field.id]" 
            :placeholder="field.field.type" 
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSave">保存</el-button>
        </el-form-item>
      </el-form>
    </template>
    <template v-else>
      <!-- 空状态：欢迎引导 -->
      <WelcomePanel
        icon="📍"
        :title="'欢迎使用' + businessName"
        subtitle="开始管理您的区域"
        hint="点击左侧「+ 添加区域」创建第一个区域"
        :tips="[
          '首次添加时，系统会引导您选择或创建区域类型（Model）',
          '区域类型定义了区域需要记录哪些信息（如面积、坐标等）',
          '支持多级区域结构，如：管廊 > 1号舱 > 设备间A',
          '点击区域节点可查看和编辑该区域的详细信息'
        ]"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import WelcomePanel from './WelcomePanel.vue'
import type { CategoryNode, ModelField } from './types'

const props = defineProps<{
  selectedCategory: CategoryNode | null
  modelFields: ModelField[]
  fieldValues: Record<number, string>
  businessName: string
}>()

const emit = defineEmits<{
  'edit': [category: CategoryNode]
  'delete': [category: CategoryNode]
  'save': [data: { description: string; fieldValues: Record<number, string> }]
}>()

// 本地状态
const localDescription = ref('')
const localFieldValues = ref<Record<number, string>>({})

// 监听选中分类变化，同步本地状态
watch(() => props.selectedCategory, (newVal) => {
  if (newVal) {
    localDescription.value = newVal.description || ''
  }
}, { immediate: true })

watch(() => props.fieldValues, (newVal) => {
  localFieldValues.value = { ...newVal }
}, { immediate: true, deep: true })

// 保存
const handleSave = () => {
  emit('save', {
    description: localDescription.value,
    fieldValues: localFieldValues.value
  })
}
</script>

<style scoped>
.category-detail-panel {
  height: 100%;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #e4e7ed;
  font-weight: 500;
}

.detail-form {
  max-width: 500px;
}
</style>
