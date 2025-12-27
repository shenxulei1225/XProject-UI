<template>
  <el-drawer
    v-model="visible"
    :title="drawerTitle"
    direction="rtl"
    size="50%"
    class="custom-drawer"
  >
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      style="padding: 20px"
    >
      <el-form-item label="指令名称" prop="name" required>
        <el-input v-model="formData.name" placeholder="请输入" />
      </el-form-item>

      <el-form-item label="分类" prop="category" required>
        <el-select v-model="formData.category" placeholder="请选择分类" style="width: 100%">
          <el-option
            v-for="item in categoryOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="标题" prop="titleTemplate" required>
        <el-input
          v-model="formData.titleTemplate"
          placeholder="请输入"
        />
      </el-form-item>

      <el-form-item label="内容" prop="contentTemplate" required>
        <el-input
          v-model="formData.contentTemplate"
          type="textarea"
          :rows="4"
          placeholder="请输入"
        />
      </el-form-item>

      <el-form-item label="适用场景" prop="applicableScenarios">
        <el-tree-select
          v-model="formData.applicableScenarios"
          :data="planCategoryTreeOptions"
          multiple
          show-checkbox
          node-key="id"
          :props="{ label: 'name', value: 'id', children: 'children' }"
          value-key="id"
          default-expand-all
          :tag-type="'primary'"
          style="width: 100%"
          placeholder="请选择适用场景"
        />
      </el-form-item>

      <el-form-item label="阶段" prop="stage" required>
        <el-select v-model="formData.stage" placeholder="请选择阶段" style="width: 100%">
          <el-option
            v-for="item in stageOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="优先级" prop="priority" required>
        <el-select v-model="formData.priority" placeholder="请选择优先级" style="width: 100%">
          <el-option
            v-for="item in priorityOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
    </el-form>

    <template #footer>
      <div style="padding: 5px">
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="visible = false">取 消</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script lang="ts" setup>
import type { FormRules } from 'element-plus'
import { DICT_TYPE, getStrDictOptions } from '@/utils/dict'
import * as CommandApi from '@/api/emergency/command'

defineOptions({ name: 'CommandDrawer' })

const message = useMessage()
const { t } = useI18n()

const visible = ref(false)
const drawerTitle = ref('')
const formLoading = ref(false)
const formType = ref<'create' | 'update'>('create')

const formData = ref<{
  id?: number
  name: string
  category: string
  titleTemplate: string
  contentTemplate: string
  applicableScenarios: Array<any>
  stage: string
  priority: string
}>({
  name: '',
  category: '',
  titleTemplate: '',
  contentTemplate: '',
  applicableScenarios: [],
  stage: '',
  priority: ''
})

const formRules = reactive<FormRules>({
  name: [{ required: true, message: '指令名称不能为空', trigger: 'blur' }],
  category: [{ required: true, message: '分类不能为空', trigger: 'blur' }],
  titleTemplate: [{ required: true, message: '标题模板不能为空', trigger: 'blur' }],
  contentTemplate: [{ required: true, message: '内容模板不能为空', trigger: 'blur' }],
  applicableScenarios: [{ required: true, message: '适用场景不能为空', trigger: 'change' }],
  stage: [{ required: true, message: '阶段不能为空', trigger: 'change' }],
  priority: [{ required: true, message: '优先级不能为空', trigger: 'change' }]
})

// 阶段 & 优先级 & 分类 字典
const stageOptions = ref(getStrDictOptions(DICT_TYPE.PHASE_CATEGORY))
const priorityOptions = ref(getStrDictOptions(DICT_TYPE.PRIORITY))
const categoryOptions = ref(getStrDictOptions(DICT_TYPE.COMMAND_CATEGORY))

// 预案分类树（用于适用场景，下拉树多选，仅叶子节点可选）
// 从父组件注入获取分类树数据，避免重复请求
const injectedPlanCategoryTreeOptions = inject<Ref<any[]>>('planCategoryTreeOptions', ref([]))

/** 过滤树，只允许选择叶子节点（父节点禁用） */
const filterLeafNodesOnly = (nodes: any[]): any[] => {
  if (!nodes || nodes.length === 0) return []
  return nodes.map((node) => {
    const hasChildren = node.children && node.children.length > 0
    return {
      ...node,
      children: hasChildren ? filterLeafNodesOnly(node.children) : undefined,
      disabled: hasChildren // 有子节点的节点禁用，保证只能选叶子
    }
  })
}

// 使用计算属性，对注入的数据进行过滤处理
const planCategoryTreeOptions = computed(() => {
  // return filterLeafNodesOnly(injectedPlanCategoryTreeOptions.value || [])
  return injectedPlanCategoryTreeOptions.value || []
})

const formRef = ref()

/** 打开抽屉 */
const open = async (type: 'create' | 'update', id?: number, initialData?: Partial<typeof formData.value>) => {
  visible.value = true
  drawerTitle.value = type === 'create' ? '新增指令' : '编辑指令'
  formType.value = type
  resetForm()

  // 如果有初始数据，先设置初始数据
  if (initialData) {
    formData.value = {
      ...formData.value,
      ...initialData
    }
  }

  if (type === 'update' && id) {
    formLoading.value = true
    try {
      const data = await CommandApi.getCommandTemplateById(id)
      formData.value = {
        id: data.id,
        name: data.name || '',
        category: data.category || '',
        titleTemplate: data.titleTemplate || '',
        contentTemplate: data.contentTemplate || '',
        applicableScenarios: data.applicableScenarios || [],
        stage: data.stage || '',
        priority: data.priority || ''
      }
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open })

const emit = defineEmits<{
  (e: 'success'): void
}>()

/** 提交 */
const submitForm = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return

  formLoading.value = true
  try {
    if (formType.value === 'update' && formData.value.id) {
      await CommandApi.updateCommandTemplate(formData.value)
      message.success(t('common.updateSuccess'))
    } else {
      await CommandApi.createCommandTemplate(formData.value)
      message.success(t('common.createSuccess'))
    }
    visible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
const resetForm = () => {
  formData.value = {
    name: '',
    category: '',
    titleTemplate: '',
    contentTemplate: '',
    applicableScenarios: [],
    stage: '',
    priority: ''
  }
  formRef.value?.resetFields?.()
}
</script>

<style scoped>
.custom-drawer .el-drawer__header {
  margin-bottom: 10px !important;
}

/* 修改适用场景选中标签的主题色 */
:deep(.el-tree-select .el-select__tags .el-tag) {
  background-color: var(--el-color-primary);
  border-color: var(--el-color-primary);
  color: #fff;
}

:deep(.el-tree-select .el-select__tags .el-tag__close) {
  color: #fff;
}

:deep(.el-tree-select .el-select__tags .el-tag__close:hover) {
  background-color: var(--el-color-primary-light-3);
  color: #fff;
}
</style>