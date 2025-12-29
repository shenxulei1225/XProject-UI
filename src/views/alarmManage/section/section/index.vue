<template>
  <div class="section-container">
    <el-card class="box-card">
      <template #header>
        <div class="card-header">
          <span>{{ t('tunnel.section.title') }}</span>
        </div>
      </template>
      
      <!-- 标签页导航 -->
      <el-tabs v-model="activeTab" type="card" @tab-click="handleTabChange">
        <!-- 列表视图 -->
        <el-tab-pane :label="$t('tunnel.section.listView')" name="list">
          <div class="search-container">
            <el-form :inline="true" :model="queryParams" class="demo-form-inline">
              <el-form-item :label="t('tunnel.section.search')">
                <el-input 
                  v-model="queryParams.keyword" 
                  :placeholder="t('tunnel.section.searchPlaceholder')"
                  clearable
                  @keyup.enter="handleQuery"
                >
                  <template #suffix>
                    <el-icon class="el-input__icon">
                      <Search />
                    </el-icon>
                  </template>
                </el-input>
              </el-form-item>
              
              <el-form-item :label="t('tunnel.section.status')">
                <el-select 
                  v-model="queryParams.status" 
                  :placeholder="t('tunnel.section.status')"
                  clearable
                >
                  <el-option
                    v-for="item in statusOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </el-form-item>
              
              <el-form-item>
                <el-button type="primary" :icon="Search" @click="handleQuery">
                  {{ t('common.search') }}
                </el-button>
                <el-button :icon="Refresh" @click="resetQuery">
                  {{ t('common.reset') }}
                </el-button>
              </el-form-item>
            </el-form>
          </div>
          
          <SectionList 
            ref="listViewRef"
            @select="handleSelectSection"
            class="section-view"
          />
        </el-tab-pane>
        
        <!-- 监控视图 -->
        <el-tab-pane :label="$t('tunnel.section.monitorView')" name="monitor">
          <SectionMonitor 
            ref="monitorViewRef"
            @select="handleSelectSectionInMonitor"
            class="section-view"
          />
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import { Search, Refresh } from '@element-plus/icons-vue'
import SectionList from './components/list/index.vue'
import SectionMonitor from './monitor/index.vue'
import type { Section } from './components/types'

const { t } = useI18n()

// 查询参数
const queryParams = ref({
  pageNo: 1,
  pageSize: 10,
  keyword: '',
  status: undefined as number | undefined,
  compartmentId: ''
})

// 加载状态
const loading = ref(false)
// 分区列表
const sectionList = ref<Section[]>([])

// 状态选项
const statusOptions = [
  { value: 0, label: t('tunnel.section.status.normal'), type: 'success' },
  { value: 1, label: t('tunnel.section.status.warning'), type: 'warning' },
  { value: 2, label: t('tunnel.section.status.danger'), type: 'danger' },
  { value: 3, label: t('tunnel.section.status.disabled'), type: 'info' }
]

// 标签页状态
const activeTab = ref('list')

// 组件引用
const listViewRef = ref<InstanceType<typeof SectionList> | null>(null)
const monitorViewRef = ref<InstanceType<typeof SectionMonitor> | null>(null)

// 选中的分区
const selectedSection = ref<Section | null>(null)

// 查询按钮
const handleQuery = () => {
  queryParams.value.pageNo = 1
  // 调用列表组件的搜索方法
  if (listViewRef.value) {
    listViewRef.value.handleSearch()
  }
}

// 重置查询
const resetQuery = () => {
  queryParams.value = {
    pageNo: 1,
    pageSize: 10,
    keyword: '',
    status: undefined,
    compartmentId: ''
  }
  // 调用列表组件的重置方法
  if (listViewRef.value) {
    listViewRef.value.handleReset()
  }
}

// 分页大小改变
const handleSizeChange = (val: number) => {
  queryParams.value.pageSize = val
  queryParams.value.pageNo = 1
  // getList()
}

// 当前页改变
const handleCurrentChange = (val: number) => {
  queryParams.value.pageNo = val
  // getList()
}

// 获取分区列表
const getList = async () => {
  try {
    loading.value = true
    // 这里不需要再调用，因为列表组件会自己处理数据加载
  } catch (error) {
    console.error('获取分区列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 标签页切换
const handleTabChange = (tab: any) => {
  console.log('切换到标签页：', tab.props.name)
  
  // 如果切换到监控视图并且有选中的分区，滚动到该分区
  if (tab.props.name === 'monitor' && selectedSection.value) {
    nextTick(() => {
      if (monitorViewRef.value) {
        monitorViewRef.value.scrollToSection(selectedSection.value.id)
      }
    })
  }
}

// 处理在列表视图中选择分区
const handleSelectSection = (section: Section) => {
  selectedSection.value = section
  
  // 如果当前是监控视图，滚动到选中的分区
  if (activeTab.value === 'monitor' && monitorViewRef.value) {
    monitorViewRef.value.scrollToSection(section.id)
  }
}

// 处理在监控视图中选择分区
const handleSelectSectionInMonitor = (section: Section) => {
  selectedSection.value = section
  
  // 如果当前是列表视图，可以滚动到选中的行
  if (activeTab.value === 'list' && listViewRef.value) {
    // 这里可以添加滚动到列表视图中对应行的逻辑
    console.log('在列表视图中滚动到分区:', section.id)
  }
}

// 初始化加载数据
onMounted(() => {
  // 初始化时不需要加载数据，由列表组件自己处理
})
</script>

<style scoped>


/* 响应式调整 */
@media (width <= 768px) {
  .section-container {
    padding: 10px;
  }
  
  .section-view {
    padding: 10px 0;
  }
}

.section-container {
  display: flex;
  height: 100%;
  padding: 20px;
  background-color: #f0f2f5;
  box-sizing: border-box;
  flex-direction: column;
}

.box-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

:deep(.el-card__body) {
  display: flex;
  padding: 0;
  overflow: hidden;
  flex: 1;
  flex-direction: column;
}

.card-header {
  display: flex;
  padding: 18px 20px;
  font-size: 16px;
  font-weight: bold;
  border-bottom: 1px solid #ebeef5;
  box-sizing: border-box;
  justify-content: space-between;
  align-items: center;
}

.search-container {
  padding: 20px 20px 0;
  background-color: #fff;
  border-bottom: 1px solid #ebeef5;
}

:deep(.el-form--inline .el-form-item) {
  margin-right: 20px;
  margin-bottom: 20px;
}

:deep(.el-tabs) {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

:deep(.el-tabs__content) {
  padding: 0;
  overflow: auto;
  flex: 1;
}

:deep(.el-tab-pane) {
  display: flex;
  height: 100%;
  flex-direction: column;
}

.section-view {
  flex: 1;
  padding: 20px;
  overflow: auto;
  box-sizing: border-box;
}
</style>
