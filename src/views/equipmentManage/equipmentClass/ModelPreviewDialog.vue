<template>
  <el-dialog
    v-model="visible"
    :title="dialogTitle"
    width="800px"
    :close-on-click-modal="false"
    class="model-preview-dialog"
  >
    <div v-if="model" class="preview-content">
      <!-- 模型基本信息 -->
      <div class="model-info-section">
        <h3 class="section-title">{{ model.name }}</h3>
        <p v-if="model.description" class="model-description">{{ model.description }}</p>
      </div>

      <!-- 表单预览 -->
      <div class="form-preview-section">
        <h4 class="section-subtitle">填报表单预览
          <span style="font-size: 12px; color: #909399; margin-left: 10px;">可拖动调整字段顺序</span>
        </h4>
        <el-form
          ref="previewFormRef"
          :model="formData"
          label-width="160px"
          class="preview-form"
        >
          <template v-if="draggableFields && draggableFields.length > 0">
            <draggable
              v-model="draggableFields"
              :animation="200"
              :item-key="getFieldItemKey"
              ghost-class="sortable-ghost"
              drag-class="sortable-drag"
              class="draggable-fields"
            >
              <template #item="{ element: fieldItem }">
                <el-form-item
                  :key="fieldItem.field?.id || fieldItem.id"
                  :label="fieldItem.field?.name || fieldItem.fieldName || '未命名字段'"
                  :prop="getFieldProp(fieldItem)"
                  :required="false"
                  label-width="160px"
                  class="custom-form-item draggable-item"
                >

                <template #label>
                  <el-checkbox
                    v-model="fieldItem.required"
                    class="required-checkbox">
                    是否必填
                  </el-checkbox>
                  <span v-if="fieldItem.required" class="required-mark">*</span>
                  <span class="field-name">{{ fieldItem.field?.name || fieldItem.fieldName || '未命名字段' }}</span>
                </template>
              <!-- 字符串类型 -->
              <div v-if="getFieldType(fieldItem) === 'STRING'" style="display: flex; align-items: center; width: 100%;">
                <el-input
                  v-model="formData[getFieldProp(fieldItem)]"
                  placeholder="点击输入默认值"
                  clearable
                  style="flex: 1"
                />
                <span v-if="getFieldUnit(fieldItem)" class="unit-text">{{ getFieldUnit(fieldItem) }}</span>
              </div>

              <!-- 整数类型 -->
              <div v-else-if="getFieldType(fieldItem) === 'INTEGER'" style="display: flex; align-items: center; width: 100%;">
                <el-input-number
                  v-model="formData[getFieldProp(fieldItem)]"
                  :min="0"
                  placeholder="点击输入默认值"
                  style="flex: 1"
                />
                <span v-if="getFieldUnit(fieldItem)" class="unit-text">{{ getFieldUnit(fieldItem) }}</span>
              </div>

              <!-- 浮点数类型 -->
              <div v-else-if="getFieldType(fieldItem) === 'FLOAT'" style="display: flex; align-items: center; width: 100%;">
                <el-input-number
                  v-model="formData[getFieldProp(fieldItem)]"
                  :precision="2"
                  :min="0"
                  placeholder="点击输入默认值"
                  style="flex: 1"
                />
                <span v-if="getFieldUnit(fieldItem)" class="unit-text">{{ getFieldUnit(fieldItem) }}</span>
              </div>

              <!-- 布尔值类型 -->
              <div v-else-if="getFieldType(fieldItem) === 'BOOLEAN'" style="display: flex; align-items: center; width: 100%;">
                <el-switch
                  v-model="formData[getFieldProp(fieldItem)]"
                />
                <span v-if="getFieldUnit(fieldItem)" class="unit-text">{{ getFieldUnit(fieldItem) }}</span>
              </div>

              <!-- 日期类型 -->
              <div v-else-if="getFieldType(fieldItem) === 'DATE'" style="display: flex; align-items: center; width: 100%;">
                <el-date-picker
                  v-model="formData[getFieldProp(fieldItem)]"
                  type="date"
                  placeholder="点击选择默认值"
                  value-format="YYYY-MM-DD"
                  style="flex: 1"
                />
                <span v-if="getFieldUnit(fieldItem)" class="unit-text">{{ getFieldUnit(fieldItem) }}</span>
              </div>

              <!-- 日期时间类型 -->
              <div v-else-if="getFieldType(fieldItem) === 'DATETIME'" style="display: flex; align-items: center; width: 100%;">
                <el-date-picker
                  v-model="formData[getFieldProp(fieldItem)]"
                  type="datetime"
                  placeholder="点击选择默认值"
                  value-format="YYYY-MM-DD HH:mm:ss"
                  style="flex: 1"
                />
                <span v-if="getFieldUnit(fieldItem)" class="unit-text">{{ getFieldUnit(fieldItem) }}</span>
              </div>

              <!-- 文本类型 -->
              <div v-else-if="getFieldType(fieldItem) === 'TEXT'" style="display: flex; align-items: flex-start; width: 100%;">
                <el-input
                  v-model="formData[getFieldProp(fieldItem)]"
                  type="textarea"
                  :rows="3"
                  placeholder="点击输入默认值"
                  style="flex: 1"
                />
                <span v-if="getFieldUnit(fieldItem)" class="unit-text" style="margin-top: 8px;">{{ getFieldUnit(fieldItem) }}</span>
              </div>

              <!-- 枚举类型 -->
              <div v-else-if="getFieldType(fieldItem) === 'ENUM'" style="display: flex; align-items: center; width: 100%;">
                <el-select
                  v-model="formData[getFieldProp(fieldItem)]"
                  placeholder="点击选择默认值"
                  style="flex: 1"
                  clearable
                >
                  <el-option
                    v-for="option in getEnumOptions(fieldItem)"
                    :key="option.value"
                    :label="option.label"
                    :value="option.value"
                  />
                </el-select>
                <span v-if="getFieldUnit(fieldItem)" class="unit-text">{{ getFieldUnit(fieldItem) }}</span>
              </div>

              <!-- 数字类型 -->
              <div v-else-if="getFieldType(fieldItem) === 'NUMBER'" style="display: flex; align-items: center; width: 100%;">
                <el-input-number
                  v-model="formData[getFieldProp(fieldItem)]"
                  :min="0"
                  placeholder="点击输入默认值"
                  style="flex: 1"
                />
                <span v-if="getFieldUnit(fieldItem)" class="unit-text">{{ getFieldUnit(fieldItem) }}</span>
              </div>

              <!-- 默认输入框 -->
              <div v-else style="display: flex; align-items: center; width: 100%;">
                <el-input
                  v-model="formData[getFieldProp(fieldItem)]"
                  placeholder="点击输入默认值"
                  clearable
                  style="flex: 1"
                />
                <span v-if="getFieldUnit(fieldItem)" class="unit-text">{{ getFieldUnit(fieldItem) }}</span>
              </div>
              <!-- 字段描述 -->
              <div v-if="fieldItem.field?.description" class="field-description">
                {{ fieldItem.field.description }}
              </div>


                 <!-- 配置 -->

            <!-- <div class="config-section" style="display: flex; gap: 10px;">
              <div style="display: flex;">
                是否必填
                <el-switch v-model="formData.required" />
              </div> -->
              <!-- <div style="display: flex;">
                默认值
                <el-input v-model="formData.defaultValue" />
              </div> -->
            <!-- </div> -->
            </el-form-item>
              </template>
            </draggable>
          </template>
          <el-empty v-else description="该设备型号暂无字段配置" :image-size="100" />
        </el-form>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="visible = false">关 闭</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleConfirm">确 定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { assignFieldsToModel, getModelFields } from '@/api/businessModels'
