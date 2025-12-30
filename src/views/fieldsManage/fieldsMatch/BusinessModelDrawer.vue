<template>
  <el-drawer
    v-model="visible"
    :title="drawerTitle"
    direction="rtl"
    size="520px"
    class="custom-drawer"
  >
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      style="padding: 12px 20px 0"
    >
      <el-form-item label="模型名称" prop="name" required>
        <el-input v-model="formData.name" placeholder="请输入模型名称" />
      </el-form-item>

      <el-form-item label="分类" prop="categoryId">
        <el-tree-select
          v-model="formData.categoryId"
          :data="categoryTreeWithDisabled"
          :props="{ label: 'name', value: 'id', children: 'children', disabled: 'disabled' }"
          check-strictly
          placeholder="请选择分类（可选，后续可通过拖拽绑定）"
          class="w-100"
          clearable
          :render-after-expand="false"
          default-expand-all
        />
      </el-form-item>

      <el-form-item label="描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          maxlength="200"
          show-word-limit
          placeholder="请输入描述"
        />
      </el-form-item>

      <el-form-item label="字段" v-if="!isEditMode">
        <div style="width: 100%">
          <el-select
            v-model="formData.selectedFieldIds"
            multiple
            filterable
            placeholder="请选择要绑定的字段（可选）"
            
            collapse-tags
            collapse-tags-tooltip
          >
            <el-option
              v-for="field in fieldList"
              :key="field.id"
              :label="field.name || field.fieldName"
              :value="field.id"
            >
              <span style="float: left">{{ field.name || field.fieldName }}</span>
              <span style="float: right; color: #8492a6; font-size: 13px">
                {{ field.fieldType || '未知' }}
              </span>
            </el-option>
          </el-select>
          <el-button
            type="primary"
            link
            size="small"
            style="margin-top: 8px; padding-left: 0"
            @click="handleCreateNewField"
          >
            <el-icon class="mr-4px"><Plus /></el-icon>
            创建新字段
          </el-button>
        </div>
        <div style="font-size: 12px; color: #909399; margin-top: 4px">
          可以绑定已有字段或创建新字段，后续也可以从字段池拖拽添加
        </div>
      </el-form-item>
    </el-form>

    <template #footer>
      <div style="padding: 10px 20px">
        <el-button type="primary" @click="submitForm" :loading="formLoading">确 定</el-button>
        <el-button @click="visible = false">取 消</el-button>
      </div>
    </template>
  </el-drawer>

  <!-- 创建新字段对话框 -->
  <el-dialog
    v-model="newFieldDialogVisible"
    title="创建新字段"
    width="600px"
    :close-on-click-modal="false"
    @closed="resetNewFieldForm"
  >
    <el-form
      ref="newFieldFormRef"
      :model="newFieldFormData"
      :rules="newFieldFormRules"
      label-width="100px"
    >
      <el-form-item label="字段名称" prop="name">
        <el-input v-model="newFieldFormData.name" placeholder="请输入字段名称" />
      </el-form-item>
      <el-form-item label="字段编码" prop="fieldName">
        <el-input v-model="newFieldFormData.fieldName" placeholder="请输入字段编码（英文）" />
      </el-form-item>
      <el-form-item label="字段类型" prop="fieldType">
        <el-select v-model="newFieldFormData.fieldType" placeholder="请选择字段类型" class="w-100">
          <el-option label="字符串" value="STRING" />
          <el-option label="整数" value="INTEGER" />
          <el-option label="浮点数" value="FLOAT" />
          <el-option label="布尔值" value="BOOLEAN" />
          <el-option label="日期" value="DATE" />
          <el-option label="日期时间" value="DATETIME" />
          <el-option label="文本" value="TEXT" />
        </el-select>
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input
          v-model="newFieldFormData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入字段描述"
        />
      </el-form-item>
      <el-form-item label="单位" prop="unit">
        <el-input v-model="newFieldFormData.unit" placeholder="请输入单位（可选）" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="newFieldDialogVisible = false">取 消</el-button>
      <el-button type="primary" @click="handleSubmitNewField" :loading="newFieldSubmitLoading">确 定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed } from 'vue'
import type { FormRules } from 'element-plus'
import { useMessage } from '@/hooks/web/useMessage'
import { useI18n } from '@/hooks/web/useI18n'
import { Plus } from '@element-plus/icons-vue'
import * as BusinessModelApi from '@/api/businessModels'
import * as FieldApi from '@/api/fields'

defineOptions({ name: 'BusinessModelDrawer' })

interface BusinessTypeOption {
  value: string | number
  label: string
}

