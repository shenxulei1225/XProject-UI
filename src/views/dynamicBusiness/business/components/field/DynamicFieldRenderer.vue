<template>
  <div class="field-input-wrapper" :class="{ 'has-unit': showUnit && fieldUnit }">
    <!-- 字符串和文本类型 -->
    <template v-if="fieldType === 'STRING' || fieldType === 'TEXT'">
      <el-input
        :model-value="modelValue"
        :type="fieldType === 'TEXT' ? 'textarea' : 'text'"
        :rows="fieldType === 'TEXT' ? 3 : 1"
        :placeholder="placeholder || `请输入${fieldName}`"
        :disabled="disabled"
        :size="size"
        :style="fieldUnit ? 'flex: 1' : 'width: 100%'"
        @update:model-value="handleUpdateValue"
      />
      <span v-if="fieldUnit" class="unit-text" :style="fieldType === 'TEXT' ? 'margin-top: 8px;' : ''">
        {{ fieldUnit }}
      </span>
    </template>

    <!-- 整数和数字类型 -->
    <template v-else-if="fieldType === 'INTEGER' || fieldType === 'NUMBER'">
      <el-input-number
        :model-value="modelValue"
        :precision="0"
        :placeholder="placeholder || `请输入${fieldName}`"
        :disabled="disabled"
        :size="size"
        :style="fieldUnit ? 'flex: 1' : 'width: 100%'"
        @update:model-value="handleUpdateValue"
      />
      <span v-if="fieldUnit" class="unit-text">{{ fieldUnit }}</span>
    </template>

    <!-- 浮点数类型 -->
    <template v-else-if="fieldType === 'FLOAT'">
      <el-input-number
        :model-value="modelValue"
        :precision="2"
        :placeholder="placeholder || `请输入${fieldName}`"
        :disabled="disabled"
        :size="size"
        :style="fieldUnit ? 'flex: 1' : 'width: 100%'"
        @update:model-value="handleUpdateValue"
      />
      <span v-if="fieldUnit" class="unit-text">{{ fieldUnit }}</span>
    </template>

    <!-- 布尔类型 -->
    <template v-else-if="fieldType === 'BOOLEAN'">
      <template v-if="booleanWidget === 'radio'">
        <el-radio-group
          :model-value="booleanModelValue"
          :disabled="disabled"
          @update:model-value="handleUpdateValue"
        >
          <el-radio :label="true">
            {{ booleanTrueText || '开' }}
          </el-radio>
          <el-radio :label="false">
            {{ booleanFalseText || '关' }}
          </el-radio>
        </el-radio-group>
      </template>
      <template v-else>
        <el-switch
          :model-value="booleanModelValue"
          :disabled="disabled"
          :active-text="booleanTrueText || '开'"
          :inactive-text="booleanFalseText || '关'"
          :inline-prompt="!!(booleanTrueText || booleanFalseText)"
          @update:model-value="handleUpdateValue"
        />
      </template>
      <span v-if="fieldUnit" class="unit-text">{{ fieldUnit }}</span>
    </template>

    <!-- 日期类型 -->
    <template v-else-if="fieldType === 'DATE'">
      <el-date-picker
        :model-value="modelValue"
        type="date"
        value-format="YYYY-MM-DD"
        :placeholder="placeholder || `请选择${fieldName}`"
        :disabled="disabled"
        :size="size"
        :style="fieldUnit ? 'flex: 1' : 'width: 100%'"
        @update:model-value="handleUpdateValue"
      />
      <span v-if="fieldUnit" class="unit-text">{{ fieldUnit }}</span>
    </template>

    <!-- 日期时间类型 -->
    <template v-else-if="fieldType === 'DATETIME'">
      <el-date-picker
        :model-value="modelValue"
        type="datetime"
        value-format="YYYY-MM-DD HH:mm:ss"
        :placeholder="placeholder || `请选择${fieldName}`"
        :disabled="disabled"
        :size="size"
        :style="fieldUnit ? 'flex: 1' : 'width: 100%'"
        @update:model-value="handleUpdateValue"
      />
      <span v-if="fieldUnit" class="unit-text">{{ fieldUnit }}</span>
    </template>

    <!-- 枚举类型 -->
    <template v-else-if="fieldType === 'ENUM'">
      <el-select
        :model-value="modelValue"
        :placeholder="placeholder || `请选择${fieldName}`"
        :disabled="disabled"
        :size="size"
        :style="fieldUnit ? 'flex: 1' : 'width: 100%'"
        @update:model-value="handleUpdateValue"
      >
        <el-option
          v-for="option in enumOptions"
          :key="option.value"
          :label="option.label"
          :value="option.value"
        />
      </el-select>
      <span v-if="fieldUnit" class="unit-text">{{ fieldUnit }}</span>
    </template>

    <!-- 单选关联字段（ENTITY_REF）：展示与选择按钮分离，用标签显示名称 -->
    <template v-else-if="fieldType === 'ENTITY_REF'">
      <div class="entity-ref-row">
        <div class="entity-ref-tags">
          <el-tag
            v-if="entityRefSingleId != null && entityRefSingleId !== ''"
            closable
            :disabled="disabled"
            size="default"
            @close="handleClearRefMulti"
          >
            {{ entityRefDisplayText }}
          </el-tag>
          <span v-else class="entity-ref-placeholder">{{ placeholder || '请选择实体' }}</span>
        </div>
        <div class="entity-ref-actions">
          <el-button type="primary" link size="small" :disabled="disabled" @click="handleOpenRefMultiDialog">
            选择
          </el-button>
        </div>
      </div>
    </template>

    <!-- 多选关联字段（ENTITY_REF_MULTI）：展示与选择按钮分离，用标签列表显示名称，选择走弹窗 -->
    <template v-else-if="fieldType === 'ENTITY_REF_MULTI'">
      <div class="entity-ref-row">
        <div class="entity-ref-tags">
          <template v-if="entityRefMultiIds.length > 0">
            <el-tag
              v-for="id in entityRefMultiIds"
              :key="id"
              closable
              :disabled="disabled"
              size="default"
              class="entity-ref-tag"
              @close="handleRemoveEntityRefMulti(id)"
            >
              {{ getEntityRefMultiName(id) }}
            </el-tag>
          </template>
          <span v-else class="entity-ref-placeholder">{{ placeholder || `请选择${fieldName}` }}</span>
        </div>
        <div class="entity-ref-actions">
          <el-button type="primary" link size="small" :disabled="disabled" @click="handleOpenRefMultiDialog">
            选择
          </el-button>
        </div>
      </div>
    </template>

