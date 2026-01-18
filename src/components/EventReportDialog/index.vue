<template>
  <el-dialog v-model="dialogVisible" :title="title" width="700px" :close-on-click-modal="false">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="120px">
      <el-form-item label="上报分类" prop="reportCategory">
        <el-select v-model="formData.reportCategory" placeholder="请选择上报分类" style="width: 100%">
          <el-option label="内部上报" value="INTERNAL" />
          <el-option label="外部上报" value="EXTERNAL" />
        </el-select>
      </el-form-item>
      <el-form-item v-if="formData.reportCategory === 'EXTERNAL'" label="上报单位" prop="reportOrgName" required>
        <el-input v-model="formData.reportOrgName" placeholder="请输入上报单位" />
      </el-form-item>
      <el-form-item v-if="formData.reportCategory === 'EXTERNAL'" label="上报人姓名" prop="reporterName" required>
        <el-input v-model="formData.reporterName" placeholder="请输入上报人姓名" />
      </el-form-item>
      <el-form-item v-if="formData.reportCategory === 'EXTERNAL'" label="联系方式">
        <el-input v-model="formData.reporterContact" placeholder="请输入联系方式（选填）" />
      </el-form-item>
      <el-form-item v-if="formData.reportCategory !== 'EXTERNAL'" label="上报内容" prop="content">
        <el-input v-model="formData.content" type="textarea" :rows="6" placeholder="请输入上报内容" />
      </el-form-item>
      <el-form-item v-else-if="enableFormSelect" label="上报表单" prop="content" required>
        <div class="report-form-picker">
          <el-button v-if="!selectedFormInfo?.formId" type="primary" size="small" plain
            @click="openFormSelectDialog">
            点击选择上报表单
          </el-button>
          <el-tag v-else type="success" effect="light" closable @close="clearFormSelection"
            @click="handleEditSelectedForm" class="report-form-tag">
            {{ selectedFormInfo?.formName || '未命名表单' }}（点击可修改）
          </el-tag>
        </div>
      </el-form-item>
      <el-form-item v-else label="上报内容" prop="content">
        <el-input v-model="formData.content" type="textarea" :rows="6" placeholder="请输入上报内容" />
      </el-form-item>
      <el-form-item v-if="enableAttachment" label="附件" prop="attachments">
        <UploadFile
          ref="uploadRef"
          v-model="formData.attachments"
          :file-type="fileTypes"
          :file-size="fileSize"
          :limit="fileLimit"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="handleCancel">取 消</el-button>
      <el-button type="primary" @click="handleSubmit" :loading="loading">
        确 定
      </el-button>
    </template>

    <!-- 选择上报表单弹窗 -->
    <el-dialog v-model="formSelectDialogVisible" title="选择上报表单" width="800px" :close-on-click-modal="false">
      <el-table :data="formList" v-loading="formListLoading" style="width: 100%" size="small">
        <el-table-column prop="name" label="表单名称" min-width="200" />
        <el-table-column prop="remark" label="描述" min-width="220" />
        <el-table-column label="操作" width="120" align="center">
          <template #default="{ row }">
            <el-button type="primary" link @click="handlePickForm(row)">选择</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="report-form-pagination">
        <el-pagination layout="prev, pager, next" :current-page="formPagination.pageNo"
          :page-size="formPagination.pageSize" :total="formPagination.total"
          @current-change="handleFormPageChange" />
      </div>
    </el-dialog>

    <!-- 填写上报表单弹窗 -->
    <el-dialog v-model="formFillDialogVisible"
      :title="currentFormInfo.formName ? `填写表单：${currentFormInfo.formName}` : '填写表单'" width="800px"
      :close-on-click-modal="false">
      <div v-if="formFillLoading" class="report-fill-loading">
        <el-icon class="is-loading">
          <Loading />
        </el-icon>
        <div class="report-fill-loading__text">加载表单中...</div>
      </div>
      <div v-else-if="formFillData.rule.length > 0">
        <form-create v-model="formFillData.formData" v-model:api="formFillApiRef" :rule="formFillData.rule"
          :option="formFillData.option" />
      </div>
      <div v-else class="report-fill-empty">
        表单加载失败
      </div>
      <template #footer>
        <el-button @click="formFillDialogVisible = false">取 消</el-button>
        <el-button type="primary" :loading="formFillLoading" @click="submitFormFill">
          保 存
        </el-button>
      </template>
    </el-dialog>
  </el-dialog>
</template>

<script lang="ts" setup>
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import type { ApiAttrs } from '@form-create/element-ui/types/config'
import { Loading } from '@element-plus/icons-vue'
import * as FormApi from '@/api/bpm/form'
import * as EventApi from '@/api/emergency/event'
import { UploadFile } from '@/components/UploadFile'
import { setConfAndFields2 } from '@/utils/formCreate'

defineOptions({ name: 'EventReportDialog' })

