<template>
  <div class="linkage-actions-editor">
    <!-- 动作列表 -->
    <div v-if="modelValue.length > 0" class="action-list">
      <div
        v-for="(action, index) in modelValue"
        :key="index"
        class="action-item"
      >
        <div class="action-header">
          <div class="action-info">
            <el-tag :type="getActionTagType(action.actionType)" size="small">
              {{ getActionTypeLabel(action.actionType) }}
            </el-tag>
            <span class="action-name">{{ action.actionName || getActionTypeLabel(action.actionType) }}</span>
            <span v-if="action.targetDeviceName" class="action-target">
              → {{ action.targetDeviceName }}
            </span>
          </div>
          <div class="action-actions">
            <el-button
              v-if="!disabled"
              link
              type="primary"
              size="small"
              @click="handleEditAction(index)"
            >
              编辑
            </el-button>
            <el-button
              v-if="!disabled"
              link
              type="danger"
              size="small"
              @click="handleRemoveAction(index)"
            >
              删除
            </el-button>
            <el-button
              v-if="!disabled && index > 0"
              link
              size="small"
              @click="handleMoveUp(index)"
            >
              上移
            </el-button>
            <el-button
              v-if="!disabled && index < modelValue.length - 1"
              link
              size="small"
              @click="handleMoveDown(index)"
            >
              下移
            </el-button>
          </div>
        </div>
        <div v-if="action.params" class="action-params">
          <span class="params-label">参数：</span>
          <span class="params-value">{{ formatParams(action.params) }}</span>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <el-empty v-else description="暂无联动动作，请添加" :image-size="60" />

    <!-- 添加动作按钮 -->
    <div v-if="!disabled" class="add-action-bar">
      <el-dropdown trigger="click" @command="handleAddAction">
        <el-button type="primary" plain>
          <el-icon><Plus /></el-icon>
          添加联动动作
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="NOTIFICATION">
              <el-icon><Bell /></el-icon>
              发送通知
            </el-dropdown-item>
            <el-dropdown-item command="DEVICE_CONTROL">
              <el-icon><Setting /></el-icon>
              设备控制
            </el-dropdown-item>
            <el-dropdown-item command="VIDEO_LINKAGE">
              <el-icon><VideoCamera /></el-icon>
              视频联动
            </el-dropdown-item>
            <el-dropdown-item command="ACCESS_CONTROL">
              <el-icon><Key /></el-icon>
              门禁控制
            </el-dropdown-item>
            <el-dropdown-item command="FIRE_CONTROL">
              <el-icon><Warning /></el-icon>
              消防控制
            </el-dropdown-item>
            <el-dropdown-item command="WORK_ORDER">
              <el-icon><Document /></el-icon>
              创建工单
            </el-dropdown-item>
            <el-dropdown-item command="API_CALL">
              <el-icon><Connection /></el-icon>
              调用API
            </el-dropdown-item>
            <el-dropdown-item command="SCRIPT">
              <el-icon><Cpu /></el-icon>
              执行脚本
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>

    <!-- 动作编辑对话框 -->
    <el-dialog
      v-model="actionDialogVisible"
      :title="actionDialogTitle"
      width="600px"
      :close-on-click-modal="false"
      append-to-body
    >
      <el-form
        ref="actionFormRef"
        :model="actionFormData"
        :rules="actionFormRules"
        label-width="100px"
      >
        <el-form-item label="动作类型">
          <el-tag :type="getActionTagType(actionFormData.actionType)">
            {{ getActionTypeLabel(actionFormData.actionType) }}
          </el-tag>
        </el-form-item>

        <el-form-item label="动作名称" prop="actionName">
          <el-input
            v-model="actionFormData.actionName"
            placeholder="请输入动作名称（可选）"
            maxlength="64"
          />
        </el-form-item>

        <!-- 设备控制参数 -->
        <template v-if="actionFormData.actionType === 'DEVICE_CONTROL'">
          <el-form-item label="目标设备" prop="targetDeviceName">
            <el-input
              v-model="actionFormData.targetDeviceName"
              placeholder="请输入目标设备名称"
            />
          </el-form-item>
          <el-form-item label="控制动作" prop="params.action">
            <el-select v-model="actionFormData.params.action" placeholder="请选择控制动作" style="width: 100%">
              <el-option label="启动" value="START" />
              <el-option label="停止" value="STOP" />
              <el-option label="开启" value="OPEN" />
              <el-option label="关闭" value="CLOSE" />
              <el-option label="调节" value="ADJUST" />
            </el-select>
          </el-form-item>
          <el-form-item v-if="actionFormData.params.action === 'ADJUST'" label="调节参数">
            <el-input v-model="actionFormData.params.value" placeholder="请输入调节参数值" />
          </el-form-item>
        </template>

        <!-- 通知参数 -->
        <template v-if="actionFormData.actionType === 'NOTIFICATION'">
          <el-form-item label="通知方式" prop="params.channel">
            <el-checkbox-group v-model="actionFormData.params.channels">
              <el-checkbox label="SYSTEM">系统消息</el-checkbox>
              <el-checkbox label="SMS">短信</el-checkbox>
              <el-checkbox label="EMAIL">邮件</el-checkbox>
              <el-checkbox label="WECHAT">微信</el-checkbox>
            </el-checkbox-group>
          </el-form-item>
          <el-form-item label="通知内容" prop="params.content">
            <el-input
              v-model="actionFormData.params.content"
              type="textarea"
              :rows="3"
              placeholder="请输入通知内容，支持变量：${alarmContent}、${deviceName}、${locationName}"
            />
          </el-form-item>
        </template>

        <!-- 视频联动参数 -->
        <template v-if="actionFormData.actionType === 'VIDEO_LINKAGE'">
          <el-form-item label="摄像头" prop="targetDeviceName">
            <el-input
              v-model="actionFormData.targetDeviceName"
              placeholder="请输入摄像头名称或编号"
            />
          </el-form-item>
          <el-form-item label="联动动作" prop="params.action">
            <el-select v-model="actionFormData.params.action" placeholder="请选择联动动作" style="width: 100%">
              <el-option label="弹出画面" value="POPUP" />
              <el-option label="开始录像" value="RECORD" />
              <el-option label="抓拍图片" value="CAPTURE" />
              <el-option label="云台转向" value="PTZ" />
            </el-select>
          </el-form-item>
        </template>

        <!-- 门禁控制参数 -->
        <template v-if="actionFormData.actionType === 'ACCESS_CONTROL'">
          <el-form-item label="门禁设备" prop="targetDeviceName">
            <el-input
              v-model="actionFormData.targetDeviceName"
              placeholder="请输入门禁设备名称"
            />
          </el-form-item>
          <el-form-item label="控制动作" prop="params.action">
            <el-select v-model="actionFormData.params.action" placeholder="请选择控制动作" style="width: 100%">
              <el-option label="开门" value="OPEN" />
              <el-option label="关门" value="CLOSE" />
              <el-option label="锁定" value="LOCK" />
              <el-option label="解锁" value="UNLOCK" />
            </el-select>
          </el-form-item>
        </template>

        <!-- 消防控制参数 -->
        <template v-if="actionFormData.actionType === 'FIRE_CONTROL'">
          <el-form-item label="消防设备" prop="targetDeviceName">
            <el-input
              v-model="actionFormData.targetDeviceName"
              placeholder="请输入消防设备名称"
            />
          </el-form-item>
          <el-form-item label="控制动作" prop="params.action">
            <el-select v-model="actionFormData.params.action" placeholder="请选择控制动作" style="width: 100%">
              <el-option label="启动喷淋" value="START_SPRINKLER" />
              <el-option label="启动排烟" value="START_EXHAUST" />
              <el-option label="启动声光报警" value="START_ALARM" />
              <el-option label="关闭阀门" value="CLOSE_VALVE" />
            </el-select>
          </el-form-item>
        </template>

        <!-- 工单参数 -->
        <template v-if="actionFormData.actionType === 'WORK_ORDER'">
          <el-form-item label="工单类型" prop="params.orderType">
            <el-select v-model="actionFormData.params.orderType" placeholder="请选择工单类型" style="width: 100%">
              <el-option label="维修工单" value="REPAIR" />
              <el-option label="巡检工单" value="INSPECTION" />
              <el-option label="应急工单" value="EMERGENCY" />
            </el-select>
          </el-form-item>
          <el-form-item label="工单标题" prop="params.title">
            <el-input
              v-model="actionFormData.params.title"
              placeholder="请输入工单标题，支持变量：${alarmContent}"
            />
          </el-form-item>
        </template>

        <!-- API调用参数 -->
        <template v-if="actionFormData.actionType === 'API_CALL'">
          <el-form-item label="请求地址" prop="params.url">
            <el-input
              v-model="actionFormData.params.url"
              placeholder="请输入API地址"
            />
          </el-form-item>
          <el-form-item label="请求方法" prop="params.method">
            <el-select v-model="actionFormData.params.method" placeholder="请选择请求方法" style="width: 100%">
              <el-option label="GET" value="GET" />
              <el-option label="POST" value="POST" />
              <el-option label="PUT" value="PUT" />
              <el-option label="DELETE" value="DELETE" />
            </el-select>
          </el-form-item>
          <el-form-item label="请求参数" prop="params.body">
            <el-input
              v-model="actionFormData.params.body"
              type="textarea"
              :rows="3"
              placeholder="请输入请求参数（JSON格式）"
            />
          </el-form-item>
        </template>

        <!-- 脚本参数 -->
        <template v-if="actionFormData.actionType === 'SCRIPT'">
          <el-form-item label="脚本类型" prop="params.scriptType">
            <el-select v-model="actionFormData.params.scriptType" placeholder="请选择脚本类型" style="width: 100%">
              <el-option label="Shell" value="SHELL" />
              <el-option label="Python" value="PYTHON" />
              <el-option label="JavaScript" value="JAVASCRIPT" />
            </el-select>
          </el-form-item>
          <el-form-item label="脚本内容" prop="params.script">
            <el-input
              v-model="actionFormData.params.script"
              type="textarea"
              :rows="5"
              placeholder="请输入脚本内容"
            />
          </el-form-item>
        </template>

        <el-form-item label="启用状态" prop="enabled">
          <el-switch
            v-model="actionFormData.enabled"
            active-text="启用"
            inactive-text="禁用"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="actionDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveAction">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { Plus, Bell, Setting, VideoCamera, Key, Warning, Document, Connection, Cpu } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { LinkageActionConfig } from '@/api/alarm/types'

