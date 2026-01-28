<template>
  <el-dialog
    v-model="visible"
    :title="isEdit ? '编辑基础字段' : '新增基础字段'"
    width="600px"
    :close-on-click-modal="false"
    append-to-body
  >
    <el-form
      ref="formRef"
      :model="formModel"
      :rules="formRules"
      label-width="110px"
      v-loading="saving"
    >
      <el-form-item label="业务类型">
        <span>
          {{ businessName || '-' }}
          <span v-if="businessTypeCode">({{ businessTypeCode }})</span>
        </span>
      </el-form-item>
      <el-form-item label="字段名称" prop="fieldName" required>
        <el-input
          v-model="formModel.fieldName"
          placeholder="请输入字段显示名称，如：设备编码"
          maxlength="200"
          show-word-limit
          @input="handleFieldNameInput"
        />
      </el-form-item>
      <el-form-item label="字段编码" prop="fieldCode" required>
        <el-input
          v-model="formModel.fieldCode"
          placeholder="自动生成，可修改"
          maxlength="100"
          show-word-limit
          @input="handleFieldCodeInput"
        />
        <div class="form-tip">
          根据字段名称自动生成，可手动修改
        </div>
      </el-form-item>
      <el-form-item label="数据类型" prop="dataType" required>
        <el-select
          v-model="formModel.dataType"
          placeholder="请选择数据类型"
          class="w-100"
        >
          <el-option
            v-for="item in dataTypeOptions"
            :key="item.code"
            :label="`${item.name}（${item.code}）`"
            :value="item.code"
          >
            <div class="datatype-option">
              <span class="name">{{ item.name }}（{{ item.code }}）</span>
              <span class="desc">{{ item.description }}</span>
            </div>
          </el-option>
        </el-select>
      </el-form-item>
         <!-- NUMBER：范围配置 -->
         <template v-if="formModel.dataType === 'NUMBER'">
        <el-form-item label="范围最小值">
          <el-input-number
            v-model="typeConfigRange.min"
            placeholder="不填则不限制"
            :controls="false"
            class="w-100"
          />
        </el-form-item>
        <el-form-item label="范围最大值">
          <el-input-number
            v-model="typeConfigRange.max"
            placeholder="不填则不限制"
            :controls="false"
            class="w-100"
          />
        </el-form-item>
      </template>
      <!-- ENUM：选项列表 -->
      <template v-if="formModel.dataType === 'ENUM'">
        <el-form-item label="枚举选项" required>
          <div class="enum-options-editor">
            <div
              v-for="(opt, idx) in typeConfigEnumOptions"
              :key="idx"
              class="enum-option-row"
            >
              <el-input
                v-model="opt.label"
                placeholder="显示名称"
                size="default"
                class="enum-label"
              />
              <el-input
                v-model="opt.value"
                placeholder="取值"
                size="default"
                class="enum-value"
              />
              <el-button
                type="danger"
                link
                :icon="Delete"
                :disabled="typeConfigEnumOptions.length <= 1"
                @click="removeEnumOption(idx)"
              />
            </div>
            <el-button
              type="primary"
              link
              :icon="Plus"
              @click="addEnumOption"
            >
              添加选项
            </el-button>
          </div>
        </el-form-item>
      </template>
      <el-form-item label="是否必填" prop="required">
        <el-switch v-model="formModel.required" />
      </el-form-item>
      <el-form-item label="默认值" prop="defaultValue">
        <el-input
          v-model="formModel.defaultValue"
          placeholder="字段默认值"
          maxlength="500"
          show-word-limit
        />
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input
          v-model="formModel.description"
          type="textarea"
          :rows="3"
          placeholder="用于说明字段含义"
          maxlength="500"
          show-word-limit
        />
      </el-form-item>
   
      <!-- <el-form-item label="排序" prop="sortOrder">
        <el-input-number
          v-model="formModel.sortOrder"
          :min="0"
          :max="9999"
          controls-position="right"
        />
      </el-form-item> -->
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="formModel.status">
          <el-radio :label="1">启用</el-radio>
          <el-radio :label="0">禁用</el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="visible = false">取 消</el-button>
      <el-button type="primary" :loading="saving" @click="handleSubmit">
        确 定
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'
import { Delete, Plus } from '@element-plus/icons-vue'
import { pinyin } from 'pinyin-pro'
import {
  BusinessTypeBaseFieldApi,
  type BusinessTypeBaseFieldRespVO,
  type BusinessTypeBaseFieldSaveReqVO,
  type BusinessTypeBaseFieldDataTypeOption
} from '@/api/system/businessType'

