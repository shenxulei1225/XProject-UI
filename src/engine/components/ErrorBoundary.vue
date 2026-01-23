<!--
  错误边界组件
  
  捕获组件渲染错误，显示友好的错误提示，提供重试按钮
  
  @see .kiro/specs/动态业务管理/页面模板引擎/design.md
-->

<script setup lang="ts">
import { ref, onErrorCaptured, h } from 'vue'
import { ElResult, ElButton } from 'element-plus'

interface Props {
  /** 错误标题 */
  title?: string
  /** 错误描述 */
  description?: string
  /** 是否显示错误详情 */
  showDetail?: boolean
}

interface Emits {
  /** 重试事件 */
  (e: 'retry'): void
  /** 错误捕获事件 */
  (e: 'error', error: Error): void
}

const props = withDefaults(defineProps<Props>(), {
  title: '组件渲染失败',
  description: '页面渲染出现异常，请重试',
  showDetail: false
})

const emit = defineEmits<Emits>()

// 错误状态
const hasError = ref(false)
const error = ref<Error | null>(null)

// 捕获子组件错误
onErrorCaptured((err: Error, instance, info) => {
  console.error('[ErrorBoundary] 捕获到组件错误:', err, info)
  hasError.value = true
  error.value = err
  emit('error', err)
  return false // 阻止错误继续传播
})

// 处理重试
const handleRetry = () => {
  hasError.value = false
  error.value = null
  emit('retry')
}
</script>

<template>
  <div v-if="hasError" class="error-boundary">
    <ElResult
      icon="error"
      :title="props.title"
      :sub-title="props.showDetail && error ? error.message : props.description"
    >
      <template #extra>
        <ElButton type="primary" @click="handleRetry">重试</ElButton>
        <ElButton @click="() => window.location.reload()">刷新页面</ElButton>
      </template>
    </ElResult>
  </div>
<slot v-else></slot>
</template>

<style scoped lang="scss">
.error-boundary {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
}
</style>

