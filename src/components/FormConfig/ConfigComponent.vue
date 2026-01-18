<template>
    <div class="config-container">
        <!-- <el-drawer v-model="drawerVisible" title="表单配置" size="100%" direction="rtl"> -->
            <div class="config-drawer">
                <!-- 左侧配置区域 -->
                <div class="config-left">
                    <!-- 字段配置 -->
                    <el-card class="config-card" size="small">
                        <template #header>
                            <div class="card-header">
                                <span style="font-size: 14px;">添加字段</span>
                            </div>
                        </template>

                        <el-form
ref="fieldFormRef" :model="currentField" label-width="70px" :rules="fieldRules"
                            size="small">
                            <div class="compact-form">
                                <el-form-item label="字段名称" prop="label">
                                    <el-input v-model="currentField.label" placeholder="如：性别" size="small" />
                                </el-form-item>

                                <el-form-item label="数据字段" prop="fieldName">
                                    <el-input v-model="currentField.fieldName" placeholder="如：gender" size="small" />
                                </el-form-item>

                                <el-form-item label="组件类型" prop="type">
                                    <el-select
v-model="currentField.type" placeholder="选择组件" size="small"
                                        style="width: 100%" @change="handleTypeChange">
                                        <el-option
v-for="item in componentTypes" :key="item.value" :label="item.label"
                                            :value="item.value" />
                                    </el-select>
                                </el-form-item>

                                <el-form-item
v-if="['select', 'radio', 'checkbox'].includes(currentField.type)"
                                    label="选项配置" prop="options">
                                    <div class="options-config compact-options">
                                        <div
v-for="(option, index) in currentField.options" :key="index"
                                            class="option-item compact-option">
                                            <el-input
v-model="option.label" placeholder="标签" size="small"
                                                style="width: 40%; margin-right: 5%" />
                                            <el-input
v-model="option.value" placeholder="值" size="small"
                                                style="width: 40%" />
                                            <el-button
type="danger" :icon="Close" circle size="small"
                                                @click="removeOption(index)" class="compact-btn" />
                                        </div>
                                        <el-button
type="primary" :icon="Plus" size="small" @click="addOption"
                                            style="width: 100%; margin-top: 8px;">
                                            添加选项
                                        </el-button>
                                    </div>
                                </el-form-item>

                                <el-form-item label="占宽比例" prop="span">
                                    <div class="span-config">
                                        <!-- <el-slider v-model="currentField.span" :min="1" :max="24" :step="1" size="small"
                                            style="flex: 1; margin-right: 10px;" />
                                        <span class="span-value">{{ currentField.span }}</span> -->
                                        <el-input-number
v-model="currentField.span" :min="1" :max="24" :step="1"
                                            size="small" />
                                        <div class="span-value">{{ currentField.span }}/24</div>
                                    </div>
                                </el-form-item>

                                <!-- <div class="compact-row"> -->
                                <el-form-item label="是否必填" prop="required" style="flex: 1;">
                                    <el-switch v-model="currentField.required" size="small" />
                                </el-form-item>

                                <el-form-item label="默认值" style="flex: 2;">
                                    <el-input
v-model="currentField.defaultValue"
                                        :placeholder="getDefaultValuePlaceholder(currentField.type)" size="small" />
                                </el-form-item>
                                <!-- </div> -->

                                <el-form-item label="占位提示">
                                    <el-input v-model="currentField.placeholder" placeholder="输入提示" size="small" />
                                </el-form-item>

                                <el-form-item>
                                    <el-button type="primary" @click="addField" size="small" style="width: 100%">
                                        添加字段
                                    </el-button>
                                </el-form-item>
                            </div>
                        </el-form>
                    </el-card>

                    <!-- 已添加的字段列表 -->
                    <el-card class="config-card mt-2" size="small" v-if="formConfig.fields.length > 0">
                        <template #header>
                            <div class="card-header">
                                <span style="font-size: 14px;">已添加字段 ({{ formConfig.fields.length }})</span>
                            </div>
                        </template>

                        <div class="field-list">
                            <div