const emit = defineEmits<{
  success: []
}>()

const visible = ref(false)
const saving = ref(false)
const isEdit = ref(false)
const formRef = ref<FormInstance>()

const businessTypeCode = ref<string>('')
const businessName = ref<string>('')

const dataTypeOptions = ref<BusinessTypeBaseFieldDataTypeOption[]>([])

/** 标记用户是否手动修改过字段编码 */
const isFieldCodeManuallyEdited = ref(false)

const emptyForm: BusinessTypeBaseFieldSaveReqVO = {
  businessTypeCode: '',
  fieldCode: '',
  fieldName: '',
  dataType: '',
  required: true,
  defaultValue: '',
  description: '',
  typeConfig: '',
  sortOrder: 1,
  status: 1
}

const formModel = ref<BusinessTypeBaseFieldSaveReqVO>({ ...emptyForm })

/** NUMBER 类型配置：范围 min/max（可选） */
const typeConfigRange = reactive<{ min: number | undefined; max: number | undefined }>({
  min: undefined,
  max: undefined
})

/** ENUM 类型配置：选项列表 */
interface EnumOption {
  label: string
  value: string
}
const typeConfigEnumOptions = ref<EnumOption[]>([])

const formRules: FormRules = reactive({
  fieldName: [{ required: true, message: '字段名称不能为空', trigger: 'blur' }],
  fieldCode: [
    { required: true, message: '字段编码不能为空', trigger: 'blur' },
    { max: 100, message: '字段编码长度不能超过100个字符', trigger: 'blur' }
  ],
  dataType: [{ required: true, message: '请选择数据类型', trigger: 'change' }]
})

/** 从后端 typeConfig JSON 解析到表单 UI（编辑时用） */
function parseTypeConfigToUI(dataType: string, typeConfig: string | undefined) {
  typeConfigRange.min = undefined
  typeConfigRange.max = undefined
  typeConfigEnumOptions.value = []
  if (!typeConfig?.trim()) return
  try {
    const obj = JSON.parse(typeConfig)
    if (dataType === 'NUMBER') {
      if (typeof obj.min === 'number' || (typeof obj.min === 'string' && obj.min !== '')) {
        typeConfigRange.min = typeof obj.min === 'number' ? obj.min : Number(obj.min)
      }
      if (typeof obj.max === 'number' || (typeof obj.max === 'string' && obj.max !== '')) {
        typeConfigRange.max = typeof obj.max === 'number' ? obj.max : Number(obj.max)
      }
    } else if (dataType === 'ENUM' && Array.isArray(obj.options)) {
      typeConfigEnumOptions.value = obj.options.map((o: { label?: string; value?: string }) => ({
        label: String(o?.label ?? ''),
        value: String(o?.value ?? '')
      }))
    }
  } catch {
    // 忽略非法 JSON，保持 UI 为空
  }
}