<!-- 批量关联字段（BATCH_ENTITY_REF）： 标签展示 + 独立选择/清空按钮，组可拖拽排序 -->
    <template v-else-if="fieldType === 'BATCH_ENTITY_REF'">
      <!-- 实体录入场景：可编辑分组及实体集合 -->
      <div v-if="props.mode === 'form'" class="batch-entity-ref">
        <draggable
          v-model="batchGroups"
          :disabled="disabled"
          item-key="_groupId"
          ghost-class="batch-entity-ref-ghost"
          chosen-class="batch-entity-ref-chosen"
          drag-class="batch-entity-ref-drag"
          :animation="200"
          handle=".batch-entity-ref-drag-handle"
          class="batch-entity-ref-list"
          :class="{ 'is-disabled': disabled }"
          @end="onBatchGroupsDragEnd"
        >
          <template #item="{ element: group, index }">
            <div class="batch-entity-ref-row">
              <div
                class="batch-entity-ref-drag-handle"
                title="拖拽调整顺序"
              >
                <el-icon><Sort /></el-icon>
              </div>
              <el-input
                v-model="group.label"
                :disabled="disabled"
                size="default"
                class="batch-entity-ref-label"
                placeholder="名称"
                @update:model-value="handleBatchGroupChange"
              />
              <div class="batch-entity-ref-display entity-ref-tags">
                <template v-if="(group.entityIds || []).length > 0">
                  <el-tag
                    v-for="id in (group.entityIds || [])"
                    :key="id"
                    closable
                    :disabled="disabled"
                    size="default"
                    class="entity-ref-tag"
                    @close="handleRemoveBatchGroupEntity(index, id)"
                  >
                    {{ getBatchGroupEntityName(index, id) }}
                  </el-tag>
                </template>
                <span v-else class="entity-ref-placeholder">{{ placeholder || '请选择关联实体' }}</span>
              </div>
              <div class="batch-entity-ref-actions">
                <el-button type="primary" link size="small" :disabled="disabled" @click="handleOpenBatchEntityRefDialog(index)">
                  选择
                </el-button>
                <el-button type="primary" link size="small" :disabled="disabled || (group.entityIds || []).length === 0" @click="handleClearBatchGroupEntities(index)">
                  清空
                </el-button>
              </div>
              <el-button
                v-if="!disabled"
                type="danger"
                link
                size="default"
                class="batch-entity-ref-remove"
                :icon="Delete"
                @click="removeBatchGroup(index)"
              />
            </div>
          </template>
        </draggable>
        <el-button
          v-if="!disabled"
          type="primary"
          link
          size="default"
          class="batch-entity-ref-add"
          :icon="Plus"
          @click="addBatchGroup"
        >
          添加组
        </el-button>
      </div>
      <!-- 其他场景（模型绑定预览等）：只读摘要 -->
      <div v-else class="batch-entity-ref-preview">
        <span v-if="batchGroups.length === 0">未配置</span>
        <span v-else>
          {{ batchGroups.map(g => `${g.label || '未命名分组'}(${(g.entityIds || []).length}项)`).join('；') }}
        </span>
      </div>
    </template>

    <!-- 链接类型 -->
    <template v-else-if="fieldType === 'LINK'">
      <el-input
        :model-value="modelValue"
        :placeholder="placeholder || `请输入${fieldName}地址`"
        :disabled="disabled"
        :size="size"
        style="width: 100%"
        @update:model-value="handleUpdateValue"
      >
        <template #append>
          <el-button
            :disabled="disabled"
            @click="handleOpenLink"
          >
            打开
          </el-button>
        </template>
      </el-input>
    </template>

    <!-- 图片类型（单张） -->
    <template v-else-if="fieldType === 'IMAGE'">
      <UploadImg
        :model-value="modelValue || ''"
        :disabled="disabled"
        @update:model-value="handleUpdateValue"
      />
    </template>

    <!-- 文件上传类型 -->
    <template v-else-if="fieldType === 'UPLOAD'">
      <UploadFile
        :model-value="modelValue || []"
        :disabled="disabled"
        :limit="5"
        @update:model-value="handleUpdateValue"
      />
    </template>

    <!-- 文件类型（旧版，保持兼容） -->
    <template v-else-if="fieldType === 'FILE'">
      <UploadFile
        :model-value="modelValue || []"
        :disabled="disabled"
        :limit="5"
        @update:model-value="handleUpdateValue"
      />
    </template>

    <!-- 坐标位置类型 -->
    <template v-else-if="fieldType === 'COORDINATE'">
      <CoordinateInput
        :model-value="modelValue"
        :disabled="disabled"
        :size="size"
        :placeholder="placeholder || `请选择${fieldName}坐标`"
        :enable-select="props.enableCoordinateSelect"
        @update:model-value="handleUpdateValue"
      />
      <span v-if="fieldUnit" class="unit-text">{{ fieldUnit }}</span>
    </template>

    <!-- REF_Multi 类型：标签展示 + 独立选择按钮（与 ENTITY_REF_MULTI 风格一致） -->
    <template v-else-if="fieldType === 'REF_Multi'">
      <div class="entity-ref-row">
        <div class="entity-ref-tags">
          <template v-if="refMultiIds.length > 0">
            <el-tag
              v-for="id in refMultiIds"
              :key="id"
              closable
              :disabled="disabled"
              size="default"
              class="entity-ref-tag"
              @close="handleRemoveRefMultiId(id)"
            >
              {{ getEntityRefMultiName(id) }}
            </el-tag>
          </template>
          <span v-else class="entity-ref-placeholder">{{ placeholder || '请选择实体' }}</span>
        </div>
        <div class="entity-ref-actions">
          <el-button
            type="primary"
            link
            size="small"
            :disabled="disabled"
            @click="handleOpenRefMultiDialog"
          >
            选择
          </el-button>
        </div>
      </div>
    </template>

    <!-- 其他类型（默认使用输入框） -->
    <template v-else>
      <el-input
        :model-value="modelValue"
        :placeholder="placeholder || `请输入${fieldName}`"
        :disabled="disabled"
        :size="size"
        :style="fieldUnit ? 'flex: 1' : 'width: 100%'"
        @update:model-value="handleUpdateValue"
      />
      <span v-if="fieldUnit" class="unit-text">{{ fieldUnit }}</span>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch, watchEffect } from 'vue'
