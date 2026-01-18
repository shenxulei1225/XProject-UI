<template>
  <div>
    <el-alert v-if="!canJudgeEvent" type="primary" :closable="false" show-icon style="margin-bottom: 20px">
      <template #title>
        <span>请先确认事件后才能发起研判</span>
      </template>
    </el-alert>
    <el-form v-else ref="judgeFormRef" :model="judgeForm" :rules="judgeRules" label-width="110px">
      <el-form-item label="建议响应级别" prop="responseLevel">
        <el-select v-model="judgeForm.responseLevel" placeholder="请选择建议的响应级别" style="width: 100%" clearable>
          <el-option v-for="dict in responseLevelOptions" :key="dict.value" :label="dict.label"
            :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="建议预案级别" prop="recommendedPlanLevel">
        <el-select v-model="judgeForm.recommendedPlanLevel" placeholder="请选择建议的预案级别（选填）" style="width: 100%"
          clearable>
          <el-option v-for="dict in responseLevelOptions" :key="dict.value" :label="dict.label"
            :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="研判意见">
        <el-input v-model="judgeForm.comment" type="textarea" :rows="4" placeholder="请输入本次研判的意见（选填）" />
      </el-form-item>
      <el-form-item>
        <el-button @click="$emit('cancel')">取 消</el-button>
        <el-button type="primary" @click="handleSubmit">确 定</el-button>
      </el-form-item>
    </el-form>

    <!-- 研判记录 -->
    <el-divider content-position="left">研判记录</el-divider>
    <div v-loading="assessRecordsLoading" class="assess-records">
      <el-empty v-if="!assessRecordsLoading && assessRecords.length === 0" description="暂无研判记录" :image-size="100" />
      <div v-else class="assess-records-list">
        <el-timeline>
          <el-timeline-item v-for="(record, index) in assessRecords" :key="index"
            :timestamp="formatDate(new Date(record.createTime || record.createdAt || ''))" placement="top"
            type="success" size="large">
            <el-card shadow="hover" class="assess-record-card">
              <div class="assess-record-header">
                <div class="assess-record-info">
                  <span class="assess-record-label">建议响应级别：</span>
                  <el-tag type="success" size="small">
                    {{ record.responseLevel || '-' }}{{ record.responseLevel ? '级' : '' }}
                  </el-tag>
                </div>
                <div v-if="record.recommendedPlanLevel" class="assess-record-info">
                  <span class="assess-record-label">建议预案级别：</span>
                  <el-tag type="info" size="small">
                    {{ record.recommendedPlanLevel }}级
                  </el-tag>
                </div>
              </div>
              <div v-if="record.comment" class="assess-record-comment">
                <div class="assess-record-label">研判意见：</div>
                <div class="assess-record-content">{{ record.comment }}</div>
              </div>
              <div v-if="record.creatorName || record.creator" class="assess-record-footer">
                <Icon icon="ep:user" class="mr-5px" />
                <span>{{ record.creatorName || record.creator || '-' }}</span>
              </div>
            </el-card>
          </el-timeline-item>
        </el-timeline>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, computed } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { formatDate } from '@/utils/formatTime'
import * as EventApi from '@/api/emergency/event'
import { useResponseLevels } from '../composables/useResponseLevels'

defineOptions({ name: 'EventJudgeTab' })

interface Props {
  eventId: number | null
  canJudgeEvent: boolean
  assessRecords: any[]
  assessRecordsLoading: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'cancel'): void
  (e: 'success'): void
}>()

const judgeFormRef = ref<FormInstance>()
const judgeForm = reactive<{
  eventId: number | null
  responseLevel: string
  recommendedPlanLevel: string
  comment: string
}>({
  eventId: null,
  responseLevel: '',
  recommendedPlanLevel: '',
  comment: ''
})

const { responseLevelOptions } = useResponseLevels()

const judgeRules = reactive<FormRules>({
  responseLevel: [{ required: true, message: '请选择建议响应级别', trigger: 'change' }]
})

const handleSubmit = async () => {
  if (!judgeFormRef.value) return
  const valid = await judgeFormRef.value.validate()
  if (!valid) return
  if (!judgeForm.eventId) {
    ElMessage.error('缺少事件ID，无法进行研判')
    return
  }

  try {
    const payload: {
      responseLevel: string
      recommendedPlanLevel?: string
      comment?: string
    } = {
      responseLevel: judgeForm.responseLevel
    }
    // recommendedPlanLevel 和 comment 为可选字段，只有当有值时才传递（与后端 EventAssessReqVO 一致）
    if (judgeForm.recommendedPlanLevel && judgeForm.recommendedPlanLevel.trim()) {
      payload.recommendedPlanLevel = judgeForm.recommendedPlanLevel.trim()
    }
    if (judgeForm.comment && judgeForm.comment.trim()) {
      payload.comment = judgeForm.comment.trim()
    }
    await EventApi.assessEventById(judgeForm.eventId, payload)
    ElMessage.success('研判提交成功')
    resetForm()
    emit('success')
  } catch (error) {
    ElMessage.error('研判提交失败，请稍后重试')
    console.error(error)
  }
}

const resetForm = () => {
  judgeForm.eventId = null
  judgeForm.responseLevel = ''
  judgeForm.recommendedPlanLevel = ''
  judgeForm.comment = ''
  judgeFormRef.value?.clearValidate()
}

// 暴露重置方法给父组件
defineExpose({
  resetForm,
  setEventId: (id: number) => {
    judgeForm.eventId = id
  }
})
</script>

<style lang="scss" scoped>
.assess-records {
  margin-top: 20px;
  min-height: 100px;

  .assess-records-list {
    :deep(.el-timeline) {
      padding-left: 0;

      .el-timeline-item {
        padding-bottom: 20px;

        .el-timeline-item__timestamp {
          color: #909399;
          font-size: 12px;
          margin-bottom: 8px;
        }
      }
    }

    .assess-record-card {
      margin-bottom: 0;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);

      .assess-record-header {
        display: flex;
        gap: 16px;
        flex-wrap: wrap;
        margin-bottom: 12px;

        .assess-record-info {
          display: flex;
          align-items: center;
          gap: 8px;

          .assess-record-label {
            font-size: 14px;
            color: #606266;
            font-weight: 500;
          }
        }
      }

      .assess-record-comment {
        margin-top: 12px;
        padding-top: 12px;
        border-top: 1px solid #f0f0f0;

        .assess-record-label {
          font-size: 14px;
          color: #606266;
          font-weight: 500;
          margin-bottom: 8px;
        }

        .assess-record-content {
          color: #303133;
          line-height: 1.6;
          word-break: break-word;
          white-space: pre-wrap;
        }
      }

      .assess-record-footer {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-top: 12px;
        padding-top: 12px;
        border-top: 1px solid #f0f0f0;
        font-size: 12px;
        color: #909399;

        .mr-5px {
          margin-right: 5px;
        }
      }
    }
  }
}
</style>