/** 根据当前 dataType 和 UI 配置，组装 typeConfig 字符串（提交时用） */
function buildTypeConfigFromUI(): string {
  const dt = formModel.value.dataType
  if (dt === 'NUMBER') {
    const min = typeConfigRange.min
    const max = typeConfigRange.max
    if (min === undefined && max === undefined) return ''
    const obj: Record<string, number> = {}
    if (min !== undefined && min !== null && !Number.isNaN(min)) obj.min = Number(min)
    if (max !== undefined && max !== null && !Number.isNaN(max)) obj.max = Number(max)
    return Object.keys(obj).length ? JSON.stringify(obj) : ''
  }
  if (dt === 'ENUM') {
    const list = typeConfigEnumOptions.value
      .filter((o) => (o.label ?? '').trim() !== '' && (o.value ?? '').trim() !== '')
      .map((o) => ({ label: String(o.label ?? '').trim(), value: String(o.value ?? '').trim() }))
    return list.length ? JSON.stringify({ options: list }) : ''
  }
  return ''
}

function addEnumOption() {
  typeConfigEnumOptions.value.push({ label: '', value: '' })
}

function removeEnumOption(index: number) {
  if (typeConfigEnumOptions.value.length <= 1) {
    ElMessage.warning('至少保留一个选项')
    return
  }
  typeConfigEnumOptions.value.splice(index, 1)
}

/**
 * 根据字段名称生成字段编码
 * @param name 字段名称
 * @returns 字段编码
 * 
 * @example
 * generateFieldCode('设备编码') // 'she_bei_bian_ma'
 * generateFieldCode('EquipmentCode') // 'equipmentcode'
 * generateFieldCode('设备Code') // 'she_bei_code'
 */
function generateFieldCode(name: string): string {
  if (!name) return ''
  
  // 使用 pinyin-pro 转换中文为拼音
  let code = pinyin(name, {
    toneType: 'none',      // 不带音调
    type: 'array',         // 返回数组
    nonZh: 'consecutive'   // 非中文字符连续输出
  }).join('_').toLowerCase()
  
  // 移除特殊字符，只保留字母、数字和下划线
  code = code.replace(/[^a-z0-9_]/g, '')
  
  // 移除连续的下划线
  code = code.replace(/_+/g, '_')
  
  // 移除开头和结尾的下划线
  code = code.replace(/^_+|_+$/g, '')
  
  // 确保以字母开头（如果全是数字或特殊字符，添加前缀）
  if (!/^[a-z]/.test(code)) {
    code = 'f_' + code
  }
  
  // 限制长度（字段编码最大100字符，但通常不需要那么长，限制到50即可）
  if (code.length > 50) {
    code = code.substring(0, 50)
  }
  
  return code
}

/** 字段名称输入时，自动生成字段编码 */
function handleFieldNameInput() {
  // 如果用户没有手动修改过字段编码，或者是根据当前名称生成的，则自动更新
  if (!isFieldCodeManuallyEdited.value || formModel.value.fieldCode === generateFieldCode(formModel.value.fieldName)) {
    formModel.value.fieldCode = generateFieldCode(formModel.value.fieldName)
    isFieldCodeManuallyEdited.value = false
  }
}

/** 字段编码输入时，标记为用户手动修改 */
function handleFieldCodeInput() {
  isFieldCodeManuallyEdited.value = true
}

const loadDataTypes = async () => {
  if (dataTypeOptions.value.length > 0) {
    return
  }
  try {
    const list = await BusinessTypeBaseFieldApi.getDataTypes()
    dataTypeOptions.value = Array.isArray(list) ? list : []
  } catch {
    dataTypeOptions.value = [
      { code: 'TEXT', name: '文本', description: '字符串类型' },
      { code: 'NUMBER', name: '数字', description: '数值类型' },
      { code: 'DATE', name: '日期', description: '日期类型' },
      { code: 'DATETIME', name: '日期时间', description: '日期时间类型' },
      { code: 'BOOLEAN', name: '布尔', description: 'true/false' },
      { code: 'ENUM', name: '枚举', description: '枚举类型，需要配置选项列表' },
      { code: 'REFERENCE', name: '引用', description: '引用其他模型' }
    ]
  }
}

