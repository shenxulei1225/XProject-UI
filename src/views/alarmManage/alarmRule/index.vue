<template>
  <div class="alarm-rule-container">
    <!-- 搜索区域 -->
    <el-card shadow="never" class="search-card">
      <el-form
        ref="queryFormRef"
        :model="queryParams"
        :inline="true"
        label-width="80px"
        class="search-form"
      >
        <el-form-item label="规则名称" prop="ruleName">
          <el-input
            v-model="queryParams.ruleName"
            placeholder="请输入规则名称"
            clearable
            style="width: 180px"
            @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item label="规则编码" prop="ruleCode">
          <el-input
            v-model="queryParams.ruleCode"
            placeholder="请输入规则编码"
            clearable
            style="width: 180px"
            @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item label="规则类型" prop="ruleType">
          <el-select
            v-model="queryParams.ruleType"
            placeholder="请选择规则类型"
            clearable
            style="width: 150px"
          >
            <el-option label="阈值告警" value="THRESHOLD" />
            <el-option label="变化率告警" value="RATE" />
            <el-option label="异常模式" value="PATTERN" />
            <el-option label="组合条件" value="COMBINATION" />
          </el-select>
        </el-form-item>
        <el-form-item label="告警级别" prop="alarmLevel">
          <el-select
            v-model="queryParams.alarmLevel"
            placeholder="请选择告警级别"
            clearable
            style="width: 120px"
          >
            <el-option label="紧急" value="EMERGENCY" />
            <el-option label="严重" value="CRITICAL" />
            <el-option label="警告" value="WARNING" />
            <el-option label="信息" value="INFO" />
          </el-select>
        </el-form-item>
        <el-form-item label="启用状态" prop="enabled">
          <el-select
            v-model="queryParams.enabled"
            placeholder="请选择状态"
            clearable
            style="width: 120px"
          >
            <el-option label="已启用" :value="true" />
            <el-option label="已禁用" :value="false" />
          </el-select>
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
          <el-button type="primary" @click="handleCreate">
            <el-icon><Plus /></el-icon>
            新增规则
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
        :data="ruleList"
        border
        stripe
        style="width: 100%"
      >
        <el-table-column label="规则名称" prop="ruleName" min-width="150" show-overflow-tooltip />
        <el-table-column label="规则编码" prop="ruleCode" width="150" show-overflow-tooltip />
        <el-table-column label="规则类型" width="120" align="center">
          <template #default="{ row }">
            <el-tag :type="getRuleTypeTagType(row.ruleType)">
              {{ getRuleTypeLabel(row.ruleType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="告警级别" width="100" align="center">
          <template #default="{ row }">
            <AlarmLevelTag :level="row.alarmLevel" />
          </template>
        </el-table-column>
        <el-table-column label="设备类型" prop="deviceType" width="130" show-overflow-tooltip>
          <template #default="{ row }">
            <span>{{ row.deviceType || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="优先级" prop="priority" width="80" align="center">
          <template #default="{ row }">
            <span>{{ row.priority ?? 0 }}</span>
          </template>
        </el-table-column>
        <el-table-column label="启用状态" width="100" align="center">
          <template #default="{ row }">
            <el-switch
              v-model="row.enabled"
              :loading="row.statusLoading"
              @change="(val: boolean) => handleStatusChange(row, val)"
            />
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="160" align="center">
          <template #default="{ row }">
            <span>{{ formatDateTime(row.createTime) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleView(row)">查看</el-button>
            <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
            <el-button link type="warning" @click="handleTest(row)">测试</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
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

    <!-- 规则表单对话框 -->
    <RuleForm ref="ruleFormRef" @success="handleQuery" />

    <!-- 规则测试对话框 -->
    <RuleTestDialog ref="ruleTestDialogRef" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { Search, Refresh, Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as AlarmApi from '@/api/alarm'
import type { AlarmRuleRespVO } from '@/api/alarm/types'
import AlarmLevelTag from '../components/AlarmLevelTag.vue'
import RuleForm from './components/RuleForm.vue'
import RuleTestDialog from './components/RuleTestDialog.vue'

defineOptions({ name: 'AlarmRule' })

// ======================= 状态定义 =======================

const loading = ref(false)
const ruleList = ref<(AlarmRuleRespVO & { statusLoading?: boolean })[]>([])
const total = ref(0)

// 查询参数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 20,
  ruleName: '',
  ruleCode: '',
  ruleType: undefined as string | undefined,
  alarmLevel: undefined as string | undefined,
  enabled: undefined as boolean | undefined
})

// 组件引用
const queryFormRef = ref()
const ruleFormRef = ref()
const ruleTestDialogRef = ref()

// ======================= 方法定义 =======================

/** 获取规则列表 */
const getRuleList = async () => {
  loading.value = true
  try {
    const res = await AlarmApi.getAlarmRulePage(queryParams)
    ruleList.value = (res.list || []).map((item: AlarmRuleRespVO) => ({
      ...item,
      statusLoading: false
    }))
    total.value = res.total || 0
  } catch (error) {
    console.error('获取规则列表失败:', error)
  } finally {
    loading.value = false
  }
}

/** 搜索 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getRuleList()
}

/** 重置 */
const handleReset = () => {
  queryFormRef.value?.resetFields()
  queryParams.ruleName = ''
  queryParams.ruleCode = ''
  queryParams.ruleType = undefined
  queryParams.alarmLevel = undefined
  queryParams.enabled = undefined
  handleQuery()
}

/** 刷新 */
const handleRefresh = () => {
  getRuleList()
}

/** 新增规则 */
const handleCreate = () => {
  ruleFormRef.value?.open('create')
}

/** 查看规则 */
const handleView = (row: AlarmRuleRespVO) => {
  ruleFormRef.value?.open('view', row)
}

/** 编辑规则 */
const handleEdit = (row: AlarmRuleRespVO) => {
  ruleFormRef.value?.open('edit', row)
}

/** 测试规则 */
const handleTest = (row: AlarmRuleRespVO) => {
  ruleTestDialogRef.value?.open(row)
}

/** 删除规则 */
const handleDelete = async (row: AlarmRuleRespVO) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除规则「${row.ruleName}」吗？删除后不可恢复。`,
      '删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    await AlarmApi.deleteAlarmRule(row.id)
    ElMessage.success('删除成功')
    getRuleList()
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除规则失败:', error)
    }
  }
}

/** 切换规则状态 */
const handleStatusChange = async (row: AlarmRuleRespVO & { statusLoading?: boolean }, enabled: boolean) => {
  row.statusLoading = true
  try {
    await AlarmApi.updateAlarmRuleStatus(row.id, enabled)
    ElMessage.success(enabled ? '启用成功' : '禁用成功')
  } catch (error) {
    console.error('更新状态失败:', error)
    // 恢复原状态
    row.enabled = !enabled
  } finally {
    row.statusLoading = false
  }
}

/** 获取规则类型标签类型 */
const getRuleTypeTagType = (ruleType: string) => {
  const typeMap: Record<string, string> = {
    THRESHOLD: 'primary',
    RATE: 'success',
    PATTERN: 'warning',
    COMBINATION: 'danger'
  }
  return typeMap[ruleType] || 'info'
}

/** 获取规则类型标签文本 */
const getRuleTypeLabel = (ruleType: string) => {
  const labelMap: Record<string, string> = {
    THRESHOLD: '阈值告警',
    RATE: '变化率告警',
    PATTERN: '异常模式',
    COMBINATION: '组合条件'
  }
  return labelMap[ruleType] || ruleType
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
  getRuleList()
})
</script>

<style lang="scss" scoped>
.alarm-rule-container {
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
</style>
