<template>
  <div class="alert-segment-card">
    <div class="card-header">
      <div class="header-block">
        <span class="header-title">告警类别</span>
        <el-icon class="header-icon" color="#9f9e9e"><ArrowDown /></el-icon>
      </div>
      <div class="header-block">
        <span class="header-title">时间</span>
        <el-icon class="header-icon" color="#9f9e9e"><ArrowDown /></el-icon>
      </div>
    </div>

    <div class="segment-wrapper">
      <div class="segment-labels">
        <div
          v-for="(item,index) in segments"
          :key="item.key"
          class="segment-label"
          :style="{ width: `${100/segments.length}%`,
            textAlign:`${index===0?'left':index===segments.length-1?'right':'center'}`
           }"
        >
          <span class="value">{{item.value}}
            <span style="color:#d0d0d0;font-size:14px">
              -{{ item.valueLabel }}</span>
            </span>
            
        </div>
      </div>

      <div class="segment-bar">
        <div
          v-for="(item) in segments"
          :key="item.key"
          class="segment-block"
          :style="{
            width: `${item.ratio}`,
            background: item.dot,
          }"
        ></div>
      </div>

      <div class="segment-legend">
        <div v-for="(item,index) in segments" :key="`${item.key}-legend`" class="legend-item"
        :style="{
            textAlign:`${index===0?'left':index===segments.length-1?'right':'center'}`}">
          <span class="legend-dot" :style="{ backgroundColor: item.dot }"></span>
          <span class="legend-text">{{ item.label }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { ArrowDown } from '@element-plus/icons-vue'
import { text } from 'stream/consumers'

type Segment = {
  key: string
  label: string
  valueLabel: string
  value: number
  gradient: string
  dot: string
}

const rawSegments: Segment[] = [
  {
    key: 'danger',
    label: '危险',
    valueLabel: '15%',
    value: 45,
    gradient: 'linear-gradient(90deg, #fbb2a8 0%, #f4686d 100%)',
    dot: '#f4686d'
  },
  {
    key: 'warning',
    label: '预警',
    valueLabel: '23%',
    value: 69,
    gradient: 'linear-gradient(90deg, #ffc7a3 0%, #f4955d 100%)',
    dot: '#f4955d'
  },
  {
    key: 'notice',
    label: '注意',
    valueLabel: '1%',
    value: 3,
    gradient: 'linear-gradient(90deg, #f9eea9 0%, #f5d86c 100%)',
    dot: '#f5d86c'
  },
  {
    key: 'normal',
    label: '正常',
    valueLabel: '61%',
    value: 183,
    gradient: 'linear-gradient(90deg, #696663 0%, #696663 100%)',
    dot: '#696663'
  }
]

const segments = computed(() => {
  if (!rawSegments.length) return []

  const base = Math.floor(100 / rawSegments.length)
  const remainder = 100 - base * rawSegments.length

  return rawSegments.map((seg, idx) => ({
    ...seg,
    // 每份均分宽度，末项补足四舍五入误差
    // ratio: idx === rawSegments.length - 1 ? base + remainder : base
    ratio: seg.valueLabel
  }))
})
</script>

<style lang="scss" scoped>
.alert-segment-card {
  width: 100%;
  height: 200px;
  padding: 16px;
  border-radius: 12px;
  background: radial-gradient(circle at 10% 10%, rgba(255, 255, 255, 0.06), transparent 35%),
    radial-gradient(circle at 90% 20%, rgba(255, 255, 255, 0.04), transparent 25%),
    rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(6px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
  display: flex;
  flex-direction: column;
  color: #e9e9e9;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
  font-size: 18px;
  color: #dcdcdc;
  letter-spacing: 0.5px;
}

.header-block {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.header-title {
  // font-weight: 600;
}

.header-icon {
  font-size: 16px;
}

.segment-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
}

.segment-labels {
  display: flex;
  width: 100%;
  padding: 0 4px;
}

.segment-label {
  text-align: center;
  font-size: 18px;
  // font-weight: 600;
  color: #f5f5f5;
  line-height: 1.2;
}

.value {
  font-variant-numeric: tabular-nums;
}

.segment-bar {
  display: flex;
  align-items: center;
  // width: 100%;
  height: 8px;
  border-radius: 8px;
  overflow: hidden;
  background-color: #696663;

  // background: linear-gradient(90deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.02));
  .segment-block{
    border-radius: 8px;
  }
}

.segment-block {
  height: 100%;
}

.segment-legend {
  display: flex;
  gap: 26px;
  // align-items: center;
  padding: 2px 6px 0;
  // justify-content:space-around;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #d0d0d0;
  font-size: 16px;
  width: 100%;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
  box-shadow: 0 0 6px rgba(255, 255, 255, 0.25);
}

.legend-text {
  letter-spacing: 1px;
}
</style>

