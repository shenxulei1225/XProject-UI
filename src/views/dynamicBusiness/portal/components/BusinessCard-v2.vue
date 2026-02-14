<template>
  <div class="business-card-v2" @click="handleClick">
    <!-- 图标 -->
    <div class="business-card-v2-icon" @click.stop="handleEdit">
      <Icon v-if="business.icon" :icon="business.icon" :size="70" />
      <span v-else class="icon-placeholder">📦</span>
    </div>
    <!-- 业务名 -->
    <div class="business-card-v2-name" @click.stop="handleEdit">{{ business.name }}</div>
    <!-- 别名（有则显示） -->
    <!-- <div v-if="business.alias" class="business-card-v2-alias" @click.stop="handleEdit">{{ business.alias }}</div> -->
    <!-- 描述 -->
    <div class="business-card-v2-description" @click.stop="handleEdit">
      {{ business.description || '暂无描述' }}
    </div>
    <!-- 进入图标 -->
    <div class="business-card-v2-enter">
      <img :src="enterIcon" alt="进入" class="enter-img" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@/components/Icon'
import enterIcon from '@/assets/imgs/进入.png'
import type { BusinessTypeDetailRespVO } from '@/api/system/businessType'

const props = defineProps<{
  business: BusinessTypeDetailRespVO
}>()

const emit = defineEmits<{
  (e: 'click', business: BusinessTypeDetailRespVO): void
  (e: 'edit', business: BusinessTypeDetailRespVO): void
}>()

const handleClick = () => {
  emit('click', props.business)
}

const handleEdit = () => {
  emit('edit', props.business)
}
</script>

<style scoped lang="scss">
.business-card-v2 {
  width: 240px;
  padding: 20px;
  // border: 1px solid #e4e7ed;
  border-radius: 6px;
  background: #fff;
  // box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  transition: all 0.3s;

  &:hover {
    border-color: #409eff;
    box-shadow: 0 2px 12px rgba(64, 158, 255, 0.2);
  }

  .business-card-v2-icon {
    // margin-bottom: 12px;
    display: flex;
    align-items: center;
    justify-content: center;

    .icon-placeholder {
      font-size: 70px;
      line-height: 1;
    }
  }

  .business-card-v2-name {
    font-size: 18px;
    font-weight: 600;
    color: #293056;
    margin-bottom: 6px;
    text-align: center;
    margin-top: 15px;
  }

  .business-card-v2-alias {
    font-size: 13px;
    color: #909399;
    margin-bottom: 9px;
    text-align: center;
  }

  .business-card-v2-description {
    font-size: 13px;
    font-weight: 350;
    color: #293056;
    text-align: center;
    line-height: 1.5;
    margin-bottom: 12px;
    // overflow: hidden;
    // text-overflow: ellipsis;
    // display: -webkit-box;
    // -webkit-line-clamp: 2;
    // line-clamp: 2;
    // -webkit-box-orient: vertical;
  }

  .business-card-v2-enter {
    display: flex;
    align-items: center;
    justify-content: center;
    margin-top: 20px;

    .enter-img {
      width: 28px;
      height: 28px;
      object-fit: contain;
    }
  }
}
</style>
