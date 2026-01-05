<template>
  <div class="condition-expression-editor">
    <!-- 阈值告警编辑器 -->
    <div v-if="ruleType === 'THRESHOLD'" class="threshold-editor">
      <el-form :model="thresholdForm" label-width="80px" size="small">
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="监测字段">
              <el-input v-model="thresholdForm.field" placeholder="如：waterLevel" :disabled="disabled" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="比较运算">
              <el-select v-model="thresholdForm.operator" placeholder="请选择" style="width: 100%" :disabled="disabled">
                <el-option label="大于 (>)" value=">" />
                <el-option label="大于等于 (>=)" value=">=" />
                <el-option label="小于 (<)" value="<" />
                <el-option label="小于等于 (<=)" value="<=" />
                <el-option label="等于 (==)" value="==" />
                <el-option label="不等于 (!=)" value="!=" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="阈值">
              <el-input-number
                v-model="thresholdForm.value"
                :precision="2"
                placeholder="阈值"
                style="width: 100%"
                :disabled="disabled"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="单位">
              <el-input v-model="thresholdForm.unit" placeholder="如：cm、℃" :disabled="disabled" />
            </el-form-item>
          </el-col>
          <el-col :span="16">
            <el-form-item label="描述">
              <el-input v-model="thresholdForm.description" placeholder="条件描述" :disabled="disabled" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <!-- 变化率告警编辑器 -->
    <div v-else-if="ruleType === 'RATE'" class="rate-editor">
      <el-form :model="rateForm" label-width="80px" size="small">
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="监测字段">
              <el-input v-model="rateForm.field" placeholder="如：temperature" :disabled="disabled" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="时间窗口">
              <el-input-number
                v-model="rateForm.timeWindow"
                :min="1"
                placeholder="秒"
                style="width: 100%"
                :disabled="disabled"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="变化率阈值">
              <el-input-number
                v-model="rateForm.rateThreshold"
                :precision="2"
                placeholder="变化率"
                style="width: 100%"
                :disabled="disabled"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="变化方向">
              <el-select v-model="rateForm.direction" placeholder="请选择" style="width: 100%" :disabled="disabled">
                <el-option label="上升" value="UP" />
                <el-option label="下降" value="DOWN" />
                <el-option label="任意方向" value="ANY" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="单位">
              <el-input v-model="rateForm.unit" placeholder="如：%/s" :disabled="disabled" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <!-- 异常模式告警编辑器 -->
    <div v-else-if="ruleType === 'PATTERN'" class="pattern-editor">
      <el-form :model="patternForm" label-width="80px" size="small">
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="监测字段">
              <el-input v-model="patternForm.field" placeholder="如：status" :disabled="disabled" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="模式类型">
              <el-select v-model="patternForm.patternType" placeholder="请选择" style="width: 100%" :disabled="disabled">
                <el-option label="连续相同值" value="CONSECUTIVE_SAME" />
                <el-option label="周期性波动" value="PERIODIC_FLUCTUATION" />
                <el-option label="突变检测" value="SUDDEN_CHANGE" />
                <el-option label="趋势检测" value="TREND" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="检测次数">
              <el-input-number
                v-model="patternForm.count"
                :min="1"
                placeholder="次数"
                style="width: 100%"
                :disabled="disabled"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="时间窗口">
              <el-input-number
                v-model="patternForm.timeWindow"
                :min="1"
                placeholder="秒"
                style="width: 100%"
                :disabled="disabled"
              />
            </el-form-item>
          </el-col>
          <el-col :span="16">
            <el-form-item label="描述">
              <el-input v-model="patternForm.description" placeholder="模式描述" :disabled="disabled" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <!-- 组合条件告警编辑器 -->
    <div v-else-if="ruleType === 'COMBINATION'" class="combination-editor">
      <div class="combination-header">
        <span class="combination-label">条件组合方式：</span>
        <el-radio-group v-model="combinationForm.logic" :disabled="disabled">
          <el-radio value="AND">全部满足 (AND)</el-radio>
          <el-radio value="OR">任一满足 (OR)</el-radio>
        </el-radio-group>
        <el-button type="primary" size="small" :disabled="disabled" @click="addCondition">
          <el-icon><Plus /></el-icon>
          添加条件
        </el-button>
      </div>
      <div class="combination-conditions">
        <div
          v-for="(condition, index) in combinationForm.conditions"
          :key="index"
          class="condition-item"
        >
          <el-form :model="condition" label-width="70px" size="small" inline>
            <el-form-item label="字段">
              <el-input v-model="condition.field" placeholder="字段名" style="width: 120px" :disabled="disabled" />
            </el-form-item>
            <el-form-item label="运算符">
              <el-select v-model="condition.operator" placeholder="选择" style="width: 100px" :disabled="disabled">
                <el-option label=">" value=">" />
                <el-option label=">=" value=">=" />
                <el-option label="<" value="<" />
                <el-option label="<=" value="<=" />
                <el-option label="==" value="==" />
                <el-option label="!=" value="!=" />
              </el-select>
            </el-form-item>
            <el-form-item label="值">
              <el-input-number v-model="condition.value" :precision="2" style="width: 120px" :disabled="disabled" />
            </el-form-item>
            <el-button
              type="danger"
              size="small"
              circle
              :disabled="disabled || combinationForm.conditions.length <= 1"
              @click="removeCondition(index)"
            >
              <el-icon><Delete /></el-icon>
            </el-button>
          </el-form>
        </div>
      </div>
    </div>

    <!-- JSON 预览 -->
    <div class="json-preview">
      <div class="preview-header">
        <span>JSON 表达式预览</span>
        <el-button link type="primary" size="small" @click="toggleJsonEdit">
          {{ jsonEditMode ? '切换到可视化编辑' : '切换到 JSON 编辑' }}
        </el-button>
      </div>
      <div v-if="jsonEditMode" class="json-edit">
        <el-input
          v-model="jsonValue"
          type="textarea"
          :rows="4"
          placeholder="请输入 JSON 格式的条件表达式"
          :disabled="disabled"
          @blur="handleJsonBlur"
        />
      </div>
      <div v-else class="json-display">
        <pre>{{ formattedJson }}</pre>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { Plus, Delete } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

