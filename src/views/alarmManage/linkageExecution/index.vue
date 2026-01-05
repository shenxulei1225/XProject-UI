<template>
  <div class="linkage-execution-container">
    <!-- 搜索区域 -->
    <el-card shadow="never" class="search-card">
      <el-form
        ref="queryFormRef"
        :model="queryParams"
        :inline="true"
        label-width="100px"
        class="search-form"
      >
        <el-form-item label="告警ID" prop="alarmId">
          <el-input
            v-model.number="queryParams.alarmId"
            placeholder="请输入告警ID"
            clearable
            style="width: 150px"
            @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item label="动作类型" prop="actionType">
          <el-select
            v-model="queryParams.actionType"
            placeholder="请选择动作类型"
            clearable
            style="width: 150px"
          >
            <el-option
              v-for="item in actionTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="执行状态" prop="executionStatus">
          <el-select
            v-model="queryParams.executionStatus"
            placeholder="请选择执行状态"
            clearable
            style="width: 130px"
          >
            <el-option
              v-for="item in executionStatusOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="人工介入" prop="manualIntervention">
          <el-select
            v-model="queryParams.manualIntervention"
            placeholder="请选择"
            clearable
            style="width: 120px"
          >
            <el-option label="需要介入" :value="true" />
            <el-option label="无需介入" :value="false" />
          </el-select>
        </el-form-item>
        <el-form-item label="创建时间" prop="createTime">
          <el-date-picker
            v-model="queryParams.createTime"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 360px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="handleReset">
            <el-icon><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 列表区域 -->
    <el-card shadow="never" class="list-card">
      <!-- 操作栏 -->
      <div class="table-toolbar">
        <div class="toolbar-left">
          <el-button type="warning" @click="handleViewManualIntervention">
            <el-icon><Warning /></el-icon>
            需人工介入 ({{ manualInterventionCount }})
          </el-button>
        </div>
        <div class="toolbar-right">
          <el-button circle @click="handleRefresh">
            <el-icon><Refresh /></el-icon>
          </el-button>
        </div>
      </div>

      <!-- 数据表格 -->
      <el-table
        v-loading="loading"
        :data="executionList"
        border
        stripe
        style="width: 100%"
        @row-click="handleRowClick"
      >
        <el-table-column label="ID" prop="id" width="80" align="center" />
        <el-table-column label="告警ID" prop="alarmId" width="100" align="center">
          <template #default="{ row }">
            <el-link type="primary" @click.stop="handleViewAlarm(row.alarmId)">
              {{ row.alarmId }}
            </el-link>
          </template>
        </el-table-column>
        <el-table-column label="动作类型" width="120" align="center">
          <template #default="{ row }">
            <el-tag :type="getActionTagType(row.actionType)" size="small">
              {{ getActionTypeLabel(row.actionType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="目标设备" prop="targetDeviceName" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <span>{{ row.targetDeviceName || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="执行状态" width="100" align="center">
          <template #default="{ row }">
            <ExecutionStatusTag :status="row.executionStatus" />
          </template>
        </el-table-column>
        <el-table-column label="重试次数" prop="retryCount" width="90" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.retryCount > 0" type="warning" size="small">
              {{ row.retryCount }}次
            </el-tag>
            <span v-else class="text-gray">0</span>
          </template>
        </el-table-column>
        <el-table-column label="执行耗时" width="100" align="center">
          <template #default="{ row }">
            <span v-if="row.durationMs">{{ row.durationMs }}ms</span>
            <span v-else class="text-gray">-</span>
          </template>
        </el-table-column>
        <el-table-column label="人工介入" width="90" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.manualIntervention" type="danger" size="small">需介入</el-tag>
            <span v-else class="text-gray">-</span>
          </template>
        </el-table-column>
        <el-table-column label="开始时间" width="160" align="center">
          <template #default="{ row }">
            <span>{{ formatDateTime(row.startTime) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="结束时间" width="160" align="center">
          <template #default="{ row }">
            <span>{{ formatDateTime(row.endTime) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click.stop="handleViewDetail(row)">详情</el-button>
            <el-button
              v-if="canRetry(row)"
              link
              type="warning"
              @click.stop="handleRetry(row)"
            >
              重试
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="queryParams.pageNo"
          v-model:page-size="queryParams.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleQuery"
          @current-change="handleQuery"
        />
      </div>
    </el-card>

    <!-- 执行详情抽屉 -->
    <ExecutionDetailDrawer ref="executionDetailDrawerRef" @retry="handleRetrySuccess" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { Search, Refresh, Warning } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as AlarmApi from '@/api/alarm'
import type { LinkageExecutionRespVO } from '@/api/alarm/types'
import ExecutionStatusTag from './components/ExecutionStatusTag.vue'
import ExecutionDetailDrawer from './components/ExecutionDetailDrawer.vue'
import { useRouter } from 'vue-router'

defineOptions({ name: 'LinkageExecution' })

const router = useRouter()

// ======================= 状态定义 =======================

const loading = ref(false)
const executionList = ref<LinkageExecutionRespVO[]>([])
const total = ref(0)
const manualInterventionCount = ref(0)

// 查询参数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 20,
  alarmId: undefined as number | undefined,
  actionType: undefined as string | undefined,
  executionStatus: undefined as string | undefined,
  manualIntervention: undefined as boolean | undefined,
  createTime: undefined as string[] | undefined
})

// 组件引用
const queryFormRef = ref()
const executionDetailDrawerRef = ref()

// 动作类型选项
const actionTypeOptions = [
  { label: '发送通知', value: 'NOTIFICATION' },
  { label: '创建工单', value: 'WORK_ORDER' },
  { label: '设备控制', value: 'DEVICE_CONTROL' },
  { label: '视频联动', value: 'VIDEO_LINKAGE' },
  { label: '门禁控制', value: 'ACCESS_CONTROL' },
  { label: '消防控制', value: 'FIRE_CONTROL' },
  { label: '执行脚本', value: 'SCRIPT' },
  { label: '调用API', value: 'API_CALL' }
]

// 执行状态选项
const executionStatusOptions = [
  { label: '待执行', value: 'PENDING' },
  { label: '执行中', value: 'EXECUTING' },
  { label: '成功', value: 'SUCCESS' },
  { label: '失败', value: 'FAILED' },
  { label: '重试中', value: 'RETRY' }
]

// ======================= 方法定义 =======================

/** 获取联动执行记录列表 */
const getExecutionList = async () => {
  loading.value = true
  try {
    const res = await AlarmApi.getLinkageExecutionPage(queryParams)
    executionList.value = res.list || []
    total.value = res.total || 0
  } catch (error) {
    console.error('获取联动执行记录列表失败:', error)
  } finally {
    loading.value = false
  }
}

/** 获取需要人工介入的记录数量 */
const getManualInterventionCount = async () => {
  try {
    const res = await AlarmApi.getManualInterventionExecutions()
    manualInterventionCount.value = (res || []).length
  } catch (error) {
    console.error('获取人工介入记录数量失败:', error)
  }
}

/** 搜索 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getExecutionList()
}

/** 重置 */
const handleReset = () => {
  queryFormRef.value?.resetFields()
  queryParams.alarmId = undefined
  queryParams.actionType = undefined
  queryParams.executionStatus = undefined
  queryParams.manualIntervention = undefined
  queryParams.createTime = undefined
  handleQuery()
}

/** 刷新 */
const handleRefresh = () => {
  getExecutionList()
  getManualInterventionCount()
}

/** 查看需要人工介入的记录 */
const handleViewManualIntervention = () => {
  queryParams.manualIntervention = true
  handleQuery()
}

/** 行点击 */
const handleRowClick = (row: LinkageExecutionRespVO) => {
  handleViewDetail(row)
}

/** 查看告警详情 */
const handleViewAlarm = (alarmId: number) => {
  // 跳转到告警详情页面或打开告警详情抽屉
  router.push({ path: '/alarmManage/historyAlarm', query: { alarmId: String(alarmId) } })
}

/** 查看执行详情 */
const handleViewDetail = (row: LinkageExecutionRespVO) => {
  executionDetailDrawerRef.value?.open(row)
}

/** 判断是否可以重试 */
const canRetry = (row: LinkageExecutionRespVO) => {
  return row.executionStatus === 'FAILED' && (row.retryCount || 0) < 3
}

/** 重试联动执行 */
const handleRetry = async (row: LinkageExecutionRespVO) => {
  try {
    await ElMessageBox.confirm(
      `确定要重试该联动执行吗？当前已重试 ${row.retryCount || 0} 次。`,
      '重试确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    await AlarmApi.retryLinkageExecution(row.id)
    ElMessage.success('重试请求已发送')
    handleRefresh()
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('重试联动执行失败:', error)
      ElMessage.error('重试失败：' + (error.message || '未知错误'))
    }
  }
}

/** 重试成功回调 */
const handleRetrySuccess = () => {
  handleRefresh()
}

/** 获取动作类型标签类型 */
const getActionTagType = (actionType: string) => {
  const typeMap: Record<string, string> = {
    NOTIFICATION: 'primary',
    WORK_ORDER: 'info',
    DEVICE_CONTROL: 'success',
    VIDEO_LINKAGE: 'warning',
    ACCESS_CONTROL: '',
    FIRE_CONTROL: 'danger',
    SCRIPT: 'info',
    API_CALL: 'info'
  }
  return typeMap[actionType] || 'info'
}

/** 获取动作类型标签文本 */
const getActionTypeLabel = (actionType: string) => {
  const labelMap: Record<string, string> = {
    NOTIFICATION: '通知',
    WORK_ORDER: '工单',
    DEVICE_CONTROL: '设备控制',
    VIDEO_LINKAGE: '视频联动',
    ACCESS_CONTROL: '门禁控制',
    FIRE_CONTROL: '消防控制',
    SCRIPT: '脚本',
    API_CALL: 'API调用'
  }
  return labelMap[actionType] || actionType
}

/** 格式化日期时间 */
const formatDateTime = (dateStr?: string) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

// ======================= 生命周期 =======================

onMounted(() => {
  getExecutionList()
  getManualInterventionCount()
})
</script>

<style lang="scss" scoped>
.linkage-execution-container {
  padding: 16px;
  background-color: #f5f7fa;
  min-height: 100%;
}

.search-card {
  margin-bottom: 16px;
  
  .search-form {
    display: flex;
    flex-wrap: wrap;
    gap: 0;
  }
}

.list-card {
  .table-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    
    .toolbar-left {
      display: flex;
      gap: 12px;
    }
    
    .toolbar-right {
      display: flex;
      gap: 8px;
    }
  }
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  padding: 16px 0 0;
}

.text-gray {
  color: #909399;
}
</style>
