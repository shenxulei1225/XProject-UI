<template>
  <el-drawer
    v-model="drawerVisible"
    :title="drawerTitle"
    direction="rtl"
    size="600px"
    class="custom-drawer"
    @closed="handleClosed"
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      style="padding: 12px 20px 0"
    >
      <el-form-item label="字段名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入字段名称" />
      </el-form-item>
      <!-- <el-form-item label="英文名称" prop="fieldName">
        <el-input v-model="formData.fieldName" placeholder="请输入字段英文名称" />
      </el-form-item> -->
      <el-form-item label="字段类型" prop="fieldType">
        <el-select v-model="formData.fieldType" placeholder="请选择字段类型" class="w-100">
          <el-option
            v-for="option in fieldTypeOptions"
            :key="option.value"
            :label="option.label"
            :value="option.value"
            @mouseenter="hoveredFieldType = option.value"
            @mouseleave="hoveredFieldType = null"
          >
            <div class="option-content">
              <div class="option-header">
                <span class="option-label">{{ option.label }}</span>
              </div>
              <div class="option-desc">{{ option.desc }}</div>
            </div>
          </el-option>
          <template #footer>
            <!-- 组件预览和描述 -->
        <div class="field-type-preview">
          <div class="preview-title">组件预览：</div>
          <div class="preview-content">
            <!-- 字符串类型 -->
            <template v-if="currentPreviewType === 'STRING'">
              <el-input v-model="previewValue.string" placeholder="请输入字符串" />
              <div class="preview-desc">单行文本输入框，适用于短文本内容</div>
            </template>
            <!-- 整数类型 -->
            <template v-else-if="currentPreviewType === 'INTEGER'">
              <el-input-number v-model="previewValue.integer" :min="0" :max="999999" placeholder="请输入整数" />
              <div class="preview-desc">数字输入框，仅允许输入整数</div>
            </template>
            <!-- 浮点数类型 -->
            <template v-else-if="currentPreviewType === 'FLOAT'">
              <el-input-number v-model="previewValue.float" :precision="2" :step="0.1" placeholder="请输入浮点数" />
              <div class="preview-desc">数字输入框，支持小数输入，可设置精度</div>
            </template>
            <!-- 布尔值类型 -->
            <template v-else-if="currentPreviewType === 'BOOLEAN'">
              <el-switch v-model="previewValue.boolean" />
              <div class="preview-desc">开关组件，用于表示是/否、真/假等二元状态</div>
            </template>
            <!-- 日期类型 -->
            <template v-else-if="currentPreviewType === 'DATE'">
              <el-date-picker v-model="previewValue.date" type="date" placeholder="请选择日期" />
              <div class="preview-desc">日期选择器，用于选择年-月-日</div>
            </template>
            <!-- 日期时间类型 -->
            <template v-else-if="currentPreviewType === 'DATETIME'">
              <el-date-picker v-model="previewValue.datetime" type="datetime" placeholder="请选择日期时间" />
              <div class="preview-desc">日期时间选择器，用于选择年-月-日 时:分:秒</div>
            </template>
            <!-- 文本类型 -->
            <template v-else-if="currentPreviewType === 'TEXT'">
              <el-input v-model="previewValue.text" type="textarea" :rows="3" placeholder="请输入文本内容" />
              <div class="preview-desc">多行文本输入框，适用于长文本内容</div>
            </template>
          </div>
        </div>
          </template>
        </el-select>
        
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入字段描述"
        />
      </el-form-item>
      <el-form-item label="单位" prop="unit">
        <el-input v-model="formData.unit" placeholder="请输入单位（可选）" />
      </el-form-item>
    </el-form>
    <template #footer>
      <div style="padding: 10px 20px">
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确 定</el-button>
        <el-button @click="handleCancel">取 消</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup>
import { ref, reactive, nextTick, computed } from 'vue'
import { ElMessage } from 'element-plus'
import * as FieldApi from '@/api/fields'

defineOptions({ name: 'FieldDialog' })

const emit = defineEmits(['success'])

const drawerVisible = ref(false)
const submitLoading = ref(false)
const formRef = ref(null)
const drawerTitle = ref('创建字段')

const formData = ref({
  name: '',
  // fieldName: '',
  fieldType: '',
  description: '',
  unit: ''
})

// 预览值
const previewValue = ref({
  string: '',
  integer: 0,
  float: 0,
  boolean: false,
  date: '',
  datetime: '',
  text: ''
})

// 当前悬停的字段类型
const hoveredFieldType = ref(null)

// 计算当前应该显示的预览类型：优先显示悬停的，否则显示已选择的
const currentPreviewType = computed(() => {
  return hoveredFieldType.value || formData.value.fieldType
})

