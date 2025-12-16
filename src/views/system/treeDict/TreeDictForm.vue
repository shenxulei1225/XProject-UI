<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="640px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="96px"
    >
      <el-form-item label="分组名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入分组名称" />
      </el-form-item>
      <el-form-item label="分组编码" prop="code">
        <el-input v-model="formData.code" placeholder="请输入分组编码" />
      </el-form-item>
      <el-form-item label="父级分组" prop="parentId">
        <el-tree-select
          v-model="formData.parentId"
          :data="parentTree"
          :props="treeProps"
          check-strictly
          placeholder="请选择父级分组"
          filterable
          clearable
          class="!w-full"
        />
      </el-form-item>
      <el-form-item label="显示顺序" prop="sort">
        <el-input-number v-model="formData.sort" :min="0" :max="9999" class="!w-full" />
      </el-form-item>
      <el-form-item label="分组状态" prop="status">
        <el-select v-model="formData.status" placeholder="请选择分组状态" clearable>
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.START_STOP_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="分组描述" prop="description">
        <el-input
          v-model="formData.description"
          placeholder="请输入分组描述"
          type="textarea"
          :rows="3"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import * as PlanGroupApi from '@/api/system/treeDict'

interface PlanGroupVO {
  id?: number
  name: string
  code: string
  parentId?: number | null
  sort?: number
  description?: string
  status?: number
}

const props = defineProps<{
  parentTree: PlanGroupVO[]
}>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formType = ref<'create' | 'update'>('create')
const formRef = ref()

const formData = ref<PlanGroupVO>({
  id: undefined,
  name: '',
  code: '',
  parentId: undefined,
  sort: 0,
  description: '',
  status: 1
})

const formRules = reactive({
  name: [{ required: true, message: '分组名称不能为空', trigger: 'blur' }],
  code: [{ required: true, message: '分组编码不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '分组状态不能为空', trigger: 'change' }]
})

const treeProps = {
  value: 'id',
  label: 'name',
  children: 'children',
  disabled: 'disabled'
}

/** 打开弹窗 */
const open = async (type: 'create' | 'update', id?: number, parentId?: number | null) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  // 预选父级
  if (parentId) {
    formData.value.parentId = parentId
  }
  // 修改时加载详情
  if (type === 'update' && id) {
    formLoading.value = true
    try {
      const data = await PlanGroupApi.getPlanGroup(id)
      formData.value = {
        id: data.id,
        name: data.name,
        code: data.code,
        parentId: data.parentId ?? null,
        sort: data.sort ?? 0,
        description: data.description ?? '',
        status: data.status ?? 1
      }
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open })

/** 提交表单 */
const emit = defineEmits<{
  (e: 'success'): void
}>()

const submitForm = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return
  formLoading.value = true
  try {
    if (formType.value === 'create') {
      await PlanGroupApi.createPlanGroup(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await PlanGroupApi.updatePlanGroup(formData.value)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
const resetForm = () => {
  formData.value = {
    id: undefined,
    name: '',
    code: '',
    parentId: undefined,
    sort: 0,
    description: '',
    status: 1
  }
  formRef.value?.resetFields()
}
</script>

