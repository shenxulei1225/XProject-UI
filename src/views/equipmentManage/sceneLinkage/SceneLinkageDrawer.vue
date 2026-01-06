<template>
  <el-drawer
    v-model="visible"
    :title="drawerTitle"
    direction="rtl"
    size="60%"
    :close-on-click-modal="false"
    class="scene-linkage-drawer"
  >
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <!-- 规则基本信息 -->
      <div class="form-section">
        <div class="section-header">
          <div class="flex items-center gap-8px">
            <Icon icon="ep:info-filled" class="text-[var(--el-color-primary)] text-18px" />
            <span class="text-16px font-600">规则基本信息</span>
          </div>
        </div>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="规则名称" prop="name" required>
              <el-input
                v-model="formData.name"
                placeholder="请输入规则名称"
                maxlength="50"
                show-word-limit
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态" prop="status" required>
              <el-radio-group v-model="formData.status">
                <el-radio :label="1">启用</el-radio>
                <el-radio :label="0">禁用</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="规则描述" prop="description">
          <el-input
            v-model="formData.description"
            type="textarea"
            placeholder="请输入规则描述（可选）"
            :rows="3"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>
      </div>

      <el-divider />

      <!-- 触发器配置 -->
      <div class="form-section">
        <div class="section-header">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-12px">
              <div class="flex items-center gap-8px">
                <Icon icon="ep:connection" class="text-[var(--el-color-primary)] text-18px" />
                <span class="text-16px font-600">触发条件配置</span>
              </div>
              <el-select
                v-model="formData.triggerLogic"
                style="width: 200px"
                size="small"
              >
                <el-option label="同时满足以下所有条件时触发" value="all" />
                <el-option label="任意一个条件满足时触发" value="any" />
              </el-select>
            </div>
            <el-button
              type="primary"
              size="small"
              :icon="Plus"
              @click="handleAddTrigger"
            >
              添加触发条件
            </el-button>
          </div>
        </div>

        <div v-if="formData.triggers.length === 0" class="empty-trigger">
          <el-empty description="暂无触发条件，请点击上方按钮添加" :image-size="80" />
        </div>

        <div v-else class="trigger-list" style="padding-left: 5%;">
          <div
            v-for="(trigger, index) in formData.triggers"
            :key="index"
            class="trigger-item mb-16px"
          >
            <div class="trigger-box">
              <div class="trigger-header">
                <span class="trigger-title">触发条件 {{ index + 1 }}</span>
                <el-button
                  type="danger"
                  size="small"
                  text
                  :icon="Delete"
                  @click="handleRemoveTrigger(index)"
                >
                  删除
                </el-button>
              </div>

              <div class="trigger-content">
                <el-row :gutter="20">
                  <el-col :span="12">
                    <el-form-item
                      :label="`触发类型`"
                      :prop="`triggers.${index}.type`"
                      required
                    >
                      <el-select
                        v-model="trigger.type"
                        placeholder="请选择触发类型"
                        style="width: 100%"
                      >
                        <el-option label="设备属性上报" value="device_property" />
                        <el-option label="定时触发" value="timer" />
                        <el-option label="场景触发" value="scene" />
                      </el-select>
                    </el-form-item>
                  </el-col>
                  <el-col :span="12" v-if="trigger.type === 'device_property'">
                      <el-form-item
                        :label="`设备`"
                        :prop="`triggers.${index}.device`"
                        required
                      >
                        <el-select
                          v-model="trigger.device"
                          placeholder="请选择设备"
                          style="width: 100%"
                          filterable
                        >
                          <el-option label="温湿度传感器" value="温湿度传感器" />
                          <!-- TODO: 从接口获取设备列表 -->
                        </el-select>
                      </el-form-item>
                    </el-col>
                </el-row>

                <!-- 设备属性上报的配置 -->
                <template v-if="trigger.type === 'device_property'">
                  <el-form-item
                    label="触发条件"
                    :prop="`triggers.${index}.property`"
                    required
                  >
                    <div class="trigger-condition-inline">
                      <span class="condition-connector">当</span>
                      <el-select
                        v-model="trigger.property"
                        placeholder="请选择属性"
                        style="width: 120px"
                        size="default"
                      >
                        <el-option label="温度" value="温度" />
                        <el-option label="湿度" value="湿度" />
                        <!-- TODO: 根据设备动态加载属性列表 -->
                      </el-select>
                      <el-select
                        v-model="trigger.operator"
                        placeholder="判断"
                        style="width: 100px"
                        size="default"
                      >
                        <el-option label="大于" value="大于" />
                        <el-option label="大于等于" value="大于等于" />
                        <el-option label="小于" value="小于" />
                        <el-option label="小于等于" value="小于等于" />
                        <el-option label="等于" value="等于" />
                        <el-option label="不等于" value="不等于" />
                      </el-select>
                      <el-input-number
                        v-model="trigger.value"
                        placeholder="数值"
                        style="width: 120px"
                        :precision="2"
                        size="default"
                        controls-position="right"
                      />
                    </div>
                  </el-form-item>
                </template>

                <el-form-item
                  :label="`条件描述`"
                  :prop="`triggers.${index}.description`"
                >
                  <el-input
                    v-model="trigger.description"
                    type="textarea"
                    placeholder="请输入条件描述（可选）"
                    :rows="2"
                  />
                </el-form-item>
              </div>
            </div>
          </div>
        </div>
      </div>

      <el-divider />

      <!-- 执行动作配置 -->
      <div class="form-section">
        <div class="section-header">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-12px">
              <div class="flex items-center gap-8px">
                <Icon icon="ep:operation" class="text-[var(--el-color-primary)] text-18px" />
                <span class="text-16px font-600">执行动作配置</span>
              </div>
              <el-select
                v-model="formData.actionLogic"
                style="width: 200px"
                size="small"
              >
                <el-option label="同时执行" value="parallel" />
                <el-option label="顺序执行" value="sequential" />
              </el-select>
            </div>
            <el-button
              type="primary"
              size="small"
              :icon="Plus"
              @click="handleAddAction"
            >
              添加执行动作
            </el-button>
          </div>
        </div>

        <div v-if="formData.actions.length === 0" class="empty-action">
          <el-empty description="暂无执行动作，请点击上方按钮添加" :image-size="80" />
        </div>

        <div v-else class="action-list" style="padding-left: 5%;">
          <div
            v-for="(action, index) in formData.actions"
            :key="index"
            class="action-item mb-16px"
          >
            <div class="action-box">
              <div class="action-header">
                <span class="action-title">执行动作 {{ index + 1 }}</span>
                <el-button
                  type="danger"
                  size="small"
                  text
                  :icon="Delete"
                  @click="handleRemoveAction(index)"
                >
                  删除
                </el-button>
              </div>

              <div class="action-content">
                <el-row :gutter="20">
                  <el-col :span="12">
                    <el-form-item
                      :label="`动作类型`"
                      :prop="`actions.${index}.type`"
                      required
                    >
                      <el-select
                        v-model="action.type"
                        placeholder="请选择动作类型"
                        style="width: 100%"
                      >
                        <el-option label="设备控制" value="device_control" />
                        <el-option label="场景执行" value="scene_execute" />
                        <el-option label="消息通知" value="message_notify" />
                        <el-option label="告警触发" value="alarm_trigger" />
                      </el-select>
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item
                      :label="`动作参数`"
                      :prop="`actions.${index}.params`"
                    >
                      <el-input
                        v-model="action.params"
                        placeholder="请输入动作参数"
                      />
                    </el-form-item>
                  </el-col>
                </el-row>

                <el-form-item
                  :label="`动作描述`"
                  :prop="`actions.${index}.description`"
                >
                  <el-input
                    v-model="action.description"
                    type="textarea"
                    placeholder="请输入动作描述（可选）"
                    :rows="2"
                  />
                </el-form-item>
              </div>
            </div>
          </div>
        </div>
      </div>
    </el-form>

    <template #footer>
      <div style="padding: 5px">
        <el-button type="primary" :loading="formLoading" @click="submitForm">
          确 定
        </el-button>
        <el-button @click="visible = false">取 消</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import { Plus, Delete } from '@element-plus/icons-vue'

