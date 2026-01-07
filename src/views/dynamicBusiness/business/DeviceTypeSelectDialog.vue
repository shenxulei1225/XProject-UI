<template>
  <el-dialog
    v-model="dialogVisible"
    title="选择设备模型"
    width="50%"
    class="device-type-dialog"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div class="device-type-select-content">
      <!-- 已有模型 -->
       <el-button type="primary" :icon="Plus" @click="handleSelectType('custom')" style="margin-bottom: 10px;">创建模型</el-button>
      <div class="type-section" >
        <div class="section-title-wrapper">
          <span class="section-title">已有模型</span>
          <el-input
            v-model="searchKeyword"
            placeholder="搜索模型"
            clearable
            class="search-input"
            style="width: 200px; margin-left: 12px;"
            :prefix-icon="Search"
          />
        </div>
        <div class="type-options-wrapper">
          <div class="type-options" v-if="filteredExistingTypes.length > 0">
            <div
              v-for="(type,index) in filteredExistingTypes"
              :key="type.value"
            >
            <el-popover
              placement="bottom-start"
              :width="420"
              trigger="hover"
              :show-after="200"
              :hide-after="120"
              :offset="8"
              :teleported="true"
              popper-class="device-type-preview-popper"
              @show="handlePreviewShow(type)"
              @hide="handlePreviewHide"
            >
              <template #reference>
                <div
                  class="type-option-card"
                  :class="{ active: selectedType === type.value }"
                  @click="handleSelectType(type.value)"
                >
                  <div
                    v-if="index === 0"
                    class="builtin-badge"
                  >
                    系统内置
                  </div>
                  <el-icon class="type-icon" :size="40">
                    <component :is="Document" />
                  </el-icon>
                  <div class="type-label">{{ type.label }}</div>
                  <div class="type-subtitle">鼠标悬浮查看预览</div>
                </div>
              </template>

              <div
                class="model-preview-popover"
                v-if="hoverPreview.nodeId === type.value"
                v-loading="hoverPreview.loading"
                element-loading-text="加载字段中..."
              >
                <el-card class="model-preview-card" shadow="always">
                  <template #header>
                    <div class="preview-header">
                      <div class="preview-title">
                        <!-- <el-tag size="small" type="info">模型</el-tag> -->
                         模型名-
                        <span class="preview-name">{{ type.label }}</span>
                      </div>
                      <!-- <span class="preview-subtitle">{{ type.subtitle || '字段预览' }}</span> -->
                    </div>
                  </template>
                  <div class="preview-body">
                    <el-form
                      v-if="hoverPreview.fields.length"
                      label-width="110px"
                      size="small"
                      class="preview-form"
                    >
                      <el-form-item
                        v-for="field in hoverPreview.fields"
                        :key="field.id"
                        :label="field.name || field.fieldName || '未命名字段'"
                        class="preview-form-item"
                      >
                        <div class="preview-field-control">
                          <el-switch
                            v-if="getPreviewFieldType(field) === 'BOOLEAN'"
                            :model-value="field.previewValue ?? false"
                            disabled
                          />
                          <el-input-number
                            v-else-if="['INTEGER', 'FLOAT', 'NUMBER'].includes(getPreviewFieldType(field))"
                            :model-value="field.previewValue ?? null"
                            :controls="false"
                            disabled
                            style="width: 100%;"
                          />
                          <el-date-picker
                            v-else-if="getPreviewFieldType(field) === 'DATE'"
                            type="date"
                            :model-value="field.previewValue || null"
                            placeholder="日期"
                            disabled
                            style="width: 100%;"
                          />
                          <el-date-picker
                            v-else-if="getPreviewFieldType(field) === 'DATETIME'"
                            type="datetime"
                            :model-value="field.previewValue || null"
                            placeholder="日期时间"
                            disabled
                            style="width: 100%;"
                          />
                          <el-select
                            v-else-if="getPreviewFieldType(field) === 'ENUM'"
                            :model-value="field.previewValue"
                            disabled
                            style="width: 100%;"
                          >
                            <el-option
                              v-for="option in getPreviewEnumOptions(field)"
                              :key="option.value"
                              :label="option.label"
                              :value="option.value"
                            />
                          </el-select>
                          <el-input
                            v-else
                            :model-value="field.previewValue ?? ''"
                            disabled
                          />
                          <span class="field-unit" v-if="getPreviewFieldUnit(field)">
                            {{ getPreviewFieldUnit(field) }}
                          </span>
                        </div>
                        <div class="field-desc" v-if="field.description">
                          {{ field.description }}
                        </div>
                      </el-form-item>
                    </el-form>
                    <el-empty
                      v-else
                      description="暂无字段"
                      :image-size="80"
                    />
                  </div>
                </el-card>
              </div>
            </el-popover>
            </div>
          </div>
          <div class="type-options-empty" v-else>
            <el-empty description="暂无模型 点击上方创建按钮" :image-size="100" />
          </div>
        </div>
      </div>

      <!-- 创建新模型 -->
      <!-- <div class="type-section">
        <div class="section-title">新建模型:</div>
        <div class="type-options">
          <div
            class="type-option-card"
            :class="{ active: selectedType === 'custom' }"
            @click="handleSelectType('custom')"
          >
            <el-icon class="type-icon" :size="40">
              <Edit />
            </el-icon>
            <div class="type-label">自定义</div>
            <div class="type-subtitle">新建模型</div>
          </div>
        </div>
      </div> -->
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleCancel">取消</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, reactive } from 'vue'
import { Document, Plus, Search } from '@element-plus/icons-vue'
import * as BusinessModelApi from '@/api/businessModels'
import { getModelFields } from '@/api/businessModels'