interface CategoryNode {
  id: number
  name: string
  children?: CategoryNode[]
}

interface FieldItem {
  id: number
  name?: string
  fieldName?: string
  fieldType?: string
  description?: string
}

const props = defineProps<{
  businessTypeOptions?: BusinessTypeOption[]
  defaultBusinessTypeCode?: string | number
  categoryTree?: CategoryNode[]
  initialCategoryId?: number | null
  fieldList?: FieldItem[]
}>()

const message = useMessage()
const { t } = useI18n()

interface BusinessModelFormModel {
  id?: number
  name: string
  businessTypeCode: string | number
  categoryId?: number | null
  description: string
  status: number
  selectedFieldIds?: number[]
}

const visible = ref(false)
const formLoading = ref(false)
const formRef = ref()
const isEditMode = ref(false)

const formData = ref<BusinessModelFormModel>({
  name: '',
  businessTypeCode: props.defaultBusinessTypeCode || '',
  categoryId: null,
  description: '',
  status: 1,
  selectedFieldIds: []
})

const fieldList = computed(() => props.fieldList || [])

const formRules = reactive<FormRules>({
  name: [{ required: true, message: '模型名称不能为空', trigger: 'blur' }],
  businessTypeCode: [{ required: true, message: '业务类型不能为空', trigger: 'change' }]
})

// 新字段创建对话框
const newFieldDialogVisible = ref(false)
const newFieldSubmitLoading = ref(false)
const newFieldFormRef = ref()
const newFieldFormData = ref({
  name: '',
  fieldName: '',
  fieldType: '',
  description: '',
  unit: ''
})

const newFieldFormRules = reactive<FormRules>({
  name: [{ required: true, message: '字段名称不能为空', trigger: 'blur' }],
  fieldName: [
    { required: true, message: '字段编码不能为空', trigger: 'blur' },
    { pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/, message: '字段编码必须以字母开头，只能包含字母、数字和下划线', trigger: 'blur' }
  ],
  fieldType: [{ required: true, message: '字段类型不能为空', trigger: 'change' }]
})

// 判断节点是否是叶子节点
const isLeafNode = (node: CategoryNode): boolean => {
  return !node.children || node.children.length === 0
}

// 处理分类树，显示完整树结构，但禁用非叶子节点
const categoryTreeWithDisabled = computed(() => {
  if (!props.categoryTree || props.categoryTree.length === 0) {
    return []
  }
  
  // 递归处理树节点，给非叶子节点添加 disabled 属性
  const processTree = (nodes: CategoryNode[]): any[] => {
    return nodes.map(node => {
      const isLeaf = isLeafNode(node)
      const processedNode: any = {
        ...node,
        disabled: !isLeaf // 非叶子节点禁用
      }
      
      if (node.children && node.children.length > 0) {
        processedNode.children = processTree(node.children)
      }
      
      return processedNode
    })
  }
  
  return processTree(props.categoryTree)
})

const drawerTitle = computed(() => {
  return isEditMode.value ? '编辑模型' : '新增模型'
})

const resetForm = () => {
  formData.value = {
    name: '',
    businessTypeCode: props.defaultBusinessTypeCode || '',
    categoryId: props.initialCategoryId ?? null,
    description: '',
    status: 1,
    selectedFieldIds: []
  }
  formRef.value?.resetFields?.()
  isEditMode.value = false
}

const resetNewFieldForm = () => {
  newFieldFormData.value = {
    name: '',
    fieldName: '',
    fieldType: '',
    description: '',
    unit: ''
  }
  newFieldFormRef.value?.clearValidate?.()
}

const handleCreateNewField = () => {
  resetNewFieldForm()
  newFieldDialogVisible.value = true
}

const handleSubmitNewField = async () => {
  if (!newFieldFormRef.value) return
  const valid = await newFieldFormRef.value.validate()
  if (!valid) return

  newFieldSubmitLoading.value = true
  try {
    const createResult = await FieldApi.createField({
      name: newFieldFormData.value.name,
      fieldName: newFieldFormData.value.fieldName,
      fieldType: newFieldFormData.value.fieldType,
      description: newFieldFormData.value.description || undefined,
      unit: newFieldFormData.value.unit || undefined,
      source: 'CUSTOM',
      status: 1
    })
    
    // 获取新创建的字段ID
    const newFieldId = createResult?.data?.id || createResult?.id || createResult
    
    if (newFieldId) {
      // 将新字段ID添加到已选字段列表
      if (!formData.value.selectedFieldIds) {
        formData.value.selectedFieldIds = []
      }
      if (!formData.value.selectedFieldIds.includes(newFieldId)) {
        formData.value.selectedFieldIds.push(newFieldId)
      }
      
      message.success('字段创建成功，已添加到选择列表')
      newFieldDialogVisible.value = false
      
      // 通知父组件刷新字段列表
      emit('fieldCreated')
    }
  } catch (error) {
    console.error('创建字段失败', error)
    message.error('创建字段失败')
  } finally {
    newFieldSubmitLoading.value = false
  }
}

