<template>
  <div class="section-monitor-root">
    <!-- 顶部操作栏，可按需扩展（如分区筛选、刷新等） -->
    <div class="toolbar flex items-center justify-between mb-4">
      <div class="flex items-center gap-2">
        <el-input v-model="searchText" placeholder="搜索分区" clearable class="!w-240px" />
        <el-button icon="ep:refresh" @click="refreshSections">刷新分区</el-button>
      </div>
      <div>
        <slot name="toolbar-append"></slot>
》      </div>
    </div>

    <!-- 分区筛选控件 -->
    <RegionSearchForm
      :allRegions="regionList"
      @search="handleRegionSearch"
      @reset="handleRegionReset"
      class="mb-4"
    />

    <!-- 分区卡片列表 -->
    <div class="sections-list flex flex-wrap gap-4 justify-start">
      <SectionCard
        v-for="section in filteredSections"
        :key="section.id"
        :section="section"
        :is-selected="selectedSectionId === section.id"
        :width="cardWidth"
        :height="cardHeight"
        @select="handleSelectSection"
        @dblclick="handleSectionDblClick"
        @mouseenter="handleSectionMouseEnter"
        @mouseleave="handleSectionMouseLeave"
      />
    </div>

    <!-- 右侧详情抽屉 -->
    <el-drawer v-model="drawerVisible" title="分区详情" size="480px" direction="rtl">
      <SectionDetail v-if="selectedSection" :section="selectedSection" />
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import SectionCard from './SectionCard.vue'
import SectionDetail from './SectionDetail.vue'
import RegionSearchForm from '@/views/system/region/components/search/RegionSearchForm.vue'

const props = defineProps({
  sections: {
    type: Array,
    default: () => []
  },
  cardWidth: {
    type: Number,
    default: 320
  },
  cardHeight: {
    type: Number,
    default: 180
  }
})

const searchText = ref('')
const drawerVisible = ref(false)
const selectedSectionId = ref<number|string|null>(null)

const filteredSections = computed(() => {
  if (!searchText.value) return props.sections
  return props.sections.filter(s =>
    s.name && s.name.includes(searchText.value)
  )
})

const selectedSection = computed(() =>
  props.sections.find(s => s.id === selectedSectionId.value) || null
)

function handleSelectSection(sectionId: number|string) {
  selectedSectionId.value = sectionId
}
function handleSectionDblClick(sectionId: number|string) {
  selectedSectionId.value = sectionId
  drawerVisible.value = true
}
function handleSectionMouseEnter(sectionId: number|string) {
  // 可扩展：预览、悬浮高亮等
}
function handleSectionMouseLeave(sectionId: number|string) {
  // 可扩展：取消高亮等
}
function refreshSections() {
  // 可扩展：触发父组件/页面刷新sections列表
}

// 区域列表和筛选事件处理
const regionList = ref([]) // 请根据实际数据源赋值
function handleRegionSearch(params) {
  // 根据区域/负责人/状态等筛选分区数据
  // 如需联动 sections 数据刷新，请在此实现
  console.log('RegionSearchForm search:', params)
}
function handleRegionReset() {
  // 重置区域筛选
  console.log('RegionSearchForm reset')
}

onMounted(() => {
  // 可选：初始加载逻辑
})
</script>

<style scoped>
.section-monitor-root {
  min-height: 100vh;
  padding: 16px;
  background: #f9f9fb;
}

.sections-list {
  min-height: 300px;
}
</style>
