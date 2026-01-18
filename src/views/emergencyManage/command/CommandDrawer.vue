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
        <div style="display: flex; gap: 8px; width: 100%">
          <el-select v-model="formData.category" placeholder="请选择分类" style="flex: 1">
            <el-option
              v-for="item in categoryOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
          <el-button type="primary" @click="handleOpenCategoryManage">管理分类</el-button>
        </div>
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

      <el-form-item label="表单填报" prop="formId">
        <div style="display: flex; gap: 8px; width: 100%">
          <el-select
            v-model="formData.formId"
            placeholder="请选择表单"
            filterable
            clearable
            remote
            :remote-method="remoteSearchForm"
            :loading="formListLoading"
            style="flex: 1"
          >
            <el-option
              v-for="item in formOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
          <el-button
            v-if="formData.formId"
            type="primary"
            @click="previewForm(formData.formId)"
          >
            预览
          </el-button>
        </div>
      </el-form-item>
    </el-form>

    <!-- 表单预览弹窗 -->
    <el-dialog
      v-model="formPreviewVisible"
      title="表单预览"
      width="800px"
    >
      <form-create :option="formPreviewData.option" :rule="formPreviewData.rule" />
    </el-dialog>

    <template #footer>
      <div style="padding: 5px">
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="visible = false">取 消</el-button>
      </div>
    </template>
  </el-drawer>

  <!-- 指令分类对应的字典数据管理弹窗 -->
  <DictDataManager
    ref="dictManagerRef"
    :dictType="DICT_TYPE.COMMAND_CATEGORY"
    dictName="指令分类"
  />
</template>

<script lang="ts" setup>
import type { FormRules } from 'element-plus'
import { DICT_TYPE, getStrDictOptions } from '@/utils/dict'
import * as CommandApi from '@/api/emergency/command'
import * as FormApi from '@/api/bpm/form'
import { setConfAndFields2 } from '@/utils/formCreate'
import DictDataManager from '@/components/DictDataManager.vue'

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
  formId?: number
}>({
  name: '',
  category: '',
  titleTemplate: '',
  contentTemplate: '',
  applicableScenarios: [],
  stage: '',
  priority: '',
  formId: undefined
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


// 指令分类管理  使用的字典数据 引用打开字典数据页面
const dictManagerRef = ref()
const handleOpenCategoryManage = () => {
  dictManagerRef.value?.open()
}

const formRef = ref()

// 表单选择相关（下拉框）
const formListLoading = ref(false)
const formOptions = ref<any[]>([])

// 表单预览相关
const formPreviewVisible = ref(false)
const formPreviewData = ref({
  rule: [],
  option: {}
})

// 远程搜索表单
const remoteSearchForm = async (query: string) => {
  if (query) {
    formListLoading.value = true
    try {
      const data = await FormApi.getFormPage({
        pageNo: 1,
        pageSize: 50,
        name: query
      })
      formOptions.value = data.list || []
    } finally {
      formListLoading.value = false
    }
  } else {
    // 如果查询为空，加载所有表单
    loadFormOptions()
  }
}

// 加载表单选项（初始加载）
const loadFormOptions = async () => {
  formListLoading.value = true
  try {
    // 优先使用简单列表接口
    const data = await FormApi.getFormSimpleList()
    formOptions.value = Array.isArray(data) ? data : []
  } catch (error) {
    // 如果简单列表接口失败，使用分页接口
    try {
      const pageData = await FormApi.getFormPage({
        pageNo: 1,
        pageSize: 100
      })
      formOptions.value = pageData.list || []
    } catch (err) {
      console.error('加载表单列表失败:', err)
      formOptions.value = []
    }
  } finally {
    formListLoading.value = false
  }
}

// 预览表单
const previewForm = async (formId: number) => {
  if (!formId) return
  try {
    const data = await FormApi.getForm(formId)
    setConfAndFields2(formPreviewData, data.conf, data.fields)
    formPreviewVisible.value = true
  } catch (error) {
    console.error('加载表单详情失败:', error)
    message.error('加载表单详情失败')
  }
}

/** 打开抽屉 */
const open = async (type: 'create' | 'update', id?: number, initialData?: Partial<typeof formData.value>) => {
  visible.value = true
  drawerTitle.value = type === 'create' ? '新增指令' : '编辑指令'
  formType.value = type
  resetForm()

  // 加载表单选项
  await loadFormOptions()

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
        priority: data.priority || '',
        formId: data.formId
      }
      // 如果有 formId，确保该表单在选项中
      if (data.formId) {
        const exists = formOptions.value.some(item => item.id === data.formId)
        if (!exists) {
          try {
            const formData_res = await FormApi.getForm(data.formId)
            formOptions.value.push({
              id: formData_res.id,
              name: formData_res.name
            })
          } catch (error) {
            console.error('加载表单信息失败:', error)
          }
        }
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
    priority: '',
    formId: undefined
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