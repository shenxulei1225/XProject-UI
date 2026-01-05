<template>
  <el-dialog
    v-model="visible"
    title="导出告警数据"
    width="500px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <el-form ref="formRef" :model="formData" :rules="rules" label-width="100px">
      <el-form-item label="导出格式" prop="format">
        <el-radio-group v-model="formData.format">
          <el-radio-button value="excel">
            <el-icon><Document /></el-icon>
            Excel
          </el-radio-button>
          <el-radio-button value="pdf">
            <el-icon><Tickets /></el-icon>
            PDF
          </el-radio-button>
        </el-radio-group>
      </el-form-item>
      
      <el-form-item label="导出范围" prop="scope">
        <el-radio-group v-model="formData.scope">
          <el-radio value="current">当前页数据</el-radio>
          <el-radio value="all">全部查询结果</el-radio>
        </el-radio-group>
      </el-form-item>
      
      <el-form-item label="导出字段" prop="fields">
        <el-checkbox-group v-model="formData.fields">
          <el-row :gutter="10">
            <el-col :span="8" v-for="field in availableFields" :key="field.value">
              <el-checkbox :value="field.value" :label="field.value">{{ field.label }}</el-checkbox>
            </el-col>
          </el-row>
        </el-checkbox-group>
      </el-form-item>
      
      <el-alert
        v-if="formData.scope === 'all'"
        title="提示：导出全部数据可能需要较长时间，请耐心等待"
        type="warning"
        :closable="false"
        show-icon
        style="margin-bottom: 16px"
      />
    </el-form>
    
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="exporting" @click="handleExport">
          {{ exporting ? '导出中...' : '确认导出' }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { Document, Tickets } from '@element-plus/icons-vue'
import type { FormInstance, FormRules } from 'element-plus'

defineOptions({ name: 'ExportDialog' })

const emit = defineEmits<{
  (e: 'export', format: string, scope: string, fields: string[]): void
}>()

// ======================= 状态定义 =======================

const visible = ref(false)
const exporting = ref(false)
const formRef = ref<FormInstance>()

// 表单数据
const formData = reactive({
  format: 'excel',
  scope: 'current',
  fields: [
    'alarmCode',
    'alarmLevel',
    'alarmStatus',
    'alarmTypePath',
    'alarmContent',
    'deviceName',
    'locationName',
    'createTime',
    'closeTime'
  ]
})

// 可选字段
const availableFields = [
  { label: '告警编码', value: 'alarmCode' },
  { label: '告警级别', value: 'alarmLevel' },
  { label: '告警状态', value: 'alarmStatus' },
  { label: '告警类型', value: 'alarmTypePath' },
  { label: '告警内容', value: 'alarmContent' },
  { label: '关联设备', value: 'deviceName' },
  { label: '位置信息', value: 'locationName' },
  { label: '触发值', value: 'triggerValue' },
  { label: '阈值', value: 'thresholdValue' },
  { label: '告警来源', value: 'alarmSource' },
  { label: '触发时间', value: 'createTime' },
  { label: '确认时间', value: 'acknowledgeTime' },
  { label: '确认人', value: 'acknowledgeUserName' },
  { label: '处理时间', value: 'handleTime' },
  { label: '处理人', value: 'handleUserName' },
  { label: '处理措施', value: 'handleMeasure' },
  { label: '关闭时间', value: 'closeTime' },
  { label: '关闭人', value: 'closeUserName' },
  { label: '关闭原因', value: 'closeReason' }
]

// 表单验证规则
const rules: FormRules = {
  format: [
    { required: true, message: '请选择导出格式', trigger: 'change' }
  ],
  scope: [
    { required: true, message: '请选择导出范围', trigger: 'change' }
  ],
  fields: [
    { 
      type: 'array', 
      required: true, 
      min: 1, 
      message: '请至少选择一个导出字段', 
      trigger: 'change' 
    }
  ]
}

// ======================= 方法定义 =======================

/** 打开对话框 */
const open = () => {
  visible.value = true
}

/** 关闭对话框 */
const handleClose = () => {
  visible.value = false
  exporting.value = false
}

/** 确认导出 */
const handleExport = async () => {
  if (!formRef.value) return
  
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  
  exporting.value = true
  
  try {
    emit('export', formData.format, formData.scope, formData.fields)
    // 延迟关闭，让用户看到导出中的状态
    setTimeout(() => {
      handleClose()
    }, 500)
  } catch (error) {
    console.error('导出失败:', error)
    exporting.value = false
  }
}

// 暴露方法
defineExpose({
  open
})
</script>

<style lang="scss" scoped>
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

:deep(.el-radio-button__inner) {
  display: flex;
  align-items: center;
  gap: 4px;
}

:deep(.el-checkbox-group) {
  width: 100%;
}

:deep(.el-checkbox) {
  margin-bottom: 8px;
}
</style>