defineOptions({ name: 'DeviceTypeSelectDialog' })

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: undefined
  },
  // 当前业务类型编码，用于按业务类型加载模型列表
  businessTypeCode: {
    type: [String, Number],
    default: ''
  }
})

const emit = defineEmits(['update:modelValue', 'select', 'cancel'])

const internalVisible = ref(false)

const dialogVisible = computed({
  get: () => props.modelValue !== undefined ? props.modelValue : internalVisible.value,
  set: (val) => {
    if (props.modelValue !== undefined) {
      emit('update:modelValue', val)
    } else {
      internalVisible.value = val
    }
  }
})

const selectedType = ref<string | number | null>(null)

// 搜索关键词
const searchKeyword = ref('')

// 已有模型选项（按当前业务类型动态加载）
const existingTypes = ref<
  Array<{
    value: string | number
    label: string
    subtitle?: string
    icon?: any
  }>
>([])

// 过滤后的模型列表
const filteredExistingTypes = computed(() => {
  if (!searchKeyword.value.trim()) {
    return existingTypes.value
  }
  const keyword = searchKeyword.value.trim().toLowerCase()
  return existingTypes.value.filter(type => 
    type.label.toLowerCase().includes(keyword)
  )
})

// 悬浮预览
const hoverPreview = reactive({
  nodeId: null as string | number | null,
  loading: false,
  fields: [] as any[]
})
const previewFieldsCache = reactive<Record<string | number, any[]>>({})

const getPreviewFieldType = (field: any) => {
  return field.type || field.field?.type || 'STRING'
}

const getPreviewEnumOptions = (field: any) => {
  const f = field.field || field
  if (f.type !== 'ENUM') return []
  if (Array.isArray(f.options)) return f.options
  if (typeof f.options === 'string') {
    try {
      return JSON.parse(f.options)
    } catch (e) {
      console.warn('解析枚举选项失败', e)
    }
  }
  return []
}

const getPreviewFieldUnit = (field: any) => {
  const f = field.field || field
  const unit = f?.unit
  if (!unit) return ''
  if (typeof unit === 'object') {
    return unit.label || unit.value || unit.name || ''
  }
  return unit
}

const getPreviewFieldValue = (field: any) => {
  if (field.previewValue !== undefined) return field.previewValue
  if (field.defaultValue !== undefined && field.defaultValue !== null) {
    return field.defaultValue
  }
  const fieldType = getPreviewFieldType(field)
  switch (fieldType) {
    case 'BOOLEAN':
      return false
    case 'INTEGER':
    case 'FLOAT':
    case 'NUMBER':
      return null
    case 'DATE':
    case 'DATETIME':
      return null
    case 'ENUM': {
      const opts = getPreviewEnumOptions(field)
      return opts.length ? opts[0].value : ''
    }
    default:
      return ''
  }
}

const normalizePreviewField = (item: any) => {
  const field = item.field || item
  const fieldConfig: any = {
    id: field.id,
    name: field.name || field.fieldName || '未命名字段',
    type: field.type,
    description: field.description || item.description || '',
    required: item.required || false
  }
  fieldConfig.previewValue = getPreviewFieldValue(fieldConfig)
  return fieldConfig
}

// 加载当前业务类型下的模型列表
const loadExistingTypes = async (businessTypeCode: string | number) => {
  if (!businessTypeCode) {
    existingTypes.value = []
    return
  }
  try {
    const params = {
      businessTypeCode
    }
    const res = await BusinessModelApi.getBusinessModelList(params)
    const list =
      (Array.isArray(res) && res) ||
      res?.list ||
      res?.records ||
      res?.data ||
      []

    existingTypes.value = list.map((item: any) => ({
      value: item.id ?? item.value,
      label: item.name ?? item.label,
      subtitle: item.isSystem ? '系统Model' : '业务模型',
      icon: Document
    }))
  } catch (error) {
    console.error('加载模型列表失败', error)
    existingTypes.value = []
  }
}

// 监听业务类型变化，实时加载对应的模型列表
watch(
  () => props.businessTypeCode,
  (val) => {
    if (val !== undefined && val !== null && val !== '') {
      loadExistingTypes(val)
    } else {
      existingTypes.value = []
    }
  },
  { immediate: true }
)

