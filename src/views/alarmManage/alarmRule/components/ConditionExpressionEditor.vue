<template>
  <div class="condition-expression-editor">
    <!-- 阈值告警编辑器 -->
    <div v-if="ruleType === 'THRESHOLD'" class="threshold-editor">
      <el-form :model="thresholdForm" label-width="80px" size="small">
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="监测字段">
              <el-select
                v-model="thresholdForm.field"
                placeholder="请选择监测字段"
                style="width: 100%"
                :disabled="disabled"
                :loading="fieldsLoading"
                filterable
                @change="handleFieldChange"
              >
                <el-option-group
                  v-for="group in groupedFields"
                  :key="group.label"
                  :label="group.label"
                >
                  <el-option
                    v-for="field in group.options"
                    :key="field.fieldCode"
                    :label="`${field.fieldName} (${field.fieldCode})`"
                    :value="field.fieldCode"
                  />
                </el-option-group>
              </el-select>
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
              <el-input v-model="thresholdForm.unit" placeholder="自动填充" :disabled="true" />
            </el-form-item>
          </el-col>
          <el-col :span="16">
            <el-form-item label="描述">
              <el-input v-model="thresholdForm.description" placeholder="条件描述（可选）" :disabled="disabled" />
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
              <el-select
                v-model="rateForm.field"
                placeholder="请选择监测字段"
                style="width: 100%"
                :disabled="disabled"
                :loading="fieldsLoading"
                filterable
                @change="handleRateFieldChange"
              >
                <el-option-group
                  v-for="group in groupedFields"
                  :key="group.label"
                  :label="group.label"
                >
                  <el-option
                    v-for="field in group.options"
                    :key="field.fieldCode"
                    :label="`${field.fieldName} (${field.fieldCode})`"
                    :value="field.fieldCode"
                  />
                </el-option-group>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="时间窗口">
              <el-select v-model="rateForm.timeWindow" placeholder="请选择" style="width: 100%" :disabled="disabled">
                <el-option label="1分钟" :value="60" />
                <el-option label="5分钟" :value="300" />
                <el-option label="10分钟" :value="600" />
                <el-option label="30分钟" :value="1800" />
                <el-option label="1小时" :value="3600" />
              </el-select>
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
              <el-input v-model="rateForm.unit" placeholder="自动填充" :disabled="true" />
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
              <el-select
                v-model="patternForm.field"
                placeholder="请选择监测字段"
                style="width: 100%"
                :disabled="disabled"
                :loading="fieldsLoading"
                filterable
              >
                <el-option-group
                  v-for="group in groupedFields"
                  :key="group.label"
                  :label="group.label"
                >
                  <el-option
                    v-for="field in group.options"
                    :key="field.fieldCode"
                    :label="`${field.fieldName} (${field.fieldCode})`"
                    :value="field.fieldCode"
                  />
                </el-option-group>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="模式类型">
              <el-select v-model="patternForm.patternType" placeholder="请选择检测算法" style="width: 100%" :disabled="disabled">
                <el-option label="连续相同值（传感器故障检测）" value="CONSECUTIVE_SAME">
                  <div class="pattern-option">
                    <span class="pattern-name">连续相同值</span>
                    <span class="pattern-desc">检测传感器卡死或故障</span>
                  </div>
                </el-option>
                <el-option label="突变检测（3σ原则）" value="SUDDEN_CHANGE">
                  <div class="pattern-option">
                    <span class="pattern-name">突变检测</span>
                    <span class="pattern-desc">基于3σ原则检测异常突变</span>
                  </div>
                </el-option>
                <el-option label="趋势检测（线性回归）" value="TREND">
                  <div class="pattern-option">
                    <span class="pattern-name">趋势检测</span>
                    <span class="pattern-desc">基于线性回归检测上升/下降趋势</span>
                  </div>
                </el-option>
                <el-option label="周期性波动（FFT分析）" value="PERIODIC_FLUCTUATION">
                  <div class="pattern-option">
                    <span class="pattern-name">周期性波动</span>
                    <span class="pattern-desc">检测数据的周期性异常波动</span>
                  </div>
                </el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="检测次数">
              <el-select v-model="patternForm.count" placeholder="请选择" style="width: 100%" :disabled="disabled">
                <el-option label="3次" :value="3" />
                <el-option label="5次" :value="5" />
                <el-option label="10次" :value="10" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="时间窗口">
              <el-select v-model="patternForm.timeWindow" placeholder="请选择" style="width: 100%" :disabled="disabled">
                <el-option label="5分钟" :value="300" />
                <el-option label="10分钟" :value="600" />
                <el-option label="30分钟" :value="1800" />
                <el-option label="1小时" :value="3600" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="16">
            <el-form-item label="描述">
              <el-input v-model="patternForm.description" placeholder="模式描述（可选）" :disabled="disabled" />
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
              <el-select
                v-model="condition.field"
                placeholder="选择字段"
                style="width: 140px"
                :disabled="disabled"
                :loading="fieldsLoading"
                filterable
              >
                <el-option
                  v-for="field in monitorFields"
                  :key="field.fieldCode"
                  :label="field.fieldName"
                  :value="field.fieldCode"
                />
              </el-select>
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
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { Plus, Delete } from '@element-plus/icons-vue'
import { getMonitorFieldList } from '@/api/alarm/rule'
import type { MonitorFieldRespVO } from '@/api/alarm/types'

