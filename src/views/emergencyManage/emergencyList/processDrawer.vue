<template>
  <el-drawer
    v-model="drawerVisible"
    title="应急事件处理"
    size="75%"
    direction="rtl"
    :close-on-click-modal="false"
    class="process-drawer"
  >
    <div v-if="rowData" class="process-drawer-container">
      <!-- 顶部：基本信息卡片 -->
      <el-card class="info-card" shadow="never" style="padding: 0;">
        <template #header>
          <div class="card-header">
            <span class="header-title">{{ rowData.eventName }}</span>
            <!-- <el-tag :type="getStatusTagType(rowData.auditStatus)" size="large">
              {{ getStatusText(rowData.auditStatus) }}
            </el-tag> -->
         
              <el-tag v-if="rowData.responseLevel" type="danger" size="large" style="margin-left: 10px;">
                {{ getResponseLevelText(rowData.responseLevel) }}
              </el-tag>
          </div> 


          <!-- <div class="card-header">
            <span class="header-title">事件基本信息</span>
            <el-tag :type="getStatusTagType(rowData.auditStatus)" size="large">
              {{ getStatusText(rowData.auditStatus) }}
            </el-tag>
          </div> -->
        </template>
        <el-row :gutter="10">
          <!-- <el-col :span="8">
            <div class="info-item">
              <span class="info-label">
                <Icon icon="ep:document" class="mr-5px" />
                事件名称：
              </span>
              <span class="info-value">{{ rowData.eventName }}</span>
            </div>
          </el-col> -->
          <el-col :span="6">
            <div class="info-item">
              <span class="info-label">
                <Icon icon="ep:warning" class="mr-3px" />
                应急类型：
              </span>
              <el-tag type="warning">{{ rowData.emergencyType }}</el-tag>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="info-item">
              <span class="info-label">
                <Icon icon="ep:edit" class="mr-3px" />
                处理状态：
              </span>
              <el-tag :type="getProcessStatusTagType(currentProcessStatus)" >
                {{ getProcessStatusText(currentProcessStatus) }}
              </el-tag>
            </div>
          </el-col>
          <!-- <el-col :span="8">
            <div class="info-item">
              <span class="info-label">
                <Icon icon="ep:flag" class="mr-5px" />
                响应级别：
              </span>
              <el-tag v-if="rowData.responseLevel" type="danger" size="large">
                {{ getResponseLevelText(rowData.responseLevel) }}
              </el-tag>
              <span v-else class="info-value">未设置</span>
            </div>
          </el-col> -->
          <el-col :span="4">
            <div class="info-item">
              <span class="info-label">
                <Icon icon="ep:user" class="mr-3px" />
                告警人：
              </span>
              <span class="info-value">{{ rowData.alertPerson }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <span class="info-label">
                <Icon icon="ep:clock" class="mr-3px" />
                告警时间：
              </span>
              <span class="info-value">{{ formatDateTime(rowData.alertTime) }}</span>
            </div>
          </el-col>
          <el-col :span="24">
            <div class="info-item">
              <span class="info-label">
                <Icon icon="ep:document" class="mr-5px" />
                告警内容：
              </span>
              <span class="info-value">{{ rowData.alertContent }}</span>
            </div>
          </el-col>
        </el-row>
      </el-card>

      <!-- 中间：流程和记录 -->
      <el-row :gutter="20" class="content-row">
        <!-- 左侧：应急流程 -->
        <el-col :span="14">
          <el-card class="process-card" shadow="never">
            <template #header>
              <div class="card-header">
                <span class="header-title">
                  <Icon icon="ep:connection" class="mr-5px" />
                  应急响应流程
                </span>
                <!-- <el-tag type="info" size="small">响应级别：{{ getResponseLevelText(rowData.responseLevel || '1') }}</el-tag> -->
                <div>
                  
                  <el-button type="warning" size="small" style="margin-right: 5px;" @click="openAdjustLevelDialog">
                    <template #icon>
                      <img :src="circleUpIcon" style="width: 16px; height: 16px;" />
                    </template>
                    响应调级</el-button>
                  <el-button type="primary" size="small">
                    <template #icon>
                      <img :src="onlineMeetingIcon" style="width: 16px; height: 16px;"/>
                    </template>
                    召开会议</el-button>

                  <!-- <el-tag type="info" size="small">响应调级</el-tag>
                  <el-tag type="info" size="small">召开会议</el-tag> -->
                </div>
              </div>
            </template>
            <div class="process-content">
              <div v-if="processFlowData && processFlowData.length > 0" class="process-flow">
                <div
                  v-for="(step, index) in processFlowData"
                  :key="index"
                  class="process-step"
                  :class="{ 'active': step.status === 'processing', 'completed': step.status === 'completed' }"
                >
                  <div class="step-header">
                    <div class="step-number">{{ index + 1 }}</div>
                    <div class="step-info">
                      <div class="step-title">{{ step.title }}</div>
                      <div class="step-meta">
                        <span class="step-time">{{ step.timeLimit }}</span>
                        <el-tag v-if="step.status === 'completed'" type="success" size="small">已完成</el-tag>
                        <el-tag v-else-if="step.status === 'processing'" type="warning" size="small">进行中</el-tag>
                        <el-tag v-else type="info" size="small">待处理</el-tag>
                      </div>
                    </div>
                  </div>
                  <div v-if="step.description" class="step-description">{{ step.description }}</div>
                  <div v-if="step.children && step.children.length > 0" class="step-children">
                    <div
                      v-for="(child, childIndex) in step.children"
                      :key="childIndex"
                      class="child-step"
                      :class="{ 'active': child.status === 'processing', 'completed': child.status === 'completed' }"
                    >
                      <div class="child-step-header">
                        <Icon icon="ep:right" class="child-icon" />
                        <span class="child-title">{{ child.title }}</span>
                        <span style="font-size: 10px;" v-if="child.status === 'completed'">{{ `2024-01-15 14:30:00` }}</span> 
                        <el-tag v-if="child.status === 'completed'" type="success" size="small">已完成</el-tag>
                        <el-tag v-else-if="child.status === 'processing'" type="warning" size="small">进行中</el-tag>
                        <el-tag v-else type="info" size="small">待处理</el-tag>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <el-empty v-else description="暂无流程数据" />
            </div>
          </el-card>
        </el-col>

        <!-- 右侧：处置记录时间轴 -->
        <el-col :span="10">
          <el-card class="timeline-card" shadow="never">
            <template #header>
              <div class="card-header">
                <span class="header-title">
                  <Icon icon="ep:clock" class="mr-5px" />
                  处置记录
                </span>
                <!-- <el-button type="primary" size="small" @click="handleAddRecord">
                  <Icon icon="ep:plus" class="mr-5px" />
                  添加记录
                </el-button> -->
              </div>
            </template>
            <div class="timeline-content">
              <el-timeline v-if="processRecords && processRecords.length > 0">
                <el-timeline-item
                  v-for="(record, index) in processRecords"
                  :key="index"
                  :timestamp="formatDateTime(record.time)"
                  placement="top"
                  :type="getRecordType(record.type)"
                  :icon="getRecordIcon(record.type)"
                  size="large"
                >
                  <el-card class="record-card" shadow="hover">
                    <div class="record-header">
                      <div class="record-title">
                        <Icon :icon="getRecordIcon(record.type)" class="mr-5px" />
                        {{ record.title }}
                      </div>
                      <el-tag :type="getRecordTagType(record.type)" size="small">{{ record.typeText }}</el-tag>
                    </div>
                    <div class="record-content">{{ record.content }}</div>
                    <div class="record-footer">
                      <span class="record-user">
                        <Icon icon="ep:user" class="mr-5px" />
                        {{ record.operator }}
                      </span>
                      <span v-if="record.duration" class="record-duration">
                        <Icon icon="ep:timer" class="mr-5px" />
                        耗时：{{ record.duration }}
                      </span>
                    </div>
                    <div v-if="record.attachments && record.attachments.length > 0" class="record-attachments">
                      <Icon icon="ep:paperclip" class="mr-5px" />
                      <span v-for="(file, fileIndex) in record.attachments" :key="fileIndex" class="attachment-link">
                        {{ file.name }}
                      </span>
                    </div>
                  </el-card>
                </el-timeline-item>
              </el-timeline>
              <el-empty v-else description="暂无处置记录" />
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
  </el-drawer>

   <!-- 响应调级对话框 -->
    <el-dialog
      v-model="adjustLevelDialogVisible"
      title="响应调级"
      width="500px"
      append-to-body
    >
      <el-form
        ref="adjustLevelFormRef"
        :model="adjustLevelForm"
        :rules="adjustLevelRules"
        label-width="100px"
      >
        <el-form-item label="当前级别：" prop="currentLevel">
          <el-tag type="danger">{{ getResponseLevelText(rowData?.responseLevel) }}</el-tag>
        </el-form-item>
        <el-form-item label="调整至：" prop="newLevel">
          <el-select v-model="adjustLevelForm.newLevel" placeholder="请选择响应级别">
            <el-option
              v-for="item in responseLevels"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="调级原因：" prop="reason">
          <el-input
            v-model="adjustLevelForm.reason"
            type="textarea"
            :rows="3"
            placeholder="请输入响应调级的原因"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="adjustLevelDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmAdjustLevel">确认</el-button>
        </span>
      </template>
    </el-dialog>

</template>

<script lang="ts" setup>
import dayjs from 'dayjs'
import circleUpIcon from '@/assets/imgs/circleUp-icon.svg'
import onlineMeetingIcon from '@/assets/imgs/onlineMeeting-icon.svg'

defineOptions({ name: 'ProcessDrawer' })

const drawerVisible = ref(false)
const rowData = ref<any>(null)

// 处理状态
const currentProcessStatus = ref<'pending' | 'processing' | 'completed'>('processing')

// 流程数据
const processFlowData = ref([
  {
    id: '1',
    title: '信息接报和研判',
    description: '接收事件信息，进行初步研判',
    timeLimit: '15分钟内',
    status: 'completed',
    children: [
      { id: '1-1', title: '事件信息收集', status: 'completed' },
      { id: '1-2', title: '初步风险评估', status: 'completed' }
    ]
  },
  {
    id: '2',
    title: '应急响应启动',
    description: '根据响应级别启动相应应急预案',
    timeLimit: '30分钟内',
    status: 'completed',
    children: [
      { id: '2-1', title: '响应级别确认', status: 'completed' },
      { id: '2-2', title: '应急小组组建', status: 'completed' }
    ]
  },
  {
    id: '3',
    title: '现场处置',
    description: '组织人员赶赴现场进行处置',
    timeLimit: '1小时内',
    status: 'processing',
    children: [
      { id: '3-1', title: '现场勘查', status: 'completed' },
      { id: '3-2', title: '应急处置', status: 'processing' },
      { id: '3-3', title: '现场监控', status: 'pending' }
    ]
  },
  {
    id: '4',
    title: '报告与协调',
    description: '向上级部门和相关部门报告情况',
    timeLimit: '2小时内',
    status: 'pending',
    children: []
  },
  {
    id: '5',
    title: '应急结束',
    description: '事件处置完成，结束应急响应',
    timeLimit: '事件结束后',
    status: 'pending',
    children: []
  }
])

// 处置记录数据
const processRecords = ref([
  {
    id: 1,
    type: 'alert',
    typeText: '告警',
    title: '事件告警',
    content: '3号仓库发生火灾，火势较大，需要立即处理',
    operator: '张三',
    time: '2024-01-15 14:30:00',
    duration: null,
    attachments: []
  },
  {
    id: 2,
    type: 'audit',
    typeText: '审核',
    title: '审核通过',
    content: '审核通过，确认为二级响应级别',
    operator: '李四',
    time: '2024-01-15 14:45:00',
    duration: '15分钟',
    attachments: []
  },
  {
    id: 3,
    type: 'process',
    typeText: '处置',
    title: '信息接报完成',
    content: '已完成事件信息收集和初步风险评估，确认需要启动二级响应',
    operator: '王五',
    time: '2024-01-15 15:00:00',
    duration: '15分钟',
    attachments: []
  },
  {
    id: 4,
    type: 'process',
    typeText: '处置',
    title: '应急响应启动',
    content: '已启动二级响应预案，应急小组已组建完成',
    operator: '赵六',
    time: '2024-01-15 15:30:00',
    duration: '30分钟',
    attachments: []
  },
  {
    id: 5,
    type: 'process',
    typeText: '处置',
    title: '现场处置中',
    content: '应急小组已到达现场，正在进行现场勘查和应急处置',
    operator: '孙七',
    time: '2024-01-15 16:00:00',
    duration: null,
    attachments: [
      { name: '现场照片1.jpg' },
      { name: '现场报告.pdf' }
    ]
  }
])

// 打开抽屉
const openDrawer = (row: any) => {
  rowData.value = row
  drawerVisible.value = true
  // TODO: 根据 rowData 加载对应的流程数据和处置记录
  loadProcessData(row)
}

// 加载流程数据
const loadProcessData = async (_row: any) => {
  // TODO: 根据响应级别和事件类型加载对应的流程数据
  // const data = await EmergencyApi.getProcessFlow(_row.responseLevel, _row.emergencyType)
  // processFlowData.value = data
}

// 格式化日期时间
const formatDateTime = (dateTime: string) => {
  if (!dateTime) return '-'
  return dayjs(dateTime).format('YYYY-MM-DD HH:mm:ss')
}

// 获取状态标签类型
const getStatusTagType = (status: string): 'success' | 'info' | 'warning' | 'danger' => {
  const map: Record<string, 'success' | 'info' | 'warning' | 'danger'> = {
    pending: 'warning',
    approved: 'success',
    rejected: 'danger'
  }
  return map[status] || 'info'
}

// 获取状态文本
const getStatusText = (status: string) => {
  const map: Record<string, string> = {
    pending: '待审核',
    approved: '已通过',
    rejected: '已驳回'
  }
  return map[status] || '未知'
}

// 获取响应级别文本
const getResponseLevelText = (level: string) => {
  const levelMap: Record<string, string> = {
    '1': '一级响应',
    '2': '二级响应',
    '3': '三级响应',
    '4': '四级响应'
  }
  return levelMap[level] || '未设置'
}

// 获取处理状态标签类型
const getProcessStatusTagType = (status: string): 'success' | 'info' | 'warning' | 'danger' => {
  const map: Record<string, 'success' | 'info' | 'warning' | 'danger'> = {
    pending: 'info',
    processing: 'warning',
    completed: 'success'
  }
  return map[status] || 'info'
}

// 获取处理状态文本
const getProcessStatusText = (status: string) => {
  const map: Record<string, string> = {
    pending: '待处理',
    processing: '处理中',
    completed: '已完成'
  }
  return map[status] || '未知'
}

// 获取记录类型
const getRecordType = (type: string): 'success' | 'info' | 'warning' | 'danger' | 'primary' => {
  const map: Record<string, 'success' | 'info' | 'warning' | 'danger' | 'primary'> = {
    alert: 'primary',
    audit: 'success',
    process: 'warning',
    complete: 'info'
  }
  return map[type] || 'info'
}

// 获取记录图标
const getRecordIcon = (type: string) => {
  const map: Record<string, string> = {
    alert: 'ep:bell',
    audit: 'ep:check',
    process: 'ep:setting',
    complete: 'ep:circle-check'
  }
  return map[type] || 'ep:document'
}

// 获取记录标签类型
const getRecordTagType = (type: string): 'success' | 'info' | 'warning' | 'danger' => {
  const map: Record<string, 'success' | 'info' | 'warning' | 'danger'> = {
    alert: 'danger',
    audit: 'success',
    process: 'warning',
    complete: 'info'
  }
  return map[type] || 'info'
}

// 添加记录
const handleAddRecord = () => {
  // TODO: 打开添加记录弹窗
  console.log('添加处置记录')
}


// 添加响应调级相关变量和方法
const adjustLevelDialogVisible = ref(false)
const adjustLevelFormRef = ref()
const adjustLevelForm = reactive({
  currentLevel: '',
  newLevel: '',
  reason: ''
})

const adjustLevelRules = {
  newLevel: [{ required: true, message: '请选择响应级别', trigger: 'change' }],
  reason: [{ required: true, message: '请输入调级原因', trigger: 'blur' }]
}

// 响应级别选项
const responseLevels = [
  { value: '1', label: '一级响应' },
  { value: '2', label: '二级响应' },
  { value: '3', label: '三级响应' },
  { value: '4', label: '四级响应' }
]

// 打开响应调级对话框
const openAdjustLevelDialog = () => {
  adjustLevelForm.currentLevel = rowData.value?.responseLevel || ''
  adjustLevelForm.newLevel = ''
  adjustLevelForm.reason = ''
  adjustLevelDialogVisible.value = true
}

// 确认响应调级
const confirmAdjustLevel = async () => {
  if (!adjustLevelFormRef.value) return
  
  await adjustLevelFormRef.value.validate((valid: boolean) => {
    if (valid) {
      // 这里应该调用API保存调级信息
      // 模拟API调用
      console.log('调级信息:', adjustLevelForm)
      
      // 更新当前数据中的响应级别
      if (rowData.value) {
        rowData.value.responseLevel = adjustLevelForm.newLevel
        
        // 添加一条处置记录
        const newRecord = {
          id: processRecords.value.length + 1,
          type: 'process',
          typeText: '处置',
          title: '响应级别调整',
          content: `响应级别从${getResponseLevelText(adjustLevelForm.currentLevel)}调整为${getResponseLevelText(adjustLevelForm.newLevel)}，调级原因：${adjustLevelForm.reason}`,
          operator: '系统自动',
          time: dayjs().format('YYYY-MM-DD HH:mm:ss'),
          duration: null,
          attachments: []
        }
        processRecords.value.unshift(newRecord)
      }
      
      // 关闭对话框
      adjustLevelDialogVisible.value = false
      
      // 显示成功消息
      ElMessage.success('响应级别调整成功')
    }
  })
}

defineExpose({
  openDrawer
})
</script>

<style lang="scss" scoped>
.process-drawer-container {
  padding: 10px;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  // overflow-y: auto;

  .info-card {
    flex-shrink: 0;

    .card-header {
      display: flex;
      justify-content: start;
      // justify-content: space-between;
      align-items: center;

      .header-title {
        font-size: 16px;
        font-weight: 600;
        color: #303133;
      }
    }

    .info-item {
      margin-bottom: 10px;
      display: flex;
      align-items: center;
      flex-wrap: wrap;

      .info-label {
        font-size: 14px;
        color: #606266;
        font-weight: 500;
        margin-right: 8px;
        // min-width: 80px;
        display: flex;
        align-items: center;
      }

      .info-value {
        color: #303133;
        flex: 1;
      }
    }
  }

  .content-row {
    flex: 1;
    // min-height: 0;
    // max-height: 100vh;
    // height: 100vh;

    .process-card,
    .timeline-card {
      // height: 100%;
      height: 94vh;
      display: flex;
      flex-direction: column;
      overflow-y: scroll;

      &::-webkit-scrollbar {
        width: 4px; // 控制滚动条粗细
      }
      
      // &::-webkit-scrollbar-track {
      //   background: #f1f1f1; // 滚动条轨道颜色
      //   border-radius: 4px;
      // }
      
      &::-webkit-scrollbar-thumb {
        background: #c1c1c1; // 滚动条颜色
        border-radius: 4px;
        
      //   &:hover {
      //     background: #a1a1a1; // 鼠标悬停时的颜色
      //   }
      }
    

      .card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;

        .header-title {
          font-size: 16px;
          font-weight: 600;
          color: #303133;
          display: flex;
          align-items: center;
        }
      }

      .process-content,
      .timeline-content {
        flex: 1;
        overflow-y: auto;
        padding: 0px 2px;
      }
    }
  }

  .process-flow {
    .process-step {
      position: relative;
      padding:10px 12px;
      margin-bottom: 16px;
      border: 2px solid #e4e7ed;
      border-radius: 8px;
      background: #fafafa;
      transition: all 0.3s;

      &.active {
        border-color: #e6a23c;
        background: #fdf6ec;
        box-shadow: 0 2px 12px rgba(230, 162, 60, 0.2);
      }

      &.completed {
        border-color: #67c23a;
        background: #f0f9ff;
      }

      .step-header {
        display: flex;
        align-items: flex-start;
        gap: 12px;

        .step-number {
          width: 26px;
          height: 26px;
          border-radius: 50%;
          background: #409eff;
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          flex-shrink: 0;
        }

        .step-info {
          flex: 1;
          display: flex;
          align-items: center;

          .step-title {
            font-size: 16px;
            font-weight: 600;
            color: #303133;
            // margin-bottom: 8px;
          }

          .step-meta {
            display: flex;
            align-items: center;
            gap: 12px;

            .step-time {
              color: #909399;
              font-size: 12px;
            }
          }
        }
      }

      .step-description {
        // margin-top: 12px;
        font-size: 12px;
        padding-left: 44px;
        color: #606266;
        line-height: 1.6;
      }

      .step-children {
        margin-top: 12px;
        padding-left: 44px;
        // border-left: 2px dashed #dcdfe6;
        margin-left: 16px;

        .child-step {
          padding: 8px 12px;
          margin-bottom: 8px;
          background: white;
          border-radius: 4px;
          border: 1px solid #e4e7ed;

          &.active {
            border-color: #e6a23c;
            background: #fdf6ec;
          }

          &.completed {
            border-color: #67c23a;
            background: #f0f9ff;
          }

          .child-step-header {
            display: flex;
            align-items: center;
            gap: 8px;

            .child-icon {
              color: #909399;
              font-size: 12px;
            }

            .child-title {
              flex: 1;
              color: #606266;
              font-size: 14px;
            }
          }
        }
      }
    }
  }

  .timeline-content {
    :deep(.el-timeline) {
      padding-left: 0;

      .el-timeline-item {
        padding-bottom: 20px;

        .el-timeline-item__timestamp {
          color: #909399;
          font-size: 12px;
        }
      }
    }

    .record-card {
      margin-bottom: 0;
      border-radius: 8px;

      .record-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8px;

        .record-title {
          font-weight: 600;
          color: #303133;
          display: flex;
          align-items: center;
        }
      }

      .record-content {
        color: #606266;
        line-height: 1.6;
        margin-bottom: 8px;
      }

      .record-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding-top: 8px;
        border-top: 1px solid #f0f0f0;
        font-size: 12px;
        color: #909399;

        .record-user,
        .record-duration {
          display: flex;
          align-items: center;
        }
      }

      .record-attachments {
        margin-top: 12px;
        padding-top: 12px;
        border-top: 1px solid #f0f0f0;
        font-size: 12px;
        color: #606266;

        .attachment-link {
          margin-right: 12px;
          color: #409eff;
          cursor: pointer;

          &:hover {
            text-decoration: underline;
          }
        }
      }
    }
  }
}
</style>

<style lang="scss" >
.process-drawer {
  .el-drawer__header {
    margin: 0;
  }
}
.info-card {
  .el-card__body {
    padding: 10px;
  }
}
</style>