// 悬浮预览 - 显示
const handlePreviewShow = async (type: any) => {
  if (!type?.value) return
  const id = type.value
  hoverPreview.nodeId = id

  const cached = previewFieldsCache[id]
  if (cached) {
    hoverPreview.fields = cached
    hoverPreview.loading = false
    return
  }

  hoverPreview.loading = true
  try {
    const res = await getModelFields(id)
    const list = Array.isArray(res) ? res : (res?.data || res?.list || [])
    hoverPreview.fields = (list || []).map((item: any) => normalizePreviewField(item))
    previewFieldsCache[id] = hoverPreview.fields
  } catch (error) {
    console.error('加载模型字段预览失败', error)
    hoverPreview.fields = []
  } finally {
    hoverPreview.loading = false
  }
}

const handlePreviewHide = () => {
  hoverPreview.nodeId = null
}

// 选择模型
const handleSelectType = (type: string | number) => {
  selectedType.value = type
  emit('select', type)
  // 选择后可以自动关闭或继续其他操作
}

// 取消
const handleCancel = () => {
  handleClose()
}

// 关闭弹窗
const handleClose = () => {
  selectedType.value = null
  emit('cancel')
  dialogVisible.value = false
}

// 对外暴露的关闭方法（便于父组件在选择后主动关闭）
const close = () => {
  dialogVisible.value = false
}

// 打开弹窗方法
const open = () => {
  console.log('DeviceTypeSelectDialog open 方法被调用')
  selectedType.value = null
  if (props.modelValue !== undefined) {
    console.log('使用 v-model 模式')
    emit('update:modelValue', true)
  } else {
    console.log('使用内部状态模式，设置 internalVisible = true')
    internalVisible.value = true
  }
  console.log('dialogVisible 当前值:', dialogVisible.value)
}

// 刷新数据方法
const refresh = () => {
  if (props.businessTypeCode) {
    loadExistingTypes(props.businessTypeCode)
  }
}

// 暴露方法供父组件调用
defineExpose({
  open,
  close,
  refresh
})
</script>

<style scoped lang="scss">
:deep(.device-type-dialog) {
  .el-dialog {
    height: 70vh;
    display: flex;
    flex-direction: column;
  }

  .el-dialog__body {
    flex: 1;
    overflow: auto;
  }
}

.device-type-select-content {
  padding: 0px 0 20px 0; 
}

.type-section {
  margin-bottom: 30px;

  &:last-child {
    margin-bottom: 0;
  }

  .section-title-wrapper {
    display: flex;
    align-items: center;
    margin-bottom: 16px;
  }

  .section-title {
    font-size: 14px;
    color: #606266;
    font-weight: 500;
  }

  .search-input {
    :deep(.el-input__wrapper) {
      border-radius: 20px;
    }
  }
}

.type-options-wrapper {
  min-height: calc(140px * 2 + 16px);
}

.type-options {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  /* 只显示两行，多余内容滚动 */
  max-height: calc(140px * 2 + 16px);
  overflow-y: auto;
  align-content: flex-start;
}

.type-options-empty {
  min-height: calc(140px * 2 + 16px);
  display: flex;
  align-items: center;
  justify-content: center;
}

.type-option-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
  width: 140px;
  height: 140px;
  border: 2px dashed #dcdfe6;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  padding: 16px;
  box-sizing: border-box;

  &:hover {
    border-color: #409eff;
    background-color: #ecf5ff;
  }

  &.active {
    border-color: #409eff;
    border-style: solid;
    background-color: #ecf5ff;
  }

  .type-icon {
    color: #606266;
    margin-bottom: 12px;
  }

  .type-label {
    font-size: 14px;
    color: #303133;
    font-weight: 500;
    margin-bottom: 4px;
  }

  .type-subtitle {
    font-size: 12px;
    color: #909399;
  }

  &:hover .type-icon,
  &.active .type-icon {
    color: #409eff;
  }
}

.builtin-badge {
  position: absolute;
  top: 0;
  right: 0;
  padding: 0px 5px;
  background-color: #999;
  color: #fff;
  font-size: 12px;
  border-bottom-left-radius: 8px;
  border-top-right-radius: 6px;
  line-height: 20px;
}

.dialog-footer {
  display: flex;
  justify-content: center;
  padding: 10px 0;
}

.device-type-preview-popper {
  max-width: 440px;

  .preview-card {
    .preview-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;

      .preview-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 600;

        .preview-name {
          font-size: 14px;
          color: #303133;
        }
      }

      .preview-subtitle {
        font-size: 12px;
        color: #909399;
      }
    }

    .preview-body {
      max-height: 320px;
      overflow-y: auto;
    }

    .preview-field-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .preview-field-item {
      padding: 6px 8px;
      border-radius: 6px;
      background: #f5f7fa;

      .field-line {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }

      .field-name {
        font-size: 13px;
        color: #303133;
        font-weight: 500;
      }

      .field-type-tag {
        border-color: #dcdfe6;
        color: #606266;
      }

      .field-required-tag {
        border-color: #f56c6c;
      }

      .field-desc {
        margin-top: 4px;
        font-size: 12px;
        color: #909399;
        line-height: 1.4;
      }
    }
  }
}

.model-preview-popover {
  .preview-field-control {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
  }

  .field-unit {
    white-space: nowrap;
    flex-shrink: 0;
    color: #606266;
  }
}
</style>

