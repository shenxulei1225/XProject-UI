<template>
  <div class="business-card" :style="{ '--icon-size': `${iconSize}px` }" >
    <!-- 上方：业务名称 -->
    <div class="business-card-header" @click.stop="handleClick">
      <!-- 模糊背景图标图层 -->
      <div class="business-card-header-icon-bg">
        <Icon v-if="business.icon" :icon="business.icon" :size="iconSize * 3" />
        <span v-else class="icon-placeholder">📦</span>
      </div>
      <div class="business-card-name">
        {{ business.name }}
      </div>
    </div>
    
    <!-- 下方：图标、详情、页面数、管理按钮 -->
    <div class="business-card-body">
      <!-- 左侧：图标 -->
      <!-- <div class="business-card-icon" @click.stop="handleEditClick">
        <Icon v-if="business.icon" :icon="business.icon" :size="iconSize" />
        <span v-else class="icon-placeholder">📦</span>
      </div> -->
      
      <!-- 中间：业务详情和页面数 -->
      <div class="business-card-middle" @click.stop="handleEditClick">
        <div class="business-card-description">
          {{ business.description || '暂无描述' }}
        </div>
        <div class="business-card-pages">
          {{ pageCountText }}
        </div>
      </div>
      
      <!-- 右侧：管理按钮 -->
      <div class="business-card-action">
        <el-button type="primary" size="small" @click.stop="handleClick" style="border-radius: 15px;">
          进入
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@/components/Icon'
import type { BusinessTypeDetailRespVO } from '@/api/system/businessType'

// 图标大小常量
const iconSize = 18

const props = defineProps<{
  business: BusinessTypeDetailRespVO
}>()

const emit = defineEmits<{
  (e: 'click', business: BusinessTypeDetailRespVO): void
  (e: 'edit', business: BusinessTypeDetailRespVO): void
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

const handleEditClick = () => {
  emit('edit', props.business)
}
</script>

<style scoped lang="scss">
.business-card {
  width: 240px;
  height: 200px;
  padding: 0;
  border: 1px solid #e4e7ed;
  border-radius: 12px;
  transition: all 0.3s;
  background: #fff;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  cursor: pointer;

  &:hover {
    border-color: #409eff;
    box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  }
  
  // hover 时：背景图标动
  // 注意：这里加上 .business-card-header 提高优先级，避免被后面的 blur(4px) 覆盖
  &:hover .business-card-header .business-card-header-icon-bg {
    animation: business-card-icon-bg-float 1s ease-in-out infinite alternate;
    // opacity: 0.95;
    // filter: none;
  }

  // 上方：业务名称区域（占比70%）
  .business-card-header {
    flex: 0 0 70%;
    padding: 20px 20px 16px;
    border-bottom: 1px solid #f0f0f0;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    overflow: hidden;
    
    // 模糊背景图标图层
    .business-card-header-icon-bg {
      position: absolute;
      left: -13px;
      bottom: 0px;
      z-index: 0;
      // opacity:0.8;
      // filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      transform: translate3d(0, 0, 0);
      will-change: transform;
      transition: filter 0.95s ease, opacity 0.95s ease;
      
      .icon-placeholder {
        font-size: calc(var(--icon-size) * 3);
        line-height: 1;
      }
    }
    
    .business-card-name {
      position: relative;
      z-index: 1;
      font-size: 24px;
      font-weight: 600;
      color: #303133;
      text-align: center;
      line-height: 1.4;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  // 下方：图标、详情、按钮区域（占比30%）
  .business-card-body {
    flex: 0 0 30%;
    padding: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 0;

    // 左侧：图标
    .business-card-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      padding: 16px 0 16px 10px;
      height: 100%;
      cursor: pointer;
      transition: opacity 0.2s;

      &:hover {
        opacity: 0.7;
      }

      .icon-placeholder {
        font-size: var(--icon-size);
        line-height: 1;
      }
    }

    // 中间：业务详情和页面数
    .business-card-middle {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 0px;
      min-width: 0;
      padding: 0px 0;
      padding-left: 10px;
      cursor: pointer;
      transition: opacity 0.2s;

      &:hover {
        opacity: 0.7;
      }

      .business-card-description {
        font-size: 11px;
        color: #606266;
        line-height: 1.5;
        overflow: hidden;
        text-overflow: ellipsis;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        line-clamp: 2;
        -webkit-box-orient: vertical;
        word-break: break-word;
      }

      .business-card-pages {
        font-size: 11px;
        color: #909399;
        // line-height: 1.4;
      }
    }

    // 右侧：管理按钮
    .business-card-action {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      padding: 16px 10px 16px 0;
      height: 100%;
    }
  }
}

@keyframes business-card-icon-bg-float {
  0% {
    transform: translate3d(0, 0, 0) rotate(0deg);
  }
  50% {
    transform: translate3d(3px, -2px, 0) rotate(-1.2deg);
  }
  100% {
    transform: translate3d(6px, -4px, 0) rotate(1.2deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .business-card:hover .business-card-header-icon-bg {
    animation: none !important;
  }
}
</style>

