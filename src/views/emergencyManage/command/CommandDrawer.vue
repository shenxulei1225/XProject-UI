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

      <el-form-item label="标题模板" prop="titleTemplate" required>
        <el-input
          v-model="formData.titleTemplate"
          placeholder="请输入"
        />
      </el-form-item>

      <el-form-item label="内容模板" prop="contentTemplate" required>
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
import * as CategoryApi from '@/api/system/category'
import { handleTree } from '@/utils/tree'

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
  applicableScenarios: [{ required: false, message: '适用场景不能为空', trigger: 'change' }],
  stage: [{ required: true, message: '阶段不能为空', trigger: 'change' }],
  priority: [{ required: true, message: '优先级不能为空', trigger: 'change' }]
})

// 阶段 & 优先级 & 分类 字典
const stageOptions = ref(getStrDictOptions(DICT_TYPE.PHASE_CATEGORY))
const priorityOptions = ref(getStrDictOptions(DICT_TYPE.PRIORITY))
const categoryOptions = ref(getStrDictOptions(DICT_TYPE.COMMAND_CATEGORY))

// 预案分类树（用于适用场景，下拉树多选，仅叶子节点可选）
const planCategoryTreeOptions = ref<any[]>([])

/** 过滤树，只允许选择叶子节点（父节点禁用） */
const filterLeafNodesOnly = (nodes: any[]): any[] => {
  return nodes.map((node) => {
    const hasChildren = node.children && node.children.length > 0
    return {
      ...node,
      children: hasChildren ? filterLeafNodesOnly(node.children) : undefined,
      disabled: hasChildren // 有子节点的节点禁用，保证只能选叶子
    }
  })
}

/** 获取预案分类树数据，作为"适用场景"的数据源（业务分类 businessTypeCode = 1） */
const getPlanCategoryTreeOptions = async () => {
  try {
    const data = await CategoryApi.getCategoryTree({ businessTypeCode: 1 })
    // 如果接口已返回树形结构则直接使用，否则转成树
    let treeData: any[] = []
    if (Array.isArray(data) && data.length > 0 && data[0].children) {
      treeData = data
    } else {
      const list = (data as any)?.list || data || []
      treeData = handleTree(list, 'id', 'parentId', 'children')
    }
    planCategoryTreeOptions.value = treeData
  } catch (error) {
    console.error('获取预案分类树数据失败:', error)
    planCategoryTreeOptions.value = []
  }
}

onMounted(() => {
  getPlanCategoryTreeOptions()
})

const formRef = ref()

/** 打开抽屉 */
const open = async (type: 'create' | 'update', id?: number) => {
  visible.value = true
  drawerTitle.value = type === 'create' ? '新增指令' : '编辑指令'
  formType.value = type
  resetForm()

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

<style>
.custom-drawer .el-drawer__header {
  margin-bottom: 10px !important;
}
</style>