const openCreate = async (code: string, name?: string) => {
  businessTypeCode.value = code
  businessName.value = name || ''
  isEdit.value = false
  await loadDataTypes()
  formModel.value = {
    ...emptyForm,
    businessTypeCode: businessTypeCode.value
  }
  typeConfigRange.min = undefined
  typeConfigRange.max = undefined
  typeConfigEnumOptions.value = [{ label: '', value: '' }]
  isFieldCodeManuallyEdited.value = false
  visible.value = true
  formRef.value?.clearValidate()
}

const openEdit = async (row: BusinessTypeBaseFieldRespVO, name?: string) => {
  businessTypeCode.value = row.businessTypeCode
  businessName.value = name || businessName.value
  isEdit.value = true
  await loadDataTypes()
  formModel.value = {
    id: row.id,
    businessTypeCode: row.businessTypeCode,
    fieldCode: row.fieldCode,
    fieldName: row.fieldName,
    dataType: row.dataType,
    required: row.required,
    defaultValue: row.defaultValue ?? '',
    description: row.description ?? '',
    typeConfig: row.typeConfig ?? '',
    sortOrder: row.sortOrder ?? 1,
    status: row.status
  }
  parseTypeConfigToUI(row.dataType, row.typeConfig ?? '')
  // 编辑时，字段编码已存在，标记为已手动编辑（避免自动覆盖）
  isFieldCodeManuallyEdited.value = true
  visible.value = true
  formRef.value?.clearValidate()
}

const handleSubmit = async () => {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  // NUMBER 若填写了范围，则 min 不能大于 max
  if (formModel.value.dataType === 'NUMBER') {
    const min = typeConfigRange.min
    const max = typeConfigRange.max
    if (
      min !== undefined &&
      min !== null &&
      max !== undefined &&
      max !== null &&
      !Number.isNaN(min) &&
      !Number.isNaN(max) &&
      Number(min) > Number(max)
    ) {
      ElMessage.warning('范围最小值不能大于范围最大值')
      return
    }
  }

  // ENUM 必须至少有一个选项，且每个选项的 label、value 不能为空
  if (formModel.value.dataType === 'ENUM') {
    const valid = typeConfigEnumOptions.value.filter(
      (o) => (o.label ?? '').trim() !== '' && (o.value ?? '').trim() !== ''
    )
    if (valid.length === 0) {
      ElMessage.warning('枚举类型请至少添加一个选项，且显示名称与取值均不能为空')
      return
    }
  }

  saving.value = true
  try {
    const typeConfigStr = buildTypeConfigFromUI()
    const payload: BusinessTypeBaseFieldSaveReqVO = {
      ...formModel.value,
      businessTypeCode: businessTypeCode.value,
      typeConfig: typeConfigStr
    }
    if (isEdit.value && payload.id) {
      await BusinessTypeBaseFieldApi.update(payload)
      ElMessage.success('更新成功')
    } else {
      await BusinessTypeBaseFieldApi.create(payload)
      ElMessage.success('创建成功')
    }
    visible.value = false
    emit('success')
  } catch (error: any) {
    console.error('保存基础字段失败', error)
    ElMessage.error(`保存失败：${error?.message || '未知错误'}`)
  } finally {
    saving.value = false
  }
}

defineExpose({
  openCreate,
  openEdit
})
</script>

<style scoped lang="scss">
.w-100 {
  width: 100%;
}

.datatype-option {
  display: flex;
  flex-direction: column;

  .name {
    font-size: 13px;
  }

  .desc {
    font-size: 12px;
    color: #909399;
  }
}

.enum-options-editor {
  width: 100%;
  // border: 1px solid var(--el-border-color);
  border-radius: var(--el-border-radius-base);
  padding: 8px;
  background: var(--el-fill-color-blank);

  .enum-option-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;

    &:last-of-type {
      margin-bottom: 8px;
    }

    .enum-label {
      flex: 1;
      min-width: 0;
    }

    .enum-value {
      flex: 1;
      min-width: 0;
    }
  }
}

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}
</style>