v-for="(field, index) in formConfig.fields" :key="field.id" class="field-item"
                                :class="{ 'field-item-active': activeFieldId === field.id }"
                                @click="setActiveField(field.id)">
                                <div class="field-info">
                                    <div class="field-title">
                                        <span class="field-index">{{ index + 1 }}</span>
                                        <span class="field-label">{{ field.label }}</span>
                                        <el-tag size="small" type="info">{{ getFieldTypeLabel(field.type) }}</el-tag>
                                        <!-- <el-tag size="small" type="warning">{{ field.span }}</el-tag> -->
                                        <el-tag v-if="field.required" size="small" type="danger">必填</el-tag>
                                    </div>
                                    <div class="field-actions">
                                        <el-icon
v-if="index > 0" size="small" class="actionsIcon"
                                            @click.stop="moveFieldUp(index)">
                                            <ArrowUp />
                                        </el-icon>
                                        <el-icon
v-if="index < formConfig.fields.length - 1" size="small"
                                            class="actionsIcon" @click.stop="moveFieldDown(index)">
                                            <ArrowDown />
                                        </el-icon>
                                        <el-icon size="small" class="actionsIcon" @click.stop="removeField(index)">
                                            <Delete />
                                        </el-icon>


                                        <!-- <el-button v-if="index > 0" type="text" :icon="ArrowUp" size="small"
                                            @click.stop="moveFieldUp(index)" title="上移" />
                                        <el-button v-if="index < formConfig.fields.length - 1" type="text"
                                            :icon="ArrowDown" size="small" @click.stop="moveFieldDown(index)"
                                            title="下移" />
                                        <el-button type="text" :icon="Delete" size="small"
                                            @click.stop="removeField(index)" title="删除" /> -->
                                    </div>
                                </div>
                            </div>
                        </div>
                    </el-card>

                    <!-- 表单设置 -->
                    <el-card class="config-card mt-2" size="small">
                        <template #header>
                            <div class="card-header">
                                <span style="font-size: 14px;">表单设置</span>
                            </div>
                        </template>

                        <el-form :model="formConfig" label-width="90px" size="small" label-position="top">
                            <el-form-item label="表单标题">
                                <el-input v-model="formConfig.title" placeholder="表单标题" size="small" />
                            </el-form-item>

                            <!-- <div class="compact-row">
                                <el-form-item label="提交按钮" style="flex: 1;">
                                    <el-input v-model="formConfig.submitText" disabled placeholder="提交" size="small" />
                                </el-form-item>

                                <el-form-item label="取消按钮" style="flex: 1;">
                                    <el-input v-model="formConfig.cancelText" disabled placeholder="取消" size="small" />
                                </el-form-item>
                            </div> -->

                            <!-- <el-form-item label="弹窗宽度">
                                <el-input v-model="formConfig.width" placeholder="500px" size="small">
                                    <template #append>px</template>
                                </el-input>
                            </el-form-item> -->
                        </el-form>
                    </el-card>
                </div>

                <!-- 右侧预览区域 -->
                <div class="config-right">
                    <!-- 实时预览卡片 -->
                    <el-card class="preview-card" size="small">
                        <template #header>
                            <div class="card-header">
                                <span style="font-size: 14px;">实时预览</span>
                                <div class="header-actions">
                                    <el-button type="primary" :icon="Download" size="small" @click="saveConfig">
                                        保存配置
                                    </el-button>
                                    <el-button
type="danger" :icon="Delete" size="small" @click="clearConfig"
                                        v-if="formConfig.fields.length > 0">
                                        清空
                                    </el-button>
                                </div>
                            </div>
                        </template>

                        <div class="preview-container">
                            <el-card shadow="never" class="form-preview" size="small">
                                <div class="preview-header">
                                    <h4>{{ formConfig.title || '表单预览' }}</h4>
                                    <p class="preview-desc">根据左侧配置生成的预览效果</p>
                                </div>

                                <el-form ref="previewFormRef" :model="previewFormData" label-width="80px" size="small">
                                    <el-row :gutter="16">
                                        <template v-for="field in formConfig.fields" :key="field.id">
                                            <el-col :span="field.span">
                                                <el-form-item
