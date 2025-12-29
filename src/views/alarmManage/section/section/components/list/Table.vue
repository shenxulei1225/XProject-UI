<template>
  <div class="section-table">
    <el-table
      v-loading="loading"
      :data="tableData"
      border
      style="width: 100%"
      @row-click="handleRowClick"
    >
      <el-table-column
        prop="code"
        :label="t('tunnel.section.code')"
        min-width="120"
        align="center"
      />
      <el-table-column
        prop="name"
        :label="t('tunnel.section.name')"
        min-width="150"
        show-overflow-tooltip
      />
      <el-table-column
        prop="compartmentName"
        :label="t('tunnel.section.compartment')"
        min-width="120"
        align="center"
      >
        <template #default="{ row }">
          {{ row.compartmentName || '--' }}
        </template>
      </el-table-column>
      <el-table-column
        prop="startPoint"
        :label="t('tunnel.section.startPoint')"
        min-width="100"
        align="center"
      />
      <el-table-column
        prop="endPoint"
        :label="t('tunnel.section.endPoint')"
        min-width="100"
        align="center"
      />
      <el-table-column
        prop="length"
        :label="t('tunnel.section.length')"
        min-width="100"
        align="right"
      >
        <template #default="{ row }">
          {{ row.length ? `${row.length} m` : '--' }}
        </template>
      </el-table-column>
      <el-table-column
        :label="t('tunnel.section.status')"
        min-width="100"
        align="center"
      >
        <template #default="{ row }">
          <el-tag :type="getStatusTagType(row.status)" size="small">
            {{ getStatusText(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column
        :label="t('common.operation')"
        fixed="right"
        width="180"
        align="center"
      >
        <template #default="{ row }">
          <el-button
            type="primary"
            link
            size="small"
            @click.stop="handleEdit(row)"
          >
            {{ t('common.edit') }}
          </el-button>
          <el-button
            type="danger"
            link
            size="small"
            @click.stop="handleDelete(row)"
          >
            {{ t('common.delete') }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="pagination-container">
      <el-pagination
        :current-page="pagination.pageNo"
        :page-size="pagination.pageSize"
        :page-sizes="[10, 20, 30, 50]"
        size="default"
        :background="true"
        layout="total, sizes, prev, pager, next, jumper"
        :total="pagination.total"
        @update:current-page="handleCurrentChange"
        @update:page-size="handleSizeChange"
      />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, defineProps, defineEmits, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Section, StatusOption } from '../types'

const { t } = useI18n()

const props = defineProps<{
  loading: boolean
  data: Section[]
  pagination: {
    pageNo: number
    pageSize: number
    total: number
  }
  statusOptions: StatusOption[]
}>()

const emit = defineEmits<{
  (e: 'size-change', size: number): void
  (e: 'current-change', page: number): void
  (e: 'select', row: Section): void
  (e: 'edit', row: Section): void
  (e: 'delete', row: Section): void
}>()

// 获取状态标签类型
const getStatusTagType = (status: number) => {
  const option = props.statusOptions.find(item => item.value === status)
  return option?.type || 'info'
}

// 获取状态文本
const getStatusText = (status: number) => {
  const option = props.statusOptions.find(item => item.value === status)
  return option?.label || status
}

// 处理行点击
const handleRowClick = (row: Section) => {
  emit('select', row)
}

// 处理编辑
const handleEdit = (row: Section) => {
  emit('edit', row)
}

// 处理删除
const handleDelete = (row: Section) => {
  emit('delete', row)
}

// 处理分页大小改变
const handleSizeChange = (size: number) => {
  emit('size-change', size)
}

// 处理当前页改变
const handleCurrentChange = (page: number) => {
  emit('current-change', page)
}
</script>

<style scoped>
.pagination-container {
  margin-top: 20px;
  text-align: right;
}

:deep(.el-table__row) {
  cursor: pointer;
}

:deep(.el-table__row.highlight-row) {
  background-color: var(--el-color-primary-light-9);
  transition: background-color 0.5s ease;
}
</style>
