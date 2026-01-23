<template>
  <el-dialog
    v-model="internalVisible"
    title="选择要复用的视图"
    width="720px"
    :close-on-click-modal="false"
  >
    <el-alert
      type="info"
      :closable="false"
      class="mb-2"
      title="可以从当前业务下已存在的页面中，复用已有视图（工作台），避免重复配置和重复创建分类。"
    />

    <el-table
      v-loading="loading"
      :data="viewOptions"
      height="360"
      border
      size="small"
      style="width: 100%"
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
      <el-table-column prop="viewName" label="视图名称" min-width="140" />
      <el-table-column prop="pageName" label="所属页面" min-width="140" />
      <el-table-column prop="pattern" label="模式" width="80">
        <template #default="{ row }">
          <el-tag size="small">{{ row.pattern }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="categorySystemName" label="分类体系" min-width="120">
        <template #default="{ row }">
          <span v-if="row.topLevelCategoryId">
            {{ row.categorySystemName || '（未命名）' }}
          </span>
          <span v-else class="text-muted">无分类树</span>
        </template>
      </el-table-column>
      <el-table-column prop="leftTreeBusinessType" label="左侧树业务类型" min-width="120">
        <template #default="{ row }">
          {{ row.leftTreeBusinessType || row.businessType }}
        </template>
      </el-table-column>
    </el-table>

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

interface ExistingViewOption {
  /** 视图ID（来自视图配置） */
  id: string
  /** 所属页面菜单ID */
  menuId: number
  /** 所属页面名称 */
  pageName: string
  /** 视图名称 */
  viewName: string
  /** 业务类型 */
  businessType: string
  /** 左侧树业务类型 */
  leftTreeBusinessType?: string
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

// 为了在模板中方便绑定 checkbox，构造一个映射：uniqueKey -> boolean
const selectedIdsSetMap = computed(() => {
  const map: Record<string, boolean> = {}
  for (const v of selectedViewsInternal.value) {
    map[v.uniqueKey] = true
  }
  return map
})

const loadExistingViews = async () => {
  loading.value = true
  try {
    const pageResp = await PageConfigApi.getPageConfigPage({
      pageNo: 1,
      pageSize: 200,
      pageType: 'data_management'
    })
    const list: PageConfigRespVO[] = (pageResp as any)?.list || (pageResp as any)?.data?.list || []

    const bt = props.businessType
    const flattened: ExistingViewOption[] = []

    for (const pc of list) {
      const cfg = (pc.config || {}) as any
      if (bt && cfg.businessType !== bt) continue
      const views = cfg.views || []
      const pageName = cfg.pageName || ''
      const pageBusinessType = cfg.businessType || bt || ''
      views.forEach((v: any, index: number) => {
        const id = String(v.id || `${pc.menuId}-${index}`)
        flattened.push({
          id,
          uniqueKey: `${pc.menuId}-${id}`,
          menuId: pc.menuId,
          pageName,
          viewName: v.name || '',
          businessType: pageBusinessType,
          leftTreeBusinessType: v.leftTreeBusinessType || undefined,
          pattern: (v.pattern || 'A') as any,
          categorySystemName: v.categorySystemName,
          topLevelCategoryId: v.topLevelCategoryId,
          fields: v.fields || cfg.fields || []
        })
      })
    }

    viewOptions.value = flattened
  } catch (error: any) {
    console.error('[ExistingViewSelector] 加载已有视图失败:', error)
    ElMessage.error(error?.message || '加载已有视图失败')
  } finally {
    loading.value = false
  }
}

const handleToggle = (row: ExistingViewOption) => {
  const idx = selectedViewsInternal.value.findIndex(v => v.uniqueKey === row.uniqueKey)
  if (idx >= 0) {
    selectedViewsInternal.value.splice(idx, 1)
  } else {
    selectedViewsInternal.value.push(row)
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
  if (internalVisible.value) {
    loadExistingViews()
  }
})
</script>

<style scoped lang="scss">
.mb-2 {
  margin-bottom: 12px;
}
.text-muted {
  color: #999;
}
</style>