const open = (businessTypeCode?: string | number, categoryId?: number | null) => {
  visible.value = true
  resetForm()
  isEditMode.value = false
  
  if (businessTypeCode !== undefined && businessTypeCode !== null) {
    formData.value.businessTypeCode = businessTypeCode
  } else if (props.defaultBusinessTypeCode) {
    formData.value.businessTypeCode = props.defaultBusinessTypeCode
  }
  
  if (categoryId !== undefined && categoryId !== null) {
    formData.value.categoryId = categoryId
  } else if (props.initialCategoryId !== undefined) {
    formData.value.categoryId = props.initialCategoryId
  }
}

const openForEdit = async (model: any) => {
  visible.value = true
  isEditMode.value = true
  
  try {
    // 加载模型详情
    const detail = await BusinessModelApi.getBusinessModel(model.id)
    const modelData = (Array.isArray(detail) && detail) || detail?.data || detail
    
    formData.value = {
      id: modelData.id,
      name: modelData.name || '',
      businessTypeCode: modelData.businessTypeCode || props.defaultBusinessTypeCode || '',
      categoryId: modelData.categoryId || null,
      description: modelData.description || '',
      status: modelData.status ?? 1,
      selectedFieldIds: []
    }
  } catch (error) {
    console.error('加载模型详情失败', error)
    message.error('加载模型详情失败')
    // 使用传入的模型数据作为后备
    formData.value = {
      id: model.id,
      name: model.name || '',
      businessTypeCode: model.businessTypeCode || props.defaultBusinessTypeCode || '',
      categoryId: model.categoryId || null,
      description: model.description || '',
      status: model.status ?? 1,
      selectedFieldIds: []
    }
  }
}

defineExpose({ open, openForEdit })

watch(
  () => props.defaultBusinessTypeCode,
  (val) => {
    if (val !== undefined && val !== null && !formData.value.businessTypeCode) {
      formData.value.businessTypeCode = val
    }
  }
)

watch(
  () => props.initialCategoryId,
  (val) => {
    if (val !== undefined && val !== null && !formData.value.categoryId) {
      formData.value.categoryId = val
    }
  }
)

const emit = defineEmits<{
  (e: 'success'): void
  (e: 'fieldCreated'): void
}>()

const submitForm = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return

  formLoading.value = true
  try {
    const submitData: any = {
      name: formData.value.name,
      businessTypeCode: formData.value.businessTypeCode,
      description: formData.value.description,
      status: formData.value.status
    }
    
    // 如果有分类ID，添加到提交数据中
    if (formData.value.categoryId) {
      submitData.categoryId = formData.value.categoryId
    }
    
    if (isEditMode.value && formData.value.id) {
      await BusinessModelApi.updateBusinessModel({ ...submitData, id: formData.value.id })
      message.success(t('common.updateSuccess'))
    } else {
      // 创建模型
      const createResult = await BusinessModelApi.createBusinessModel(submitData)
      const modelId = createResult?.data?.id || createResult?.id
      
      // 如果创建成功且有选中的字段，则绑定字段
      if (modelId && formData.value.selectedFieldIds && formData.value.selectedFieldIds.length > 0) {
        try {
          await BusinessModelApi.assignFieldsToModel({
            modelId: modelId,
            fieldAssignments: formData.value.selectedFieldIds.map(fieldId => ({
              fieldId: fieldId
            }))
          })
        } catch (fieldError) {
          console.error('绑定字段失败', fieldError)
          // 模型已创建成功，即使字段绑定失败也提示成功，但记录错误
          message.warning('模型创建成功，但字段绑定失败，请稍后手动添加字段')
        }
      }
      
      message.success(t('common.createSuccess'))
    }
    
    visible.value = false
    emit('success')
  } catch (error) {
    console.error('保存业务模型失败', error)
    message.error(isEditMode.value ? '更新失败' : '创建失败')
  } finally {
    formLoading.value = false
  }
}
</script>

<style scoped>
.w-100 {
  width: 100%;
}

.custom-drawer :deep(.el-drawer__header) {
  margin-bottom: 8px;
}
</style>

