<template>
  <div class="component-preview">
    <el-card class="preview-card">
      <template #header>
        <span>告警管理公共组件预览</span>
      </template>
      
      <!-- 告警级别标签 -->
      <el-divider content-position="left">告警级别标签 (AlarmLevelTag)</el-divider>
      <div class="preview-section">
        <div class="preview-item">
          <span class="label">信息级别：</span>
          <AlarmLevelTag level="INFO" />
          <AlarmLevelTag level="INFO" :show-icon="true" />
        </div>
        <div class="preview-item">
          <span class="label">警告级别：</span>
          <AlarmLevelTag level="WARNING" />
          <AlarmLevelTag level="WARNING" :show-icon="true" />
        </div>
        <div class="preview-item">
          <span class="label">严重级别：</span>
          <AlarmLevelTag level="CRITICAL" />
          <AlarmLevelTag level="CRITICAL" :show-icon="true" />
        </div>
        <div class="preview-item">
          <span class="label">紧急级别：</span>
          <AlarmLevelTag level="EMERGENCY" />
          <AlarmLevelTag level="EMERGENCY" :show-icon="true" />
        </div>
      </div>
      
      <!-- 告警状态标签 -->
      <el-divider content-position="left">告警状态标签 (AlarmStatusTag)</el-divider>
      <div class="preview-section">
        <div class="preview-item">
          <span class="label">待确认：</span>
          <AlarmStatusTag status="PENDING" />
          <AlarmStatusTag status="PENDING" :show-icon="true" />
        </div>
        <div class="preview-item">
          <span class="label">已确认：</span>
          <AlarmStatusTag status="ACKNOWLEDGED" />
          <AlarmStatusTag status="ACKNOWLEDGED" :show-icon="true" />
        </div>
        <div class="preview-item">
          <span class="label">处理中：</span>
          <AlarmStatusTag status="HANDLING" />
          <AlarmStatusTag status="HANDLING" :show-icon="true" />
        </div>
        <div class="preview-item">
          <span class="label">已关闭：</span>
          <AlarmStatusTag status="CLOSED" />
          <AlarmStatusTag status="CLOSED" :show-icon="true" />
        </div>
      </div>
      
      <!-- 告警类型选择器 -->
      <el-divider content-position="left">告警类型选择器 (AlarmTypeSelect)</el-divider>
      <div class="preview-section">
        <div class="preview-item" style="width: 400px;">
          <AlarmTypeSelect v-model="selectedAlarmType" placeholder="请选择告警类型" />
        </div>
        <div class="preview-item">
          <span class="label">选中值：</span>
          <el-tag v-if="selectedAlarmType" type="info">{{ JSON.stringify(selectedAlarmType) }}</el-tag>
          <span v-else class="text-muted">未选择</span>
        </div>
      </div>
      
      <!-- 设备选择器 -->
      <el-divider content-position="left">设备选择器 (DeviceSelect)</el-divider>
      <div class="preview-section">
        <div class="preview-item" style="width: 400px;">
          <DeviceSelect v-model="selectedDevice" placeholder="请搜索并选择设备" />
        </div>
        <div class="preview-item">
          <span class="label">选中值：</span>
          <el-tag v-if="selectedDevice" type="info">{{ selectedDevice }}</el-tag>
          <span v-else class="text-muted">未选择</span>
        </div>
      </div>
      
      <!-- 位置选择器 -->
      <el-divider content-position="left">位置选择器 (LocationSelect)</el-divider>
      <div class="preview-section">
        <div class="preview-item" style="width: 400px;">
          <LocationSelect v-model="selectedLocation" placeholder="请选择位置" />
        </div>
        <div class="preview-item">
          <span class="label">选中值：</span>
          <el-tag v-if="selectedLocation" type="info">{{ JSON.stringify(selectedLocation) }}</el-tag>
          <span v-else class="text-muted">未选择</span>
        </div>
      </div>
      
      <!-- 告警时间轴 -->
      <el-divider content-position="left">告警时间轴 (AlarmTimeline)</el-divider>
      <div class="preview-section">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-card shadow="never">
              <template #header>
                <span>待确认状态</span>
              </template>
              <AlarmTimeline :alarm-data="pendingAlarmData" />
            </el-card>
          </el-col>
          <el-col :span="12">
            <el-card shadow="never">
              <template #header>
                <span>已关闭状态</span>
              </template>
              <AlarmTimeline :alarm-data="closedAlarmData" />
            </el-card>
          </el-col>
        </el-row>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
/**
 * 告警管理公共组件预览页面
 * 
 * 用于展示和测试所有告警管理模块的公共组件
 */
import { ref } from 'vue'
import AlarmLevelTag from '../components/AlarmLevelTag.vue'
import AlarmStatusTag from '../components/AlarmStatusTag.vue'
import AlarmTypeSelect from '../components/AlarmTypeSelect.vue'
import DeviceSelect from '../components/DeviceSelect.vue'
import LocationSelect from '../components/LocationSelect.vue'
import AlarmTimeline from '../components/AlarmTimeline.vue'

defineOptions({ name: 'AlarmComponentPreview' })

// ======================= 状态定义 =======================

const selectedAlarmType = ref<number[]>([])
const selectedDevice = ref<number>()
const selectedLocation = ref<number[]>([])

// 待确认状态的告警数据
const pendingAlarmData = ref({
  alarmContent: '温度传感器检测到异常高温，当前温度超过阈值',
  alarmStatus: 'PENDING',
  triggerValue: '85.5°C',
  thresholdValue: '80°C',
  createTime: new Date().toISOString()
})

// 已关闭状态的告警数据
const closedAlarmData = ref({
  alarmContent: '烟雾传感器检测到烟雾浓度异常',
  alarmStatus: 'CLOSED',
  triggerValue: '150ppm',
  thresholdValue: '100ppm',
  createTime: new Date(Date.now() - 3600000 * 5).toISOString(),
  acknowledgeTime: new Date(Date.now() - 3600000 * 4).toISOString(),
  acknowledgeUserName: '张三',
  acknowledgeRemark: '已确认，正在排查原因',
  handleTime: new Date(Date.now() - 3600000 * 2).toISOString(),
  handleUserName: '李四',
  handleMeasure: '检查烟雾传感器，发现是设备误报，已重新校准',
  handleResult: 'FALSE_ALARM',
  closeTime: new Date(Date.now() - 3600000).toISOString(),
  closeUserName: '王五',
  closeReason: 'FALSE_ALARM',
  closeRemark: '确认为误报，已关闭告警'
})
</script>

<style lang="scss" scoped>
.component-preview {
  padding: 20px;
  
  .preview-card {
    max-width: 1200px;
    margin: 0 auto;
  }
  
  .preview-section {
    padding: 16px 0;
    
    .preview-item {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
      
      .label {
        min-width: 80px;
        color: #606266;
      }
      
      .text-muted {
        color: #909399;
      }
    }
  }
}
</style>
