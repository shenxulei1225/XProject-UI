<template>
  <el-cascader
    v-model="selectedValue"
    :options="locationTree"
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
      <span v-if="showCode && data.code" class="location-code">
        ({{ data.code }})
      </span>
    </template>
  </el-cascader>
</template>

<script setup lang="ts">
/**
 * 位置选择器组件
 * 
 * 实现位置级联选择功能
 * 
 * @需求 FR-002
 */
import { ref, computed, watch, onMounted } from 'vue'

defineOptions({ name: 'LocationSelect' })

// ======================= 位置类型定义 =======================
interface LocationVO {
  id: number
  name: string
  code?: string
  parentId?: number
  children?: LocationVO[]
}

// ======================= Props 定义 =======================
const props = withDefaults(defineProps<{
  /** 绑定值（位置ID） */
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
  /** 是否显示编码 */
  showCode?: boolean
  /** 是否允许选择任意层级 */
  checkStrictly?: boolean
  /** 自定义获取位置树方法 */
  fetchMethod?: () => Promise<LocationVO[]>
}>(), {
  placeholder: '请选择位置',
  disabled: false,
  clearable: true,
  filterable: true,
  size: 'default',
  width: '100%',
  showCode: false,
  checkStrictly: true
})

// ======================= Emits 定义 =======================
const emit = defineEmits<{
  (e: 'update:modelValue', value: number | undefined): void
  (e: 'change', value: number[], data: LocationVO | null): void
  (e: 'pathChange', path: string): void
}>()

// ======================= 状态定义 =======================
const locationTree = ref<LocationVO[]>([])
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

/** 默认获取位置树方法（模拟数据） */
const defaultFetchMethod = async (): Promise<LocationVO[]> => {
  // TODO: 替换为实际的位置 API
  // return await LocationApi.getLocationTree()
  
  // 模拟数据
  return [
    {
      id: 1,
      name: 'A区',
      code: 'AREA-A',
      children: [
        { id: 11, name: '1号防火分区', code: 'A-FZ-01' },
        { id: 12, name: '2号防火分区', code: 'A-FZ-02' },
        { id: 13, name: '3号防火分区', code: 'A-FZ-03' }
      ]
    },
    {
      id: 2,
      name: 'B区',
      code: 'AREA-B',
      children: [
        { id: 21, name: '1号防火分区', code: 'B-FZ-01' },
        { id: 22, name: '2号防火分区', code: 'B-FZ-02' }
      ]
    },
    {
      id: 3,
      name: 'C区',
      code: 'AREA-C',
      children: [
        { id: 31, name: '1号防火分区', code: 'C-FZ-01' },
        { id: 32, name: '2号防火分区', code: 'C-FZ-02' },
        { id: 33, name: '3号防火分区', code: 'C-FZ-03' }
      ]
    }
  ]
}

/** 获取位置树 */
const getLocationTree = async () => {
  loading.value = true
  try {
    const fetchFn = props.fetchMethod || defaultFetchMethod
    locationTree.value = await fetchFn()
  } catch (error) {
    console.error('获取位置树失败:', error)
    locationTree.value = []
  } finally {
    loading.value = false
  }
}

/** 根据ID查找完整路径 */
const findPathById = (id: number, tree: LocationVO[], path: number[] = []): number[] | null => {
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

/** 根据路径获取位置名称路径 */
const getPathNames = (ids: number[]): string => {
  const names: string[] = []
  let currentTree = locationTree.value
  
  for (const id of ids) {
    const node = currentTree.find(n => n.id === id)
    if (node) {
      names.push(node.name)
      currentTree = node.children || []
    }
  }
  
  return names.join(' > ')
}

/** 处理选择变化 */
const handleChange = (value: number[]) => {
  if (value && value.length > 0) {
    const locationId = value[value.length - 1]
    emit('update:modelValue', locationId)
    
    // 查找选中节点的数据
    const findNode = (id: number, tree: LocationVO[]): LocationVO | null => {
      for (const node of tree) {
        if (node.id === id) return node
        if (node.children) {
          const found = findNode(id, node.children)
          if (found) return found
        }
      }
      return null
    }
    const nodeData = findNode(locationId, locationTree.value)
    emit('change', value, nodeData)
    
    // 发送路径名称
    const pathNames = getPathNames(value)
    emit('pathChange', pathNames)
  } else {
    emit('update:modelValue', undefined)
    emit('change', [], null)
    emit('pathChange', '')
  }
}

// ======================= 监听器 =======================

// 监听外部值变化，同步内部选中状态
watch(() => props.modelValue, (newVal) => {
  if (newVal && locationTree.value.length > 0) {
    const path = findPathById(newVal, locationTree.value)
    if (path) {
      selectedValue.value = path
    }
  } else {
    selectedValue.value = []
  }
}, { immediate: true })

// 监听树数据加载完成后，同步选中状态
watch(() => locationTree.value, () => {
  if (props.modelValue && locationTree.value.length > 0) {
    const path = findPathById(props.modelValue, locationTree.value)
    if (path) {
      selectedValue.value = path
    }
  }
})

// ======================= 生命周期 =======================
onMounted(() => {
  getLocationTree()
})

// ======================= 暴露方法 =======================
defineExpose({
  /** 刷新位置树 */
  refresh: getLocationTree,
  /** 获取当前选中的路径名称 */
  getSelectedPathNames: () => getPathNames(selectedValue.value)
})
</script>

<style scoped>
.location-code {
  margin-left: 4px;
  color: #909399;
  font-size: 12px;
}
</style>