defineOptions({ name: 'ConditionExpressionEditor' })

const props = defineProps<{
  modelValue: string
  ruleType: string
  disabled?: boolean
}>()

const emit = defineEmits(['update:modelValue'])

// ======================= 状态定义 =======================

const jsonEditMode = ref(false)
const jsonValue = ref('')

// 阈值告警表单
const thresholdForm = reactive({
  field: '',
  operator: '>',
  value: 0,
  unit: '',
  description: ''
})

// 变化率告警表单
const rateForm = reactive({
  field: '',
  timeWindow: 60,
  rateThreshold: 0,
  direction: 'ANY',
  unit: ''
})

// 异常模式告警表单
const patternForm = reactive({
  field: '',
  patternType: 'CONSECUTIVE_SAME',
  count: 3,
  timeWindow: 300,
  description: ''
})

// 组合条件告警表单
const combinationForm = reactive({
  logic: 'AND',
  conditions: [
    { field: '', operator: '>', value: 0 }
  ]
})

// ======================= 计算属性 =======================

const formattedJson = computed(() => {
  try {
    const json = generateJson()
    return JSON.stringify(json, null, 2)
  } catch {
    return '{}'
  }
})

// ======================= 方法定义 =======================

/** 生成 JSON */
const generateJson = () => {
  switch (props.ruleType) {
    case 'THRESHOLD':
      return {
        type: 'THRESHOLD',
        field: thresholdForm.field,
        operator: thresholdForm.operator,
        value: thresholdForm.value,
        unit: thresholdForm.unit,
        description: thresholdForm.description
      }
    case 'RATE':
      return {
        type: 'RATE',
        field: rateForm.field,
        timeWindow: rateForm.timeWindow,
        rateThreshold: rateForm.rateThreshold,
        direction: rateForm.direction,
        unit: rateForm.unit
      }
    case 'PATTERN':
      return {
        type: 'PATTERN',
        field: patternForm.field,
        patternType: patternForm.patternType,
        count: patternForm.count,
        timeWindow: patternForm.timeWindow,
        description: patternForm.description
      }
    case 'COMBINATION':
      return {
        type: 'COMBINATION',
        logic: combinationForm.logic,
        conditions: combinationForm.conditions.map(c => ({
          field: c.field,
          operator: c.operator,
          value: c.value
        }))
      }
    default:
      return {}
  }
}

