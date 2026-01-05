<template>
  <el-select
    v-model="selectedValue"
    :placeholder="placeholder"
    :disabled="disabled"
    :clearable="clearable"
    :filterable="filterable"
    :remote="remote"
    :remote-method="handleRemoteSearch"
    :loading="loading"
    :size="size"
    :style="{ width: width }"
    :multiple="multiple"
    @change="handleChange"
    @focus="handleFocus"
  >
    <el-option
      v-for="device in deviceList"
      :key="device.id"
      :label="device.name"
      :value="device.id"
    >
      <div class="device-option">
        <span class="device-name">{{ device.name }}</span>
        <span class="device-code">{{ device.code }}</span>
      </div>
    </el-option>
    <template v-if="deviceList.length === 0 && !loading" #empty>
      <div class="empty-tip">
        {{ searchQuery ? '未找到匹配的设备' : '请输入设备名称或编码搜索' }}
      </div>
    </template>
  </el-select>
</template>

<script setup lang="ts">
/**
 * 设备选择器组件
 * 
 * 实现设备搜索和选择功能
 * 
 * @需求 FR-002
 */
import { ref, watch, onMounted } from 'vue'

defineOptions({ name: 'DeviceSelect' })

// ======================= 设备类型定义 =======================
interface DeviceVO {
  id: number
  name: string
  code: string
  type?: string
  status?: string
  locationId?: number
  locationName?: string
}

// ======================= Props 定义 =======================
const props = withDefaults(defineProps<{
  /** 绑定值（设备ID） */
  modelValue?: number | number[]
  /** 占位文本 */
  placeholder?: string
  /** 是否禁用 */
  disabled?: boolean
  /** 是否可清空 */
  clearable?: boolean
  /** 是否可搜索 */
  filterable?: boolean
  /** 是否远程搜索 */
  remote?: boolean
  /** 尺寸 */
  size?: 'large' | 'default' | 'small'
  /** 宽度 */
  width?: string
  /** 是否多选 */
  multiple?: boolean
  /** 设备类型过滤 */
  deviceType?: string
  /** 位置ID过滤 */
  locationId?: number
  /** 自定义搜索方法 */
  searchMethod?: (query: string) => Promise<DeviceVO[]>
}>(), {
  placeholder: '请选择设备',
  disabled: false,
  clearable: true,
  filterable: true,
  remote: true,
  size: 'default',
  width: '100%',
  multiple: false
})

// ======================= Emits 定义 =======================
const emit = defineEmits<{
  (e: 'update:modelValue', value: number | number[] | undefined): void
  (e: 'change', value: number | number[] | undefined, device: DeviceVO | DeviceVO[] | null): void
}>()

// ======================= 状态定义 =======================
const deviceList = ref<DeviceVO[]>([])
const selectedValue = ref<number | number[] | undefined>()
const loading = ref(false)
const searchQuery = ref('')

// ======================= 方法定义 =======================

/** 默认搜索方法（模拟数据） */
const defaultSearchMethod = async (query: string): Promise<DeviceVO[]> => {
  // TODO: 替换为实际的设备搜索 API
  // return await DeviceApi.searchDevices({ keyword: query, deviceType: props.deviceType, locationId: props.locationId })
  
  // 模拟数据
  const mockDevices: DeviceVO[] = [
    { id: 1, name: '水位传感器-A区1号', code: 'WL-A1-001', type: 'WATER_LEVEL' },
    { id: 2, name: '水位传感器-A区2号', code: 'WL-A1-002', type: 'WATER_LEVEL' },
    { id: 3, name: '温湿度传感器-B区1号', code: 'TH-B1-001', type: 'TEMP_HUMIDITY' },
    { id: 4, name: '气体检测器-C区1号', code: 'GD-C1-001', type: 'GAS_DETECTOR' },
    { id: 5, name: '潜水泵-A区1号', code: 'SP-A1-001', type: 'PUMP' },
    { id: 6, name: '风机-B区1号', code: 'FAN-B1-001', type: 'FAN' },
    { id: 7, name: '门禁控制器-入口', code: 'AC-ENT-001', type: 'ACCESS_CONTROL' },
    { id: 8, name: '摄像头-A区走廊', code: 'CAM-A1-001', type: 'CAMERA' }
  ]
  
  if (!query) {
    return mockDevices.slice(0, 5)
  }
  
  return mockDevices.filter(d => 
    d.name.toLowerCase().includes(query.toLowerCase()) || 
    d.code.toLowerCase().includes(query.toLowerCase())
  )
}

/** 远程搜索 */
const handleRemoteSearch = async (query: string) => {
  searchQuery.value = query
  
  if (!query && !props.multiple) {
    deviceList.value = []
    return
  }
  
  loading.value = true
  try {
    const searchFn = props.searchMethod || defaultSearchMethod
    deviceList.value = await searchFn(query)
  } catch (error) {
    console.error('搜索设备失败:', error)
    deviceList.value = []
  } finally {
    loading.value = false
  }
}

/** 处理聚焦事件 */
const handleFocus = () => {
  if (deviceList.value.length === 0) {
    handleRemoteSearch('')
  }
}

/** 处理选择变化 */
const handleChange = (value: number | number[] | undefined) => {
  emit('update:modelValue', value)
  
  if (props.multiple) {
    const devices = (value as number[])?.map(id => 
      deviceList.value.find(d => d.id === id)
    ).filter(Boolean) as DeviceVO[]
    emit('change', value, devices)
  } else {
    const device = deviceList.value.find(d => d.id === value) || null
    emit('change', value, device)
  }
}

/** 根据ID加载设备信息 */
const loadDeviceById = async (id: number) => {
  // 如果设备已在列表中，直接返回
  const existing = deviceList.value.find(d => d.id === id)
  if (existing) return
  
  // TODO: 调用 API 获取设备详情
  // const device = await DeviceApi.getDevice(id)
  // if (device) {
  //   deviceList.value.push(device)
  // }
}

// ======================= 监听器 =======================

// 监听外部值变化
watch(() => props.modelValue, async (newVal) => {
  selectedValue.value = newVal
  
  // 如果有值但列表中没有对应设备，尝试加载
  if (newVal) {
    if (props.multiple) {
      for (const id of newVal as number[]) {
        await loadDeviceById(id)
      }
    } else {
      await loadDeviceById(newVal as number)
    }
  }
}, { immediate: true })

// ======================= 生命周期 =======================
onMounted(() => {
  // 初始加载一些设备
  if (props.modelValue) {
    handleRemoteSearch('')
  }
})

// ======================= 暴露方法 =======================
defineExpose({
  /** 刷新设备列表 */
  refresh: () => handleRemoteSearch(searchQuery.value)
})
</script>

<style scoped>
.device-option {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.device-name {
  font-weight: 500;
}

.device-code {
  font-size: 12px;
  color: #909399;
}

.empty-tip {
  padding: 10px 0;
  text-align: center;
  color: #909399;
  font-size: 14px;
}
</style>
