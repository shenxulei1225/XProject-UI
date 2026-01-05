<template>
  <el-tag :type="tagType" :effect="effect" :size="size">
    <el-icon v-if="showIcon" class="mr-4px">
      <component :is="iconComponent" />
    </el-icon>
    {{ label }}
  </el-tag>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { WarningFilled, Warning, Bell, InfoFilled } from '@element-plus/icons-vue'
import { AlarmLevelEnum } from '@/api/alarm/types'

defineOptions({ name: 'AlarmLevelTag' })

const props = withDefaults(defineProps<{
  level: string
  showIcon?: boolean
  size?: 'large' | 'default' | 'small'
  effect?: 'dark' | 'light' | 'plain'
}>(), {
  showIcon: false,
  size: 'default',
  effect: 'light'
})

// 标签类型映射
const tagType = computed(() => {
  switch (props.level) {
    case AlarmLevelEnum.EMERGENCY:
      return 'danger'
    case AlarmLevelEnum.CRITICAL:
      return 'warning'
    case AlarmLevelEnum.WARNING:
      return 'warning'
    case AlarmLevelEnum.INFO:
      return 'info'
    default:
      return 'info'
  }
})

// 标签文本映射
const label = computed(() => {
  switch (props.level) {
    case AlarmLevelEnum.EMERGENCY:
      return '紧急'
    case AlarmLevelEnum.CRITICAL:
      return '严重'
    case AlarmLevelEnum.WARNING:
      return '警告'
    case AlarmLevelEnum.INFO:
      return '信息'
    default:
      return props.level
  }
})

// 图标组件映射
const iconComponent = computed(() => {
  switch (props.level) {
    case AlarmLevelEnum.EMERGENCY:
      return WarningFilled
    case AlarmLevelEnum.CRITICAL:
      return Warning
    case AlarmLevelEnum.WARNING:
      return Bell
    case AlarmLevelEnum.INFO:
      return InfoFilled
    default:
      return InfoFilled
  }
})
</script>

<style scoped>
.mr-4px {
  margin-right: 4px;
}
</style>
