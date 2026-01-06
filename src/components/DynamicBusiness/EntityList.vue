<template>
  <div class="entity-list-panel">
    <div class="panel-header">
      <span>{{ selectedCategory ? selectedCategory.name + ' - ' : '' }}{{ entityLabel }}列表</span>
      <el-button type="primary" size="small" @click="emit('add')">
        <el-icon><Plus /></el-icon> 添加{{ entityLabel }}
      </el-button>
    </div>

    <template v-if="entityList.length > 0">
      <el-table :data="entityList" border size="small">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="名称" />
        <el-table-column
          v-for="field in modelFields"
          :key="field.field.id"
          :label="field.field.name"
        >
          <template #default="{ row }">
            {{ row.customFields?.[field.field.id] || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120">
          <template #default="{ row }">
            <el-button type="primary" size="small" text @click="emit('edit', row)">编辑</el-button>
            <el-button type="danger" size="small" text @click="emit('delete', row.id)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </template>

    <template v-else>
      <WelcomePanel
        :icon="'📦'"
        :title="selectedCategory ? '该分类下暂无' + entityLabel : '开始管理您的' + entityLabel"
        :hint="selectedCategory ? '点击右上角「+ 添加' + entityLabel + '」添加第一个' + entityLabel : '您可以：'"
        :actions="selectedCategory ? [] : ['点击左侧「+ 添加分类」先创建' + entityLabel + '分类', '点击右上角「+ 添加' + entityLabel + '」直接添加' + entityLabel]"
        :tips="[
          '分类用于组织和筛选' + entityLabel + '，如：消防设备 > 灭火器 > 干粉灭火器',
          '首次添加' + entityLabel + '时，系统会引导您选择或创建' + entityLabel + '类型（Model）',
          entityLabel + '类型定义了' + entityLabel + '需要记录哪些信息（如型号、位置等）'
        ]"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { Plus } from '@element-plus/icons-vue'
import WelcomePanel from './WelcomePanel.vue'
import type { CategoryNode, EntityInfo, ModelField } from './types'

withDefaults(defineProps<{
  entityList: EntityInfo[]
  modelFields: ModelField[]
  selectedCategory: CategoryNode | null
  entityLabel?: string
}>(), {
  entityLabel: '设备'
})

const emit = defineEmits<{
  'add': []
  'edit': [entity: EntityInfo]
  'delete': [id: number]
}>()
</script>

<style scoped>
.entity-list-panel {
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
</style>