import draggable from 'vuedraggable'

defineOptions({ name: 'ModelPreviewDialog' })

const props = defineProps({
  model: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['success'])

const visible = ref(false)
const previewFormRef = ref(null)
const formData = ref({})
const submitLoading = ref(false)
const loadingFields = ref(false)
const draggableFields = ref([])

// 对话框标题
const dialogTitle = computed(() => {
  if (!props.model) return '预览填报效果'
  return `预览填报效果 - ${props.model.name || '设备型号'}`
})

// 获取字段类型
const getFieldType = (fieldItem) => {
  return fieldItem.field?.type || fieldItem.type || 'STRING'
}

// 获取字段属性名（用于表单绑定）
const getFieldProp = (fieldItem) => {
  const fieldId = fieldItem.field?.id || fieldItem.id
  return `field_${fieldId}`
}

// 获取字段的唯一标识（用于拖拽组件的 item-key）
const getFieldItemKey = (fieldItem) => {
  return fieldItem.field?.id || fieldItem.id || `field_${Math.random()}`
}

// 获取枚举选项
const getEnumOptions = (fieldItem) => {
  const field = fieldItem.field || fieldItem
  if (field.type !== 'ENUM') return []
  
  // 优先使用 options 字段（新字段名），兼容 enumOptions（旧字段名）
  const optionsData = field.options || field.enumOptions
  
  // 如果字段有选项，直接使用
  if (optionsData && Array.isArray(optionsData)) {
    return optionsData
  }
  
  // 如果选项是字符串（JSON格式），尝试解析
  if (typeof optionsData === 'string') {
    try {
      return JSON.parse(optionsData)
    } catch (e) {
      console.error('解析枚举选项失败', e)
    }
  }
  
  // 默认返回空数组
  return []
}

// 获取字段单位
const getFieldUnit = (fieldItem) => {
  const field = fieldItem.field || fieldItem
  // 单位可能是字符串，也可能是对象（包含 label 和 value）
  const unit = field?.unit
  if (!unit) return ''
  
  // 如果是对象，优先使用 label，否则使用 value
  if (typeof unit === 'object') {
    return unit.label || unit.value || unit.name || ''
  }
  
  // 如果是字符串，直接返回
  return unit
}

// 初始化表单数据
const initFormData = (modelFields = null, preserveExisting = false) => {
  const fields = modelFields || props.model?.fields
  if (!props.model || !fields) {
    if (!preserveExisting) {
      formData.value = {}
    }
    return
  }

  // 初始化可拖拽字段列表（深拷贝，避免直接修改 props）
  draggableFields.value = JSON.parse(JSON.stringify(fields))

  const data = preserveExisting ? { ...formData.value } : {}
  fields.forEach(fieldItem => {
    const prop = getFieldProp(fieldItem)
    
    // 如果保留已有值且该字段已有值，则跳过
    if (preserveExisting && (formData.value[prop] !== undefined && formData.value[prop] !== null && formData.value[prop] !== '')) {
      return
    }
    
    const fieldType = getFieldType(fieldItem)
    
    // 根据字段类型设置默认值
    switch (fieldType) {
      case 'BOOLEAN':
        data[prop] = false
        break
      case 'INTEGER':
      case 'FLOAT':
      case 'NUMBER':
        data[prop] = null
        break
      case 'STRING':
      case 'TEXT':
        data[prop] = ''
        break
      case 'DATE':
      case 'DATETIME':
        data[prop] = null
        break
      case 'ENUM':
        const enumOptions = getEnumOptions(fieldItem)
        data[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
        break
      default:
        data[prop] = ''
    }
  })
  
  formData.value = { ...formData.value, ...data }
}

// 加载字段配置并还原默认值和是否必填
const loadFieldConfigs = async () => {
  if (!props.model || !props.model.id) {
    return
  }

  loadingFields.value = true
  try {
    const response = await getModelFields(props.model.id)
    const fieldConfigs = response?.data || response || []
    
    if (!fieldConfigs.length) {
      draggableFields.value = []
      return
    }

    // 确保字段按 sort 排序（后端已排序，这里作为双重保障）
    const sortedFields = [...fieldConfigs].sort((a, b) => {
      const sortA = a.sort ?? a.field?.sort
      const sortB = b.sort ?? b.field?.sort
      if (sortA == null && sortB == null) {
        // 如果都为 null，按字段 ID 排序
        const idA = a.field?.id ?? a.fieldId
        const idB = b.field?.id ?? b.fieldId
        return (idA ?? 0) - (idB ?? 0)
      }
      if (sortA == null) return 1 // sort 为 null 的排在后面
      if (sortB == null) return -1
      return sortA - sortB
    })

    // 使用接口返回的字段列表（包含 sort 字段）来初始化 draggableFields
    // 将接口返回的格式转换为组件需要的格式
    draggableFields.value = sortedFields.map(config => {
      // 如果接口返回的格式是 { field: {...}, required, defaultValue, sort }
      // 需要转换为组件使用的格式
      if (config.field) {
        return {
          field: config.field,
          required: config.required || false,
          defaultValue: config.defaultValue,
          validationRules: config.validationRules,
          sort: config.sort,
          // 保留原有的 id 字段（如果有）
          id: config.field.id
        }
      } else {
        // 如果格式已经是组件需要的格式，直接返回
        return {
          ...config,
          required: config.required || false
        }
      }
    })

    // 初始化表单数据（基于排序后的字段列表）
    const data = {}
    draggableFields.value.forEach(fieldItem => {
      const prop = getFieldProp(fieldItem)
      const fieldType = getFieldType(fieldItem)
      
      // 如果字段有默认值，使用默认值
      if (fieldItem.defaultValue !== null && fieldItem.defaultValue !== undefined && fieldItem.defaultValue !== '') {
        // 根据字段类型处理默认值
        if (fieldType === 'BOOLEAN') {
          data[prop] = fieldItem.defaultValue === 'true' || fieldItem.defaultValue === true || fieldItem.defaultValue === '1' || fieldItem.defaultValue === 1
        } else if (fieldType === 'INTEGER' || fieldType === 'NUMBER') {
          const numValue = Number(fieldItem.defaultValue)
          data[prop] = isNaN(numValue) ? null : numValue
        } else if (fieldType === 'FLOAT') {
          const floatValue = parseFloat(fieldItem.defaultValue)
          data[prop] = isNaN(floatValue) ? null : floatValue
        } else if (fieldType === 'DATE' || fieldType === 'DATETIME') {
          // 日期类型，直接使用字符串值（因为 value-format 已经设置了格式）
          data[prop] = fieldItem.defaultValue
        } else {
          data[prop] = fieldItem.defaultValue
        }
      } else {
        // 根据字段类型设置默认值
        switch (fieldType) {
          case 'BOOLEAN':
            data[prop] = false
            break
          case 'INTEGER':
          case 'FLOAT':
          case 'NUMBER':
            data[prop] = null
            break
          case 'STRING':
          case 'TEXT':
            data[prop] = ''
            break
          case 'DATE':
          case 'DATETIME':
            data[prop] = null
            break
          case 'ENUM':
            const enumOptions = getEnumOptions(fieldItem)
            data[prop] = enumOptions.length > 0 ? enumOptions[0].value : ''
            break
          default:
            data[prop] = ''
        }
      }
    })
    
    formData.value = { ...formData.value, ...data }
  } catch (error) {
    console.error('加载字段配置失败', error)
    // 不显示错误提示，因为可能是首次配置，没有保存过配置
  } finally {
    loadingFields.value = false
  }
}

// 监听对话框显示状态，确保切换模型时正确更新数据
watch(visible, async (newVal) => {
  if (newVal) {
    // 对话框打开时，清空旧数据并加载新数据
    draggableFields.value = []
    formData.value = {}
    // 等待一下确保 props.model 已经更新
    await nextTick()
    // 加载字段配置，还原默认值和是否必填（会从接口获取并按 sort 排序）
    await loadFieldConfigs()
  } else {
    // 对话框关闭时，清空数据
    draggableFields.value = []
    formData.value = {}
  }
})

// 监听 model.id 变化，当对话框打开且模型切换时，重新加载数据
watch(() => props.model?.id, async (newModelId, oldModelId) => {
  // 只有当对话框打开且模型ID真正变化时才重新加载
  if (visible.value && newModelId && newModelId !== oldModelId) {
    draggableFields.value = []
    formData.value = {}
    await nextTick()
    await loadFieldConfigs()
  }
})

// 打开对话框
const open = async () => {
  visible.value = true
  // 注意：数据加载在 watch(visible) 中处理，确保每次打开都重新加载
}

// 确定按钮处理函数
const handleConfirm = async () => {
  if (!props.model || !props.model.id) {
    ElMessage.error('模型信息不完整')
    return
  }

  if (!draggableFields.value || draggableFields.value.length === 0) {
    ElMessage.warning('该模型没有配置字段')
    return
  }

  submitLoading.value = true
  try {
    // 构建字段分配数据，根据拖拽后的顺序设置 sort 值
    const fieldAssignments = draggableFields.value.map((fieldItem, index) => {
      const fieldId = fieldItem.field?.id || fieldItem.id
      const prop = getFieldProp(fieldItem)
      const defaultValue = formData.value[prop]
      
      const assignment = {
        fieldId: fieldId,
        required: fieldItem.required || false,
        sort: index + 1 // 根据数组索引设置排序值，从1开始
      }
      
      // 如果有默认值，添加到分配数据中
      if (defaultValue !== null && defaultValue !== undefined && defaultValue !== '') {
        // 根据字段类型处理默认值
        const fieldType = getFieldType(fieldItem)
        if (fieldType === 'DATE' || fieldType === 'DATETIME') {
          // 日期类型需要转换为字符串格式
          if (defaultValue instanceof Date) {
            assignment.defaultValue = defaultValue.toISOString()
          } else {
            assignment.defaultValue = defaultValue
          }
        } else {
          assignment.defaultValue = defaultValue
        }
      }
      
      return assignment
    })

    // 调用 API
    await assignFieldsToModel({
      modelId: props.model.id,
      fieldAssignments: fieldAssignments
    })

    ElMessage.success('字段分配成功')
    visible.value = false
    // 通知父组件刷新模型列表
    emit('success')
  } catch (error) {
    console.error('字段分配失败', error)
    ElMessage.error(error?.message || '字段分配失败')
  } finally {
    submitLoading.value = false
  }
}

defineExpose({ open })
</script>

<style scoped lang="scss">
.model-preview-dialog {
  .preview-content {
    max-height: 70vh;
    overflow-y: auto;
    padding: 0 4px;

    .model-info-section {
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 1px solid #e4e7ed;

      .section-title {
        font-size: 18px;
        font-weight: 600;
        color: #303133;
        margin: 0 0 8px 0;
        padding-left: 15px ;
      }

      .model-description {
        font-size: 14px;
        color: #606266;
        margin: 0;
        line-height: 1.6;
      }
    }

    .form-preview-section {
      .section-subtitle {
        font-size: 16px;
        font-weight: 500;
        color: #303133;
        margin: 0 0 16px 0;
      }

      .preview-form {
        :deep(.el-form-item) {
          margin-bottom: 20px;
        }

        :deep(.custom-form-item .el-form-item__label) {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 185px !important;
          flex-wrap: nowrap;
          overflow: hidden;
          
          // 隐藏 Element Plus 默认的必填标记
          &::before {
            display: none !important;
          }
        }

        .required-checkbox {
          margin-right: 0;
          flex-shrink: 0;
          white-space: nowrap;
          margin-right: 15px;
          
          :deep(.el-checkbox__label) {
            font-size: 12px;
            padding-left: 4px;
          }
          
          :deep(.el-checkbox__input) {
            .el-checkbox__inner {
              width: 16px;
              height: 16px;
              border-radius: 3px;
            }
          }
        }

        .required-mark {
          color: var(--el-color-danger);
          font-size: 14px;
          margin-right: 4px;
          flex-shrink: 0;
        }

        .field-name {
          font-size: 14px;
          color: #303133;
          flex: 1;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .required-label {
          margin-right: 8px;
          font-size: 14px;
          color: #606266;
        }

        .field-description {
          font-size: 12px;
          color: #909399;
          margin-top: 4px;
          line-height: 1.4;
        }

        .unit-text {
          font-size: 14px;
          color: #606266;
          margin-left: 8px;
          white-space: nowrap;
          flex-shrink: 0;
        }
      }

      .draggable-fields {
        .draggable-item {
          transition: all 0.3s ease;
          cursor: move;
          position: relative;
          
          &:hover {
            background-color: #f5f7fa;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
          }
          
          // 拖拽时的样式
          &.sortable-ghost {
            opacity: 0.5;
            background-color: #e4e7ed;
          }
          
          // 拖拽选中时的样式
          &.sortable-drag {
            cursor: grabbing;
            box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
          }
        }
      }
    }
  }

  .dialog-footer {
    text-align: right;
  }
}
</style>

