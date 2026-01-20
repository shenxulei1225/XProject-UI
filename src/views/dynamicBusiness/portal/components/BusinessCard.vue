<template>
  <div
    class="business-card"
    @click="handleClick"
  >
      <div class="business-card-content">
        <div class="business-card-icon">
          <el-icon v-if="business.icon" :size="48">
            <component :is="business.icon" />
          </el-icon>
          <span v-else class="icon-placeholder">{{ business.icon || '📦' }}</span>
        </div>
        <div class="business-card-name">
          {{ business.name }}
        </div>
        <div class="business-card-pages">
        {{ pageCountText }}
          </div>
      <div class="business-card-hint">
        点击管理
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { BusinessPortalRespVO } from '@/api/system/businessPortal'

const props = defineProps<{
  business: BusinessPortalRespVO
}>()

const emit = defineEmits<{
  (e: 'click', business: BusinessPortalRespVO): void
}>()

const pageCountText = computed(() => {
  const count = props.business.pages?.length || 0
  if (count === 0) {
    return '暂无页面'
  }
  return `${count}个页面`
})

const handleClick = () => {
  emit('click', props.business)
}
</script>

<style scoped lang="scss">
.business-card {
  width: 240px;
  height: 200px;
  padding: 20px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  background: #fff;

  &:hover {
    border-color: #409eff;
    box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  }

  .business-card-icon {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 48px;
    margin-bottom: 12px;

    .icon-placeholder {
      font-size: 48px;
    }
  }

  .business-card-name {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    font-weight: bold;
    color: #303133;
    text-align: center;
    margin-bottom: 12px;
  }
  
  .business-card-content {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }

  .business-card-pages {
    font-size: 14px;
    color: #909399;
    margin-bottom: 8px;
  }

  .business-card-hint {
    font-size: 12px;
        color: #c0c4cc;
  }
}
</style>