defineOptions({ name: 'LinkageActionsEditor' })

const props = defineProps<{
  modelValue: LinkageActionConfig[]
  disabled?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: LinkageActionConfig[]): void
}>()

// ======================= 状态定义 =======================

const actionDialogVisible = ref(false)
const editingIndex = ref(-1)
const actionFormRef = ref()

const actionFormData = reactive<LinkageActionConfig & { params: Record<string, any> }>({
  actionType: '',
  actionName: '',
  targetDeviceId: undefined,
  targetDeviceName: '',
  params: {},
  order: 0,
  enabled: true
})

const actionFormRules = {
  actionName: [
    { max: 64, message: '动作名称长度不能超过64个字符', trigger: 'blur' }
  ]
}

// ======================= 计算属性 =======================

const actionDialogTitle = computed(() => {
  return editingIndex.value >= 0 ? '编辑联动动作' : '添加联动动作'
})

// ======================= 方法定义 =======================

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
    NOTIFICATION: '发送通知',
    WORK_ORDER: '创建工单',
    DEVICE_CONTROL: '设备控制',
    VIDEO_LINKAGE: '视频联动',
    ACCESS_CONTROL: '门禁控制',
    FIRE_CONTROL: '消防控制',
    SCRIPT: '执行脚本',
    API_CALL: '调用API'
  }
  return labelMap[actionType] || actionType
}

