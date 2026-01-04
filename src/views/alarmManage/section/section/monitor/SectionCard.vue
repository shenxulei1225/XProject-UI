<template>
  <div
    class="section-card"
    :class="{ 'is-selected': isSelected, 'is-warning': isWarning, 'is-danger': isDanger }"
    :style="{ width: `${width}px`, height: `${height}px` }"
    @click="handleClick"
    @dblclick="handleDoubleClick"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
  >
    <div class="section-card__header">
      <div class="section-card__title">{{ section.name }}</div>
      <el-tag size="small" :type="statusType" effect="dark">
        {{ statusText }}
      </el-tag>
    </div>

    <div class="section-card__body">
      <div class="section-card__info">
        <div class="section-card__info-item">
          <el-icon><Location /></el-icon>
          <span>{{ section.startPoint }} - {{ section.endPoint }}</span>
        </div>
        <div class="section-card__info-item">
          <el-icon><Connection /></el-icon>
          <span>{{ section.length }} m</span>
        </div>
      </div>

      <div class="section-card__metrics">
        <div class="section-card__metric">
          <el-icon><Sunny /></el-icon>
          <span>{{ section.temperature || '--' }}°C</span>
        </div>
        <div class="section-card__metric">
          <el-icon><WaterDrop /></el-icon>
          <span>{{ section.humidity || '--' }}%</span>
        </div>
        <div class="section-card__metric">
          <el-icon><WindPower /></el-icon>
          <span>{{ section.o2Level ? section.o2Level.toFixed(1) : '--' }}%</span>
        </div>
        <div class="section-card__metric">
          <el-icon><Warning /></el-icon>
          <span>{{ section.co2Level ? section.co2Level.toFixed(1) : '--' }}%</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  Location,
  Connection,
  Sunny,
  Umbrella as WaterDrop,
  WindPower,
  Warning
} from '@element-plus/icons-vue'
import type { Section } from '../components/types'

const props = defineProps<{
  section: Section
  isSelected?: boolean
  width?: number
  height?: number
}>()

const emit = defineEmits<{
  (e: 'select', section: Section): void
  (e: 'dblclick', section: Section): void
  (e: 'mouseenter', section: Section): void
  (e: 'mouseleave', section: Section): void
}>()

const { t } = useI18n()

// 状态类型
const statusType = computed(() => {
  const types = ['success', 'warning', 'danger', 'info']
  return types[props.section.status] || 'info'
})

// 状态文本
const statusText = computed(() => {
  const statusMap = [
    t('tunnel.section.status.normal'),
    t('tunnel.section.status.warning'),
    t('tunnel.section.status.danger'),
    t('tunnel.section.status.disabled')
  ]
  return statusMap[props.section.status] || '--'
})

// 是否警告状态
const isWarning = computed(() => props.section.status === 1)

// 是否危险状态
const isDanger = computed(() => props.section.status === 2)

// 处理点击
const handleClick = () => {
  emit('select', props.section)
}

// 处理双击
const handleDoubleClick = () => {
  emit('dblclick', props.section)
}

// 处理鼠标移入
const handleMouseEnter = () => {
  emit('mouseenter', props.section)
}

// 处理鼠标移出
const handleMouseLeave = () => {
  emit('mouseleave', props.section)
}
</script>

<style scoped>
.section-card {
  position: relative;
  display: flex;
  padding: 12px;
  margin: 8px;
  overflow: hidden;
  cursor: pointer;
  background-color: var(--el-bg-color);
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgb(0 0 0 / 10%);
  transition: all 0.3s ease;
  flex-direction: column;
}

.section-card:hover {
  border-color: var(--el-color-primary);
  transform: translateY(-2px);
  box-shadow: 0 4px 16px 0 rgb(0 0 0 / 15%);
}

.section-card.is-selected {
  border: 2px solid var(--el-color-primary);
  box-shadow: 0 0 0 2px var(--el-color-primary-light-5);
}

.section-card.is-warning {
  border-left: 4px solid var(--el-color-warning);
}

.section-card.is-danger {
  border-left: 4px solid var(--el-color-danger);
}

.section-card__header {
  display: flex;
  padding-bottom: 8px;
  margin-bottom: 12px;
  border-bottom: 1px dashed var(--el-border-color);
  justify-content: space-between;
  align-items: center;
}

.section-card__title {
  margin-right: 8px;
  overflow: hidden;
  font-size: 14px;
  font-weight: bold;
  color: var(--el-text-color-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.section-card__body {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.section-card__info {
  margin-bottom: 12px;
}

.section-card__info-item {
  display: flex;
  margin-bottom: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  align-items: center;
}

.section-card__info-item .el-icon {
  margin-right: 4px;
  font-size: 14px;
}

.section-card__metrics {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: auto;
}

.section-card__metric {
  display: flex;
  align-items: center;
  font-size: 12px;
}

.section-card__metric .el-icon {
  margin-right: 4px;
  font-size: 14px;
}
</style>
