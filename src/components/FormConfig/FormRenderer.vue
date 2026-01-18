<template>
    <el-dialog
v-model="dialogVisible" :title="formConfig.title" :width="formConfig.width || '600px'"
        @close="handleClose">
        <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
            <el-row :gutter="20">
                <template v-for="field in formConfig.fields" :key="field.id">
                    <el-col :span="field.span">
                        <el-form-item :label="field.label" :prop="field.fieldName" :rules="getFieldRules(field)">
                            <!-- 输入框 -->
                            <el-input
v-if="field.type === 'input'" v-model="formData[field.fieldName]"
                                :placeholder="field.placeholder || `请输入${field.label}`" />

                            <!-- 下拉选择 -->
                            <el-select
v-else-if="field.type === 'select'" v-model="formData[field.fieldName]"
                                :placeholder="field.placeholder || `请选择${field.label}`" style="width: 100%">
                                <el-option
v-for="option in field.options" :key="option.value" :label="option.label"
                                    :value="option.value" />
                            </el-select>

                            <!-- 单选框 -->
                            <el-radio-group v-else-if="field.type === 'radio'" v-model="formData[field.fieldName]">
                                <el-radio v-for="option in field.options" :key="option.value" :label="option.value">
                                    {{ option.label }}
                                </el-radio>
                            </el-radio-group>

                            <!-- 多选框 -->
                            <el-checkbox-group
v-else-if="field.type === 'checkbox'"
                                v-model="formData[field.fieldName]">
                                <el-checkbox v-for="option in field.options" :key="option.value" :label="option.value">
                                    {{ option.label }}
                                </el-checkbox>
                            </el-checkbox-group>

                            <!-- 文本域 -->
                            <el-input
v-else-if="field.type === 'textarea'" v-model="formData[field.fieldName]"
                                type="textarea" :rows="3" :placeholder="field.placeholder || `请输入${field.label}`" />

                            <!-- 日期选择器 -->
                            <el-date-picker
v-else-if="field.type === 'datepicker'" v-model="formData[field.fieldName]"
                                type="date" :placeholder="field.placeholder || `请选择${field.label}`"
                                style="width: 100%" />
                        </el-form-item>
                    </el-col>
                </template>
            </el-row>
        </el-form>

        <template #footer>
            <span class="dialog-footer">
                <el-button @click="handleCancel">
                    {{ formConfig.cancelText || '取消' }}
                </el-button>
                <el-button type="primary" @click="handleSubmit">
                    {{ formConfig.submitText || '提交' }}
                </el-button>
            </span>
        </template>
    </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import type { FormConfig, FormFieldConfig } from './types'

const props = defineProps<{
    visible: boolean
    config: FormConfig
}>()

const emit = defineEmits<{
    'update:visible': [visible: boolean]
    submit: [formData: Record<string, any>]
    cancel: []
}>()

const formRef = ref<FormInstance>()
const formData = reactive<Record<string, any>>({})
const formRules = computed(() => {
    const rules: FormRules = {}
    props.config.fields.forEach(field => {
        if (field.required) {
            rules[field.fieldName] = [
                { required: true, message: `${field.label}不能为空`, trigger: 'blur' }
            ]
        }
    })
    return rules
})

// 获取字段规则
const getFieldRules = (field: FormFieldConfig) => {
    const rules = []

    if (field.required) {
        rules.push({ required: true, message: `${field.label}不能为空`, trigger: 'blur' })
    }

    if (field.rules) {
        rules.push(...field.rules)
    }

    return rules
}

// 弹窗显示状态
const dialogVisible = computed({
    get: () => props.visible,
    set: (value) => emit('update:visible', value)
})

// 表单配置
const formConfig = computed(() => props.config)

// 初始化表单数据
const initFormData = () => {
    props.config.fields.forEach(field => {
        formData[field.fieldName] = field.defaultValue || ''
    })
}

// 提交表单
const handleSubmit = async () => {
    if (!formRef.value) return

    try {
        await formRef.value.validate()
        emit('submit', { ...formData })
        dialogVisible.value = false
    } catch (error) {
        console.error('表单验证失败:', error)
    }
}

// 取消
const handleCancel = () => {
    dialogVisible.value = false
    emit('cancel')
}

// 关闭弹窗
const handleClose = () => {
    if (formRef.value) {
        formRef.value.resetFields()
    }
}

// 监听配置变化，重新初始化表单数据
watch(
    () => props.config,
    () => {
        initFormData()
    },
    { immediate: true }
)
</script>

<style scoped>
.dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
}
</style>