/** 格式化参数显示 */
const formatParams = (params: Record<string, any>) => {
  if (!params) return ''
  const entries = Object.entries(params).filter(([_, v]) => v !== undefined && v !== '')
  if (entries.length === 0) return ''
  return entries.map(([k, v]) => {
    if (Array.isArray(v)) return `${k}: ${v.join(', ')}`
    return `${k}: ${v}`
  }).join('; ')
}

/** 重置动作表单 */
const resetActionForm = () => {
  actionFormData.actionType = ''
  actionFormData.actionName = ''
  actionFormData.targetDeviceId = undefined
  actionFormData.targetDeviceName = ''
  actionFormData.params = {}
  actionFormData.order = 0
  actionFormData.enabled = true
  editingIndex.value = -1
}

/** 添加动作 */
const handleAddAction = (actionType: string) => {
  resetActionForm()
  actionFormData.actionType = actionType
  actionFormData.order = props.modelValue.length
  
  // 初始化默认参数
  if (actionType === 'NOTIFICATION') {
    actionFormData.params = { channels: ['SYSTEM'], content: '' }
  } else if (actionType === 'API_CALL') {
    actionFormData.params = { method: 'POST', url: '', body: '' }
  } else {
    actionFormData.params = { action: '' }
  }
  
  actionDialogVisible.value = true
}