defineOptions({ name: 'ConditionExpressionEditor' })

const props = defineProps<{
  modelValue: string
  ruleType: string
  disabled?: boolean
  deviceType?: string
}>()

const emit = defineEmits(['update:modelValue'])

// ======================= 状态定义 =======================

// 监测字段数据
const monitorFields = ref<MonitorFieldRespVO[]>([])
const fieldsLoading = ref(false)

// 字段单位映射（从 API 数据构建）
const fieldUnitMap = computed(() => {
  const map: Record<string, string> = {}
  monitorFields.value.forEach(field => {
    if (field.unit) {
      map[field.fieldCode] = field.unit
    }
  })
  return map
})

// 变化率单位映射
const rateUnitMap = computed(() => {
  const map: Record<string, string> = {}
  monitorFields.value.forEach(field => {
    if (field.unit) {
      map[field.fieldCode] = `${field.unit}/min`
    }
  })
  return map
})

// 按分组组织字段
const groupedFields = computed(() => {
  const groups: Record<string, MonitorFieldRespVO[]> = {}
  monitorFields.value.forEach(field => {
    const groupName = field.groupName || '其他'
    if (!groups[groupName]) {
      groups[groupName] = []
    }
    groups[groupName].push(field)
  })
  return Object.entries(groups).map(([label, options]) => ({ label, options }))
})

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

// （已移除 JSON 相关计算属性）

// ======================= 方法定义 =======================

/** 加载监测字段列表 */
const loadMonitorFields = async () => {
  fieldsLoading.value = true
  try {
    const res = await getMonitorFieldList()
    // 如果 API 返回空数组或 null，使用默认字段
    if (res && res.length > 0) {
      monitorFields.value = res
    } else {
      console.warn('API 返回空数据，使用默认监测字段')
      monitorFields.value = getDefaultFields()
    }
  } catch (error) {
    console.error('加载监测字段失败，使用默认字段:', error)
    // 加载失败时使用默认字段
    monitorFields.value = getDefaultFields()
  } finally {
    fieldsLoading.value = false
  }
}

/** 获取默认字段（API 不可用时的备选） */
const getDefaultFields = (): MonitorFieldRespVO[] => {
  return [
    { fieldCode: 'waterLevel', fieldName: '水位', unit: 'cm', unitName: '厘米', dataType: 'double', groupName: '常用字段' },
    { fieldCode: 'temperature', fieldName: '温度', unit: '℃', unitName: '摄氏度', dataType: 'double', groupName: '常用字段' },
    { fieldCode: 'humidity', fieldName: '湿度', unit: '%', unitName: '百分比', dataType: 'double', groupName: '常用字段' },
    { fieldCode: 'pressure', fieldName: '压力', unit: 'kPa', unitName: '千帕', dataType: 'double', groupName: '常用字段' },
    { fieldCode: 'flowRate', fieldName: '流量', unit: 'm³/h', unitName: '立方米/小时', dataType: 'double', groupName: '常用字段' },
    { fieldCode: 'voltage', fieldName: '电压', unit: 'V', unitName: '伏特', dataType: 'double', groupName: '常用字段' },
    { fieldCode: 'current', fieldName: '电流', unit: 'A', unitName: '安培', dataType: 'double', groupName: '常用字段' },
    { fieldCode: 'pm25', fieldName: 'PM2.5', unit: 'μg/m³', unitName: '微克/立方米', dataType: 'double', groupName: '环境监测' },
    { fieldCode: 'coLevel', fieldName: 'CO浓度', unit: 'ppm', unitName: '百万分之一', dataType: 'double', groupName: '环境监测' },
    { fieldCode: 'smokeLevel', fieldName: '烟雾浓度', unit: '%', unitName: '百分比', dataType: 'double', groupName: '环境监测' },
    { fieldCode: 'visibility', fieldName: '能见度', unit: 'm', unitName: '米', dataType: 'double', groupName: '环境监测' }
  ]
}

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

/** 添加组合条件 */
const addCondition = () => {
  combinationForm.conditions.push({ field: '', operator: '>', value: 0 })
}

/** 移除组合条件 */
const removeCondition = (index: number) => {
  combinationForm.conditions.splice(index, 1)
}

/** 处理阈值告警字段变化，自动填充单位 */
const handleFieldChange = (field: string) => {
  if (fieldUnitMap.value[field]) {
    thresholdForm.unit = fieldUnitMap.value[field]
  }
}

/** 处理变化率告警字段变化，自动填充单位 */
const handleRateFieldChange = (field: string) => {
  if (rateUnitMap.value[field]) {
    rateForm.unit = rateUnitMap.value[field]
  }
}

// ======================= 生命周期 =======================

onMounted(() => {
  loadMonitorFields()
})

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
    updateModelValue()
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

// 监听设备类型变化，重新加载字段
watch(
  () => props.deviceType,
  () => {
    loadMonitorFields()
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

.pattern-option {
  display: flex;
  flex-direction: column;
  line-height: 1.4;
  
  .pattern-name {
    font-weight: 500;
  }
  
  .pattern-desc {
    font-size: 12px;
    color: #909399;
  }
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
</style>
