<template>
  <el-dialog
    v-model="dialogVisible"
    title="创建字段"
    width="600px"
    destroy-on-close
  >
    <el-form :model="form" label-width="100px" @submit.prevent>
      <el-form-item label="字段名称" required>
        <el-input v-model="form.name" placeholder="例如：面积" />
      </el-form-item>
      <el-form-item label="字段编码" required>
        <el-input v-model="form.code" placeholder="例如：area" />
      </el-form-item>
      <el-form-item label="字段类型" required>
        <el-select v-model="form.type" style="width: 100%" @change="handleTypeChange">
          <el-option label="文本 (TEXT)" value="TEXT" />
          <el-option label="数字 (NUMBER)" value="NUMBER" />
          <el-option label="日期 (DATE)" value="DATE" />
          <el-option label="布尔 (BOOLEAN)" value="BOOLEAN" />
          <el-option label="枚举/下拉 (ENUM)" value="ENUM" />
          <el-option label="多行文本 (TEXTAREA)" value="TEXTAREA" />
        </el-select>
      </el-form-item>
      <el-form-item v-if="form.type === 'NUMBER'" label="单位">
        <el-input v-model="form.unit" placeholder="例如：㎡、kg" />
      </el-form-item>
      
      <!-- ENUM 类型的选项配置 -->
      <el-form-item v-if="form.type === 'ENUM'" label="选项列表" required>
        <div class="options-container">
          <div v-for="(option, index) in form.options" :key="index" class="option-row">
            <el-input 
              v-model="option.label" 
              placeholder="显示名称" 
              style="width: 45%"
            />
            <el-input 
              v-model="option.value" 
              placeholder="存储值" 
              style="width: 45%; margin-left: 8px"
            />
            <el-button 
              type="danger" 
              :icon="Delete" 
              circle 
              size="small"
              style="margin-left: 8px"
              @click="removeOption(index)"
            />
          </div>
          <el-button type="primary" :icon="Plus" @click="addOption" style="margin-top: 8px">
            添加选项
          </el-button>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button native-type="button" @click="handleCancel">取消</el-button>
      <el-button type="primary" native-type="button" :loading="loading" @click="handleConfirm">
        创建
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Plus, Delete } from '@element-plus/icons-vue'
import type { FieldForm, FieldOption } from '../types'

const props = defineProps<{
  visible: boolean
  form: FieldForm
  loading: boolean
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:form': [value: Partial<FieldForm>]
  'save': []
}>()

const dialogVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

/** 处理字段类型变更 */
const handleTypeChange = (type: string) => {
  // 切换到 ENUM 类型时，初始化 options 数组
  if (type === 'ENUM' && (!props.form.options || props.form.options.length === 0)) {
    emit('update:form', { options: [{ label: '', value: '' }] })
  }
}

/** 添加选项 */
const addOption = () => {
  const newOptions = [...(props.form.options || []), { label: '', value: '' }]
  emit('update:form', { options: newOptions })
}

/** 删除选项 */
const removeOption = (index: number) => {
  const newOptions = [...(props.form.options || [])]
  newOptions.splice(index, 1)
  emit('update:form', { options: newOptions })
}

const handleCancel = () => {
  dialogVisible.value = false
}

const handleConfirm = () => {
  emit('save')
}
</script>

<style scoped>
.options-container {
  width: 100%;
}

.option-row {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}
</style>