/** 编辑动作 */
const handleEditAction = (index: number) => {
  const action = props.modelValue[index]
  editingIndex.value = index
  
  actionFormData.actionType = action.actionType
  actionFormData.actionName = action.actionName || ''
  actionFormData.targetDeviceId = action.targetDeviceId
  actionFormData.targetDeviceName = action.targetDeviceName || ''
  actionFormData.params = { ...(action.params || {}) }
  actionFormData.order = action.order || index
  actionFormData.enabled = action.enabled !== false
  
  actionDialogVisible.value = true
}

/** 删除动作 */
const handleRemoveAction = async (index: number) => {
  try {
    await ElMessageBox.confirm('确定要删除该联动动作吗？', '删除确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    const newList = [...props.modelValue]
    newList.splice(index, 1)
    // 重新排序
    newList.forEach((item, i) => {
      item.order = i
    })
    emit('update:modelValue', newList)
  } catch {
    // 取消删除
  }
}

/** 上移动作 */
const handleMoveUp = (index: number) => {
  if (index <= 0) return
  const newList = [...props.modelValue]
  const temp = newList[index]
  newList[index] = newList[index - 1]
  newList[index - 1] = temp
  // 更新顺序
  newList.forEach((item, i) => {
    item.order = i
  })
  emit('update:modelValue', newList)
}

/** 下移动作 */
const handleMoveDown = (index: number) => {
  if (index >= props.modelValue.length - 1) return
  const newList = [...props.modelValue]
  const temp = newList[index]
  newList[index] = newList[index + 1]
  newList[index + 1] = temp
  // 更新顺序
  newList.forEach((item, i) => {
    item.order = i
  })
  emit('update:modelValue', newList)
}

/** 保存动作 */
const handleSaveAction = async () => {
  try {
    await actionFormRef.value?.validate()
    
    const action: LinkageActionConfig = {
      actionType: actionFormData.actionType,
      actionName: actionFormData.actionName || undefined,
      targetDeviceId: actionFormData.targetDeviceId,
      targetDeviceName: actionFormData.targetDeviceName || undefined,
      params: { ...actionFormData.params },
      order: actionFormData.order,
      enabled: actionFormData.enabled
    }
    
    const newList = [...props.modelValue]
    
    if (editingIndex.value >= 0) {
      // 编辑模式
      newList[editingIndex.value] = action
    } else {
      // 新增模式
      newList.push(action)
    }
    
    emit('update:modelValue', newList)
    actionDialogVisible.value = false
    ElMessage.success(editingIndex.value >= 0 ? '修改成功' : '添加成功')
  } catch (error) {
    // 验证失败
  }
}
</script>

<style lang="scss" scoped>
.linkage-actions-editor {
  width: 100%;
}

.action-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 16px;
}

.action-item {
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  padding: 12px;
  background-color: #fafafa;
  
  &:hover {
    border-color: #409eff;
    background-color: #f5f7fa;
  }
}

.action-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.action-info {
  display: flex;
  align-items: center;
  gap: 8px;
  
  .action-name {
    font-weight: 500;
    color: #303133;
  }
  
  .action-target {
    color: #606266;
    font-size: 13px;
  }
}

.action-actions {
  display: flex;
  gap: 4px;
}

.action-params {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed #e4e7ed;
  font-size: 12px;
  color: #909399;
  
  .params-label {
    color: #606266;
  }
}

.add-action-bar {
  display: flex;
  justify-content: center;
  padding: 16px 0;
  border: 1px dashed #dcdfe6;
  border-radius: 4px;
  background-color: #fafafa;
  
  &:hover {
    border-color: #409eff;
  }
}
</style>
