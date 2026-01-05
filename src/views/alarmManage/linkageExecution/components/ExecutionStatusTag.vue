<template>
  <el-tag :type="tagType" :effect="effect" :size="size">
    <el-icon v-if="showIcon" class="status-icon">
      <component :is="iconComponent" />
    </el-icon>
    {{ statusLabel }}
  </el-tag>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { 
  Clock, 
  Loading, 
  CircleCheck, 
  CircleClose, 
  RefreshRight 
} from '@element-plus/icons-vue'

interface Props {
  /** 执行状态 */
  status: string
  /** 标签大小 */
  size?: 'large' | 'default' | 'small'
  /** 标签效果 */
  effect?: 'dark' | 'light' | 'plain'
  /** 是否显示图标 */
  showIcon?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  size: 'small',
  effect: 'light',
  showIcon: false
})

// 状态配置映射
const statusConfig: Record<string, { label: string; type: string; icon: any }> = {
  PENDING: { label: '待执行', type: 'info', icon: Clock },
  EXECUTING: { label: '执行中', type: 'primary', icon: Loading },
  SUCCESS: { label: '成功', type: 'success', icon: CircleCheck },
  FAILED: { label: '失败', type: 'danger', icon: CircleClose },
  RETRY: { label: '重试中', type: 'warning', icon: RefreshRight }
}

// 计算属性
const config = computed(() => statusConfig[props.status] || { label: props.status, type: 'info', icon: Clock })
const statusLabel = computed(() => config.value.label)
const tagType = computed(() => config.value.type)
const iconComponent = computed(() => config.value.icon)
</script>

<style lang="scss" scoped>
.status-icon {
  margin-right: 4px;
  vertical-align: middle;
}
</style>