defineOptions({ name: 'SceneLinkageDrawer' })

const visible = ref(false)
const drawerTitle = ref('新增场景联动规则')
const formType = ref<'create' | 'update'>('create')
const formLoading = ref(false)

interface TriggerItem {
  type: string
  condition?: string
  device?: string
  property?: string
  operator?: string
  value?: number
  description?: string
}

interface ActionItem {
  type: string
  params: string
  description?: string
}

interface FormData {
  id?: number
  name: string
  status: number
  description?: string
  triggerLogic: 'all' | 'any'
  actionLogic: 'parallel' | 'sequential'
  triggers: TriggerItem[]
  actions: ActionItem[]
}

const formData = ref<FormData>({
  name: '',
  status: 1,
  description: '',
  triggerLogic: 'all',
  actionLogic: 'parallel',
  triggers: [],
  actions: []
})

const formRules = reactive<FormRules>({
  name: [{ required: true, message: '规则名称不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})

const formRef = ref<FormInstance>()

const emit = defineEmits<{
  (e: 'success'): void
}>()

/** 打开抽屉 */
const open = async (type: 'create' | 'update', id?: number) => {
  visible.value = true
  formType.value = type
  drawerTitle.value = type === 'create' ? '新增场景联动规则' : '编辑场景联动规则'
  resetForm()

  if (type === 'update' && id) {
    formLoading.value = true
    try {
      // TODO: 调用接口获取数据
      // const data = await SceneLinkageApi.getSceneLinkageById(id)
      // formData.value = {
      //   id: data.id,
      //   name: data.name,
      //   status: data.status,
      //   description: data.description || '',
      //   triggers: data.triggers || [],
      //   actions: data.actions || []
      // }
    } finally {
      formLoading.value = false
    }
  } else {
    // 新增时默认添加一个触发条件和一个执行动作
    formData.value.triggers.push({
      type: 'device_property',
      device: '温度传感器',
      property: '温度',
      operator: '大于',
      value: 65,
      description: ''
    })
    formData.value.actions.push({
      type: '',
      params: '',
      description: ''
    })
  }
}

defineExpose({ open })

/** 添加触发条件 */
const handleAddTrigger = () => {
  formData.value.triggers.push({
    type: '',
    description: ''
  })
}

/** 删除触发条件 */
const handleRemoveTrigger = (index: number) => {
  formData.value.triggers.splice(index, 1)
}

/** 添加执行动作 */
const handleAddAction = () => {
  formData.value.actions.push({
    type: '',
    params: '',
    description: ''
  })
}

/** 删除执行动作 */
const handleRemoveAction = (index: number) => {
  formData.value.actions.splice(index, 1)
}

/** 提交表单 */
const submitForm = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return

  formLoading.value = true
  try {
    // TODO: 调用接口保存数据
    // if (formType.value === 'update' && formData.value.id) {
    //   await SceneLinkageApi.updateSceneLinkage(formData.value)
    // } else {
    //   await SceneLinkageApi.createSceneLinkage(formData.value)
    // }

    visible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
const resetForm = () => {
  formData.value = {
    name: '',
    status: 1,
    description: '',
    triggerLogic: 'all',
    actionLogic: 'parallel',
    triggers: [],
    actions: []
  }
  formRef.value?.clearValidate()
}
</script>

<style lang="scss" scoped>
.scene-linkage-drawer {
  :deep(.el-drawer__header) {
    margin-bottom: 10px !important;
  }

  .form-section {
    padding: 20px 0;
    padding-bottom: 0;
  }

  .section-header {
    margin-bottom: 20px;
  }

  .empty-trigger,
  .empty-action {
    padding: 40px 0;
    text-align: center;
  }

  .trigger-box,
  .action-box {
    background-color: #f5f7fa;
    border-radius: 4px;
    padding: 16px;
  }

  .trigger-header,
  .action-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;
    padding-bottom: 12px;
    border-bottom: 1px solid #e4e7ed;
  }

  .trigger-title,
  .action-title {
    font-weight: 600;
    font-size: 14px;
    color: var(--el-text-color-primary);
  }

  .trigger-content,
  .action-content {
    padding-top: 0;
  }

  .trigger-condition-inline {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .condition-connector {
    color: var(--el-text-color-regular);
    font-size: 14px;
    white-space: nowrap;
  }
}
</style>

<style lang="scss">
.scene-linkage-drawer {
  .el-drawer__header {
    margin-bottom: 0px !important;
  }
}
</style>