import { ElMessage } from 'element-plus'
import { Delete, Plus, Sort } from '@element-plus/icons-vue'
import draggable from 'vuedraggable'
import { getFieldUnit, getFieldType, getEnumOptions, getBooleanUiConfig } from './fieldUtils'
import type { DynamicFieldRendererProps } from './types'
import { UploadImg } from '@/components/UploadFile'
import { UploadFile } from '@/components/UploadFile'
import CoordinateInput from './CoordinateInput.vue'

defineOptions({ name: 'DynamicFieldRenderer' })

const props = withDefaults(defineProps<DynamicFieldRendererProps>(), {
  disabled: false,
  size: 'default',
  showUnit: true,
  mode: 'form',
  enableCoordinateSelect: false,
  entityRefOptions: () => [],
  entityRefOptionsLoading: false,
  groupedEntityRefOptions: () => [],
  refMultiSelectedIds: () => [],
  refMultiDisplayText: '',
  entityRefEntityNames: () => ({}),
  batchEntityRefEntityNames: () => ({})
})

const emit = defineEmits(['update:modelValue', 'load-entity-ref-options', 'open-ref-multi-dialog', 'clear-ref-multi'])

// 字段类型
const fieldType = computed(() => getFieldType(props.field))

// ENTITY_REF / ENTITY_REF_MULTI / REF_Multi：自动触发一次 options 加载（用于名称回显 & 选择列表）
const maybeLoadEntityRefOptions = () => {
  const t = fieldType.value
  if (t !== 'ENTITY_REF' && t !== 'ENTITY_REF_MULTI' && t !== 'REF_Multi') return
  // 若父层已在加载/已有分组数据，则不重复触发
  if (props.entityRefOptionsLoading) return
  if ((props.groupedEntityRefOptions || []).length > 0) return
  emit('load-entity-ref-options', props.field)
}

