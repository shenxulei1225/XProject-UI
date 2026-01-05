<template>
  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="800px"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      :disabled="isViewMode"
      label-width="100px"
      class="rule-form"
    >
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
          <el-form-item label="规则类型" prop="ruleType">
            <el-select
              v-model="formData.ruleType"
              placeholder="请选择规则类型"
              style="width: 100%"
              @change="handleRuleTypeChange"
            >
              <el-option label="阈值告警" value="THRESHOLD">
                <div class="option-with-desc">
                  <span>阈值告警</span>
                  <span class="option-desc">数据值超过预设阈值时触发</span>
                </div>
              </el-option>
              <el-option label="变化率告警" value="RATE">
                <div class="option-with-desc">
                  <span>变化率告警</span>
                  <span class="option-desc">数据变化率超过预设范围时触发</span>
                </div>
              </el-option>
              <el-option label="异常模式" value="PATTERN">
                <div class="option-with-desc">
                  <span>异常模式</span>
                  <span class="option-desc">数据符合预设的异常模式时触发</span>
                </div>
              </el-option>
              <el-option label="组合条件" value="COMBINATION">
                <div class="option-with-desc">
                  <span>组合条件</span>
                  <span class="option-desc">多个条件组合满足时触发</span>
                </div>
              </el-option>
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="告警级别" prop="alarmLevel">
            <el-select
              v-model="formData.alarmLevel"
              placeholder="请选择告警级别"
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
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="24">
          <el-form-item label="告警类型" prop="alarmTypeId">
            <el-cascader
              v-model="alarmTypeIds"
              :options="alarmTypeTree"
              :props="{ value: 'id', label: 'name', children: 'children' }"
              placeholder="请选择告警类型"
              clearable
              style="width: 100%"
              @change="handleAlarmTypeChange"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="设备类型" prop="deviceType">
            <el-input
              v-model="formData.deviceType"
              placeholder="请输入适用的设备类型（可选）"
            />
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

      <!-- 条件表达式编辑器 -->
      <el-form-item label="条件表达式" prop="conditionExpression" class="condition-editor-item">
        <div class="condition-editor-wrapper">
          <ConditionExpressionEditor
            v-model="formData.conditionExpression"
            :rule-type="formData.ruleType"
            :disabled="isViewMode"
          />
        </div>
      </el-form-item>

      <el-form-item label="告警内容模板" prop="alarmContentTemplate">
        <el-input
          v-model="formData.alarmContentTemplate"
          type="textarea"
          :rows="3"
          placeholder="请输入告警内容模板，支持变量：${value}（当前值）、${threshold}（阈值）、${deviceName}（设备名称）"
        />
        <div class="form-tip">
          支持变量：<code>${value}</code>（当前值）、<code>${threshold}</code>（阈值）、<code>${deviceName}</code>（设备名称）、<code>${locationName}</code>（位置名称）
        </div>
      </el-form-item>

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
import type { AlarmRuleRespVO, AlarmRuleCreateReqVO } from '@/api/alarm/types'
import ConditionExpressionEditor from './ConditionExpressionEditor.vue'

defineOptions({ name: 'RuleForm' })

const emit = defineEmits(['success'])

// ======================= 状态定义 =======================

const dialogVisible = ref(false)
const submitLoading = ref(false)
const mode = ref<'create' | 'edit' | 'view'>('create')
const alarmTypeTree = ref<any[]>([])
const alarmTypeIds = ref<number[]>([])

// 表单数据
const formData = reactive<AlarmRuleCreateReqVO & { id?: number }>({
  ruleName: '',
  ruleCode: '',
  ruleType: 'THRESHOLD',
  alarmTypeId: 0,
  alarmCategoryId: 0,
  alarmModelId: 0,
  alarmLevel: 'WARNING',
  deviceType: '',
  conditionExpression: '',
  alarmContentTemplate: '',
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
  ruleType: [
    { required: true, message: '请选择规则类型', trigger: 'change' }
  ],
  alarmTypeId: [
    { required: true, message: '请选择告警类型', trigger: 'change' }
  ],
  alarmLevel: [
    { required: true, message: '请选择告警级别', trigger: 'change' }
  ],
  conditionExpression: [
    { required: true, message: '请配置条件表达式', trigger: 'blur' }
  ]
}

// 组件引用
const formRef = ref()

// ======================= 计算属性 =======================

const dialogTitle = computed(() => {
  const titleMap = {
    create: '新增告警规则',
    edit: '编辑告警规则',
    view: '查看告警规则'
  }
  return titleMap[mode.value]
})

const isViewMode = computed(() => mode.value === 'view')
const isEditMode = computed(() => mode.value === 'edit')

// ======================= 方法定义 =======================

/** 打开对话框 */
const open = async (openMode: 'create' | 'edit' | 'view', row?: AlarmRuleRespVO) => {
  mode.value = openMode
  dialogVisible.value = true
  
  // 加载告警类型树
  await loadAlarmTypeTree()
  
  if (row && (openMode === 'edit' || openMode === 'view')) {
    // 编辑或查看模式，填充数据
    Object.assign(formData, {
      id: row.id,
      ruleName: row.ruleName,
      ruleCode: row.ruleCode,
      ruleType: row.ruleType,
      alarmTypeId: row.alarmTypeId,
      alarmCategoryId: row.alarmCategoryId,
      alarmModelId: row.alarmModelId,
      alarmLevel: row.alarmLevel,
      deviceType: row.deviceType || '',
      conditionExpression: row.conditionExpression,
      alarmContentTemplate: row.alarmContentTemplate || '',
      enabled: row.enabled,
      priority: row.priority || 0,
      description: row.description || ''
    })
    // 设置告警类型级联选择器的值
    alarmTypeIds.value = [row.alarmCategoryId, row.alarmModelId, row.alarmTypeId]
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

/** 重置表单 */
const resetForm = () => {
  formData.id = undefined
  formData.ruleName = ''
  formData.ruleCode = ''
  formData.ruleType = 'THRESHOLD'
  formData.alarmTypeId = 0
  formData.alarmCategoryId = 0
  formData.alarmModelId = 0
  formData.alarmLevel = 'WARNING'
  formData.deviceType = ''
  formData.conditionExpression = ''
  formData.alarmContentTemplate = ''
  formData.enabled = true
  formData.priority = 0
  formData.description = ''
  alarmTypeIds.value = []
  formRef.value?.resetFields()
}

/** 处理规则类型变化 */
const handleRuleTypeChange = () => {
  // 切换规则类型时，清空条件表达式
  formData.conditionExpression = ''
}

/** 处理告警类型变化 */
const handleAlarmTypeChange = (value: number[]) => {
  if (value && value.length >= 3) {
    formData.alarmCategoryId = value[0]
    formData.alarmModelId = value[1]
    formData.alarmTypeId = value[2]
  } else {
    formData.alarmCategoryId = 0
    formData.alarmModelId = 0
    formData.alarmTypeId = 0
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
    
    submitLoading.value = true
    
    if (mode.value === 'create') {
      await AlarmApi.createAlarmRule(formData)
      ElMessage.success('创建成功')
    } else if (mode.value === 'edit') {
      await AlarmApi.updateAlarmRule(formData)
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
.rule-form {
  max-height: 60vh;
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

.condition-editor-item {
  :deep(.el-form-item__content) {
    display: block;
  }
}

.condition-editor-wrapper {
  width: 100%;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 12px;
  background-color: #fafafa;
}

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
  
  code {
    background-color: #f5f7fa;
    padding: 2px 6px;
    border-radius: 3px;
    font-family: monospace;
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
