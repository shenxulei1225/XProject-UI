<template>
  <div class="linkage-rule-container">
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
            新增联动规则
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
        <el-table-column label="规则编码" prop="ruleCode" width="180" show-overflow-tooltip />
        <el-table-column label="告警级别" width="100" align="center">
          <template #default="{ row }">
            <AlarmLevelTag v-if="row.alarmLevel" :level="row.alarmLevel" />
            <span v-else class="text-gray">全部</span>
          </template>
        </el-table-column>
        <el-table-column label="执行模式" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.executionMode === 'PARALLEL' ? 'success' : 'primary'" size="small">
              {{ getExecutionModeLabel(row.executionMode) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="联动动作" width="200">
          <template #default="{ row }">
            <div class="action-tags">
              <el-tag
                v-for="(action, index) in parseActions(row.actions).slice(0, 3)"
                :key="index"
                :type="getActionTagType(action.actionType)"
                size="small"
                class="action-tag"
              >
                {{ getActionTypeLabel(action.actionType) }}
              </el-tag>
              <el-tag v-if="parseActions(row.actions).length > 3" size="small" type="info">
                +{{ parseActions(row.actions).length - 3 }}
              </el-tag>
            </div>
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

    <!-- 联动规则表单对话框 -->
    <LinkageRuleForm ref="linkageRuleFormRef" @success="handleQuery" />

    <!-- 联动规则测试对话框 -->
    <LinkageTestDialog ref="linkageTestDialogRef" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { Search, Refresh, Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as AlarmApi from '@/api/alarm'
import type { LinkageRuleRespVO, LinkageActionConfig } from '@/api/alarm/types'
import AlarmLevelTag from '../components/AlarmLevelTag.vue'
import LinkageRuleForm from './components/LinkageRuleForm.vue'
import LinkageTestDialog from './components/LinkageTestDialog.vue'

defineOptions({ name: 'LinkageRule' })

// ======================= 状态定义 =======================

const loading = ref(false)
const ruleList = ref<(LinkageRuleRespVO & { statusLoading?: boolean })[]>([])
const total = ref(0)

// 查询参数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 20,
  ruleName: '',
  ruleCode: '',
  alarmLevel: undefined as string | undefined,
  enabled: undefined as boolean | undefined
})

// 组件引用
const queryFormRef = ref()
const linkageRuleFormRef = ref()
const linkageTestDialogRef = ref()

// ======================= 方法定义 =======================

/** 获取联动规则列表 */
const getRuleList = async () => {
  loading.value = true
  try {
    const res = await AlarmApi.getLinkageRulePage(queryParams)
    ruleList.value = (res.list || []).map((item: LinkageRuleRespVO) => ({
      ...item,
      statusLoading: false
    }))
    total.value = res.total || 0
  } catch (error) {
    console.error('获取联动规则列表失败:', error)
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
  queryParams.alarmLevel = undefined
  queryParams.enabled = undefined
  handleQuery()
}

/** 刷新 */
const handleRefresh = () => {
  getRuleList()
}

/** 新增联动规则 */
const handleCreate = () => {
  linkageRuleFormRef.value?.open('create')
}

/** 查看联动规则 */
const handleView = (row: LinkageRuleRespVO) => {
  linkageRuleFormRef.value?.open('view', row)
}

/** 编辑联动规则 */
const handleEdit = (row: LinkageRuleRespVO) => {
  linkageRuleFormRef.value?.open('edit', row)
}

/** 测试联动规则 */
const handleTest = (row: LinkageRuleRespVO) => {
  linkageTestDialogRef.value?.open(row)
}

/** 删除联动规则 */
const handleDelete = async (row: LinkageRuleRespVO) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除联动规则「${row.ruleName}」吗？删除后不可恢复。`,
      '删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    await AlarmApi.deleteLinkageRule(row.id)
    ElMessage.success('删除成功')
    getRuleList()
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除联动规则失败:', error)
    }
  }
}

/** 切换联动规则状态 */
const handleStatusChange = async (row: LinkageRuleRespVO & { statusLoading?: boolean }, enabled: boolean) => {
  row.statusLoading = true
  try {
    await AlarmApi.updateLinkageRuleStatus(row.id, enabled)
    ElMessage.success(enabled ? '启用成功' : '禁用成功')
  } catch (error) {
    console.error('更新状态失败:', error)
    // 恢复原状态
    row.enabled = !enabled
  } finally {
    row.statusLoading = false
  }
}

/** 解析联动动作配置 */
const parseActions = (actionsStr: string): LinkageActionConfig[] => {
  if (!actionsStr) return []
  try {
    return JSON.parse(actionsStr)
  } catch {
    return []
  }
}

/** 获取执行模式标签文本 */
const getExecutionModeLabel = (mode?: string) => {
  const labelMap: Record<string, string> = {
    SERIAL: '串行',
    PARALLEL: '并行'
  }
  return labelMap[mode || 'SERIAL'] || '串行'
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
  getRuleList()
})
</script>

<style lang="scss" scoped>
.linkage-rule-container {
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

.action-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  
  .action-tag {
    margin: 0;
  }
}
</style>