onMounted(() => {
  maybeLoadEntityRefOptions()
})

watchEffect(() => {
  // field / type 变化时也尝试触发（比如切换模型/字段）
  void props.field
  void fieldType.value
  maybeLoadEntityRefOptions()
})

// 字段名称
const fieldName = computed(() => {
  const fieldObj = props.field?.field || props.field
  return fieldObj?.name || '字段'
})

// 字段单位
const fieldUnit = computed(() => {
  if (!props.showUnit) return ''
  return getFieldUnit(props.field)
})

// 枚举选项
const enumOptions = computed(() => getEnumOptions(props.field))

// BOOLEAN：UI 配置
const booleanUiConfig = computed(() => getBooleanUiConfig(props.field))
const booleanWidget = computed(() => (booleanUiConfig.value?.widget || 'switch') as string)
const booleanTrueText = computed(() => (booleanUiConfig.value?.trueText || '').trim())
const booleanFalseText = computed(() => (booleanUiConfig.value?.falseText || '').trim())

// BOOLEAN：确保给组件的值是 boolean
const booleanModelValue = computed<boolean>(() => {
  const v: any = props.modelValue
  if (v === true || v === false) return v
  if (v === null || v === undefined || v === '') return false
  if (typeof v === 'string') {
    const s = v.trim().toLowerCase()
    return s === 'true' || s === '1' || s === 'yes' || s === 'y'
  }
  if (typeof v === 'number') return v === 1
  return !!v
})

type EntityNameMap = Record<number | string, string> | Map<number | string, string>

const isMapLike = (val: unknown): val is Map<any, any> => {
  return !!val && typeof val === 'object' && typeof (val as any).get === 'function'
}



const __dbgEntityNameEnabled = (): boolean => {
  try {
    return (
      (typeof window !== 'undefined' && !!(window as any).__DBG_ENTITY_NAME__) ||
      (typeof localStorage !== 'undefined' && localStorage.getItem('__DBG_ENTITY_NAME__') === '1')
    )
  } catch {
    return false
  }
}

