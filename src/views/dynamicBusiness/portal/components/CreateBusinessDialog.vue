<template>
  <Dialog v-model="visible" title="创建业务" width="35%" @close="handleClose">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="rules"
      label-width="120px"
    >
      <el-form-item label="业务名称" prop="name">
        <el-input
          v-model="formData.name"
          placeholder="请输入业务名称"
          @input="handleNameInput"
        />
      </el-form-item>

      <el-form-item label="业务类型代码" prop="code">
        <el-input
          v-model="formData.code"
          placeholder="自动生成，可修改"
        />
        <div class="form-tip">
          根据业务名称自动生成，可手动修改
        </div>
      </el-form-item>

      <el-form-item label="存储类型" prop="storageType">
        <el-select
          v-model="formData.storageType"
          placeholder="请选择存储类型"
          style="width: 100%"
        >
          <el-option
            v-for="item in STORAGE_TYPE_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
        <div class="form-tip">
          通用表存储：多业务共用表；专用表存储：该业务独立表
        </div>
      </el-form-item>

      <el-form-item label="业务数据是什么" prop="alias">
        <el-input
          v-model="formData.alias"
          placeholder="例如：产品、设备、人员等"
          maxlength="128"
          show-word-limit
        />
      </el-form-item>

      <el-form-item label="业务图标" prop="icon">
        <IconSelect v-model="formData.icon" clearable />
      </el-form-item>

      <el-form-item label="业务描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入业务描述"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="visible = false">取 消</el-button>
      <el-button type="primary" @click="handleSubmit" :loading="loading">
        创建并添加页面
      </el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed } from 'vue'
import { ElForm } from 'element-plus'
import { Dialog } from '@/components/Dialog'
import { IconSelect } from '@/components/Icon'
import { pinyin } from 'pinyin-pro'
import { checkBusinessTypeExists } from '@/api/system/businessType'
import type { StorageTypeEnum } from '@/api/system/businessPortal'

const props = withDefaults(
  defineProps<{
    visible: boolean
    /** 是否为创建模式。仅创建模式下，修改业务名称会自动同步生成业务类型代码；编辑模式下不自动改，需用户手动修改 */
    isCreateMode?: boolean
  }>(),
  { isCreateMode: true }
)

const emit = defineEmits<{
  (e: 'update:visible', visible: boolean): void
  (e: 'success', data: any): void
  (e: 'cancel'): void
}>()

const visible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

const formRef = ref<InstanceType<typeof ElForm>>()
const loading = ref(false)

/** 存储类型选项（写死：通用表存储、专用表存储） */
const STORAGE_TYPE_OPTIONS: { value: StorageTypeEnum; label: string }[] = [
  { value: 'GENERIC', label: '通用表存储' },
  { value: 'DEDICATED', label: '专用表存储' }
]

interface CreateBusinessForm {
  name: string
  code: string
  storageType?: StorageTypeEnum
  alias?: string
  icon?: string
  description?: string
}

const formData = reactive<CreateBusinessForm>({
  name: '',
  code: '',
  storageType: 'GENERIC',
  alias: '',
  icon: '',
  description: ''
})

// 异步验证：业务名称唯一性
const validateNameUnique = (_rule: any, value: string, callback: any) => {
  if (!value) {
    callback()
    return
  }
  
  // 名称唯一性校验暂时依赖业务约定，如需严格校验可在后端增加接口
  callback()
}

// 异步验证：业务类型代码唯一性
const validateCodeUnique = (_rule: any, value: string, callback: any) => {
  if (!value) {
    callback()
    return
  }
  
  try {
    checkBusinessTypeExists(value)
      .then((exists) => {
        if (exists) {
          callback(new Error('业务类型代码已存在'))
        } else {
          callback()
        }
      })
      .catch((error) => {
        console.error('Validate code unique error:', error)
        callback(new Error('校验失败，请重试'))
      })
  } catch (error) {
    console.error('Validate code unique error:', error)
    callback(new Error('校验失败，请重试'))
  }
}

const rules = {
  name: [
    { required: true, message: '请输入业务名称', trigger: 'blur' },
    { min: 2, max: 50, message: '业务名称长度为2-50个字符', trigger: 'blur' },
    { validator: validateNameUnique, trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入业务类型代码', trigger: 'blur' },
    { 
      pattern: /^[a-z][a-z0-9]*(_[a-z0-9]+)*$/, 
      message: '业务类型代码只能包含小写字母、数字和下划线，不能以下划线开头或结尾，不能有连续下划线', 
      trigger: 'blur' 
    },
    { min: 2, max: 30, message: '业务类型代码长度为2-30个字符', trigger: 'blur' },
    { validator: validateCodeUnique, trigger: 'blur' }
  ]
}

/**
 * 根据业务名称生成业务类型代码
 * @param name 业务名称
 * @returns 业务类型代码
 * 
 * @example
 * generateCode('设备管理') // 'she_bei_guan_li'
 * generateCode('Equipment') // 'equipment'
 * generateCode('人员Personnel') // 'ren_yuan_personnel'
 */
function generateCode(name: string): string {
  if (!name) return ''
  
  // 使用 pinyin-pro 转换中文为拼音
  let code = pinyin(name, {
    toneType: 'none',      // 不带音调
    type: 'array',         // 返回数组
    nonZh: 'consecutive'   // 非中文字符连续输出
  }).join('_').toLowerCase()
  
  // 移除特殊字符，只保留字母、数字和下划线
  code = code.replaceAll(/[^a-z0-9_]/g, '')
  
  // 移除连续的下划线
  code = code.replaceAll(/_+/g, '_')
  
  // 移除开头和结尾的下划线
  code = code.replaceAll(/(^_+)|(_+$)/g, '')
  
  // 确保以字母开头
  if (!/^[a-z]/.test(code)) {
    code = 'b_' + code
  }
  
  // 限制长度
  if (code.length > 30) {
    code = code.substring(0, 30)
  }
  
  return code
}

// 仅创建模式下：业务名称变化时同步重新生成业务类型代码；编辑模式下不自动改，由用户手动修改
const handleNameInput = () => {
  if (props.isCreateMode) {
    formData.code = generateCode(formData.name)
  }
}

const handleSubmit = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate((valid) => {
    if (valid) {
      loading.value = true
      emit('success', { ...formData })
      // 注意：实际的创建逻辑在父组件中处理
    }
  })
}

const handleClose = () => {
  formRef.value?.resetFields()
  formData.name = ''
  formData.code = ''
  formData.storageType = 'GENERIC'
  formData.alias = ''
  formData.icon = ''
  formData.description = ''
  emit('cancel')
}

watch(() => props.visible, (val) => {
  if (val) {
    formData.name = ''
    formData.code = ''
    formData.storageType = 'GENERIC'
    formData.alias = ''
    formData.icon = ''
    formData.description = ''
  }
})
</script>

<style scoped lang="scss">
.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}
</style>

