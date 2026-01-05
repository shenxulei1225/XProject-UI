<template>
  <div class="alarm-report-container">
    <!-- 页面标题 -->
    <el-card shadow="never" class="header-card">
      <div class="header-content">
        <div class="header-left">
          <el-icon :size="24" class="header-icon"><EditPen /></el-icon>
          <div class="header-text">
            <h2>人工上报告警</h2>
            <p>发现设备异常或系统无法自动检测的问题时，可手动上报告警</p>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 上报表单 -->
    <el-card shadow="never" class="form-card">
      <el-form
        ref="formRef"
        v-loading="formLoading"
        :model="formData"
        :rules="formRules"
        label-width="100px"
        label-position="right"
        class="alarm-report-form"
      >
        <!-- 告警类型 -->
        <el-form-item label="告警类型" prop="alarmTypeId" required>
          <el-cascader
            v-model="formData.alarmTypeIds"
            :options="alarmTypeTree"
            :props="cascaderProps"
            placeholder="请选择告警类型"
            clearable
            filterable
            style="width: 100%"
            @change="handleAlarmTypeChange"
          />
          <div class="form-item-tip">
            <el-icon><InfoFilled /></el-icon>
            选择告警的具体类型，如：环境告警 > 水位告警 > 水位超标
          </div>
        </el-form-item>

        <!-- 告警级别 -->
        <el-form-item label="告警级别" prop="alarmLevel" required>
          <el-radio-group v-model="formData.alarmLevel" class="alarm-level-group">
            <el-radio-button value="INFO">
              <span class="level-option level-info">
                <el-icon><InfoFilled /></el-icon>
                信息
              </span>
            </el-radio-button>
            <el-radio-button value="WARNING">
              <span class="level-option level-warning">
                <el-icon><Bell /></el-icon>
                警告
              </span>
            </el-radio-button>
            <el-radio-button value="CRITICAL">
              <span class="level-option level-critical">
                <el-icon><Warning /></el-icon>
                严重
              </span>
            </el-radio-button>
            <el-radio-button value="EMERGENCY">
              <span class="level-option level-emergency">
                <el-icon><WarningFilled /></el-icon>
                紧急
              </span>
            </el-radio-button>
          </el-radio-group>
          <div class="form-item-tip">
            <el-icon><InfoFilled /></el-icon>
            根据异常严重程度选择告警级别，紧急告警将立即触发联动控制
          </div>
        </el-form-item>

        <!-- 告警内容 -->
        <el-form-item label="告警内容" prop="alarmContent" required>
          <el-input
            v-model="formData.alarmContent"
            type="textarea"
            :rows="4"
            placeholder="请详细描述告警情况，包括发现的问题、可能的原因等（10-500字）"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>

        <!-- 关联设备 -->
        <el-form-item label="关联设备" prop="deviceId" required>
          <el-select
            v-model="formData.deviceId"
            placeholder="请选择关联设备"
            filterable
            remote
            :remote-method="searchDevices"
            :loading="deviceLoading"
            style="width: 100%"
            @change="handleDeviceChange"
          >
            <el-option
              v-for="device in deviceList"
              :key="device.id"
              :label="device.name"
              :value="device.id"
            >
              <div class="device-option">
                <span class="device-name">{{ device.name }}</span>
                <span class="device-code">{{ device.code }}</span>
              </div>
            </el-option>
          </el-select>
          <div class="form-item-tip">
            <el-icon><InfoFilled /></el-icon>
            输入设备名称或编码进行搜索
          </div>
        </el-form-item>

        <!-- 位置信息 -->
        <el-form-item label="位置信息" prop="locationId" required>
          <el-cascader
            v-model="formData.locationIds"
            :options="locationTree"
            :props="locationCascaderProps"
            placeholder="请选择位置"
            clearable
            filterable
            style="width: 100%"
            @change="handleLocationChange"
          />
          <div class="form-item-tip">
            <el-icon><InfoFilled /></el-icon>
            选择告警发生的具体位置，如：A区 > 1号防火分区
          </div>
        </el-form-item>

        <!-- 附件上传 -->
        <el-form-item label="附件" prop="attachments">
          <el-upload
            ref="uploadRef"
            v-model:file-list="fileList"
            :action="uploadUrl"
            :headers="uploadHeaders"
            :before-upload="beforeUpload"
            :on-success="handleUploadSuccess"
            :on-error="handleUploadError"
            :on-remove="handleUploadRemove"
            :limit="5"
            :on-exceed="handleExceed"
            accept=".jpg,.jpeg,.png,.mp4"
            list-type="picture-card"
            class="attachment-upload"
          >
            <div class="upload-trigger">
              <el-icon><Plus /></el-icon>
              <span>上传附件</span>
            </div>
            <template #tip>
              <div class="upload-tip">
                支持 jpg/png/mp4 格式，单个文件不超过 10MB，最多 5 个
              </div>
            </template>
          </el-upload>
        </el-form-item>

        <!-- 提交按钮 -->
        <el-form-item class="form-actions">
          <el-button type="primary" size="large" :loading="submitLoading" @click="handleSubmit">
            <el-icon><Check /></el-icon>
            提交告警
          </el-button>
          <el-button size="large" @click="handleReset">
            <el-icon><RefreshLeft /></el-icon>
            重置表单
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 上报须知 -->
    <el-card shadow="never" class="notice-card">
      <template #header>
        <div class="notice-header">
          <el-icon><Document /></el-icon>
          <span>上报须知</span>
        </div>
      </template>
      <div class="notice-content">
        <el-alert type="info" :closable="false" show-icon>
          <template #title>
            <ul class="notice-list">
              <li>请如实填写告警信息，确保信息准确完整</li>
              <li>告警内容应详细描述发现的问题，便于后续处理</li>
              <li>建议上传现场照片或视频，有助于快速定位问题</li>
              <li>紧急告警将立即触发联动控制和通知相关人员</li>
              <li>提交后告警将显示在实时告警列表中</li>
            </ul>
          </template>
        </el-alert>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type UploadProps, type UploadUserFile, type FormInstance } from 'element-plus'
