<template>
  <div class="category-tree-panel">
    <div class="panel-header">
      <span>{{ categoryIsEntity ? '区域树' : '分类树' }}</span>
      <el-button type="primary" size="small" text @click="emit('add', null)">
        <el-icon><Plus /></el-icon> 添加{{ categoryIsEntity ? '区域' : '分类' }}
      </el-button>
    </div>

    <el-tree
      v-if="categoryTree.length > 0"
      :data="categoryTree"
      :props="{ label: 'name', children: 'children' }"
      default-expand-all
      node-key="id"
      highlight-current
      @node-click="handleNodeClick"
    >
      <template #default="{ node, data }">
        <span class="tree-node">
          <span>{{ categoryIsEntity ? '📍' : '📁' }} {{ node.label }}</span>
          <el-dropdown trigger="click" @command="(cmd) => handleCommand(cmd, data)" @click.stop>
            <span class="tree-node-menu" @click.stop>
              <el-icon><MoreFilled /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="edit">
                  <el-icon><Edit /></el-icon> 编辑
                </el-dropdown-item>
                <el-dropdown-item command="addChild">
                  <el-icon><Plus /></el-icon> 添加子{{ categoryIsEntity ? '区域' : '分类' }}
                </el-dropdown-item>
                <el-dropdown-item command="copy">
                  <el-icon><CopyDocument /></el-icon> 复制
                </el-dropdown-item>
                <el-dropdown-item command="move">
                  <el-icon><Rank /></el-icon> 移动到...
                </el-dropdown-item>
                <el-dropdown-item divided command="delete" style="color: #f56c6c">
                  <el-icon><Delete /></el-icon> 删除
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </span>
      </template>
    </el-tree>

    <!-- 空状态 -->
    <div v-else class="empty-tree-state">
      <div class="empty-icon">{{ categoryIsEntity ? '📍' : '📁' }}</div>
      <div class="empty-text">暂无{{ categoryIsEntity ? '区域' : '分类' }}数据</div>
      <div class="empty-hint">点击上方按钮添加第一个{{ categoryIsEntity ? '区域' : '分类' }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Plus, MoreFilled, Edit, Delete, CopyDocument, Rank } from '@element-plus/icons-vue'
import type { CategoryNode } from './types'

defineProps<{
  categoryTree: CategoryNode[]
  categoryIsEntity: boolean
}>()

const emit = defineEmits<{
  'add': [parentId: number | null]
  'node-click': [category: CategoryNode]
  'command': [command: string, data: CategoryNode]
}>()

const handleNodeClick = (data: CategoryNode) => {
  emit('node-click', data)
}

const handleCommand = (command: string, data: CategoryNode) => {
  emit('command', command, data)
}
</script>

<style scoped>
.category-tree-panel {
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

.tree-node {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding-right: 8px;
}

.tree-node-menu {
  display: none;
  padding: 4px;
  cursor: pointer;
  color: #909399;
  border-radius: 4px;
}

.tree-node-menu:hover {
  background-color: #f0f0f0;
  color: #409eff;
}

.el-tree-node__content:hover .tree-node-menu {
  display: inline-flex;
}

.empty-tree-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  color: #909399;
}

.empty-tree-state .empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-tree-state .empty-text {
  font-size: 14px;
  margin-bottom: 8px;
}

.empty-tree-state .empty-hint {
  font-size: 12px;
  color: #c0c4cc;
}
</style>