// 字段类型选项配置
const fieldTypeOptions = [
  {
    label: '字符串',
    value: 'STRING',
    icon: '📝',
    desc: '单行文本输入框，适用于短文本内容'
  },
  {
    label: '整数',
    value: 'INTEGER',
    icon: '🔢',
    desc: '数字输入框，仅允许输入整数'
  },
  {
    label: '浮点数',
    value: 'FLOAT',
    icon: '🔢',
    desc: '数字输入框，支持小数输入，可设置精度'
  },
  {
    label: '布尔值',
    value: 'BOOLEAN',
    icon: '🔘',
    desc: '开关组件，用于表示是/否、真/假等二元状态'
  },
  {
    label: '日期',
    value: 'DATE',
    icon: '📅',
    desc: '日期选择器，用于选择年-月-日'
  },
  {
    label: '日期时间',
    value: 'DATETIME',
    icon: '🕐',
    desc: '日期时间选择器，用于选择年-月-日 时:分:秒'
  },
  {
    label: '文本',
    value: 'TEXT',
    icon: '📄',
    desc: '多行文本输入框，适用于长文本内容'
  }
]

const formRules = reactive({
  name: [{ required: true, message: '字段名称不能为空', trigger: 'blur' }],
  // fieldName: [
  //   { required: true, message: '字段编码不能为空', trigger: 'blur' },
  //   { pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/, message: '字段编码必须以字母开头，只能包含字母、数字和下划线', trigger: 'blur' }
  // ],
  fieldType: [{ required: true, message: '字段类型不能为空', trigger: 'change' }]
})

// 当前编辑的字段ID
const editingFieldId = ref(null)

// 打开抽屉（创建模式）
const open = () => {
  drawerTitle.value = '创建字段'
  editingFieldId.value = null
  resetForm()
  drawerVisible.value = true
  nextTick(() => {
    formRef.value?.clearValidate()
  })
}

// 打开抽屉（编辑模式）
const openForEdit = async (field) => {
  drawerTitle.value = '编辑字段'
  editingFieldId.value = field.id
  drawerVisible.value = true

  try {
    // 加载字段详情
    const res = await FieldApi.getField(field.id)
    const fieldData = res || {}
    
    formData.value = {...fieldData}
    
    nextTick(() => {
      formRef.value?.clearValidate()
    })
  } catch (error) {
    console.error('加载字段详情失败', error)
    ElMessage.error('加载字段详情失败')
    drawerVisible.value = false
  }
}

// 重置表单
const resetForm = () => {
  formData.value = {
    name: '',
    // fieldName: '',
    fieldType: '',
    description: '',
    unit: ''
  }
}

// 抽屉关闭后的处理
const handleClosed = () => {
  resetForm()
  formRef.value?.clearValidate()
}

// 取消
const handleCancel = () => {
  drawerVisible.value = false
}

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return

  submitLoading.value = true
  try {
    const submitData = {...formData.value}
    
    if (editingFieldId.value) {
      // 编辑模式
      await FieldApi.updateField({ ...submitData, id: editingFieldId.value })
      ElMessage.success('更新字段成功')
    } else {
      // 创建模式
      await FieldApi.createField({
        ...submitData,
        source: 'CUSTOM', // 自定义字段
        status: 1 // 启用状态
      })
      ElMessage.success('创建字段成功')
    }
    
    drawerVisible.value = false
    emit('success')
  } catch (error) {
    console.error(editingFieldId.value ? '更新字段失败' : '创建字段失败', error)
    ElMessage.error(editingFieldId.value ? '更新字段失败' : '创建字段失败')
  } finally {
    submitLoading.value = false
  }
}

defineExpose({ open, openForEdit })
</script>

<style scoped>
.w-100 {
  width: 100%;
}

.custom-drawer :deep(.el-drawer__header) {
  margin-bottom: 8px;
}

.field-type-preview {
  /* margin-top: 12px; */
  padding: 16px;
  background-color: #f5f7fa;
  border-radius: 4px;
  /* border: 1px solid #e4e7ed; */
}

.preview-title {
  font-size: 13px;
  color: #606266;
  margin-bottom: 12px;
  font-weight: 500;
}

.preview-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.preview-desc {
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
  margin-top: 4px;
}

/* 选项内容样式 */
.option-content {
  padding: 4px 0;
}

.option-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.option-label {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.option-preview-icon {
  font-size: 18px;
  margin-left: 8px;
}

.option-desc {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
  margin-top: 2px;
}

/* 下拉选项样式 */
:deep(.el-select-dropdown__item) {
  padding: 10px 20px;
  height: auto;
  line-height: normal;
}

:deep(.el-select-dropdown__item:hover) {
  background-color: #f5f7fa;
}
</style>