const __dbgEntityNameLog = (...args: any[]) => {
  if (!__dbgEntityNameEnabled()) return
}

// 从「对应业务」名称映射中取实体名称；支持 plain object / Map；取不到返回空串
const tryGetEntityNameFromMap = (
  map: EntityNameMap | undefined,
  id: number | string
): string => {
  if (id == null || id === '') return ''
  if (!map || typeof map !== 'object') return ''

  const tryIds: Array<number | string> = [id, String(id)]
  if (typeof id === 'string' && /^\d+$/.test(id)) {
    tryIds.push(Number(id))
  }

  for (const key of tryIds) {
    const name = isMapLike(map) ? map.get(key) : (map as any)[key]
    __dbgEntityNameLog('tryGetEntityNameFromMap', {
      id,
      tryKey: key,
      mapKind: isMapLike(map) ? 'Map' : 'Object',
      hit: name != null && String(name).trim() !== '',
      name
    })
    if (name != null && String(name).trim() !== '') return String(name)
  }
  return ''
}

// 从 options / groupedOptions 里兜底取名称（ENTITY_REF/ENTITY_REF_MULTI 场景）
const tryGetEntityNameFromOptions = (id: number | string): string => {
  if (id == null || id === '') return ''
  const matchById = (optId: any) => String(optId) === String(id)

  const fromFlat = (props.entityRefOptions || []).find((opt: any) => matchById(opt?.id))
  if (fromFlat) {
    const v = String(fromFlat.displayName || fromFlat.name || '').trim()
    __dbgEntityNameLog('tryGetEntityNameFromOptions:flat-hit', { id, value: v, option: fromFlat })
    return v
  }

  const grouped = props.groupedEntityRefOptions || []
  for (const group of grouped as any[]) {
    const found = (group?.options || []).find((opt: any) => matchById(opt?.id))
    if (found) {
      const v = String(found.displayName || found.name || '').trim()
      __dbgEntityNameLog('tryGetEntityNameFromOptions:group-hit', {
        id,
        value: v,
        groupLabel: group?.label,
        option: found
      })
      return v
    }
  }

  __dbgEntityNameLog('tryGetEntityNameFromOptions:miss', {
    id,
    flatCount: (props.entityRefOptions || []).length,
    groupCount: (props.groupedEntityRefOptions || []).length
  })
  return ''
}

// 统一的名称回显：优先映射，其次 options，最后回退 id
const getEntityDisplayName = (
  map: EntityNameMap | undefined,
  id: number | string
): string => {
  if (id == null || id === '') return ''
  const fromMap = tryGetEntityNameFromMap(map, id)
  if (fromMap) {
    __dbgEntityNameLog('result:fromMap', { id, value: fromMap })
    return fromMap
  }
  const fromOptions = tryGetEntityNameFromOptions(id)
  if (fromOptions) {
    __dbgEntityNameLog('result:fromOptions', { id, value: fromOptions })
    return fromOptions
  }
  const fallback = String(id)
  __dbgEntityNameLog('result:fallback', { id, value: fallback })
  return fallback
}

// ENTITY_REF 当前选中的单个 ID（用于标签展示）
const entityRefSingleId = computed(() => {
  const v = props.modelValue
  if (v == null || v === '') return null
  return Array.isArray(v) ? (v[0] ?? null) : v
})

// ENTITY_REF 显示文本：el-tag 显示对应业务的实体名称
const entityRefDisplayText = computed(() => {
  const id = entityRefSingleId.value
  if (id == null || id === '') return ''
  console.log('entityRefDisplayText', id, props.entityRefEntityNames)
  return getEntityDisplayName(props.entityRefEntityNames as any, id)
})

// ENTITY_REF_MULTI 当前选中的 ID 数组（用于标签列表）
const entityRefMultiIds = computed(() => {
  const v = props.modelValue
  if (!Array.isArray(v)) return v != null && v !== '' ? [v] : []
  return v.filter((id) => id != null && id !== '')
})

// ENTITY_REF_MULTI：el-tag 显示对应业务的实体名称
const getEntityRefMultiName = (id: number | string) => {
  return getEntityDisplayName(props.entityRefEntityNames as any, id)
}