:label="field.label" :prop="field.fieldName" :rules="field.required ? [
            { required: true, message: `${field.label}不能为空`, trigger: 'blur' }
        ] : []">
                                                    <!-- 输入框 -->
                                                    <el-input
v-if="field.type === 'input'"
                                                        v-model="previewFormData[field.fieldName]"
                                                        :placeholder="field.placeholder || `请输入${field.label}`"
                                                        size="small" />

                                                    <!-- 下拉选择 -->
                                                    <el-select
v-else-if="field.type === 'select'"
                                                        v-model="previewFormData[field.fieldName]"
                                                        :placeholder="field.placeholder || `请选择${field.label}`"
                                                        size="small" style="width: 100%">
                                                        <el-option
v-for="option in field.options" :key="option.value"
                                                            :label="option.label" :value="option.value" size="small" />
                                                    </el-select>

                                                    <!-- 单选框 -->
                                                    <el-radio-group
v-else-if="field.type === 'radio'"
                                                        v-model="previewFormData[field.fieldName]">
                                                        <el-radio
v-for="option in field.options" :key="option.value"
                                                            :label="option.value" size="small">
                                                            {{ option.label }}
                                                        </el-radio>
                                                    </el-radio-group>

                                                    <!-- 多选框 -->
                                                    <el-checkbox-group
v-else-if="field.type === 'checkbox'"
                                                        v-model="previewFormData[field.fieldName]">
                                                        <el-checkbox
v-for="option in field.options" :key="option.value"
                                                            :label="option.value" size="small">
                                                            {{ option.label }}
                                                        </el-checkbox>
                                                    </el-checkbox-group>

                                                    <!-- 文本域 -->
                                                    <el-input
v-else-if="field.type === 'textarea'"
                                                        v-model="previewFormData[field.fieldName]" type="textarea"
                                                        :rows="2"
                                                        :placeholder="field.placeholder || `请输入${field.label}`"
                                                        size="small" />

                                                    <!-- 日期选择器 -->
                                                    <el-date-picker
v-else-if="field.type === 'datepicker'"
                                                        v-model="previewFormData[field.fieldName]" type="date"
                                                        :placeholder="field.placeholder || `请选择${field.label}`"
                                                        size="small" style="width: 100%" />
                                                </el-form-item>
                                            </el-col>
                                        </template>
                                    </el-row>

                                    <div v-if="formConfig.fields.length === 0" class="empty-preview">
                                        <el-empty description="暂无字段，请在左侧添加字段" :image-size="80" />
                                    </div>

                                    <div v-else class="preview-actions">
                                        <el-button type="primary" size="small">
                                            {{ formConfig.submitText || '提交' }}
                                        </el-button>
                                        <el-button size="small">
                                            {{ formConfig.cancelText || '取消' }}
                                        </el-button>
                                    </div>
                                </el-form>
                            </el-card>
                        </div>
                    </el-card>

                    <!-- 配置信息展示卡片（单独卡片） -->
                    <el-card shadow="never" class="config-json mt-2" size="small">
                        <template #header>
                            <div class="card-header">
                                <span style="font-size: 14px;">配置数据 ({{ formConfig.fields.length }}个字段)</span>
                                <el-button
type="text" :icon="CopyDocument" size="small" @click="copyConfig"
                                    title="复制配置" />
                            </div>
                        </template>
                        <pre>{{ JSON.stringify(formConfig, null, 2) }}</pre>
                    </el-card>
                </div>
            </div>
        <!-- </el-drawer> -->

        <!-- 触发按钮 -->
        <!-- <el-button type="primary" @click="openConfig" :icon="Setting" size="small">
            配置表单
        </el-button> -->
    </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import {
    Setting,
    Plus,
    Delete,
    Download,
    Close,
    ArrowUp,
    ArrowDown,
    CopyDocument
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormConfig, FormFieldConfig, FieldOption } from './types'

const drawerVisible = ref(true)
const fieldFormRef = ref<FormInstance>()
const previewFormRef = ref<FormInstance>()
const activeFieldId = ref<string>('')