/** 解析 JSON */
const parseJson = (jsonStr: string) => {
  if (!jsonStr) return
  
  try {
    const json = JSON.parse(jsonStr)
    
    switch (json.type || props.ruleType) {
      case 'THRESHOLD':
        thresholdForm.field = json.field || ''
        thresholdForm.operator = json.operator || '>'
        thresholdForm.value = json.value || 0
        thresholdForm.unit = json.unit || ''
        thresholdForm.description = json.description || ''
        break
      case 'RATE':
        rateForm.field = json.field || ''
        rateForm.timeWindow = json.timeWindow || 60
        rateForm.rateThreshold = json.rateThreshold || 0
        rateForm.direction = json.direction || 'ANY'
        rateForm.unit = json.unit || ''
        break
      case 'PATTERN':
        patternForm.field = json.field || ''
        patternForm.patternType = json.patternType || 'CONSECUTIVE_SAME'
        patternForm.count = json.count || 3
        patternForm.timeWindow = json.timeWindow || 300
        patternForm.description = json.description || ''
        break
      case 'COMBINATION':
        combinationForm.logic = json.logic || 'AND'
        combinationForm.conditions = json.conditions?.length > 0
          ? json.conditions.map((c: any) => ({
              field: c.field || '',
              operator: c.operator || '>',
              value: c.value || 0
            }))
          : [{ field: '', operator: '>', value: 0 }]
        break
    }
  } catch (error) {
    console.error('解析 JSON 失败:', error)
  }
}

/** 更新 modelValue */
const updateModelValue = () => {
  const json = generateJson()
  emit('update:modelValue', JSON.stringify(json))
}

/** 切换 JSON 编辑模式 */
const toggleJsonEdit = () => {
  if (!jsonEditMode.value) {
    jsonValue.value = formattedJson.value
  }
  jsonEditMode.value = !jsonEditMode.value
}

/** 处理 JSON 编辑框失焦 */
const handleJsonBlur = () => {
  try {
    const json = JSON.parse(jsonValue.value)
    parseJson(jsonValue.value)
    emit('update:modelValue', JSON.stringify(json))
  } catch (error) {
    ElMessage.error('JSON 格式不正确')
  }
}

/** 添加组合条件 */
const addCondition = () => {
  combinationForm.conditions.push({ field: '', operator: '>', value: 0 })
}

/** 移除组合条件 */
const removeCondition = (index: number) => {
  combinationForm.conditions.splice(index, 1)
}

// ======================= 监听器 =======================

// 监听 modelValue 变化，解析 JSON
watch(
  () => props.modelValue,
  (newVal) => {
    if (newVal) {
      parseJson(newVal)
    }
  },
  { immediate: true }
)

// 监听表单变化，更新 modelValue
watch(
  [thresholdForm, rateForm, patternForm, combinationForm],
  () => {
    if (!jsonEditMode.value) {
      updateModelValue()
    }
  },
  { deep: true }
)

// 监听规则类型变化，重置表单
watch(
  () => props.ruleType,
  () => {
    // 规则类型变化时，重新生成 JSON
    updateModelValue()
  }
)
</script>

<style lang="scss" scoped>
.condition-expression-editor {
  width: 100%;
}

.threshold-editor,
.rate-editor,
.pattern-editor {
  margin-bottom: 16px;
}

.combination-editor {
  margin-bottom: 16px;
  
  .combination-header {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 12px;
    
    .combination-label {
      font-size: 14px;
      color: #606266;
    }
  }
  
  .combination-conditions {
    .condition-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px;
      background-color: #fff;
      border: 1px solid #ebeef5;
      border-radius: 4px;
      margin-bottom: 8px;
      
      :deep(.el-form-item) {
        margin-bottom: 0;
      }
    }
  }
}

.json-preview {
  border-top: 1px dashed #dcdfe6;
  padding-top: 12px;
  
  .preview-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    font-size: 13px;
    color: #909399;
  }
  
  .json-display {
    background-color: #f5f7fa;
    border-radius: 4px;
    padding: 12px;
    
    pre {
      margin: 0;
      font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
      font-size: 12px;
      color: #606266;
      white-space: pre-wrap;
      word-break: break-all;
    }
  }
  
  .json-edit {
    :deep(.el-textarea__inner) {
      font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
      font-size: 12px;
    }
  }
}
</style>