interface Props {
  modelValue: boolean
  eventId: number
  title?: string
  enableFormSelect?: boolean // 是否启用表单选择功能
  enableAttachment?: boolean // 是否启用附件上传功能
  fileTypes?: string[] // 附件类型
  fileSize?: number // 附件大小限制（MB）
  fileLimit?: number // 附件数量限制
}

const props = withDefaults(defineProps<Props>(), {
  title: '上报信息',
  enableFormSelect: false,
  enableAttachment: false,
  fileTypes: () => [
    'doc',
    'docx',
    'xls',
    'xlsx',
    'ppt',
    'pptx',
    'txt',
    'pdf',
    'jpg',
    'jpeg',
    'png',
    'gif',
    'mp4',
    'avi',
    'mov'
  ],
  fileSize: 50,
  fileLimit: 10
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'success'): void
}>()

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (val: boolean) => emit('update:modelValue', val)
})

const formRef = ref<FormInstance>()
const loading = ref(false)
const uploadRef = ref<{ hasUploading: () => boolean } | null>(null)

const formData = reactive<{
  reportCategory: string
  content: string
  reportOrgName?: string
  reporterName?: string
  reporterContact?: string
  attachments?: any[]
}>({
  reportCategory: 'INTERNAL',
  content: '',
  reportOrgName: '',
  reporterName: '',
  reporterContact: '',
  attachments: []
})

// 表单选择相关
const formSelectDialogVisible = ref(false)
const selectedFormInfo = ref<{ formId?: number; formName?: string; formData?: any } | null>(null)
const formList = ref<any[]>([])
const formListLoading = ref(false)
const formPagination = reactive({
  pageNo: 1,
  pageSize: 10,
  total: 0
})

// 表单填写相关
const formFillDialogVisible = ref(false)
const formFillLoading = ref(false)
const formFillApiRef = ref<ApiAttrs>()
const formFillData = ref({
  formData: {},
  rule: [],
  option: {
    submitBtn: false,
    resetBtn: false,
    formData: {}
  }
})
const currentFormInfo = reactive<{ formId?: number; formName?: string }>({})

const validateContent = (_rule: any, value: any, callback: any) => {
  if (props.enableFormSelect && formData.reportCategory === 'EXTERNAL') {
    if (!selectedFormInfo.value?.formId) {
      callback(new Error('请选择并填写上报表单'))
      return
    }
    callback()
    return
  }

  if (!value || !String(value).trim()) {
    callback(new Error('上报内容不能为空'))
    return
  }
  callback()
}

const validateReportOrgName = (_rule: any, value: any, callback: any) => {
  if (formData.reportCategory !== 'EXTERNAL') {
    callback()
    return
  }
  if (!value || !String(value).trim()) {
    callback(new Error('上报单位不能为空'))
    return
  }
  callback()
}

const validateReporterName = (_rule: any, value: any, callback: any) => {
  if (formData.reportCategory !== 'EXTERNAL') {
    callback()
    return
  }
  if (!value || !String(value).trim()) {
    callback(new Error('上报人姓名不能为空'))
    return
  }
  callback()
}

const formRules = reactive<FormRules>({
  reportCategory: [{ required: true, message: '上报分类不能为空', trigger: 'change' }],
  content: [{ validator: validateContent, trigger: 'change' }],
  reportOrgName: [{ validator: validateReportOrgName, trigger: 'blur' }],
  reporterName: [{ validator: validateReporterName, trigger: 'blur' }]
})

// 加载表单列表
const loadFormList = async () => {
  formListLoading.value = true
  try {
    const params = {
      pageNo: formPagination.pageNo,
      pageSize: formPagination.pageSize
    }
    const data = await FormApi.getFormPage(params)
    const list = Array.isArray(data?.list) ? data.list : (data?.records || [])
    formList.value = list
    formPagination.total = data?.total || data?.totalCount || list.length
  } catch (error: any) {
    console.error('加载上报表单列表失败:', error)
    ElMessage.error(error?.msg || '加载上报表单列表失败，请稍后重试')
    formList.value = []
  } finally {
    formListLoading.value = false
  }
}

const openFormSelectDialog = async () => {
  formPagination.pageNo = 1
  formSelectDialogVisible.value = true
  await loadFormList()
}

const handleFormPageChange = (page: number) => {
  formPagination.pageNo = page
  loadFormList()
}

const resetFormFillData = () => {
  formFillData.value = {
    formData: {},
    rule: [],
    option: {
      submitBtn: false,
      resetBtn: false,
      formData: {}
    }
  }
  currentFormInfo.formId = undefined
  currentFormInfo.formName = ''
}

const handlePickForm = (row: any) => {
  if (!row?.id) return
  formSelectDialogVisible.value = false
  openFormFillDialog(row.id, row.name || '未命名表单')
}