// ENTITY_REF_MULTI：从已选列表中移除一个实体
const handleRemoveEntityRefMulti = (id: number | string) => {
  const ids = entityRefMultiIds.value
  const next = ids.filter((item) => item !== id && String(item) !== String(id))
  emit('update:modelValue', next)
}

// REF_Multi：当前选中的 ID 数组（来自上层传入的 refMultiSelectedIds）
const refMultiIds = computed(() => {
  const v = props.refMultiSelectedIds || []
  if (!Array.isArray(v)) return []
  return v.filter((id) => id != null && id !== '')
})

// REF_Multi：从已选列表中移除一个实体
const handleRemoveRefMultiId = (id: number | string) => {
  const ids = refMultiIds.value
  const next = ids.filter((item) => item !== id && String(item) !== String(id))
  emit('update:modelValue', next)
}

// REF_Multi 显示文本：对应业务的实体名称，或上层传入的 refMultiDisplayText
const getRefMultiDisplayText = computed(() => {
  if (props.refMultiDisplayText) return props.refMultiDisplayText
  const selectedIds = props.refMultiSelectedIds || []
  if (selectedIds.length === 0) return ''
  const names = selectedIds.map((id) => getEntityDisplayName(props.entityRefEntityNames as any, id))
  return names.filter(Boolean).join('，')
})

// 更新值
const handleUpdateValue = (value: any) => {
  emit('update:modelValue', value)
}

// 打开 REF_Multi / 实体选择弹窗（ENTITY_REF、ENTITY_REF_MULTI、BATCH_ENTITY_REF 均用独立按钮触发）
const handleOpenRefMultiDialog = () => {
  emit('open-ref-multi-dialog', props.field)
}

// 清除 REF_Multi 值
const handleClearRefMulti = () => {
  const fieldObj = props.field?.field || props.field
  const fieldId = fieldObj?.id
  if (fieldId) {
    emit('clear-ref-multi', fieldId)
  }
}

// 打开链接
const handleOpenLink = () => {
  if (props.modelValue) {
    const url = String(props.modelValue)
    // 如果链接没有协议，添加 https://
    const finalUrl = url.startsWith('http://') || url.startsWith('https://') 
      ? url 
      : `https://${url}`
    window.open(finalUrl, '_blank')
  }
}

// ========== 批量关联字段（BATCH_ENTITY_REF）相关 ==========

interface BatchEntityGroup {
  label: string
  entityIds: Array<number | string>
  entityNames?: string[]
  /** 前端拖拽用稳定 key，不提交后端 */
  _groupId?: string
}

const parseBatchGroups = (raw: any): BatchEntityGroup[] => {
  if (!raw) return []
  let value = raw
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      value = parsed
    } catch {
      return []
    }
  }
  if (!Array.isArray(value)) return []
  return value.map((item: any, idx: number) => {
    const ids = Array.isArray(item?.entityIds) ? item.entityIds : []
    const names = Array.isArray(item?.entityNames) ? item.entityNames : undefined
    return {
      label: typeof item?.label === 'string' ? item.label : '',
      entityIds: ids,
      entityNames: names,
      _groupId: item?._groupId ?? `g_${idx}_${Date.now()}_${Math.random().toString(36).slice(2)}`
    } as BatchEntityGroup
  })
}

const batchGroups = ref<BatchEntityGroup[]>(parseBatchGroups(props.modelValue))

const ensureAtLeastOneGroup = () => {
  if (!batchGroups.value || batchGroups.value.length === 0) {
    batchGroups.value = [
      {
        label: '',
        entityIds: []
      }
    ]
  }
}

ensureAtLeastOneGroup()

watch(
  () => props.modelValue,
  (val) => {
    batchGroups.value = parseBatchGroups(val)
    ensureAtLeastOneGroup()
  }
)

/** 提交时去掉前端用的 _groupId，只传 label/entityIds/entityNames */
const emitBatchGroupsChange = () => {
  const payload = batchGroups.value.map((g) => ({
    label: g.label,
    entityIds: g.entityIds ?? [],
    entityNames: g.entityNames
  }))
  emit('update:modelValue', payload)
}

