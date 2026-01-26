<template>
  <el-dialog
    v-model="internalVisible"
    title="选择视图和业务对象"
    width="900px"
    :close-on-click-modal="false"
  >
    <el-alert
      type="info"
      :closable="false"
      class="mb-2"
      title="可以从所有业务类型中复用已有视图（工作台），并为每个视图选择右侧显示的业务对象。"
    />

    <el-table
      v-loading="loading"
      :data="viewOptions"
      height="360"
      border
      size="small"
      style="width: 100%"
      :span-method="handleSpanMethod"
    >
      <el-table-column
        width="60"
        align="center"
      >
        <template #default="{ row }">
          <el-checkbox
            v-model="selectedIdsSetMap[row.uniqueKey]"
            @change="handleToggle(row)"
          />
        </template>
      </el-table-column>
      <el-table-column prop="pageName" label="所属页面" min-width="120" />
      <el-table-column prop="viewName" label="视图名称" min-width="120" />
      <el-table-column prop="businessType" label="来源业务" width="100">
        <template #default="{ row }">
          <el-tag size="small" type="info">{{ row.businessType }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="pattern" label="模式" width="70">
        <template #default="{ row }">
          <el-tag size="small">{{ row.pattern }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="categorySystemName" label="分类体系" min-width="100">
        <template #default="{ row }">
          <span v-if="row.topLevelCategoryId">
            {{ row.categorySystemName || '（未命名）' }}
          </span>
          <span v-else class="text-muted">无分类树</span>
        </template>
      </el-table-column>
      <el-table-column prop="leftTreeBusinessType" label="左侧树业务类型" min-width="110">
        <template #default="{ row }">
          <span v-if="row.leftTreeBusinessType">{{ row.leftTreeBusinessType }}</span>
          <span v-else-if="row.businessType">{{ row.businessType }}</span>
          <span v-else class="text-muted">（未设置）</span>
        </template>
      </el-table-column>
    </el-table>

    <!-- 业务对象映射区域 -->
    <div v-if="selectedViewsInternal.length > 0" class="business-object-mapping mt-3">
      <el-divider content-position="left">
        <span class="section-title">为每个视图选择右侧业务对象</span>
      </el-divider>
      <div class="mapping-list">
        <div
          v-for="(view, index) in selectedViewsInternal"
          :key="view.uniqueKey"
          class="mapping-item"
        >
          <span class="view-name">{{ view.viewName }}</span>
          <el-select
            :model-value="view.rightContentBusinessType"
            @update:model-value="(val) => updateViewRightContentBusinessType(index, val)"
            placeholder="选择业务对象"
            size="small"
            style="width: 200px; margin-left: 12px;"
            filterable
            :loading="businessTypesLoading"
          >
            <el-option
              v-for="type in businessTypes"
              :key="type.value"
              :label="type.label"
              :value="type.value"
            />
          </el-select>
          <span class="hint-text">
            （默认：{{ view.rightContentBusinessType || view.leftTreeBusinessType || view.businessType || '未设置' }}）
          </span>
        </div>
      </div>
    </div>

    <template #footer>
      <span class="dialog-footer">
        <el-button @click="handleCancel">取消</el-button>
        <el-button
          type="primary"
          :disabled="selectedViewsInternal.length === 0"
          @click="handleConfirm"
        >
          下一步（已选择 {{ selectedViewsInternal.length }} 个视图）
        </el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { PageConfigApi, type PageConfigRespVO } from '@/api/system/pageConfig'
import { BusinessTypeApi, type BusinessTypeRespVO } from '@/api/system/businessType'

interface ExistingViewOption {
  /** 视图ID（来自视图配置） */
  id: string
  /** 所属页面菜单ID */
  menuId: number
  /** 所属页面名称 */
  pageName: string
  /** 视图名称 */
  viewName: string
  /** 业务类型（视图来源业务） */
  businessType: string
  /** 左侧树业务类型 */
  leftTreeBusinessType?: string
  /** 右侧内容业务类型（用户选择的右侧业务对象） */
  rightContentBusinessType?: string
  /** 模式 */
  pattern: 'A' | 'B' | 'C' | 'D'
  /** 分类体系名称 */
  categorySystemName?: string
  /** 顶级分类ID */
  topLevelCategoryId?: number | string | null
  /** 字段列表 */
  fields?: string[]
  /** 内部唯一键：用于复选框映射 */
  uniqueKey: string
}

const props = defineProps<{
  modelValue: boolean
  /** 当前业务类型编码，例如 task/equipment */
  businessType?: string
  /** 编辑模式时需要排除的菜单ID（当前页面的 menuId） */
  excludeMenuId?: number | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'confirm', views: ExistingViewOption[]): void
}>()

const internalVisible = computed({
  get: () => props.modelValue,
  set: v => emit('update:modelValue', v)
})

const loading = ref(false)
const viewOptions = ref<ExistingViewOption[]>([])
const selectedViewsInternal = ref<ExistingViewOption[]>([])

// 业务类型选项
const businessTypes = ref<{ label: string; value: string }[]>([])
const businessTypesLoading = ref(false)

// 为了在模板中方便绑定 checkbox，构造一个映射：uniqueKey -> boolean
const selectedIdsSetMap = computed(() => {
  const map: Record<string, boolean> = {}
  for (const v of selectedViewsInternal.value) {
    map[v.uniqueKey] = true
  }
  return map
})

/**
 * 计算每个 pageName 的合并信息
 * 返回一个 Map，key 是行索引，value 是该行应该合并的行数
 */
const pageNameSpanMap = computed(() => {
  const map = new Map<number, number>()
  const data = viewOptions.value
  
  if (data.length === 0) {
    return map
  }
  
  let currentPageName = data[0].pageName
  let startIndex = 0
  
  for (let i = 1; i < data.length; i++) {
    if (data[i].pageName !== currentPageName) {
      // 当前 pageName 组结束，记录合并行数
      const rowspan = i - startIndex
      map.set(startIndex, rowspan)
      
      // 开始新的 pageName 组
      currentPageName = data[i].pageName
      startIndex = i
    }
  }
  
  // 处理最后一组
  const lastRowspan = data.length - startIndex
  map.set(startIndex, lastRowspan)
  
  return map
})

/**
 * 表格单元格合并方法
 * Element Plus 的 span-method 返回格式：[rowspan, colspan]
 */
const handleSpanMethod = ({ rowIndex, columnIndex }: any): [number, number] => {
  // 所属页面列（columnIndex === 1）需要合并
  if (columnIndex === 1) {
    const rowspan = pageNameSpanMap.value.get(rowIndex)
    if (rowspan !== undefined) {
      return [rowspan, 1]
    }
    return [0, 0]
  }
  
  // 其他列正常显示
  return [1, 1]
}

const loadExistingViews = async () => {
  loading.value = true
  try {
    const pageResp = await PageConfigApi.getPageConfigPage({
      pageNo: 1,
      pageSize: 200,
      pageType: 'data_management'
    })
    const list: PageConfigRespVO[] = (pageResp as any)?.list || (pageResp as any)?.data?.list || []

    // 移除业务类型过滤，显示所有业务类型的视图（支持跨业务类型共享）
    const flattened: ExistingViewOption[] = []

    for (const pc of list) {
      // 编辑模式：排除当前页面的视图
      if (props.excludeMenuId && pc.menuId === props.excludeMenuId) {
        console.log('[ExistingViewSelector] 排除当前页面的视图:', {
          menuId: pc.menuId,
          pageName: (pc.config as any)?.pageName
        })
        continue
      }
      
      const cfg = (pc.config || {}) as any
      console.log('[ExistingViewSelector] 配置----->>:', {
        cfg
      })
      // 移除业务类型过滤：if (bt && cfg.businessType !== bt) continue
      const views = cfg.views || []
      const pageName = cfg.pageName || ''
      const pageBusinessType = cfg.businessType || ''
      views.forEach((v: any, index: number) => {
        const id = String(v.id || `${pc.menuId}-${index}`)
        
        // "来源业务"字段仅用于展示，不作为业务类型的兜底值
        // 优先使用视图级别的业务类型用于展示，如果都没有则使用页面级别的 businessType（仅展示）
        const viewBusinessType = v.rightContentBusinessType || v.leftTreeBusinessType || pageBusinessType
        
        flattened.push({
          id,
          uniqueKey: `${pc.menuId}-${id}`,
          menuId: pc.menuId,
          pageName,
          viewName: v.name || '',
          businessType: viewBusinessType, // 仅用于展示，帮助用户了解视图来源
          leftTreeBusinessType: v.leftTreeBusinessType || undefined, // 只使用视图级别的业务类型，不兜底
          rightContentBusinessType: v.rightContentBusinessType || undefined, // 只使用视图级别的业务类型，不兜底
          pattern: (v.pattern || 'A') as any,
          categorySystemName: v.categorySystemName,
          topLevelCategoryId: v.topLevelCategoryId,
          fields: v.fields || cfg.fields || []
        })
      })
    }

    // 添加验证：检查 businessType 是否有效，并记录警告
    flattened.forEach((view) => {
      if (!view.businessType || view.businessType.trim() === '') {
        console.warn('[ExistingViewSelector] ⚠️ 视图缺少 businessType:', {
          viewName: view.viewName,
          pageName: view.pageName,
          menuId: view.menuId,
          viewId: view.id,
          leftTreeBusinessType: view.leftTreeBusinessType,
          rightContentBusinessType: view.rightContentBusinessType,
          suggestion: '建议检查页面配置的 businessType 字段'
        })
        // 如果视图级别的业务类型也没有，标记为需要修复
        if (!view.leftTreeBusinessType && !view.rightContentBusinessType) {
          console.error('[ExistingViewSelector] ❌ 视图缺少所有业务类型信息，可能影响复用:', {
            viewName: view.viewName,
            pageName: view.pageName,
            menuId: view.menuId
          })
        }
      }
    })

    viewOptions.value = flattened
    console.log('[ExistingViewSelector] 视图选项----->>:', {
      viewOptions: viewOptions.value
    })
  } catch (error: any) {
    console.error('[ExistingViewSelector] 加载已有视图失败:', error)
    ElMessage.error(error?.message || '加载已有视图失败')
  } finally {
    loading.value = false
  }
}

/**
 * 加载业务类型列表
 */
const loadBusinessTypes = async () => {
  businessTypesLoading.value = true
  try {
    const list: BusinessTypeRespVO[] = await BusinessTypeApi.getList()
    businessTypes.value = list.map(item => ({
      label: item.label,
      value: item.value
    }))
  } catch (error) {
    console.error('[ExistingViewSelector] 加载业务类型列表失败:', error)
    ElMessage.error('加载业务类型列表失败')
  } finally {
    businessTypesLoading.value = false
  }
}

const handleToggle = (row: ExistingViewOption) => {
  const idx = selectedViewsInternal.value.findIndex(v => v.uniqueKey === row.uniqueKey)
  if (idx >= 0) {
    selectedViewsInternal.value.splice(idx, 1)
  } else {
    // 添加时，如果 rightContentBusinessType 未设置，使用 leftTreeBusinessType 或留空
    // 修复：不使用 businessType 作为默认值，避免跨业务视图的业务类型错误
    const viewToAdd = { ...row }
    if (!viewToAdd.rightContentBusinessType) {
      // 优先使用 leftTreeBusinessType，如果也没有则留空（让用户手动选择）
      viewToAdd.rightContentBusinessType = row.leftTreeBusinessType || undefined
    }
    selectedViewsInternal.value.push(viewToAdd)
  }
}

/**
 * 更新视图的右侧业务对象
 */
const updateViewRightContentBusinessType = (index: number, value: string) => {
  if (index >= 0 && index < selectedViewsInternal.value.length) {
    selectedViewsInternal.value[index].rightContentBusinessType = value
  }
}

const handleCancel = () => {
  internalVisible.value = false
}

const handleConfirm = () => {
  emit('confirm', selectedViewsInternal.value.slice())
  internalVisible.value = false
}

watch(
  () => internalVisible.value,
  (visible) => {
    if (visible) {
      // 每次打开时重新加载，保持数据最新
      selectedViewsInternal.value = []
      loadExistingViews()
    }
  }
)

onMounted(() => {
  // 加载业务类型列表
  loadBusinessTypes()
  if (internalVisible.value) {
    loadExistingViews()
  }
})
</script>

<style scoped lang="scss">
.mb-2 {
  margin-bottom: 12px;
}
.mt-3 {
  margin-top: 16px;
}
.text-muted {
  color: #999;
}

.business-object-mapping {
  .section-title {
    font-weight: 500;
    font-size: 14px;
  }

  .mapping-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 12px;
    background-color: #f5f7fa;
    border-radius: 4px;
  }

  .mapping-item {
    display: flex;
    align-items: center;
    padding: 8px;
    background-color: #fff;
    border-radius: 4px;
    border: 1px solid #e4e7ed;

    .view-name {
      font-weight: 500;
      min-width: 120px;
      color: #303133;
    }

    .hint-text {
      margin-left: 8px;
      font-size: 12px;
      color: #909399;
    }
  }
}
</style>