import { 
  EditPen, InfoFilled, Bell, Warning, WarningFilled, 
  Plus, Check, RefreshLeft, Document 
} from '@element-plus/icons-vue'
import * as AlarmApi from '@/api/alarm'
import { getAccessToken } from '@/utils/auth'

defineOptions({ name: 'AlarmReport' })

// ======================= 状态定义 =======================

const formRef = ref<FormInstance>()
const uploadRef = ref()
const formLoading = ref(false)
const submitLoading = ref(false)
const deviceLoading = ref(false)

// 告警类型树
const alarmTypeTree = ref<any[]>([])

// 设备列表
const deviceList = ref<any[]>([])

// 位置树
const locationTree = ref<any[]>([])

// 文件列表
const fileList = ref<UploadUserFile[]>([])

// 表单数据
const formData = reactive({
  alarmTypeIds: [] as number[],
  alarmTypeId: undefined as number | undefined,
  alarmLevel: 'WARNING',
  alarmContent: '',
  deviceId: undefined as number | undefined,
  locationIds: [] as number[],
  locationId: undefined as number | undefined,
  attachments: [] as any[]
})

// 表单验证规则
const formRules = reactive({
  alarmTypeId: [
    { required: true, message: '请选择告警类型', trigger: 'change' }
  ],
  alarmLevel: [
    { required: true, message: '请选择告警级别', trigger: 'change' }
  ],
  alarmContent: [
    { required: true, message: '请输入告警内容', trigger: 'blur' },
    { min: 10, max: 500, message: '告警内容长度必须在10-500字之间', trigger: 'blur' }
  ],
  deviceId: [
    { required: true, message: '请选择关联设备', trigger: 'change' }
  ],
  locationId: [
    { required: true, message: '请选择位置信息', trigger: 'change' }
  ]
})

// 级联选择器配置
const cascaderProps = {
  value: 'id',
  label: 'name',
  children: 'children',
  emitPath: true,
  checkStrictly: false
}

const locationCascaderProps = {
  value: 'id',
  label: 'name',
  children: 'children',
  emitPath: true,
  checkStrictly: true
}

// 上传配置
const uploadUrl = computed(() => import.meta.env.VITE_BASE_URL + '/infra/file/upload')
const uploadHeaders = computed(() => ({
  Authorization: 'Bearer ' + getAccessToken()
}))

// ======================= 方法定义 =======================

/** 获取告警类型树 */
const getAlarmTypeTree = async () => {
  try {
    const res = await AlarmApi.getAlarmTypeTree()
    alarmTypeTree.value = res || []
  } catch (error) {
    console.error('获取告警类型树失败:', error)
  }
}

/** 获取位置树 */
const getLocationTree = async () => {
  try {
    // TODO: 调用位置服务获取位置树
    // 这里使用模拟数据
    locationTree.value = [
      {
        id: 1,
        name: 'A区',
        children: [
          { id: 11, name: '1号防火分区' },
          { id: 12, name: '2号防火分区' },
          { id: 13, name: '3号防火分区' }
        ]
      },
      {
        id: 2,
        name: 'B区',
        children: [
          { id: 21, name: '1号防火分区' },
          { id: 22, name: '2号防火分区' }
        ]
      },
      {
        id: 3,
        name: 'C区',
        children: [
          { id: 31, name: '1号防火分区' },
          { id: 32, name: '2号防火分区' },
          { id: 33, name: '3号防火分区' }
        ]
      }
    ]
  } catch (error) {
    console.error('获取位置树失败:', error)
  }
}