// 组件类型选项
const componentTypes = [
    { label: '输入框', value: 'input' },
    { label: '下拉选择', value: 'select' },
    { label: '单选框', value: 'radio' },
    { label: '多选框', value: 'checkbox' },
    { label: '文本域', value: 'textarea' },
    { label: '日期选择器', value: 'datepicker' }
]

// 表单配置
const formConfig = reactive<FormConfig>({
    title: '信息收集表单',
    fields: [],
    submitText: '提交',
    cancelText: '取消',
    width: '500px'
})

// 当前编辑的字段
const currentField = reactive<Partial<FormFieldConfig>>({
    label: '',
    fieldName: '',
    type: 'input',
    options: [],
    span: 12,
    required: false,
    placeholder: '',
    defaultValue: ''
})

// 预览表单数据
const previewFormData = ref<Record<string, any>>({})

// 表单验证规则
const fieldRules: FormRules = {
    label: [{ required: true, message: '请输入字段标签', trigger: 'blur' }],
    fieldName: [{
        required: true,
        message: '请输入字段名称（英文）',
        trigger: 'blur',
        pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/,
        transform: (value: string) => value?.trim()
    }],
    type: [{ required: true, message: '请选择组件类型', trigger: 'change' }],
    span: [{ required: true, message: '请设置占宽比例', trigger: 'change' }]
}

// 打开配置抽屉
const openConfig = () => {
    drawerVisible.value = true
}

// 方法用于加载配置
const loadConfig = (config: FormConfig) => {
  // 清空现有配置
  formConfig.fields = []
  
  // 加载新配置
  formConfig.title = config.title || '信息收集表单'
  formConfig.submitText = config.submitText || '提交'
  formConfig.cancelText = config.cancelText || '取消'
  formConfig.width = config.width || '500px'
  
  // 加载字段
  if (config.fields) {
    formConfig.fields = [...config.fields]
    
    // 更新预览数据
    previewFormData.value = {}
    config.fields.forEach(field => {
      if (field.type === 'checkbox') {
        previewFormData.value[field.fieldName] = field.defaultValue ? 
          (Array.isArray(field.defaultValue) ? field.defaultValue : [field.defaultValue]) : []
      } else {
        previewFormData.value[field.fieldName] = field.defaultValue !== undefined ? field.defaultValue : ''
      }
    })
  }
}
// 添加选项
const addOption = () => {
    if (!currentField.options) {
        currentField.options = []
    }
    const index = currentField.options.length + 1
    currentField.options.push({
        label: `选项${index}`,
        value: `option${index}`
    })
}

// 删除选项
const removeOption = (index: number) => {
    if (currentField.options && currentField.options.length > 1) {
        currentField.options.splice(index, 1)
    } else if (currentField.options) {
        currentField.options[index] = { label: '', value: '' }
    }
}

// 处理组件类型变化
const handleTypeChange = (type: string) => {
    if (['select', 'radio', 'checkbox'].includes(type)) {
        if (!currentField.options || currentField.options.length === 0) {
            currentField.options = [
                { label: '选项1', value: 'option1' },
                { label: '选项2', value: 'option2' }
            ]
        }
    } else {
        currentField.options = []
    }
}

// 获取默认值占位符
const getDefaultValuePlaceholder = (type: string) => {
    switch (type) {
        case 'select':
        case 'radio':
            return '选项值'
        case 'checkbox':
            return '多个用逗号分隔'
        case 'datepicker':
            return '2024-01-01'
        default:
            return '默认值'
    }
}

