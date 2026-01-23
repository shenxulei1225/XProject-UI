<template>
  <el-drawer
    v-model="visible"
    :title="drawerTitle"
    direction="rtl"
    size="480px"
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

      <el-form-item label="父级分类" prop="parentId">
        <el-tree-select
          v-model="formData.parentId"
          :data="parentTreeOptions"
          :props="treeProps"
          default-expand-all
          check-strictly
          :teleported="false"
          class="w-100"
          placeholder="选择父级分类，不选则为顶级"
          value-key="id"
          clearable
        />
      </el-form-item>

      <el-form-item label="分类名称" prop="name" required>
        <el-input v-model="formData.name" placeholder="请输入分类名称" />
      </el-form-item>

      <!-- <el-form-item label="业务类型" prop="businessTypeCode" required>
        <el-select
          v-model="formData.businessTypeCode"
          placeholder="请选择业务类型"
          class="w-100"
          clearable
        >
          <el-option
            v-for="item in businessTypeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item> -->

      <el-form-item label="排序" prop="sort" v-if="formType != 'create'">
        <el-input-number
          v-model="formData.sort"
          :min="0"
          :max="9999"
          controls-position="right"
          class="w-100"
        />
      </el-form-item>

      <el-form-item label="状态" prop="status" v-if="formType != 'create'">
        <el-switch
          v-model="formData.status"
          :active-value="1"
          :inactive-value="0"
          active-text="启用"
          inactive-text="停用"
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
    </el-form>

    <template #footer>
      <div style="padding: 10px 20px">
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="visible = false">取 消</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script lang="ts" setup>
import type { FormRules } from 'element-plus'
import * as CategoryApi from '@/api/system/category'
defineOptions({ name: 'CategoryDrawer' })

interface BusinessTypeOption {
  value: string | number
  label: string
  dictType?: string
  colorType?: any
  cssClass?: string
}

const props = defineProps<{
  businessTypeOptions?: BusinessTypeOption[]
  defaultBusinessType?: string | number
  fixedBusinessTypeCode?: string | number // 固定的业务类型代码，设置后不可修改
}>()

const message = useMessage()
const { t } = useI18n()

type FormType = 'create' | 'update'

interface CategoryFormModel {
  id?: number
  name: string
  parentId: number | null
  businessTypeCode: string | number
  sort: number
  description: string
  status: number
}

const visible = ref(false)
const drawerTitle = ref('')
const formType = ref<FormType>('create')
const formLoading = ref(false)
const formRef = ref()

const formData = ref<CategoryFormModel>({
  name: '',
  parentId: null,
  // 注意：fixedBusinessTypeCode 可能会被父组件以空字符串传入（例如路由尚未就绪）
  // 空字符串不应当视为“固定业务类型”，否则会覆盖 open() 传入的 businessTypeCode
  businessTypeCode:
    (props.fixedBusinessTypeCode !== undefined && props.fixedBusinessTypeCode !== null && props.fixedBusinessTypeCode !== ''
      ? props.fixedBusinessTypeCode
      : (props.defaultBusinessType || '')),
  sort: 1,
  description: '',
  status: 1
})

const formRules = reactive<FormRules>({
  name: [{ required: true, message: '分类名称不能为空', trigger: 'blur' }],
  businessTypeCode: [{ required: true, message: '业务类型不能为空', trigger: 'change' }],
  sort: [{ required: true, message: '排序不能为空', trigger: 'change' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})

const parentTreeOptions = ref<any[]>([])
const treeProps = { label: 'name', value: 'id', children: 'children', disabled: 'disabled' }
const businessTypeOptions = computed(() => props.businessTypeOptions || [])

const buildTreeWithDisabled = (tree: any[], currentId?: number | string) => {
  return tree.map((node) => {
    const next: any = { ...node, disabled: node.id === currentId }
    if (node.children?.length) {
      next.children = buildTreeWithDisabled(node.children, currentId)
    }
    return next
  })
}

const loadParentTree = async (currentId?: number, businessTypeCode?: string | number) => {
  try {
    const params: any = {}
    if (businessTypeCode !== undefined && businessTypeCode !== null) {
      params.businessTypeCode = businessTypeCode
    }
    const data = await CategoryApi.getCategoryTree(params)
    const tree = Array.isArray(data) ? data : data?.list || []
    const withRoot = [
      { id: 0, name: '顶级分类', children: buildTreeWithDisabled(tree, currentId) }
    ]
    parentTreeOptions.value = buildTreeWithDisabled(withRoot, currentId)
  } catch (error) {
    console.error('获取分类树失败', error)
    parentTreeOptions.value = []
  }
}

const resetForm = () => {
  formData.value = {
    id: undefined,
    name: '',
    parentId: null,
    businessTypeCode:
      (props.fixedBusinessTypeCode !== undefined && props.fixedBusinessTypeCode !== null && props.fixedBusinessTypeCode !== ''
        ? props.fixedBusinessTypeCode
        : (props.defaultBusinessType ?? '')),
    sort: 1,
    description: '',
    status: 1
  }
  formRef.value?.resetFields?.()
}

const open = async (
  type: FormType,
  id?: number,
  businessTypeCode?: string | number,
  parentId?: number | null,
  sort?: number
) => {
  visible.value = true
  drawerTitle.value = type === 'create' ? '新增分类' : '编辑分类'
  formType.value = type
  resetForm()

  if (type === 'update' && id) {
    formLoading.value = true
    const params: Record<string, any> = { id }
    if (businessTypeCode !== undefined && businessTypeCode !== null) {
      params.businessTypeCode = businessTypeCode
    }
    try {
      const data = await CategoryApi.getCategoryById(params)
      formData.value = data
    } finally {
      formLoading.value = false
    }
    await loadParentTree(id, formData.value.businessTypeCode)
  } else {
    // 如果设置了固定业务类型代码，优先使用固定的值
    if (props.fixedBusinessTypeCode !== undefined && props.fixedBusinessTypeCode !== null && props.fixedBusinessTypeCode !== '') {
      formData.value.businessTypeCode = props.fixedBusinessTypeCode
    } else if (businessTypeCode !== undefined) {
      formData.value.businessTypeCode = businessTypeCode
    }
    if (parentId !== undefined) {
      formData.value.parentId = parentId
    }
    // 如果传入了sort参数，使用传入的值，否则使用默认值1
    if (sort !== undefined && sort !== null) {
      formData.value.sort = sort
    }
    await loadParentTree(undefined, formData.value.businessTypeCode || businessTypeCode || props.fixedBusinessTypeCode)
  }
}
defineExpose({ open })
watch(
  () => props.defaultBusinessType,
  (val) => {
    if (formType.value === 'create' && props.fixedBusinessTypeCode === undefined) {
      formData.value.businessTypeCode = val || ''
    }
  }
)

// 监听固定业务类型代码变化
watch(
  () => props.fixedBusinessTypeCode,
  (val) => {
    // 空字符串不应覆盖 open() 传入的 businessTypeCode
    if (val !== undefined && val !== null && val !== '') {
      formData.value.businessTypeCode = val
    }
  },
  { immediate: true }
)

const emit = defineEmits<{
  (e: 'success'): void
}>()

const submitForm = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return

  formLoading.value = true
  try {
    if (formType.value === 'update' && formData.value.id) {
      await CategoryApi.updateCategory(formData.value)
      message.success(t('common.updateSuccess'))
    } else {
      const payload: any = { ...formData.value }
      delete payload.id
      await CategoryApi.createCategory(payload)
      message.success(t('common.createSuccess'))
    }
    visible.value = false
    emit('success')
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

