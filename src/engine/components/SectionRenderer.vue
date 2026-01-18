<!--
  区域渲染器组件
  
  根据区域类型渲染不同的内容（统计卡片、图表、列表、树、地图）
  
  @see .kiro/specs/动态业务管理/页面模板引擎/design.md
-->

<script setup lang="ts">
import { computed } from 'vue'
import { ElCard, ElSkeleton, ElAlert, ElButton, ElEmpty } from 'element-plus'
import type { ParsedSectionConfig, SectionData } from '../types'

interface Props {
  /** 区域配置 */
  section: ParsedSectionConfig
  /** 区域数据 */
  data?: SectionData
  /** 加载状态 */
  loading?: boolean
  /** 错误信息 */
  error?: Error | null
}

interface Emits {
  /** 重新加载事件 */
  (e: 'reload'): void
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  error: null
})

const emit = defineEmits<Emits>()

// 处理重新加载
const handleReload = () => {
  emit('reload')
}

// 获取统计卡片数据
const statData = computed(() => props.data?.data as any)

// 获取图表数据
const chartData = computed(() => props.data?.data as any)

// 获取列表数据
const listData = computed(() => props.data?.data as any)

// 获取树数据
const treeData = computed(() => props.data?.data as any)

// 获取地图数据
const mapData = computed(() => props.data?.data as any)
</script>

<template>
  <ElCard class="section-renderer" :header="section.name" shadow="hover">
    <!-- 统计卡片 -->
    <template v-if="section.type === 'stat-card'">
      <ElSkeleton v-if="loading" animated :rows="2" />
      <ElAlert
        v-else-if="error"
        type="error"
        :title="error.message"
        :closable="false"
        show-icon
      >
        <template #default>
          <ElButton type="primary" size="small" @click="handleReload">
            重试
          </ElButton>
        </template>
      </ElAlert>
      <div v-else-if="statData" class="stat-card">
        <div class="stat-card-title">{{ statData.title || section.name }}</div>
        <div class="stat-card-value">
          <span class="value">{{ statData.value || 0 }}</span>
          <span v-if="statData.unit" class="unit">{{ statData.unit }}</span>
        </div>
        <div v-if="statData.trend" class="stat-card-trend">
          <span :class="['trend', statData.trendType || 'up']">
            {{ statData.trend }}
          </span>
        </div>
      </div>
      <ElEmpty v-else description="暂无数据" />
    </template>

    <!-- 图表 -->
    <template v-else-if="section.type === 'chart'">
      <ElSkeleton v-if="loading" animated :rows="4" />
      <ElAlert
        v-else-if="error"
        type="error"
        :title="error.message"
        :closable="false"
        show-icon
      >
        <template #default>
          <ElButton type="primary" size="small" @click="handleReload">
            重试
          </ElButton>
        </template>
      </ElAlert>
      <div v-else-if="chartData" class="chart-container">
        <div class="chart-title">{{ chartData.title || section.name }}</div>
        <div class="chart-placeholder">
          <p>图表组件（需要集成 ECharts 或其他图表库）</p>
          <p>图表类型: {{ chartData.chartType || 'line' }}</p>
        </div>
      </div>
      <ElEmpty v-else description="暂无数据" />
    </template>

    <!-- 列表 -->
    <template v-else-if="section.type === 'list'">
      <ElSkeleton v-if="loading" animated :rows="5" />
      <ElAlert
        v-else-if="error"
        type="error"
        :title="error.message"
        :closable="false"
        show-icon
      >
        <template #default>
          <ElButton type="primary" size="small" @click="handleReload">
            重试
          </ElButton>
        </template>
      </ElAlert>
      <div v-else-if="listData && listData.list && listData.list.length > 0" class="list-container">
        <div class="list-title">{{ listData.title || section.name }}</div>
        <ul class="list-items">
          <li v-for="(item, index) in listData.list" :key="item.id || index" class="list-item">
            <span class="item-name">{{ item.name || '-' }}</span>
            <span v-if="item.status" class="item-status">{{ item.status }}</span>
          </li>
        </ul>
      </div>
      <ElEmpty v-else description="暂无数据" />
    </template>

    <!-- 树 -->
    <template v-else-if="section.type === 'tree'">
      <ElSkeleton v-if="loading" animated :rows="5" />
      <ElAlert
        v-else-if="error"
        type="error"
        :title="error.message"
        :closable="false"
        show-icon
      >
        <template #default>
          <ElButton type="primary" size="small" @click="handleReload">
            重试
          </ElButton>
        </template>
      </ElAlert>
      <div v-else-if="treeData && treeData.treeData && treeData.treeData.length > 0" class="tree-container">
        <div class="tree-title">{{ treeData.title || section.name }}</div>
        <div class="tree-placeholder">
          <p>树形组件（需要集成 el-tree 或其他树组件）</p>
        </div>
      </div>
      <ElEmpty v-else description="暂无数据" />
    </template>

    <!-- 地图 -->
    <template v-else-if="section.type === 'map'">
      <ElSkeleton v-if="loading" animated :rows="4" />
      <ElAlert
        v-else-if="error"
        type="error"
        :title="error.message"
        :closable="false"
        show-icon
      >
        <template #default>
          <ElButton type="primary" size="small" @click="handleReload">
            重试
          </ElButton>
        </template>
      </ElAlert>
      <div v-else-if="mapData" class="map-container">
        <div class="map-title">{{ mapData.title || section.name }}</div>
        <div class="map-placeholder">
          <p>地图组件（需要集成高德地图、百度地图或其他地图库）</p>
          <p>中心点: {{ mapData.center ? mapData.center.join(', ') : '-' }}</p>
          <p>缩放级别: {{ mapData.zoom || '-' }}</p>
        </div>
      </div>
      <ElEmpty v-else description="暂无数据" />
    </template>

    <!-- 不支持的类型 -->
    <template v-else>
      <ElEmpty :description="`不支持的区域类型: ${section.type}`" />
    </template>
  </ElCard>
</template>

<style scoped lang="scss">
.section-renderer {
  height: 100%;
  display: flex;
  flex-direction: column;

  :deep(.el-card__body) {
    flex: 1;
    overflow: auto;
    display: flex;
    flex-direction: column;
  }

  .stat-card {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    padding: 20px;

    .stat-card-title {
      font-size: 14px;
      color: #909399;
      margin-bottom: 12px;
    }

    .stat-card-value {
      font-size: 32px;
      font-weight: 500;
      color: #303133;
      margin-bottom: 8px;

      .unit {
        font-size: 16px;
        margin-left: 4px;
        color: #909399;
      }
    }

    .stat-card-trend {
      font-size: 14px;

      .trend {
        &.up {
          color: #67c23a;
        }

        &.down {
          color: #f56c6c;
        }
      }
    }
  }

  .chart-container,
  .list-container,
  .tree-container,
  .map-container {
    flex: 1;
    display: flex;
    flex-direction: column;

    .chart-title,
    .list-title,
    .tree-title,
    .map-title {
      font-size: 16px;
      font-weight: 500;
      color: #303133;
      margin-bottom: 12px;
    }
  }

  .chart-placeholder,
  .tree-placeholder,
  .map-placeholder {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    color: #909399;
    text-align: center;
  }

  .list-items {
    list-style: none;
    padding: 0;
    margin: 0;

    .list-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px;
      border-bottom: 1px solid #f0f0f0;

      .item-name {
        flex: 1;
      }

      .item-status {
        font-size: 12px;
        color: #909399;
      }
    }
  }
}
</style>