/** 搜索设备 */
const searchDevices = async (query: string) => {
  if (!query) {
    deviceList.value = []
    return
  }
  
  deviceLoading.value = true
  try {
    // TODO: 调用设备服务搜索设备
    // 这里使用模拟数据
    deviceList.value = [
      { id: 1, name: '水位传感器-A区1号', code: 'WL-A1-001' },
      { id: 2, name: '水位传感器-A区2号', code: 'WL-A1-002' },
      { id: 3, name: '温湿度传感器-B区1号', code: 'TH-B1-001' },
      { id: 4, name: '气体检测器-C区1号', code: 'GD-C1-001' },
      { id: 5, name: '潜水泵-A区1号', code: 'SP-A1-001' }
    ].filter(d => d.name.includes(query) || d.code.includes(query))
  } catch (error) {
    console.error('搜索设备失败:', error)
  } finally {
    deviceLoading.value = false
  }
}

/** 告警类型变化 */
const handleAlarmTypeChange = (value: number[]) => {
  if (value && value.length > 0) {
    formData.alarmTypeId = value[value.length - 1]
  } else {
    formData.alarmTypeId = undefined
  }
}

/** 设备变化 */
const handleDeviceChange = (value: number) => {
  formData.deviceId = value
}

/** 位置变化 */
const handleLocationChange = (value: number[]) => {
  if (value && value.length > 0) {
    formData.locationId = value[value.length - 1]
  } else {
    formData.locationId = undefined
  }
}

/** 上传前校验 */
const beforeUpload: UploadProps['beforeUpload'] = (file) => {
  // 检查文件类型
  const allowedTypes = ['image/jpeg', 'image/png', 'video/mp4']
  if (!allowedTypes.includes(file.type)) {
    ElMessage.error('只支持 jpg/png/mp4 格式的文件')
    return false
  }
  
  // 检查文件大小（10MB）
  const maxSize = 10 * 1024 * 1024
  if (file.size > maxSize) {
    ElMessage.error('文件大小不能超过 10MB')
    return false
  }
  
  return true
}

/** 上传成功 */
const handleUploadSuccess: UploadProps['onSuccess'] = (response, uploadFile) => {
  if (response.code === 0) {
    // 添加到附件列表
    const fileType = uploadFile.raw?.type?.startsWith('video/') ? 'VIDEO' : 'IMAGE'
    formData.attachments.push({
      fileName: uploadFile.name,
      filePath: response.data,
      fileType: fileType,
      fileSize: uploadFile.size
    })
    ElMessage.success('上传成功')
  } else {
    ElMessage.error(response.msg || '上传失败')
    // 从文件列表中移除
    const index = fileList.value.findIndex(f => f.uid === uploadFile.uid)
    if (index > -1) {
      fileList.value.splice(index, 1)
    }
  }
}

/** 上传失败 */
const handleUploadError: UploadProps['onError'] = () => {
  ElMessage.error('上传失败，请重试')
}

/** 移除文件 */
const handleUploadRemove: UploadProps['onRemove'] = (uploadFile) => {
  // 从附件列表中移除
  const index = formData.attachments.findIndex(a => a.fileName === uploadFile.name)
  if (index > -1) {
    formData.attachments.splice(index, 1)
  }
}

/** 超出限制 */
const handleExceed: UploadProps['onExceed'] = () => {
  ElMessage.warning('最多只能上传 5 个附件')
}

/** 提交表单 */
const handleSubmit = async () => {
  if (!formRef.value) return
  
  const valid = await formRef.value.validate()
  if (!valid) return
  
  // 二次确认
  await ElMessageBox.confirm(
    '确认提交此告警吗？提交后将显示在实时告警列表中。',
    '提交确认',
    {
      confirmButtonText: '确认提交',
      cancelButtonText: '取消',
      type: 'warning'
    }
  )
  
  submitLoading.value = true
  try {
    await AlarmApi.reportAlarm({
      alarmTypeId: formData.alarmTypeId,
      alarmLevel: formData.alarmLevel,
      alarmContent: formData.alarmContent,
      deviceId: formData.deviceId,
      locationId: formData.locationId,
      attachments: formData.attachments.length > 0 ? formData.attachments : undefined
    })
    
    ElMessage.success('告警上报成功')
    
    // 重置表单
    handleReset()
  } catch (error) {
    console.error('告警上报失败:', error)
  } finally {
    submitLoading.value = false
  }
}