const openFormFillDialog = async (formId: number, formName: string) => {
  if (!formId) {
    ElMessage.error('缺少表单ID')
    return
  }
  formFillDialogVisible.value = true
  formFillLoading.value = true
  resetFormFillData()
  currentFormInfo.formId = formId
  currentFormInfo.formName = formName

  try {
    const formData = await FormApi.getForm(formId)
    setConfAndFields2(formFillData.value, formData.conf, formData.fields)

    if (selectedFormInfo.value?.formId === formId && selectedFormInfo.value.formData) {
      formFillData.value.formData = { ...selectedFormInfo.value.formData }
    }

    formFillData.value.option = {
      ...formFillData.value.option,
      submitBtn: false,
      resetBtn: false
    }
  } catch (error: any) {
    console.error('加载上报表单失败:', error)
    ElMessage.error(error?.msg || '加载上报表单失败，请稍后重试')
    formFillDialogVisible.value = false
  } finally {
    formFillLoading.value = false
  }
}

const submitFormFill = async () => {
  if (!formFillApiRef.value || !currentFormInfo.formId) {
    ElMessage.error('缺少表单信息')
    return
  }

  try {
    await formFillApiRef.value.validate()
    formFillLoading.value = true
    const savedData = {
      formId: currentFormInfo.formId,
      formName: currentFormInfo.formName || '',
      formData: JSON.parse(JSON.stringify(formFillData.value.formData || {}))
    }
    selectedFormInfo.value = savedData
    formData.content = JSON.stringify({
      type: formData.reportCategory,
      formId: savedData.formId,
      formName: savedData.formName,
      formData: savedData.formData
    })
    formFillDialogVisible.value = false
    ElMessage.success('表单已保存到上报内容，可继续提交')
  } catch (error: any) {
    if (error && !error.msg && !error.message) return
    console.error('保存上报表单失败:', error)
    ElMessage.error(error?.msg || error?.message || '保存上报表单失败，请稍后重试')
  } finally {
    formFillLoading.value = false
  }
}

const clearFormSelection = () => {
  selectedFormInfo.value = null
  formData.content = ''
  resetFormFillData()
}

const handleEditSelectedForm = () => {
  if (!selectedFormInfo.value?.formId) return
  openFormFillDialog(selectedFormInfo.value.formId, selectedFormInfo.value.formName || '未命名表单')
}

const resetForm = () => {
  formData.reportCategory = 'INTERNAL'
  formData.content = ''
  formData.reportOrgName = ''
  formData.reporterName = ''
  formData.reporterContact = ''
  formData.attachments = []
  clearFormSelection()
  resetFormFillData()
  formRef.value?.clearValidate()
}

const handleCancel = () => {
  dialogVisible.value = false
}

const handleSubmit = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return

  if (!props.eventId) {
    ElMessage.error('缺少事件ID，无法上报信息')
    return
  }

  // 如果附件仍在上传中，则不给提交
  if (props.enableAttachment && uploadRef.value?.hasUploading?.() && uploadRef.value.hasUploading()) {
    ElMessage.error('附件正在上传中，请稍候再提交')
    return
  }

  if (props.enableFormSelect && formData.reportCategory === 'EXTERNAL') {
    if (!selectedFormInfo.value?.formId) {
      ElMessage.error('请先选择并填写上报表单')
      return
    }
    formData.content = JSON.stringify({
      type: formData.reportCategory,
      formId: selectedFormInfo.value.formId,
      formName: selectedFormInfo.value.formName || '',
      formData: selectedFormInfo.value.formData || {}
    })
  }

  loading.value = true
  try {
    const payload: any = {
      content: formData.content
    }

    if (formData.reportCategory === 'EXTERNAL') {
      if (formData.reportOrgName) {
        payload.reportOrgName = formData.reportOrgName
      }
      if (formData.reporterName) {
        payload.reporterName = formData.reporterName
      }
      if (formData.reporterContact) {
        payload.reporterContact = formData.reporterContact
      }
      if (props.enableAttachment && formData.attachments) {
        payload.attachments = formData.attachments
      }
      await EventApi.appendExternalEventReportById(props.eventId, payload)
    } else {
      payload.reportCategory = formData.reportCategory
      if (props.enableAttachment && formData.attachments) {
        payload.attachments = formData.attachments
      }
      await EventApi.appendEventReportById(props.eventId, payload)
    }
    ElMessage.success('上报信息成功')
    dialogVisible.value = false
    resetForm()
    emit('success')
  } catch (error: any) {
    ElMessage.error(error?.msg || '上报信息失败，请稍后重试')
    console.error(error)
  } finally {
    loading.value = false
  }
}

watch(
  () => formData.reportCategory,
  (val) => {
    if (val === 'INTERNAL') {
      clearFormSelection()
      formData.content = ''
    } else {
      formData.content = ''
      // 外部上报时切换后重新校验
      formRef.value?.clearValidate('content')
    }
  }
)

watch(
  () => props.modelValue,
  (val) => {
    if (val) {
      resetForm()
    }
  }
)
</script>

<style lang="scss" scoped>
.report-form-picker {
  display: flex;
  align-items: center;
  gap: 12px;
}

.report-form-tag {
  cursor: pointer;
}

.report-form-pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}

.report-fill-loading,
.report-fill-empty {
  text-align: center;
  padding: 40px;
  color: #909399;
}

.report-fill-loading__text {
  margin-top: 8px;
}
</style>