const onBatchGroupsDragEnd = () => {
  emitBatchGroupsChange()
}

const addBatchGroup = () => {
  batchGroups.value.push({
    label: '',
    entityIds: [],
    _groupId: `g_${Date.now()}_${Math.random().toString(36).slice(2)}`
  })
  emitBatchGroupsChange()
}

const removeBatchGroup = (index: number) => {
  if (index < 0 || index >= batchGroups.value.length) return
  if (batchGroups.value.length <= 1) {
    ElMessage.warning('至少需要保留一个分组')
    return
  }
  batchGroups.value.splice(index, 1)
  emitBatchGroupsChange()
}

const handleBatchGroupChange = () => {
  emitBatchGroupsChange()
}

// 打开实体选择弹窗（与 ENTITY_REF / REF_Multi 一致），第二参为分组下标（仅 BATCH_ENTITY_REF）
const handleOpenBatchEntityRefDialog = (groupIndex: number) => {
  emit('open-ref-multi-dialog', props.field, groupIndex)
}

// 清空某分组的已选实体
const handleClearBatchGroupEntities = (index: number) => {
  if (index >= 0 && index < batchGroups.value.length) {
    batchGroups.value[index].entityIds = []
    emitBatchGroupsChange()
  }
}

// BATCH_ENTITY_REF：el-tag 显示对应业务的实体名称
// 优先使用分组内 entityNames（与 entityIds 同序），其次使用上层映射，最后回退 id
const getBatchGroupEntityName = (groupIndex: number, id: number | string) => {
  const group = batchGroups.value?.[groupIndex]
  const ids = group?.entityIds || []
  const idx = ids.findIndex((x) => String(x) === String(id))
  const inlineName = idx >= 0 ? group?.entityNames?.[idx] : undefined
  if (inlineName != null && String(inlineName).trim() !== '') return String(inlineName)
  return getEntityDisplayName(props.batchEntityRefEntityNames as any, id)
}

// BATCH_ENTITY_REF：从某分组中移除一个实体
const handleRemoveBatchGroupEntity = (groupIndex: number, id: number | string) => {
  if (groupIndex < 0 || groupIndex >= batchGroups.value.length) return
  const group = batchGroups.value[groupIndex]
  if (!group.entityIds) return
  group.entityIds = group.entityIds.filter((item) => item !== id && String(item) !== String(id))
  emitBatchGroupsChange()
}

</script>

<style scoped lang="scss">
.field-input-wrapper {
  width: 100%;
  
  &.has-unit {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  .unit-text {
    font-size: 14px;
    color: #606266;
    white-space: nowrap;
    flex-shrink: 0;
  }
}

/* ENTITY_REF / ENTITY_REF_MULTI：展示与选择按钮分离 */
.entity-ref-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 32px;
}

.entity-ref-tags {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.entity-ref-placeholder {
  font-size: 14px;
  color: #c0c4cc;
}

.entity-ref-actions {
  flex-shrink: 0;
}

.batch-entity-ref {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.batch-entity-ref-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.batch-entity-ref-label {
  flex: 0 0 140px;
}

.batch-entity-ref-display {
  flex: 1;
  min-width: 0;
}

.batch-entity-ref-actions {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 4px;
}

.batch-entity-ref-remove {
  flex: 0 0 auto;
}

.batch-entity-ref-add {
  padding-left: 0;
}

.batch-entity-ref-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.batch-entity-ref-drag-handle {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  color: var(--el-text-color-placeholder);
  cursor: grab;
  &:active {
    cursor: grabbing;
  }
  .batch-entity-ref-chosen &,
  .batch-entity-ref-drag & {
    cursor: grabbing;
  }
  .batch-entity-ref-list.is-disabled & {
    cursor: default;
    opacity: 0.5;
  }
}

.batch-entity-ref-ghost {
  opacity: 0.5;
}

.batch-entity-ref-chosen .batch-entity-ref-row {
  background-color: var(--el-fill-color-light);
}

.batch-entity-ref-drag .batch-entity-ref-row {
  box-shadow: var(--el-box-shadow-light);
}

.batch-entity-ref-preview {
  font-size: 13px;
  color: #606266;
}
</style>
