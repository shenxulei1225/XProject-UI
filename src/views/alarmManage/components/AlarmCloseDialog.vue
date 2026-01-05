<template>
  <Dialog v-model="dialogVisible" title="关闭告警" width="500px">
    <div class="alarm-info-summary">
      <el-descriptions :column="1" border size="small">
        <el-descriptions-item label="告警编码">
          {{ alarmData.alarmCode }}
        </el-descriptions-item>
        <el-descriptions-item label="告警级别">
          <AlarmLevelTag :level="alarmData.alarmLevel" />
        </el-descriptions-item>
        <el-descriptions-item label="告警状态">
          <AlarmStatusTag :status="alarmData.alarmStatus" />
        </el-descriptions-item>
        <el-descriptions-item label="告警内容">
          {{ alarmData.alarmContent }}
        </el-descriptions-item>
        <el-descriptions-item label="关联设备">
          {{ alarmData.deviceName || '-' }}
        </el-descriptions-item>
      </el-descriptions>
    </div>

    <el-divider />

    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="关闭原因" prop="closeReason">
        <el-select v-model="formData.closeReason" placeholder="请选择关闭原因" style="width: 100%">
          <el-option
            v-for="item in closeReasonOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="关闭备注" prop="closeRemark">
        <el-input
          v-model="formData.closeRemark"
          type="textarea"
          :rows="3"
          placeholder="请输入关闭备注（可选）"
          maxlength="500"
          show-word-limit
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="dialogVisible = false">取 消</el-button>
      <el-button :loading="formLoading" type="danger" @click="submitForm">
        确认关闭
      </el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import * as AlarmApi from '@/api/alarm'
import type { AlarmRespVO } from '@/api/alarm/types'
import AlarmLevelTag from './AlarmLevelTag.vue'
import AlarmStatusTag from './AlarmStatusTag.vue'

defineOptions({ name: 'AlarmCloseDialog' })

const emit = defineEmits(['success'])

// ======================= 常量定义 =======================

/** 关闭原因选项 */
const closeReasonOptions = [
  { value: 'HANDLED', label: '已处理' },
  { value: 'FALSE_ALARM', label: '误报' },
  { value: 'OTHER', label: '其他' }
]

// ======================= 状态定义 =======================

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref()

const alarmData = reactive<Partial<AlarmRespVO>>({
  id: undefined,
  alarmCode: '',
  alarmLevel: '',
  alarmStatus: '',
  alarmContent: '',
  deviceName: ''
})

const formData = reactive({
  closeReason: '',
  closeRemark: ''
})

const formRules = reactive({
  closeReason: [
    { required: true, message: '请选择关闭原因', trigger: 'change' }
  ]
})

// ======================= 方法定义 =======================

/** 打开对话框 */
const open = (alarm: AlarmRespVO) => {
  dialogVisible.value = true
  
  // 设置告警数据
  alarmData.id = alarm.id
  alarmData.alarmCode = alarm.alarmCode
  alarmData.alarmLevel = alarm.alarmLevel
  alarmData.alarmStatus = alarm.alarmStatus
  alarmData.alarmContent = alarm.alarmContent
  alarmData.deviceName = alarm.deviceName
  
  // 重置表单
  resetForm()
}

/** 提交表单 */
const submitForm = async () => {
  if (!formRef.value) return
  
  const valid = await formRef.value.validate()
  if (!valid) return
  
  formLoading.value = true
  try {
    await AlarmApi.closeAlarm(alarmData.id!, {
      closeReason: formData.closeReason,
      closeRemark: formData.closeRemark
    })
    
    ElMessage.success('告警关闭成功')
    dialogVisible.value = false
    emit('success')
  } catch (error) {
    console.error('关闭告警失败:', error)
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
const resetForm = () => {
  formData.closeReason = ''
  formData.closeRemark = ''
  formRef.value?.resetFields()
}

defineExpose({ open })
</script>

<style lang="scss" scoped>
.alarm-info-summary {
  margin-bottom: 16px;
}
</style>
