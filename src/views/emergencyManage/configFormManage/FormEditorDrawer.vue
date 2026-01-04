<template>
  <el-drawer
    v-model="visible"
    :title="drawerTitle"
    direction="rtl"
    size="90%"
    :close-on-click-modal="false"
    class="form-editor-drawer"
    @close="handleClose"
  >
    <div
      v-loading="loading"
      class="form-editor-container"
      :style="{ height: 'calc(100vh - 120px)' }"
    >
      <!-- 表单设计器 -->
      <fc-designer class="my-designer" ref="designer" :config="designerConfig">
        <template #handle>
          <el-button size="small" type="success" plain @click="handleSave">
            <Icon class="mr-5px" icon="ep:plus" />
            保存
          </el-button>
        </template>
      </fc-designer>
    </div>

    <!-- 表单保存的弹窗 -->
    <Dialog v-model="dialogVisible" title="保存表单" width="600">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="80px">
        <el-form-item label="表单名" prop="name">
          <el-input v-model="formData.name" placeholder="请输入表单名" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="formData.status">
            <el-radio
              v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
              :key="dict.value"
              :value="dict.value"
            >
              {{ dict.label }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="formData.remark" placeholder="请输入备注" type="textarea" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="dialogVisible = false">取 消</el-button>
      </template>
    </Dialog>
  </el-drawer>
</template>

<script lang="ts" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import * as FormApi from '@/api/bpm/form'
import FcDesigner from '@form-create/designer'
import { encodeConf, encodeFields, setConfAndFields } from '@/utils/formCreate'
import { useFormCreateDesigner } from '@/components/FormCreate'

defineOptions({ name: 'FormEditorDrawer' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息

const visible = ref(false)
const drawerTitle = ref('')
const loading = ref(false)
const formType = ref<'create' | 'update'>('create')

// 表单设计器配置
const designerConfig = ref({
  switchType: [], // 是否可以切换组件类型,或者可以相互切换的字段
  autoActive: true, // 是否自动选中拖入的组件
  useTemplate: false, // 是否生成vue2语法的模板组件
  formOptions: {
    form: {
      labelWidth: '100px' // 设置默认的 label 宽度为 100px
    }
  }, // 定义表单配置默认值
  fieldReadonly: false, // 配置field是否可以编辑
  hiddenDragMenu: false, // 隐藏拖拽操作按钮
  hiddenDragBtn: false, // 隐藏拖拽按钮
  hiddenMenu: [], // 隐藏部分菜单
  hiddenItem: [], // 隐藏部分组件
  hiddenItemConfig: {}, // 隐藏组件的部分配置项
  disabledItemConfig: {}, // 禁用组件的部分配置项
  showSaveBtn: false, // 是否显示保存按钮
  showConfig: true, // 是否显示右侧的配置界面
  showBaseForm: true, // 是否显示组件的基础配置表单
  showControl: true, // 是否显示组件联动
  showPropsForm: true, // 是否显示组件的属性配置表单
  showEventForm: true, // 是否显示组件的事件配置表单
  showValidateForm: true, // 是否显示组件的验证配置表单
  showFormConfig: true, // 是否显示表单配置
  showInputData: true, // 是否显示录入按钮
  showDevice: true, // 是否显示多端适配选项
  appendConfigData: [] // 定义渲染规则所需的formData
})
const designer = ref() // 表单设计器
useFormCreateDesigner(designer) // 表单设计器增强
const dialogVisible = ref(false) // 弹窗是否展示
const formLoading = ref(false) // 表单的加载中：提交的按钮禁用
const formData = ref<{
  id?: number
  name: string
  status: number
  remark: string
}>({
  name: '',
  status: CommonStatusEnum.ENABLE,
  remark: ''
})
const formRules = reactive({
  name: [{ required: true, message: '表单名不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '开启状态不能为空', trigger: 'blur' }]
})
const formRef = ref() // 表单 Ref

const emit = defineEmits<{
  (e: 'success'): void
}>()

/** 打开抽屉 */
const open = async (type: 'create' | 'update', id?: number) => {
  visible.value = true
  drawerTitle.value = type === 'create' ? '新增表单' : '编辑表单'
  formType.value = type
  loading.value = true
  
  // 重置表单数据
  formData.value = {
    id: undefined,
    name: '',
    status: CommonStatusEnum.ENABLE,
    remark: ''
  }
  
  try {
    // 如果是编辑模式，加载表单数据
    if (type === 'update' && id) {
      const data = await FormApi.getForm(id)
      formData.value = {
        id: data.id,
        name: data.name || '',
        status: data.status || CommonStatusEnum.ENABLE,
        remark: data.remark || ''
      }
      // 设置表单设计器的配置和字段
      await nextTick()
      setConfAndFields(designer, data.conf, data.fields)
    } else {
      // 新增模式，清空设计器
      await nextTick()
      if (designer.value) {
        // @ts-ignore
        designer.value.setOption({})
        // @ts-ignore
        designer.value.setRule([])
      }
    }
  } catch (error) {
    message.error('加载表单失败')
    console.error('加载表单失败:', error)
  } finally {
    loading.value = false
  }
}

defineExpose({ open })

/** 处理保存按钮 */
const handleSave = () => {
  dialogVisible.value = true
}

/** 提交表单 */
const submitForm = async () => {
  // 校验表单
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return
  
  // 提交请求
  formLoading.value = true
  try {
    const data = { ...formData.value } as FormApi.FormVO
    data.conf = encodeConf(designer) // 表单配置
    data.fields = encodeFields(designer) // 表单字段
    
    if (formType.value === 'update' && formData.value.id) {
      data.id = formData.value.id
      await FormApi.updateForm(data)
      message.success(t('common.updateSuccess'))
    } else {
      await FormApi.createForm(data)
      message.success(t('common.createSuccess'))
    }
    
    dialogVisible.value = false
    visible.value = false
    emit('success')
  } catch (error) {
    console.error('保存表单失败:', error)
  } finally {
    formLoading.value = false
  }
}

/** 关闭抽屉 */
const handleClose = () => {
  visible.value = false
  // 重置表单
  formData.value = {
    id: undefined,
    name: '',
    status: CommonStatusEnum.ENABLE,
    remark: ''
  }
  // 清空设计器
  if (designer.value) {
    // @ts-ignore
    designer.value.setOption({})
    // @ts-ignore
    designer.value.setRule([])
  }
}
</script>

<style scoped>
.form-editor-drawer :deep(.el-drawer__body) {
  padding: 0;
  overflow: hidden;
}

.form-editor-container {
  width: 100%;
  overflow: hidden;
}

.my-designer {
  height: 100%;
}

.my-designer :deep(._fc-l),
.my-designer :deep(._fc-m),
.my-designer :deep(._fc-r) {
  border-top: none;
}
</style>
<style>
  .form-editor-drawer{
    .el-drawer__header{
      margin-bottom: 0px !important;
    }
  }
</style>