// 添加字段
const addField = async () => {
    if (!fieldFormRef.value) return

    try {
        await fieldFormRef.value.validate()

        const newField: FormFieldConfig = {
            id: `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            label: currentField.label!,
            fieldName: currentField.fieldName!,
            type: currentField.type!,
            span: currentField.span!,
            required: currentField.required || false,
            placeholder: currentField.placeholder,
            defaultValue: currentField.defaultValue,
            options: currentField.options ? [...currentField.options] : undefined
        }

        formConfig.fields.push(newField)
        activeFieldId.value = newField.id

        // 重置当前字段
        resetCurrentField()

        // 初始化预览数据
        if (newField.defaultValue !== undefined) {
            previewFormData.value[newField.fieldName] = newField.defaultValue
        } else if (newField.type === 'checkbox') {
            previewFormData.value[newField.fieldName] = []
        }

        ElMessage.success('字段添加成功')
    } catch (error) {
        console.error('字段验证失败:', error)
    }
}

// 重置当前字段
const resetCurrentField = () => {
    Object.assign(currentField, {
        label: '',
        fieldName: '',
        type: 'input',
        options: [],
        span: 12,
        required: false,
        placeholder: '',
        defaultValue: ''
    })

    if (fieldFormRef.value) {
        fieldFormRef.value.resetFields()
    }
}

// 删除字段
const removeField = (index: number) => {
    const field = formConfig.fields[index]
    const fieldName = field.fieldName

    // 从预览数据中删除
    if (previewFormData.value[fieldName]) {
        delete previewFormData.value[fieldName]
    }

    formConfig.fields.splice(index, 1)

    // 如果删除的是当前激活的字段，则清空激活状态
    if (activeFieldId.value === field.id) {
        activeFieldId.value = ''
    }

    ElMessage.success('字段删除成功')
}

// 上移字段
const moveFieldUp = (index: number) => {
    if (index > 0) {
        const temp = formConfig.fields[index]
        formConfig.fields.splice(index, 1)
        formConfig.fields.splice(index - 1, 0, temp)
    }
}

// 下移字段
const moveFieldDown = (index: number) => {
    if (index < formConfig.fields.length - 1) {
        const temp = formConfig.fields[index]
        formConfig.fields.splice(index, 1)
        formConfig.fields.splice(index + 1, 0, temp)
    }
}

// 设置激活字段
const setActiveField = (fieldId: string) => {
    activeFieldId.value = fieldId
}

// 获取字段类型标签
const getFieldTypeLabel = (type: string) => {
    const typeMap: Record<string, string> = {
        'input': '输入框',
        'select': '下拉框',
        'radio': '单选',
        'checkbox': '多选',
        'textarea': '文本域',
        'datepicker': '日期'
    }
    return typeMap[type] || type
}

// 清空配置
const clearConfig = () => {
    ElMessageBox.confirm('确定要清空所有字段配置吗？', '确认清空', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
    }).then(() => {
        formConfig.fields = []
        previewFormData.value = {}
        activeFieldId.value = ''
        ElMessage.success('配置已清空')
    }).catch(() => { })
}

// 复制配置
const copyConfig = async () => {
    try {
        const configStr = JSON.stringify(formConfig, null, 2)
        await navigator.clipboard.writeText(configStr)
        ElMessage.success('配置已复制到剪贴板')
    } catch (err) {
        console.error('复制失败:', err)
        ElMessage.error('复制失败')
    }
}

// 保存配置
const saveConfig = () => {
    if (formConfig.fields.length === 0) {
        ElMessage.warning('请至少添加一个字段')
        return
    }

    const configJson = JSON.stringify(formConfig, null, 2)

    // 这里可以添加保存逻辑，比如调用API或保存到本地存储
    console.log('保存配置:', configJson)

    // 触发保存事件
    emit('save', { ...formConfig })

    ElMessage.success('配置保存成功！')

    // 关闭抽屉
    drawerVisible.value = false
}

// 监听字段变化，更新预览数据
watch(
    () => formConfig.fields,
    (fields) => {
        fields.forEach(field => {
            if (field.fieldName && !(field.fieldName in previewFormData.value)) {
                if (field.type === 'checkbox') {
                    previewFormData.value[field.fieldName] = []
                } else {
                    previewFormData.value[field.fieldName] = field.defaultValue || ''
                }
            }
        })
    },
    { deep: true }
)

// 定义事件
const emit = defineEmits<{
    save: [config: FormConfig]
}>()

// 接收外部配置
const props = defineProps<{
    initialConfig?: FormConfig
}>()

// 初始化外部配置
if (props.initialConfig) {
    Object.assign(formConfig, props.initialConfig)
}
defineExpose({
  loadConfig
})
</script>

<style scoped lang="scss">
.config-container {
    display: inline-block;
    width: 100%;
}

.config-drawer {
    display: flex;
    height: 100%;
    width: 100%;
}

.config-left {
    width: 320px;
    padding: 16px;
    border-right: 1px solid #e8e8e8;
    overflow-y: auto;
    background-color: #fafafa;
}

.config-right {
    flex: 1;
    padding: 16px;
    overflow-y: auto;
}

.config-card,
.preview-card {
    height: auto;

    :deep(.el-card__header) {
        padding: 12px 16px;
    }
}

.card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.header-actions {
    display: flex;
    gap: 8px;
}

.compact-form {
    display: flex;
    flex-direction: column;
}

.compact-row {
    display: flex;
    gap: 12px;

    :deep(.el-form-item) {
        margin-bottom: 0;
    }
}

.span-config {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.span-value {
    flex: 1;
    text-align: center;
    font-weight: bold;
    color: #409eff;
}

.options-config {
    width: 100%;
}

.compact-options {
    background: #f8f9fa;
    padding: 8px;
    border-radius: 4px;
    border: 1px solid #e8e8e8;
}

.option-item {
    display: flex;
    align-items: center;
    margin-bottom: 8px;
}

.compact-option {
    margin-bottom: 6px;
}

.compact-btn {
    margin-left: 4px;
    width: 24px;
    height: 24px;
}

.field-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.field-item {
    padding: 2px 5px;
    background: white;
    border: 1px solid #e8e8e8;
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
        border-color: #409eff;
        box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);

        .field-actions {
            opacity: 1;
        }
    }

    &-active {
        border-color: #409eff;
        background-color: #f0f7ff;
    }
}

.field-info {
    width: 100%;
    display: flex;
    // justify-content: space-between;
    align-items: center;
}

.field-title {
    display: flex;
    align-items: center;
    gap: 2px;
    flex: 1;
    overflow: hidden;
}

.field-index {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    background: #409eff;
    color: white;
    border-radius: 50%;
    font-size: 12px;
    margin-right: 6px;
    flex-shrink: 0; // 防止在空间不足时被挤压
    min-width: 20px; // 确保最小宽度
    min-height: 20px; // 确保最小高度
}

.field-label {
    width: 50px;
    font-size: 12px;
    font-weight: 500;
    margin-right: 3px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.field-actions {
    display: flex;
    justify-content: right;
    flex: 1;
    max-width: 60px;
    min-width: 30px;
    // gap: 4px;
    // opacity: 0.7;

    .actionsIcon {
        cursor: pointer;
        color: #409eff;
        font-size: 18px;
        margin-left: 6px;
    }
}

.preview-container {
    height: 100%;
}

.form-preview {
    border: 1px solid #e8e8e8;
    border-radius: 6px;
    // padding: 16px;
    background: white;
}

.preview-header {
    margin-bottom: 20px;
    padding-bottom: 12px;
    border-bottom: 1px solid #f0f0f0;
    text-align: left;

    h4 {
        margin: 0 0 4px 0;
        color: #333;
        font-size: 16px;
    }

    .preview-desc {
        margin: 0;
        color: #999;
        font-size: 12px;
    }
}

.preview-actions {
    display: flex;
    justify-content: end;
    // gap: 3px;
    margin-top: 10px;
    padding-top: 16px;
    border-top: 1px solid #f0f0f0;
}

.empty-preview {
    padding: 40px 0;
    text-align: center;
}

.config-json {
    pre {
        margin: 0;
        padding: 12px;
        background: #f5f7fa;
        border-radius: 4px;
        max-height: 250px;
        overflow-y: auto;
        font-size: 11px;
        line-height: 1.4;
        font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
    }
}

.mt-2 {
    margin-top: 16px;
}

:deep(.el-drawer__body) {
    padding: 0;
}

:deep(.el-form-item--small) {
    .el-form-item__label {
        font-size: 12px;
        padding-bottom: 4px;
    }

    & {
        margin-bottom: 16px;
    }
}

:deep(.el-tag) {
    height: 20px;
    line-height: 20px;
    font-size: 11px;
    padding: 0 4px;
}
</style>