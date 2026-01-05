<template>
  <el-cascader
    v-model="selectedValue"
    :options="alarmTypeTree"
    :props="cascaderProps"
    :placeholder="placeholder"
    :disabled="disabled"
    :clearable="clearable"
    :filterable="filterable"
    :size="size"
    :style="{ width: width }"
    @change="handleChange"
  >
    <template #default="{ node, data }">
      <span>{{ data.name }}</span>
      <span v-if="showCount && data.count" class="count-badge">
        ({{ data.count }})
      </span>
    </template>
  </el-cascader>
</template>

<script setup lang="ts">
/**
 * 告警类型选择器组件
 * 
 * 实现三级联动选择器，支持告警类型的层级选择
 * 
 * @需求 FR-002, FR-006
 */
import { ref, computed, watch, onMounted } from 'vue'
import * as AlarmApi from '@/api/alarm'

defineOptions({ name: 'AlarmTypeSelect' })

// ======================= Props 定义 =======================
const props = withDefaults(defineProps<{
  /** 绑定值（告警类型实体ID） */
  modelValue?: number
  /** 占位文本 */
  placeholder?: string
  /** 是否禁用 */
  disabled?: boolean
  /** 是否可清空 */
  clearable?: boolean
  /** 是否可搜索 */
  filterable?: boolean
  /** 尺寸 */
  size?: 'large' | 'default' | 'small'
  /** 宽度 */
  width?: string
  /** 是否显示数量 */
  showCount?: boolean
  /** 是否返回完整路径 */
  emitPath?: boolean
  /** 是否允许选择任意层级 */
  checkStrictly?: boolean
}>(), {
  placeholder: '请选择告警类型',
  disabled: false,
  clearable: true,
  filterable: true,
  size: 'default',
  width: '100%',
  showCount: false,
  emitPath: false,
  checkStrictly: false
})

// ======================= Emits 定义 =======================
const emit = defineEmits<{
  (e: 'update:modelValue', value: number | undefined): void
  (e: 'change', value: number[], data: any): void
}>()

// ======================= 状态定义 =======================
const alarmTypeTree = ref<any[]>([])
const selectedValue = ref<number[]>([])
const loading = ref(false)

// 级联选择器配置
const cascaderProps = computed(() => ({
  value: 'id',
  label: 'name',
  children: 'children',
  emitPath: true,
  checkStrictly: props.checkStrictly
}))

// ======================= 方法定义 =======================

/** 获取告警类型树 */
const getAlarmTypeTree = async () => {
  loading.value = true
  try {
    const res = await AlarmApi.getAlarmTypeTree()
    alarmTypeTree.value = res || []
  } catch (error) {
    console.error('获取告警类型树失败:', error)
    alarmTypeTree.value = []
  } finally {
    loading.value = false
  }
}

/** 根据实体ID查找完整路径 */
const findPathById = (id: number, tree: any[], path: number[] = []): number[] | null => {
  for (const node of tree) {
    const currentPath = [...path, node.id]
    if (node.id === id) {
      return currentPath
    }
    if (node.children && node.children.length > 0) {
      const result = findPathById(id, node.children, currentPath)
      if (result) {
        return result
      }
    }
  }
  return null
}

/** 处理选择变化 */
const handleChange = (value: number[]) => {
  if (value && value.length > 0) {
    const entityId = value[value.length - 1]
    emit('update:modelValue', entityId)
    
    // 查找选中节点的数据
    const findNode = (id: number, tree: any[]): any => {
      for (const node of tree) {
        if (node.id === id) return node
        if (node.children) {
          const found = findNode(id, node.children)
          if (found) return found
        }
      }
      return null
    }
    const nodeData = findNode(entityId, alarmTypeTree.value)
    emit('change', value, nodeData)
  } else {
    emit('update:modelValue', undefined)
    emit('change', [], null)
  }
}

// ======================= 监听器 =======================

// 监听外部值变化，同步内部选中状态
watch(() => props.modelValue, (newVal) => {
  if (newVal && alarmTypeTree.value.length > 0) {
    const path = findPathById(newVal, alarmTypeTree.value)
    if (path) {
      selectedValue.value = path
    }
  } else {
    selectedValue.value = []
  }
}, { immediate: true })

// 监听树数据加载完成后，同步选中状态
watch(() => alarmTypeTree.value, () => {
  if (props.modelValue && alarmTypeTree.value.length > 0) {
    const path = findPathById(props.modelValue, alarmTypeTree.value)
    if (path) {
      selectedValue.value = path
    }
  }
})

// ======================= 生命周期 =======================
onMounted(() => {
  getAlarmTypeTree()
})

// ======================= 暴露方法 =======================
defineExpose({
  /** 刷新告警类型树 */
  refresh: getAlarmTypeTree
})
</script>

<style scoped>
.count-badge {
  margin-left: 4px;
  color: #909399;
  font-size: 12px;
}
</style>
