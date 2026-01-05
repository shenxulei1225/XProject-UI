<template>
  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="900px"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      :disabled="isViewMode"
      label-width="100px"
      class="linkage-rule-form"
    >
      <!-- 基本信息 -->
      <el-divider content-position="left">基本信息</el-divider>
      
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="规则名称" prop="ruleName">
            <el-input
              v-model="formData.ruleName"
              placeholder="请输入规则名称"
              maxlength="128"
              show-word-limit
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="规则编码" prop="ruleCode">
            <el-input
              v-model="formData.ruleCode"
              placeholder="请输入规则编码"
              maxlength="64"
              :disabled="isEditMode"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="执行模式" prop="executionMode">
            <el-select
              v-model="formData.executionMode"
              placeholder="请选择执行模式"
              style="width: 100%"
            >
              <el-option label="串行执行" value="SERIAL">
                <div class="option-with-desc">
                  <span>串行执行</span>
                  <span class="option-desc">按顺序依次执行联动动作</span>
                </div>
              </el-option>
              <el-option label="并行执行" value="PARALLEL">
                <div class="option-with-desc">
                  <span>并行执行</span>
                  <span class="option-desc">同时执行所有联动动作</span>
                </div>
              </el-option>
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="优先级" prop="priority">
            <el-input-number
              v-model="formData.priority"
              :min="0"
              :max="100"
              placeholder="数值越大优先级越高"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <!-- 触发条件 -->
      <el-divider content-position="left">触发条件</el-divider>
      
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="告警级别" prop="alarmLevel">
            <el-select
              v-model="formData.alarmLevel"
              placeholder="请选择告警级别（可选）"
              clearable
              style="width: 100%"
            >
              <el-option label="紧急" value="EMERGENCY">
                <el-tag type="danger" size="small">紧急</el-tag>
              </el-option>
              <el-option label="严重" value="CRITICAL">
                <el-tag type="warning" size="small">严重</el-tag>
              </el-option>
              <el-option label="警告" value="WARNING">
                <el-tag type="primary" size="small">警告</el-tag>
              </el-option>
              <el-option label="信息" value="INFO">
                <el-tag type="info" size="small">信息</el-tag>
              </el-option>
            </el-select>
            <div class="form-tip">不选择则适用于所有告警级别</div>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="告警规则" prop="alarmRuleId">
            <el-select
              v-model="formData.alarmRuleId"
              placeholder="请选择关联的告警规则（可选）"
              clearable
              filterable
              style="width: 100%"
            >
              <el-option
                v-for="rule in alarmRuleList"
                :key="rule.id"
                :label="rule.ruleName"
                :value="rule.id"
              />
            </el-select>
            <div class="form-tip">不选择则适用于所有告警规则</div>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="24">
          <el-form-item label="告警类型" prop="alarmTypeId">
            <el-cascader
              v-model="alarmTypeIds"
              :options="alarmTypeTree"
              :props="{ value: 'id', label: 'name', children: 'children', checkStrictly: true }"
              placeholder="请选择告警类型（可选）"
              clearable
              style="width: 100%"
              @change="handleAlarmTypeChange"
            />
            <div class="form-tip">不选择则适用于所有告警类型</div>
          </el-form-item>
        </el-col>
      </el-row>

      <!-- 联动动作配置 -->
      <el-divider content-position="left">联动动作配置</el-divider>
      
      <LinkageActionsEditor
        v-model="actionList"
        :disabled="isViewMode"
      />

      <!-- 其他设置 -->
      <el-divider content-position="left">其他设置</el-divider>
      
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="启用状态" prop="enabled">
            <el-switch
              v-model="formData.enabled"
              active-text="启用"
              inactive-text="禁用"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-form-item label="规则描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="2"
          placeholder="请输入规则描述"
          maxlength="500"
          show-word-limit
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button v-if="!isViewMode" type="primary" :loading="submitLoading" @click="handleSubmit">
          确定
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import * as AlarmApi from '@/api/alarm'
import type { LinkageRuleRespVO, LinkageRuleCreateReqVO, LinkageActionConfig, AlarmRuleRespVO } from '@/api/alarm/types'
import LinkageActionsEditor from './LinkageActionsEditor.vue'

defineOptions({ name: 'LinkageRuleForm' })

const emit = defineEmits(['success'])

// ======================= 状态定义 =======================

const dialogVisible = ref(false)
const submitLoading = ref(false)
const mode = ref<'create' | 'edit' | 'view'>('create')
const alarmTypeTree = ref<any[]>([])
const alarmTypeIds = ref<number[]>([])
const alarmRuleList = ref<AlarmRuleRespVO[]>([])
const actionList = ref<LinkageActionConfig[]>([])

// 表单数据
const formData = reactive<LinkageRuleCreateReqVO & { id?: number }>({
  ruleName: '',
  ruleCode: '',
  alarmRuleId: undefined,
  alarmTypeId: undefined,
  alarmCategoryId: undefined,
  alarmLevel: undefined,
  conditionExpression: '',
  actions: '[]',
  executionMode: 'SERIAL',
  enabled: true,
  priority: 0,
  description: ''
})

// 表单验证规则
const formRules = {
  ruleName: [
    { required: true, message: '请输入规则名称', trigger: 'blur' },
    { max: 128, message: '规则名称长度不能超过128个字符', trigger: 'blur' }
  ],
  ruleCode: [
    { required: true, message: '请输入规则编码', trigger: 'blur' },
    { max: 64, message: '规则编码长度不能超过64个字符', trigger: 'blur' },
    { pattern: /^[A-Z0-9_-]+$/, message: '规则编码只能包含大写字母、数字、下划线和横线', trigger: 'blur' }
  ],
  executionMode: [
    { required: true, message: '请选择执行模式', trigger: 'change' }
  ]
}