/** 重置表单 */
const handleReset = () => {
  formData.alarmTypeIds = []
  formData.alarmTypeId = undefined
  formData.alarmLevel = 'WARNING'
  formData.alarmContent = ''
  formData.deviceId = undefined
  formData.locationIds = []
  formData.locationId = undefined
  formData.attachments = []
  fileList.value = []
  
  formRef.value?.resetFields()
}

// ======================= 生命周期 =======================

onMounted(() => {
  getAlarmTypeTree()
  getLocationTree()
})
</script>

<style lang="scss" scoped>
.alarm-report-container {
  padding: 16px;
  background-color: #f5f7fa;
  min-height: 100%;
}

// 页面标题卡片
.header-card {
  margin-bottom: 16px;
  
  .header-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    
    .header-left {
      display: flex;
      align-items: center;
      gap: 16px;
      
      .header-icon {
        color: #409eff;
      }
      
      .header-text {
        h2 {
          margin: 0;
          font-size: 18px;
          font-weight: 600;
          color: #303133;
        }
        
        p {
          margin: 4px 0 0;
          font-size: 14px;
          color: #909399;
        }
      }
    }
  }
}

// 表单卡片
.form-card {
  margin-bottom: 16px;
  
  .alarm-report-form {
    max-width: 800px;
    margin: 0 auto;
    padding: 24px 0;
  }
}

// 表单项提示
.form-item-tip {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
  
  .el-icon {
    font-size: 14px;
  }
}

// 告警级别选择组
.alarm-level-group {
  width: 100%;
  
  :deep(.el-radio-button) {
    flex: 1;
    
    .el-radio-button__inner {
      width: 100%;
      padding: 12px 16px;
    }
  }
  
  .level-option {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-weight: 500;
    
    &.level-info {
      color: #409eff;
    }
    
    &.level-warning {
      color: #e6a23c;
    }
    
    &.level-critical {
      color: #f56c6c;
    }
    
    &.level-emergency {
      color: #f56c6c;
    }
  }
  
  :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
    .level-info {
      color: #fff;
    }
    
    .level-warning {
      color: #fff;
    }
    
    .level-critical {
      color: #fff;
    }
    
    .level-emergency {
      color: #fff;
    }
  }
  
  :deep(.el-radio-button:has(.level-info) .el-radio-button__original-radio:checked + .el-radio-button__inner) {
    background-color: #409eff;
    border-color: #409eff;
  }
  
  :deep(.el-radio-button:has(.level-warning) .el-radio-button__original-radio:checked + .el-radio-button__inner) {
    background-color: #e6a23c;
    border-color: #e6a23c;
  }
  
  :deep(.el-radio-button:has(.level-critical) .el-radio-button__original-radio:checked + .el-radio-button__inner) {
    background-color: #f56c6c;
    border-color: #f56c6c;
  }
  
  :deep(.el-radio-button:has(.level-emergency) .el-radio-button__original-radio:checked + .el-radio-button__inner) {
    background-color: #f56c6c;
    border-color: #f56c6c;
  }
}

// 设备选项
.device-option {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  
  .device-name {
    font-weight: 500;
  }
  
  .device-code {
    font-size: 12px;
    color: #909399;
  }
}

// 附件上传
.attachment-upload {
  width: 100%;
  
  :deep(.el-upload-list--picture-card) {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  
  :deep(.el-upload--picture-card) {
    width: 120px;
    height: 120px;
    border-radius: 8px;
    
    .upload-trigger {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      color: #909399;
      
      .el-icon {
        font-size: 28px;
        margin-bottom: 8px;
      }
      
      span {
        font-size: 12px;
      }
    }
  }
  
  :deep(.el-upload-list__item) {
    width: 120px;
    height: 120px;
    border-radius: 8px;
  }
  
  .upload-tip {
    margin-top: 8px;
    font-size: 12px;
    color: #909399;
  }
}

// 表单操作按钮
.form-actions {
  margin-top: 32px;
  
  :deep(.el-form-item__content) {
    justify-content: center;
    gap: 16px;
  }
}

// 上报须知卡片
.notice-card {
  .notice-header {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
    
    .el-icon {
      color: #409eff;
    }
  }
  
  .notice-content {
    .notice-list {
      margin: 0;
      padding-left: 20px;
      
      li {
        line-height: 2;
        color: #606266;
      }
    }
  }
}
</style>
