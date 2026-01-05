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
import { Clock, Check, Loading, CircleCheck } from '@element-plus/icons-vue'
import { AlarmStatusEnum } from '@/api/alarm/types'

defineOptions({ name: 'AlarmStatusTag' })

const props = withDefaults(defineProps<{
  status: string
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
  switch (props.status) {
    case AlarmStatusEnum.PENDING:
      return 'danger'
    case AlarmStatusEnum.ACKNOWLEDGED:
      return 'warning'
    case AlarmStatusEnum.HANDLING:
      return 'primary'
    case AlarmStatusEnum.CLOSED:
      return 'success'
    default:
      return 'info'
  }
})

// 标签文本映射
const label = computed(() => {
  switch (props.status) {
    case AlarmStatusEnum.PENDING:
      return '待确认'
    case AlarmStatusEnum.ACKNOWLEDGED:
      return '已确认'
    case AlarmStatusEnum.HANDLING:
      return '处理中'
    case AlarmStatusEnum.CLOSED:
      return '已关闭'
    default:
      return props.status
  }
})

// 图标组件映射
const iconComponent = computed(() => {
  switch (props.status) {
    case AlarmStatusEnum.PENDING:
      return Clock
    case AlarmStatusEnum.ACKNOWLEDGED:
      return Check
    case AlarmStatusEnum.HANDLING:
      return Loading
    case AlarmStatusEnum.CLOSED:
      return CircleCheck
    default:
      return Clock
  }
})
</script>

<style scoped>
.mr-4px {
  margin-right: 4px;
}
</style>