// 组件引用
const formRef = ref()

// ======================= 计算属性 =======================

const dialogTitle = computed(() => {
  const titleMap = {
    create: '新增联动规则',
    edit: '编辑联动规则',
    view: '查看联动规则'
  }
  return titleMap[mode.value]
})

const isViewMode = computed(() => mode.value === 'view')
const isEditMode = computed(() => mode.value === 'edit')

// ======================= 监听器 =======================

// 监听动作列表变化，同步到表单数据
watch(actionList, (newVal) => {
  formData.actions = JSON.stringify(newVal)
}, { deep: true })

// ======================= 方法定义 =======================

/** 打开对话框 */
const open = async (openMode: 'create' | 'edit' | 'view', row?: LinkageRuleRespVO) => {
  mode.value = openMode
  dialogVisible.value = true
  
  // 加载告警类型树和告警规则列表
  await Promise.all([
    loadAlarmTypeTree(),
    loadAlarmRuleList()
  ])
  
  if (row && (openMode === 'edit' || openMode === 'view')) {
    // 编辑或查看模式，填充数据
    Object.assign(formData, {
      id: row.id,
      ruleName: row.ruleName,
      ruleCode: row.ruleCode,
      alarmRuleId: row.alarmRuleId,
      alarmTypeId: row.alarmTypeId,
      alarmCategoryId: row.alarmCategoryId,
      alarmLevel: row.alarmLevel || undefined,
      conditionExpression: row.conditionExpression || '',
      actions: row.actions || '[]',
      executionMode: row.executionMode || 'SERIAL',
      enabled: row.enabled,
      priority: row.priority || 0,
      description: row.description || ''
    })
    
    // 解析联动动作
    try {
      actionList.value = JSON.parse(row.actions || '[]')
    } catch {
      actionList.value = []
    }
    
    // 设置告警类型级联选择器的值
    if (row.alarmCategoryId && row.alarmTypeId) {
      alarmTypeIds.value = [row.alarmCategoryId, row.alarmTypeId]
    } else if (row.alarmCategoryId) {
      alarmTypeIds.value = [row.alarmCategoryId]
    } else {
      alarmTypeIds.value = []
    }
  } else {
    // 新增模式，重置表单
    resetForm()
  }
}

/** 加载告警类型树 */
const loadAlarmTypeTree = async () => {
  try {
    const res = await AlarmApi.getAlarmTypeTree()
    alarmTypeTree.value = res || []
  } catch (error) {
    console.error('加载告警类型树失败:', error)
  }
}

/** 加载告警规则列表 */
const loadAlarmRuleList = async () => {
  try {
    const res = await AlarmApi.getEnabledAlarmRuleList()
    alarmRuleList.value = res || []
  } catch (error) {
    console.error('加载告警规则列表失败:', error)
  }
}

/** 重置表单 */
const resetForm = () => {
  formData.id = undefined
  formData.ruleName = ''
  formData.ruleCode = ''
  formData.alarmRuleId = undefined
  formData.alarmTypeId = undefined
  formData.alarmCategoryId = undefined
  formData.alarmLevel = undefined
  formData.conditionExpression = ''
  formData.actions = '[]'
  formData.executionMode = 'SERIAL'
  formData.enabled = true
  formData.priority = 0
  formData.description = ''
  alarmTypeIds.value = []
  actionList.value = []
  formRef.value?.resetFields()
}

/** 处理告警类型变化 */
const handleAlarmTypeChange = (value: number[]) => {
  if (value && value.length >= 2) {
    formData.alarmCategoryId = value[0]
    formData.alarmTypeId = value[value.length - 1]
  } else if (value && value.length === 1) {
    formData.alarmCategoryId = value[0]
    formData.alarmTypeId = undefined
  } else {
    formData.alarmCategoryId = undefined
    formData.alarmTypeId = undefined
  }
}

/** 关闭对话框 */
const handleClose = () => {
  dialogVisible.value = false
  resetForm()
}

/** 提交表单 */
const handleSubmit = async () => {
  try {
    // 表单验证
    await formRef.value?.validate()
    
    // 验证联动动作
    if (actionList.value.length === 0) {
      ElMessage.warning('请至少配置一个联动动作')
      return
    }
    
    submitLoading.value = true
    
    // 同步联动动作到表单数据
    formData.actions = JSON.stringify(actionList.value)
    
    if (mode.value === 'create') {
      await AlarmApi.createLinkageRule(formData)
      ElMessage.success('创建成功')
    } else if (mode.value === 'edit') {
      await AlarmApi.updateLinkageRule(formData)
      ElMessage.success('更新成功')
    }
    
    emit('success')
    handleClose()
  } catch (error: any) {
    if (error !== false) {
      console.error('提交失败:', error)
    }
  } finally {
    submitLoading.value = false
  }
}

// 暴露方法
defineExpose({ open })
</script>

<style lang="scss" scoped>
.linkage-rule-form {
  max-height: 65vh;
  overflow-y: auto;
  padding-right: 10px;
}

.option-with-desc {
  display: flex;
  flex-direction: column;
  
  .option-desc {
    font-size: 12px;
    color: #909399;
  }
}

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

:deep(.el-divider__text) {
  font-weight: 500;
  color: #303133;
}
</style>
