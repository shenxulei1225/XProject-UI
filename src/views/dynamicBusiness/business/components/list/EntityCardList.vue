<template>
  <div class="entity-card-list">
    <template v-if="!loading && (!data || data.length === 0)">
      <el-empty description="暂无数据" :image-size="80" />
    </template>
    <div v-else class="entity-card-list__grid">
      <div
        v-for="(row, index) in data"
        :key="row.id ?? index"
        class="entity-card"
      >
        <div class="entity-card__body">
          <div
            v-for="col in cardDisplayColumns"
            :key="col.prop"
            class="entity-card__field"
          >
            <span class="entity-card__label">{{ col.label }}：</span>
            <span class="entity-card__value">{{ getCellDisplayValue(row, col) }}</span>
          </div>
        </div>
        <div class="entity-card__actions">
          <el-button
            v-if="onView"
            link
            type="primary"
            size="small"
            @click="onView(row)"
          >
            查看
          </el-button>
          <el-button
            v-if="onEdit"
            link
            type="primary"
            size="small"
            @click="onEdit(row)"
          >
            编辑
          </el-button>
          <el-button
            v-if="onDelete"
            link
            type="danger"
            size="small"
            @click="onDelete(row)"
          >
            删除
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ProColumn } from '@/components/ProTable/index.vue'

interface Props {
  /** 列表数据（与表格共用同一套） */
  data: any[]
  /** 加载状态 */
  loading?: boolean
  /** 显示列配置（已根据 visibleColumns 过滤，与表格的 displayColumns 一致，会过滤掉 action/selection/index） */
  displayColumns: ProColumn[]
  /** 查看回调，不传则不显示查看按钮 */
  onView?: (row: any) => void
  /** 编辑回调，不传则不显示编辑按钮 */
  onEdit?: (row: any) => void
  /** 删除回调，不传则不显示删除按钮 */
  onDelete?: (row: any) => void
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  onView: undefined,
  onEdit: undefined,
  onDelete: undefined
})

/** 用于卡片展示的列（排除操作、选择、序号等） */
const cardDisplayColumns = computed(() => {
  return props.displayColumns.filter(
    (col) =>
      col.prop !== 'action' &&
      col.type !== 'selection' &&
      col.type !== 'index' &&
      col.type !== 'expand'
  )
})

function getCellDisplayValue(row: any, col: ProColumn): string {
  const raw = row[col.prop]
  // 与 ProTable 保持一致：若配置了 formatter，则优先使用 formatter 计算显示值
  const val = col.formatter ? col.formatter(row, col, raw) : raw
  if (val === undefined || val === null) return '—'
  if (typeof val === 'string' || typeof val === 'number') return String(val)
  if (typeof val === 'boolean') return val ? '是' : '否'
  if (Array.isArray(val) || (typeof val === 'object' && val !== null)) {
    try {
      const s = JSON.stringify(val)
      return s.length > 50 ? s.slice(0, 50) + '…' : s
    } catch {
      return '—'
    }
  }
  return String(val)
}
</script>

<style scoped lang="scss">
.entity-card-list {
  padding: 12px 0;
  min-height: 120px;

  &__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 16px;
  }
}

.entity-card {
  border: 1px solid var(--el-border-color);
  border-radius: var(--el-border-radius-base);
  padding: 14px 16px;
  background: var(--el-bg-color);
  transition: box-shadow 0.2s;

  &:hover {
    box-shadow: 0 2px 12px 0 var(--el-box-shadow-light);
  }

  &__body {
    margin-bottom: 12px;
  }

  &__field {
    font-size: 13px;
    line-height: 1.6;
    margin-bottom: 6px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  &__label {
    color: var(--el-text-color-secondary);
    margin-right: 4px;
  }

  &__value {
    color: var(--el-text-color-primary);
    word-break: break-all;
  }

  &__actions {
    padding-top: 10px;
    border-top: 1px solid var(--el-border-color-lighter);
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    flex-wrap: wrap;
  }
}
</style>
