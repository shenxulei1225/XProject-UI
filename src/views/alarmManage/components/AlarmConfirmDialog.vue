<template>
  <Dialog v-model="dialogVisible" title="确认告警" width="500px">
    <div class="alarm-info-summary">
      <el-descriptions :column="1" border size="small">
        <el-descriptions-item label="告警编码">
          {{ alarmData.alarmCode }}
        </el-descriptions-item>
        <el-descriptions-item label="告警级别">
          <AlarmLevelTag :level="alarmData.alarmLevel" />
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
      <el-form-item label="确认备注" prop="remark">
        <el-input
          v-model="formData.remark"
          type="textarea"
          :rows="3"
          placeholder="请输入确认备注（可选）"
          maxlength="500"
          show-word-limit
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="dialogVisible = false">取 消</el-button>
      <el-button :loading="formLoading" type="primary" @click="submitForm">
        确认告警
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

defineOptions({ name: 'AlarmConfirmDialog' })

const emit = defineEmits(['success'])

// ======================= 状态定义 =======================

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref()

const alarmData = reactive<Partial<AlarmRespVO>>({
  id: undefined,
  alarmCode: '',
  alarmLevel: '',
  alarmContent: '',
  deviceName: ''
})

const formData = reactive({
  remark: ''
})

const formRules = reactive({
  // 确认备注是可选的，不需要必填规则
})

// ======================= 方法定义 =======================

/** 打开对话框 */
const open = (alarm: AlarmRespVO) => {
  dialogVisible.value = true
  
  // 设置告警数据
  alarmData.id = alarm.id
  alarmData.alarmCode = alarm.alarmCode
  alarmData.alarmLevel = alarm.alarmLevel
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
    await AlarmApi.acknowledgeAlarm(alarmData.id!, {
      remark: formData.remark
    })
    
    ElMessage.success('告警确认成功')
    dialogVisible.value = false
    emit('success')
  } catch (error) {
    console.error('确认告警失败:', error)
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
const resetForm = () => {
  formData.remark = ''
  formRef.value?.resetFields()
}

defineExpose({ open })
</script>

<style lang="scss" scoped>
.alarm-info-summary {
  margin-bottom: 16px;
}
</style>
