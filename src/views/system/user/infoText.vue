<template>
  <div class="title-with-icon">
    <div class="rect-icon gradient"></div>
    <h4>基本信息</h4>
  </div>
  <div v-if="checkInfo" class="infoBox"> 名称：{{ partialNode.id }} </div>
  <div v-else class="infoBox"> 2345</div>
</template>
<script lang="ts" setup>
// 可以监听 checkInfo 的变化
import { watch } from 'vue'
defineOptions({ name: 'TextInfoBox' })

// 使用 defineProps 定义 props
const props = defineProps<{
  checkInfo?: boolean
  partialNode?: object
}>()
watch(
  () => props.checkInfo,
  (newVal) => {
    console.log('InfoText: checkInfo 变化了', newVal)
  },
  { immediate: true }
)
</script>
<style scoped>
.title-with-icon {
  display: flex;
  align-items: center; /* 垂直居中 */
  line-height: 1; /* 清除默认行高影响 */
  gap: 8px; /* 图标和文字的间距 */
}

.rect-icon {
  width: 8px; /* 小一点 */
  height: 16px; /* 与文字高度一致（h4通常是16px-20px） */
  flex-shrink: 0; /* 防止压缩 */
  border-radius: 1px; /* 轻微圆角 */
}

.rect-icon.gradient {
  background: linear-gradient(135deg, #1890ff, #36cfc9); /* 渐变蓝色 */
  /* 或者使用这个渐变方案：*/
  /* background: linear-gradient(135deg, #409eff, #337ecc); */
}

/* 如果需要更细致的控制 */
.title-with-icon h4 {
  margin: 0; /* 清除默认外边距 */
  font-size: 16px;
  line-height: 1.5; /* 设置合适的行高 */
  color: #303133; /* 设置文字颜色 */
}

/* 或者使用更紧凑的版本 */
.title-with-icon.compact {
  gap: 6px;
}

.title-with-icon.compact .rect-icon {
  width: 6px;
  height: 14px;
}
.infoBox {
  margin-top: 10px;
}
</style>
