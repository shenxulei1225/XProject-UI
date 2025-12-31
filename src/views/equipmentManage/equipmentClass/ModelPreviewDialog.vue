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
        <h4 class="section-subtitle">填报表单预览</h4>
        <el-form
          ref="previewFormRef"
          :model="formData"
          label-width="160px"
          class="preview-form"
        >
          <template v-if="model.fields && model.fields.length > 0">
            <el-form-item
              v-for="fieldItem in model.fields"
              :key="fieldItem.field?.id || fieldItem.id"
              :label="fieldItem.field?.name || fieldItem.fieldName || '未命名字段'"
              :prop="getFieldProp(fieldItem)"
              :required="false"
              label-width="160px"
              class="custom-form-item"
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
              <el-input
                v-if="getFieldType(fieldItem) === 'STRING'"
                v-model="formData[getFieldProp(fieldItem)]"
                placeholder="点击输入默认值"
                clearable
              />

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
              <el-switch
                v-else-if="getFieldType(fieldItem) === 'BOOLEAN'"
                v-model="formData[getFieldProp(fieldItem)]"
              />

              <!-- 日期类型 -->
              <el-date-picker
                v-else-if="getFieldType(fieldItem) === 'DATE'"
                v-model="formData[getFieldProp(fieldItem)]"
                type="date"
                placeholder="点击选择默认值"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />

              <!-- 日期时间类型 -->
              <el-date-picker
                v-else-if="getFieldType(fieldItem) === 'DATETIME'"
                v-model="formData[getFieldProp(fieldItem)]"
                type="datetime"
                placeholder="点击选择默认值"
                value-format="YYYY-MM-DD HH:mm:ss"
                style="width: 100%"
              />

              <!-- 文本类型 -->
              <el-input
                v-else-if="getFieldType(fieldItem) === 'TEXT'"
                v-model="formData[getFieldProp(fieldItem)]"
                type="textarea"
                :rows="3"
                placeholder="点击输入默认值"
              />

              <!-- 枚举类型 -->
              <el-select
                v-else-if="getFieldType(fieldItem) === 'ENUM'"
                v-model="formData[getFieldProp(fieldItem)]"
                placeholder="点击选择默认值"
                style="width: 100%"
                clearable
              >
                <el-option
                  v-for="option in getEnumOptions(fieldItem)"
                  :key="option.value"
                  :label="option.label"
                  :value="option.value"
                />
              </el-select>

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
              <el-input
                v-else
                v-model="formData[getFieldProp(fieldItem)]"
                placeholder="点击输入默认值"
                clearable
              />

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
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { assignFieldsToModel, getModelFields } from '@/api/businessModels'

defineOptions({ name: 'ModelPreviewDialog' })

const props = defineProps({
  model: {
    type: Object,
    default: null
  }
})

const visible = ref(false)
const previewFormRef = ref(null)
const formData = ref({})
const submitLoading = ref(false)
const loadingFields = ref(false)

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

// 获取枚举选项
const getEnumOptions = (fieldItem) => {
  const field = fieldItem.field || fieldItem
  if (field.type !== 'ENUM') return []
  
  // 如果字段有枚举选项，直接使用
  if (field.enumOptions && Array.isArray(field.enumOptions)) {
    return field.enumOptions
  }
  
  // 如果枚举选项是字符串（JSON格式），尝试解析
  if (typeof field.enumOptions === 'string') {
    try {
      return JSON.parse(field.enumOptions)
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
    
    if (!fieldConfigs.length || !props.model.fields) {
      return
    }

    // 创建一个配置映射，以 fieldId 为 key
    const configMap = new Map()
    fieldConfigs.forEach(config => {
      const fieldId = config.field?.id || config.fieldId
      if (fieldId) {
        configMap.set(fieldId, config)
      }
    })

    // 更新字段的 required 和默认值
    props.model.fields.forEach(fieldItem => {
      const fieldId = fieldItem.field?.id || fieldItem.id
      const config = configMap.get(fieldId)
      
      if (config) {
        // 更新是否必填
        fieldItem.required = config.required || false
        
        // 更新默认值
        if (config.defaultValue !== null && config.defaultValue !== undefined && config.defaultValue !== '') {
          const prop = getFieldProp(fieldItem)
          const fieldType = getFieldType(fieldItem)
          
          // 根据字段类型处理默认值
          if (fieldType === 'BOOLEAN') {
            formData.value[prop] = config.defaultValue === 'true' || config.defaultValue === true || config.defaultValue === '1' || config.defaultValue === 1
          } else if (fieldType === 'INTEGER' || fieldType === 'NUMBER') {
            const numValue = Number(config.defaultValue)
            formData.value[prop] = isNaN(numValue) ? null : numValue
          } else if (fieldType === 'FLOAT') {
            const floatValue = parseFloat(config.defaultValue)
            formData.value[prop] = isNaN(floatValue) ? null : floatValue
          } else if (fieldType === 'DATE' || fieldType === 'DATETIME') {
            // 日期类型，直接使用字符串值（因为 value-format 已经设置了格式）
            formData.value[prop] = config.defaultValue
          } else {
            formData.value[prop] = config.defaultValue
          }
        }
      }
    })
  } catch (error) {
    console.error('加载字段配置失败', error)
    // 不显示错误提示，因为可能是首次配置，没有保存过配置
  } finally {
    loadingFields.value = false
  }
}

// 监听模型变化，重新初始化表单数据
// 只监听 model 的引用变化，不深度监听，避免修改 required 时触发
watch(() => props.model?.id, () => {
  if (props.model?.id) {
    initFormData()
  }
}, { immediate: true })

// 打开对话框
const open = async () => {
  visible.value = true
  initFormData()
  // 加载字段配置，还原默认值和是否必填
  await loadFieldConfigs()
}

// 确定按钮处理函数
const handleConfirm = async () => {
  if (!props.model || !props.model.id) {
    ElMessage.error('模型信息不完整')
    return
  }

  if (!props.model.fields || props.model.fields.length === 0) {
    ElMessage.warning('该模型没有配置字段')
    return
  }

  submitLoading.value = true
  try {
    // 构建字段分配数据
    const fieldAssignments = props.model.fields.map(fieldItem => {
      const fieldId = fieldItem.field?.id || fieldItem.id
      const prop = getFieldProp(fieldItem)
      const defaultValue = formData.value[prop]
      
      const assignment = {
        fieldId: fieldId,
        required: fieldItem.required || false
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
    }
  }

  .dialog-footer {
    text-align: right;
  }
}
</style>

