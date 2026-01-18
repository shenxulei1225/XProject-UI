<template>
  <div class="field-selector">
    <!-- 字段列表 -->
    <div ref="fieldListRef" class="field-list">
      <div
        v-for="field in selectedFieldsWithOrder"
        :key="field.value"
        class="field-item"
        :data-id="field.value"
      >
        <div class="field-item-content">
          <el-icon class="drag-handle">
            <Rank />
          </el-icon>
          <el-checkbox
            :model-value="true"
            @change="handleToggleField(field.value)"
          >
            {{ field.label }}
          </el-checkbox>
        </div>
      </div>
    </div>

    <!-- 未选择的字段 -->
    <el-divider content-position="left">
      <span class="section-title">可选字段</span>
    </el-divider>

    <div class="available-fields">
      <el-checkbox
        v-for="field in unselectedFields"
        :key="field.value"
        :model-value="false"
        @change="handleToggleField(field.value)"
      >
        {{ field.label }}
      </el-checkbox>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick, onBeforeUnmount } from 'vue'
import { Rank } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import Sortable from 'sortablejs'

/**
 * 字段选项
 */
export interface FieldOption {
  /** 字段标签 */
  label: string
  /** 字段值 */
  value: string
}

/**
 * 组件属性
 */
interface Props {
  /** 选中的字段列表 */
  modelValue: string[]
  /** 可用字段选项 */
  availableFields?: FieldOption[]
}

/**
 * 组件事件
 */
interface Emits {
  /** 更新选中的字段列表 */
  (e: 'update:modelValue', value: string[]): void
}

const props = withDefaults(defineProps<Props>(), {
  availableFields: () => [
    { label: '名称', value: 'name' },
    { label: '编号', value: 'code' },
    { label: '型号', value: 'model' },
    { label: '状态', value: 'status' },
    { label: '位置', value: 'location' },
    { label: '描述', value: 'description' },
    { label: '创建时间', value: 'createTime' },
    { label: '更新时间', value: 'updateTime' }
  ]
})

const emit = defineEmits<Emits>()

// 选中的字段列表
const selectedFields = ref<string[]>([])

// 字段列表DOM引用
const fieldListRef = ref<HTMLElement>()

// Sortable实例
let sortableInstance: Sortable | null = null

/**
 * 已选择的字段（带顺序）
 */
const selectedFieldsWithOrder = computed(() => {
  return selectedFields.value
    .map(value => props.availableFields.find(f => f.value === value))
    .filter(Boolean) as FieldOption[]
})

/**
 * 未选择的字段
 */
const unselectedFields = computed(() => {
  return props.availableFields.filter(
    field => !selectedFields.value.includes(field.value)
  )
})

// 监听 modelValue 变化
watch(
  () => props.modelValue,
  (val) => {
    selectedFields.value = [...val]
  },
  { immediate: true }
)

// 监听 selectedFields 变化
watch(
  selectedFields,
  (val) => {
    emit('update:modelValue', [...val])
  },
  { deep: true }
)

/**
 * 初始化拖拽排序
 */
const initSortable = () => {
  if (!fieldListRef.value) return

  sortableInstance = Sortable.create(fieldListRef.value, {
    animation: 150,
    handle: '.drag-handle',
    ghostClass: 'sortable-ghost',
    chosenClass: 'sortable-chosen',
    dragClass: 'sortable-drag',
    onEnd: (evt) => {
      const { oldIndex, newIndex } = evt
      if (oldIndex === undefined || newIndex === undefined) return
      if (oldIndex === newIndex) return

      // 更新字段顺序
      const movedField = selectedFields.value.splice(oldIndex, 1)[0]
      selectedFields.value.splice(newIndex, 0, movedField)

      ElMessage.success('字段顺序已更新')
    }
  })
}

/**
 * 处理字段勾选/取消勾选
 */
const handleToggleField = (fieldValue: string) => {
  const index = selectedFields.value.indexOf(fieldValue)
  
  if (index > -1) {
    // 取消勾选
    selectedFields.value.splice(index, 1)
  } else {
    // 勾选
    selectedFields.value.push(fieldValue)
  }
}

// 组件挂载后初始化拖拽
onMounted(() => {
  nextTick(() => {
    initSortable()
  })
})

// 组件卸载时销毁Sortable实例
onBeforeUnmount(() => {
  if (sortableInstance) {
    sortableInstance.destroy()
    sortableInstance = null
  }
})
</script>

<style scoped lang="scss">
.field-selector {
  width: 100%;

  .section-title {
    font-size: 14px;
    font-weight: 500;
    color: #606266;
  }

  .field-list {
    width: 100%;
    min-height: 50px;
    margin-bottom: 16px;

    .field-item {
      margin-bottom: 8px;
      padding: 8px 12px;
      background: #f5f7fa;
      border-radius: 4px;
      border: 1px solid #e4e7ed;
      cursor: move;
      transition: all 0.3s;

      &:hover {
        border-color: #409eff;
        box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);
      }

      .field-item-content {
        display: flex;
        align-items: center;
        gap: 8px;

        .drag-handle {
          cursor: move;
          color: #909399;
          font-size: 16px;

          &:hover {
            color: #409eff;
          }
        }

        :deep(.el-checkbox) {
          margin-right: 0;
        }
      }
    }

    // Sortable拖拽样式
    .sortable-ghost {
      opacity: 0.4;
      background: #409eff;
    }

    .sortable-chosen {
      border-color: #409eff;
    }

    .sortable-drag {
      opacity: 0.8;
    }
  }

  .available-fields {
    display: flex;
    flex-direction: column;
    gap: 12px;

    :deep(.el-checkbox) {
      margin-right: 0;
    }
  }
}
</style>
