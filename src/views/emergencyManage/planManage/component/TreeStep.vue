<template>
    <div class="tree-step-container" @click="handleContainerClick">
        <div class="treeHeader">
            <div class="treeTitle" v-if="treeData.stepStage != 1">
              {{treeData?.stepTitle ?? ''}}
                <!-- {{ romanLevels[index] }}级响应 -->
            </div>
            <div  style="display: flex;justify-content: center;align-items: center;color: #67C23A;cursor: pointer;">
                <img :src="expandRightIcon" v-if="isActive&&treeData.stepStage != 1" @click="changeActive('left')" style="width: 12px;height: 12px;margin-right: 10px;margin-top: 2px; vertical-align:middle;" />
                <img :src="expandLeftIcon" v-if="!isActive&&treeData.stepStage != 1" @click="changeActive('right')" style="width: 12px;height: 12px;margin-right: 10px;margin-top: 2px; vertical-align:middle;" />
                <!-- 复制 -->
                <img :src="copyIcon" v-if="isActive && isEditMode && treeData.stepStage == 2" @click.stop="handleCopyFromOtherLevel" style="width: 12px;height: 12px;margin-right: 10px;margin-top: 2px; vertical-align:middle;cursor: pointer;" />
                <!-- <img :src="addIcon" v-if="isActive && isEditMode && treeData" @click="addRootStep(treeData)" style="width: 12px;height: 12px;margin-right: 10px;margin-top: 2px; vertical-align:middle;" /> -->
                <img :src="deleteIcon" v-if="isActive && isEditMode&&treeData.stepStage != 1" @click="deleteResLevel" style="width: 12px;height: 12px;margin-right: 5px;margin-top: 2px; vertical-align:middle;" />
            </div>
        </div>

        <StepItem :isExpand="isActive" :data="treeData?.children ?? []" :isEditMode="isEditMode" :planId="planId" :planLevel="planLevel" :planCategoryId="props.planCategoryId" :rootTreeData="treeData" :isFirstLevel="true" @edit-step="editStep" @delete-step="deleteStep" @add-step="addStep" @form-select="handleFormSelect" @add-root-step="addRootStep" @step-order-change="handleStepOrderChange"/>

        <el-dialog
            v-model="showEditDialog"
            :title="'编制步骤'"
            width="600px"
            :close-on-click-modal="false"
            @close="closeEditDialog"
            top="3%"
        >
            <el-form ref="formRef" :model="editingStep" :rules="rules" label-width="100px">
                <el-form-item label="标题" prop="stepTitle">
                    <el-input v-model="editingStep.stepTitle" type="text" placeholder="点击添加标题" />
                </el-form-item>
                <!-- <el-form-item label="阶段选择" prop="stepStage" >
                      <el-select v-model="editingStep.stepStage" placeholder="请选择"   :disabled="isStageLocked">
                        <template v-for="item in getIntDictOptions(DICT_TYPE.PHASE_CATEGORY)" :key="item.value" >
                            <el-option :label="item.label" :value="item.value"/>
                        </template>
                    </el-select>
                </el-form-item> -->
                <el-row :gutter="16">
                    <el-col :span="13">
                        <el-form-item label="负责人" prop="responsibleUserId">
                            <el-select 
                                v-model="editingStep.responsibleUserId" 
                                placeholder="请选择负责人" 
                                clearable
                                filterable
                                remote
                                reserve-keyword
                                :remote-method="searchUser"
                                :loading="userLoading"
                                @change="handleResponsibleUserChange"
                                style="width: 100%;"
                            >
                                <el-option
                                    v-for="item in userList"
                                    :key="item.id"
                                    :label="item.nickname || item.username"
                                    :value="item.id"
                                />
                            </el-select>
                        </el-form-item>
                    </el-col>
                    <!-- <el-col :span="12">
                        <el-form-item label="排序" prop="stepOrder" >
                            <el-input-number 
                                v-model="editingStep.stepOrder" 
                                :min="1" 
                                :max="100" 
                                placeholder="请输入" 
                                style="width: 100%;"
                            />
                        </el-form-item>
                    </el-col> -->
                </el-row>
                <el-form-item label="指令">
                  <template #label>
                    <div style="display: flex; align-items: center;">
                      <span>指令</span>
                      <el-tooltip content="进行到该步骤时，需要执行的命令" placement="top"> <el-icon><QuestionFilled /></el-icon> </el-tooltip>
                    </div>
                  </template>
                    <div style="width: 100%;">
                        <!-- 已选指令标签显示 -->
                        <!-- <div v-if="editingStep.commands && editingStep.commands.length > 0" style="margin-bottom: 12px;">
                            <el-tag
                                v-for="(command, index) in editingStep.commands"
                                :key="command.id || index"
                                closable
                                @close="removeCommand(index)"
                                style="margin-right: 8px; margin-bottom: 8px;"
                            >
                                {{ command.name }}
                            </el-tag>
                        </div> -->
                        <!-- 指令列表 -->
                        <div v-loading="commandLoading" style="border: 1px solid #dcdfe6; border-radius: 4px; padding: 0px 10px; max-height: 300px; overflow-y: auto;">
                            <div
                                v-for="category in commandCategoryOptions"
                                :key="category.value"
                                style="margin-bottom: 0px;"
                            >
                                <div style="font-weight: 500; margin-bottom: 0px; color: #303133;">
                                    {{ category.label }}
                                </div>
                                <div style="padding-left: 12px;display: flex;flex-wrap: wrap;">
                                    <div
                                        v-for="command in (commandsByCategoryMap[category.value] || [])"
                                        :key="command.id"
                                        style="margin-bottom: 4px;margin-right: 12px;"
                                    >
                                        <el-checkbox
                                        size="small"
                                            :model-value="isCommandSelected(command.id)"
                                            @change="(checked) => toggleCommandSelection(command, checked)"
                                        >
                                            {{ command.name }}
                                        </el-checkbox>
                                    </div>
                                    <div v-if="!commandsByCategoryMap[category.value] || commandsByCategoryMap[category.value].length === 0" style="color: #909399; font-size: 12px; padding: 8px 0;">
                                        暂无指令
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </el-form-item>
                <el-form-item label="时限" prop="timeLimit">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <el-input-number 
                            v-model="editingStep.timeLimit" 
                            :min="1" 
                            placeholder="请输入" 
                            style="flex: 1;width: 80%;"
                            :precision="0"
                            @blur="handleTimeLimitBlur"
                        />
                        <span style="color: #909399; white-space: nowrap;">分钟</span>
                    </div>
                    <div style="margin-top: 8px; display: flex; gap: 8px; flex-wrap: wrap;">
                        <el-button size="small" @click="setTimeLimit(30)">30分钟</el-button>
                        <el-button size="small" @click="setTimeLimit(60)">60分钟</el-button>
                        <el-button size="small" @click="setTimeLimit(720)">12小时</el-button>
                        <el-button size="small" @click="setTimeLimit(1440)">24小时</el-button>
                    </div>
                </el-form-item>
                <el-form-item label="描述" prop="stepDescription">
                    <div style="width: 100%;">
                        <div style="display: flex; justify-content: flex-end; margin-bottom: 8px;">
                            <el-button-group>
                                <el-button 
                                    :type="!useRichText ? 'primary' : 'default'" 
                                    size="small"
                                    @click="switchToTextarea"
                                >
                                    多行文本
                                </el-button>
                                <el-button 
                                    :type="useRichText ? 'primary' : 'default'" 
                                    size="small"
                                    @click="useRichText = true"
                                >
                                    富文本
                                </el-button>
                            </el-button-group>
                        </div>
                        <el-input 
                            v-if="!useRichText"
                            v-model="editingStep.stepDescription" 
                            type="textarea"
                            :rows="6"
                            placeholder="点击添加步骤描述"
                        />
                        <Editor 
                            v-else
                            v-model="editingStep.stepDescription" 
                            height="20vh"
                            :toolbar-config="simpleToolbarConfig"
                            :editor-config="{ placeholder: '点击添加步骤描述' }"
                        />
                    </div>
                </el-form-item>
            </el-form>
            <template #footer>
                <span class="dialog-footer">
                    <el-button @click="closeEditDialog">取消</el-button>
                    <el-button type="primary" @click="saveStep">保存</el-button>
                </span>
            </template>
        </el-dialog>
        <!-- 复制到其他响应级别对话框 -->
        <el-dialog
            v-model="showCopyDialog"
            title="复制响应流程"
            width="400px"
            :close-on-click-modal="false"
        >
            <el-form label-width="120px">
                <el-form-item label="选择响应级别">
                    <el-select 
                        v-model="targetPlanLevel" 
                        placeholder="请选择"
                        style="width: 100%;"
                    >
                        <el-option
                            v-for="level in availablePlanLevels"
                            :key="level.value"
                            :label="`${level.label}级响应`"
                            :value="level.value"
                        />
                    </el-select>
                </el-form-item>
            </el-form>
            <template #footer>
                <span class="dialog-footer">
                    <el-button @click="showCopyDialog = false">取消</el-button>
                    <el-button type="primary" @click="confirmCopyToOtherLevel" :loading="copyLoading">确定</el-button>
                </span>
            </template>
        </el-dialog>
        <div v-if="showDeleteConfirm" class="delete-confirm-overlay" @click.self="closeDeleteConfirm">
            <div class="delete-confirm">
                <h3>确认删除</h3>
                <p>确定要删除 "{{ deletingStep.stepTitle }}" 吗？</p>
                <p v-if="deletingStep.children && deletingStep.children.length > 0">删除后，该步骤下的所有子步骤将一并删除</p>
                <div class="dialog-actions">
                    <el-button @click="closeDeleteConfirm" class="cancel-btn">取消</el-button>
                    <el-button @click="confirmDeleteStep" class="delete-btn">删除</el-button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, defineProps, defineEmits, watch } from 'vue';
import StepItem from './StepItem.vue';
import {ElMessageBox,ElMessage  } from 'element-plus'
import { Pointer, QuestionFilled, Plus } from '@element-plus/icons-vue'
import addIcon from '@/assets/imgs/add-icon.svg'
import deleteIcon from '@/assets/imgs/delete-icon.svg'
import expandLeftIcon from '@/assets/imgs/expand-left-icon.svg'
import expandRightIcon from '@/assets/imgs/expand-right-icon.svg'
import copyIcon from '@/assets/imgs/copy.svg'
import { createStep, updateStep,getStepTree, deleteStep as deleteStepApi } from '@/api/emergency/step'
import { DICT_TYPE, getIntDictOptions, getStrDictOptions } from '@/utils/dict'
import * as UserApi from '@/api/system/user'
import { getCommandTemplateListByCategory } from '@/api/emergency/command'
import { Editor } from '@/components/Editor'

const message = useMessage() // 消息弹窗
const props  = defineProps({
    treeData: {
        type: Object,
        required: true
    },
    index: {
        type: Number,
        required: true
    },
    isActive:{
        type: Boolean,
    },
    isEditMode:{
        type: Boolean,
        default: false
    },
    planId: {
      type: [Number, String],
      default: undefined
    },
    planLevel: {
      type: [String, Number],
      default: undefined
    },
    planCategoryId: {
      type: [Number, String],
      default: undefined
    }
})
// 定义 emits
const emit = defineEmits([
  'update-tree-data',
  'change-active'
])
const romanLevels = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

// 可用的响应级别选项（从当前预案的响应流程根节点中获取）
const availablePlanLevels = ref([]);

// 设置可用的响应级别，来源于当前预案的响应阶段根节点
const loadAvailablePlanLevels = async () => {
  if (!props.planId) {
    availablePlanLevels.value = [];
    return;
  }

  const treeData = await getStepTree({ planId: props.planId });
  console.log('treeData:', treeData);
  const list = Array.isArray(treeData) ? treeData : (treeData?.list || []);

  const roots = list.filter(node => {
    const isResponseStage = Number(node.stepStage) == 2;
    const isRoot = !node.parentId || node.parentId === 0;
    const notCurrent = String(node.planLevel) !== String(props.planLevel);
    return isResponseStage && isRoot && notCurrent;
  });
console.log('roots:', roots);
  // 去重并映射展示
  const seen = new Set();
  availablePlanLevels.value = roots
    .filter(r => {
      if (!r.planLevel) return false;
      const key = String(r.planLevel);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map(r => {
      const key = String(r.planLevel);
      // 如果 planLevel 是数字，转成罗马展示
      const num = Number(key);
      const label = !isNaN(num) && num >= 1 && num <= romanLevels.length ? romanLevels[num - 1] : key;
      return { value: key, label };
    });
};

// 辅助函数：将负责人类字段转换为null（如果是数组或无效值）
const normalizeResponsibleField = (value) => {
  // 如果是数组（包括空数组），返回null
  if (Array.isArray(value)) {
    return null;
  }
  // 如果是有效的数字，返回该数字
  if (typeof value === 'number' && !isNaN(value) && value > 0) {
    return value;
  }
  // 如果是字符串形式的数字，转换为数字
  if (typeof value === 'string' && value.trim() !== '' && !isNaN(Number(value)) && Number(value) > 0) {
    return Number(value);
  }
  // 其他情况返回null
  return null;
};

// 简化的工具栏配置，隐藏一些不需要的工具
const simpleToolbarConfig = {
  excludeKeys: [
    'group-video',        // 视频
    'group-more-style',  // 更多样式
    'codeBlock',         // 代码块
    // 'divider',          // 分割线
    'group-justify',    // 对齐方式
    // 'group-indent',     // 缩进
    'todo',             // 待办事项
    'fullScreen',       // 全屏
    'emotion',            //表情
    'blockquote',       //引用
  ]
};

const rules = {
  stepTitle: [
    { required: true, message: '请输入步骤标题', trigger: 'blur' },
    { min: 1, max: 20, message: '长度在 1 到 20 个字符', trigger: 'blur' }
  ],
  stepStage: [
    { required: true, message: '请选择步骤阶段', trigger: 'change' }
  ],
  // stepDescription: [
  //   { required: true, message: '请输入步骤描述', trigger: 'blur' }
  // ],
  timeLimit: [
    { 
      validator: (rule, value, callback) => {
        if (value === null || value === undefined || value === '') {
          // 非必填，允许为空
          callback()
        } else {
          const numValue = Number(value)
          if (isNaN(numValue)) {
            callback(new Error('时限必须是数字'))
          } else if (numValue < 1 || numValue > 1440) {
            callback(new Error('时限范围必须在1-1440分钟之间'))
          } else {
            callback()
          }
        }
      },
      trigger: 'blur'
    }
  ]
}

const showEditDialog = ref(false);
const showDeleteConfirm = ref(false);
const showCopyDialog = ref(false);
const targetPlanLevel = ref('');
const copyLoading = ref(false);
const isAddingChild = ref(false);
const isAddingRoot = ref(false); // 标识是否正在添加根节点

const parentStep = ref(null);

const editingStep = ref({});
const deletingStep = ref({});
const isStageLocked = ref(false); // 子节点阶段保持与父节点一致
const useRichText = ref(false); // 是否使用富文本编辑器

const stageOptions = [
  { title: '预警阶段' },
  { title: '响应阶段' },
  { title: '结束阶段' }
];

// 负责人相关数据
const userList = ref([]); // 用户列表
const userLoading = ref(false); // 用户加载状态

// 搜索用户（支持分页和过滤）
const searchUser = async (query = '') => {
  userLoading.value = true;
  try {
    const params = {
      pageNo: 1,
      pageSize: 20
    };
    if (query) {
      params.nickname = query;
    }
    const data = await UserApi.getUserPage(params);
    userList.value = data.list || [];
  } catch (error) {
    console.error('搜索用户失败', error);
    userList.value = [];
  } finally {
    userLoading.value = false;
  }
};

// 处理负责人用户选择变化
const handleResponsibleUserChange = (userId) => {
  if (userId) {
    // 找到选中的用户
    const selectedUser = userList.value.find(u => u.id === userId);
    if (selectedUser) {
      // 自动设置三个字段
      editingStep.value.responsibleUserId = selectedUser.id;
      editingStep.value.responsibleDeptId = selectedUser.deptId;
      // postIds 可能是数组，取第一个
      editingStep.value.responsiblePostId = Array.isArray(selectedUser.postIds) && selectedUser.postIds.length > 0 
        ? selectedUser.postIds[0] 
        : (selectedUser.postIds || undefined);
    }
  } else {
    // 清空时，同时清空三个字段
    editingStep.value.responsibleUserId = undefined;
    editingStep.value.responsibleDeptId = undefined;
    editingStep.value.responsiblePostId = undefined;
  }
};

// 设置时限快捷选择
const setTimeLimit = (minutes) => {
  editingStep.value.timeLimit = minutes;
  // 触发表单验证
  if (formRef.value) {
    formRef.value.validateField('timeLimit');
  }
};

// 处理时限失去焦点事件 - 只在失去焦点时提醒
const handleTimeLimitBlur = () => {
  if (editingStep.value.timeLimit !== undefined && editingStep.value.timeLimit !== null) {
    const timeLimit = Number(editingStep.value.timeLimit);
    if (!isNaN(timeLimit) && (timeLimit < 1 || timeLimit > 1440)) {
      message.warning('时限范围必须在1分钟-24小时之间');
      // 如果超出范围，自动修正到边界值
      if (timeLimit < 1) {
        editingStep.value.timeLimit = 1;
      } else if (timeLimit > 1440) {
        editingStep.value.timeLimit = 1440;
      }
    }
  }
  // 触发表单验证
  if (formRef.value) {
    formRef.value.validateField('timeLimit');
  }
};

// 验证时限范围（用于其他场景，如快捷选择）
const validateTimeLimit = () => {
  if (editingStep.value.timeLimit !== undefined && editingStep.value.timeLimit !== null) {
    const timeLimit = Number(editingStep.value.timeLimit);
    if (isNaN(timeLimit)) {
      message.warning('时限必须是数字');
      editingStep.value.timeLimit = undefined;
      return;
    }
    if (timeLimit < 1 || timeLimit > 1440) {
      message.warning('时限范围必须在1分钟-24小时之间');
      // 如果超出范围，自动修正到边界值
      if (timeLimit < 1) {
        editingStep.value.timeLimit = 1;
      } else if (timeLimit > 1440) {
        editingStep.value.timeLimit = 1440;
      }
    }
  }
  // 触发表单验证
  if (formRef.value) {
    formRef.value.validateField('timeLimit');
  }
};

const handleFormSelect = async (result) => {
  // 获取节点ID
  const nodeId = result.data.id;
  
  try {
    // 查找节点以获取完整信息
    const node = findNodeById(props.treeData || [], nodeId);
    if (!node) {
      ElMessage.warning('未找到对应节点');
      return;
    }
    
    // 构建更新数据，包含configFields
    const payload = {
      id: node.id,
      planId: props.planId,
      planLevel: props.planLevel ,
      parentId: node.parentId || 0,
      stepOrder: node.stepOrder || 1,
      stepTitle: node.stepTitle,
      stepStage: node.stepStage || '',
      stepDescription: node.stepDescription,
      responsiblePostId: normalizeResponsibleField(node.responsiblePostId),
      responsibleDeptId: normalizeResponsibleField(node.responsibleDeptId),
      responsibleUserId: normalizeResponsibleField(node.responsibleUserId),
      timeLimit: node.timeLimit !== undefined && node.timeLimit !== null ? Number(node.timeLimit) : undefined,
      configFields: result.form
    };
    
    // 调用更新接口
    await updateStep(payload);
    ElMessage.success('更新表单配置成功');
    
    // 刷新树数据
    await refreshTreeData();
  } catch (error) {
    console.error('更新表单配置失败', error);
    ElMessage.error('操作失败，请稍后重试');
  }
};
// 新增：添加根步骤的方法
const addRootStep = async (item) => {
  console.log('新增根步骤item:', item);
  if (!props.planId) {
    ElMessage.warning('请先创建并保存预案后再添加步骤');
    return;
  }
  if (!item) {
    ElMessage.warning('数据不存在，无法添加步骤');
    return;
  }
  isAddingChild.value = false;
  // isAddingRoot.value = false; // 正在添加根节点
  parentStep.value = null;
  isStageLocked.value = true;
  useRichText.value = false; // 新增时默认使用多行文本框
  // 计算同级节点数量，stepOrder = 同级节点数量 + 1
  const siblingCount = item.children ? item.children.length : 0;
  const stepOrder = siblingCount + 1;
  editingStep.value = {
    id: '', // 新增节点没有ID
    stepTitle: '',
    planId: props.planId,
    parentId: item.id, // 根节点的parentId为0
    stepStage: Number(item?.stepStage),
    // 优先从父节点继承 planLevel，如果没有则使用 props.planLevel
    planLevel: item.planLevel || props.planLevel || '',
    level: item.level + 1, // 根节点层级为1
    children: [],
    stepOrder: stepOrder,
    responsibleUserId: undefined,
    responsibleDeptId: undefined,
    responsiblePostId: undefined,
    timeLimit: undefined,
    commands: []
  };
  showEditDialog.value = true;
  // 加载用户列表
  searchUser('');
  // 加载指令列表
  await loadCommands();
};

const deleteResLevel = () => {
    ElMessageBox.confirm('确定要删除吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }).then(() => {
        emit('update-tree-data', {data: [],index: props.index});
        ElMessage.success('删除成功');
    }).catch(() => {
      console.log('取消删除');
    });
}
// 检测值是否为富文本（HTML）
const isRichText = (value) => {
  if (!value || typeof value !== 'string') {
    return false;
  }
  // 检测是否包含HTML标签
  const htmlTagRegex = /<\/?[a-z][\s\S]*>/i;
  return htmlTagRegex.test(value);
};

// 去除HTML标签，只保留纯文本
const stripHtmlTags = (html) => {
  if (!html || typeof html !== 'string') {
    return '';
  }
  // 创建一个临时DOM元素来解析HTML
  const tmp = document.createElement('DIV');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
};

// 切换到多行文本模式
const switchToTextarea = async () => {
  const currentValue = editingStep.value.stepDescription || '';
  
  // 如果当前内容包含HTML标签（富文本），需要提示用户
  if (isRichText(currentValue)) {
    try {
      await ElMessageBox.confirm(
        '切换为多行文本将清除所有样式（如字体、颜色等），是否继续？',
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      );
      // 用户确认后，清除HTML标签，只保留纯文本
      editingStep.value.stepDescription = stripHtmlTags(currentValue);
      useRichText.value = false;
    } catch {
      // 用户取消，不做任何操作
      return;
    }
  } else {
    // 如果不包含HTML标签，直接切换
    useRichText.value = false;
  }
};

// 编辑步骤
const editStep = async (item) => {
    editingStep.value = { 
      ...item, 
      planId: props.planId,
      stepStage:Number(item.stepStage) || '',
      responsibleUserId: item.responsibleUserId || undefined,
      responsibleDeptId: item.responsibleDeptId || undefined,
      responsiblePostId: item.responsiblePostId || undefined,
      timeLimit: item.timeLimit !== undefined && item.timeLimit !== null ? Number(item.timeLimit) : undefined,
      commandIdList: item.commandIdList || []
    }; 
    // 检测描述字段是否为富文本
    useRichText.value = isRichText(item.stepDescription);
    isStageLocked.value = true;
    showEditDialog.value = true;
    // 加载用户列表
    await searchUser('');
    // 加载指令列表
    await loadCommands();
    // 如果已有选中的用户，需要确保该用户在列表中
    if (item.responsibleUserId) {
      const selectedUser = userList.value.find(u => u.id === item.responsibleUserId);
      if (!selectedUser) {
        // 如果不在列表中，尝试获取用户详情
        try {
          // 确保 userId 是 number 类型
          const userId = Number(item.responsibleUserId);
          if (!isNaN(userId) && userId > 0) {
            const res = await UserApi.getUser(userId);
            if (res) {
              userList.value.unshift(res);
            }
          }
        } catch (error) {
          console.error('获取用户详情失败', error);
        }
      }
    }
};
// 展开收起
const changeActive = (direction) => {
  emit('change-active', { index: props.index, direction });
    
};

// 处理容器点击事件，点击任何元素都展开树
const handleContainerClick = (event) => {
  // 如果点击的是按钮、图标等交互元素，不处理（它们有自己的点击事件）
  const target = event.target;
  if (target.tagName === 'IMG' || target.tagName === 'BUTTON' || target.closest('button') || target.closest('.el-dialog') || target.closest('.delete-confirm-overlay')) {
    return;
  }
  
  // 如果树是折叠状态，则展开
  if (!props.isActive) {
    changeActive('right');
  }
};


// 删除步骤
const deleteStep = (item) => {
    deletingStep.value = { ...item };
    showDeleteConfirm.value = true;
};

// 新增步骤
const addStep = async (item) => {
console.log('item:', item);
    if (!props.planId) {
      ElMessage.warning('请先创建并保存预案后再添加步骤');
      return;
    }
    isAddingChild.value = true;
    isAddingRoot.value = false; // 不是添加根节点
    parentStep.value = item;
    isStageLocked.value = true;
    useRichText.value = false; // 新增时默认使用多行文本框
    // 计算同级节点数量，stepOrder = 同级节点数量 + 1
    const siblingCount = item.children ? item.children.length : 0;
    const stepOrder = siblingCount + 1;
    editingStep.value = {
        id: '', // 新增节点没有ID
        stepTitle: '',
        planId: props.planId,
        parentId: item.id,
        stepStage: Number(item?.stepStage),
        // 优先从父步骤继承 planLevel，如果父步骤没有则使用 props.planLevel
        planLevel: item.planLevel || props.planLevel || '',
        stepDescription: '',
        level: item.level + 1,
        children: [],
        stepOrder: stepOrder,
        responsibleUserId: undefined,
        responsibleDeptId: undefined,
        responsiblePostId: undefined,
        timeLimit: undefined,
        commands: []
    };
    showEditDialog.value = true;
    // 加载用户列表
    searchUser('');
    // 加载指令列表
    await loadCommands();
};

// 关闭编辑对话框
const closeEditDialog = () => {
    showEditDialog.value = false;
    editingStep.value = {};
  isAddingRoot.value = false;
  isAddingChild.value = false;
  isStageLocked.value = false;
  useRichText.value = false; // 重置为默认的多行文本框
};

// 监听弹窗打开，清空占位符文本
watch(showEditDialog, (newVal) => {
  if (newVal) {
    // 弹窗打开时，如果标题或描述是占位符文本，则清空
    if (editingStep.value.stepTitle === '点击添加标题') {
      editingStep.value.stepTitle = '';
    }
    if (editingStep.value.stepDescription === '点击添加步骤描述') {
      editingStep.value.stepDescription = '';
    }
  }
});

// 关闭删除确认框
const closeDeleteConfirm = () => {
    showDeleteConfirm.value = false;
    deletingStep.value = {};
};

// 保存步骤
const buildStepPayload = (parentId, stepOrder) => {
  return {
    planId: props.planId,
    planLevel: props.planLevel ,
    parentId,
    stepOrder,
    stepTitle: editingStep.value.stepTitle,
    stepStage: editingStep.value.stepStage || '',
    stepDescription: editingStep.value.stepDescription,
    responsiblePostId: editingStep.value.responsiblePostId || undefined,
    responsibleDeptId: editingStep.value.responsibleDeptId || undefined,
    responsibleUserId: editingStep.value.responsibleUserId || undefined
  }
}

// 刷新树数据
const refreshTreeData = async () => {
  if (!props.planId) {
    console.warn('planId 不存在，无法刷新树数据');
    return;
  }
  try {
    emit('update-tree-data');
  } catch (error) {
    console.error('刷新树数据失败', error);
  }
};

// 处理步骤顺序变更事件
const handleStepOrderChange = async (data) => {
  // 拖拽完成后刷新树数据
  await refreshTreeData();
};

const formRef = ref(null);

// 指令相关数据
const commandLoading = ref(false);
const commandCategoryOptions = ref(getStrDictOptions(DICT_TYPE.COMMAND_CATEGORY));
const commandsByCategoryMap = ref({});

// 判断指令是否已选择
const isCommandSelected = (commandId) => {
  return (editingStep.value.commands || []).some(cmd => cmd.id === commandId);
};

// 切换指令选择状态
const toggleCommandSelection = (command, checked) => {
  if (!editingStep.value.commands) {
    editingStep.value.commands = [];
  }
  
  if (checked) {
    // 选中，添加指令（如果不存在）
    const index = editingStep.value.commands.findIndex(cmd => cmd.id === command.id);
    if (index === -1) {
      editingStep.value.commands.push({ ...command });
    }
  } else {
    // 取消选中，移除指令
    const index = editingStep.value.commands.findIndex(cmd => cmd.id === command.id);
    if (index > -1) {
      editingStep.value.commands.splice(index, 1);
    }
  }
};

// 移除指令
const removeCommand = (index) => {
  if (editingStep.value.commands && Array.isArray(editingStep.value.commands)) {
    editingStep.value.commands.splice(index, 1);
  }
};

// 加载指令列表
const loadCommands = async () => {
  commandLoading.value = true;
  try {
    // 初始化分类映射
    commandsByCategoryMap.value = {};
    
    // 为每个分类加载指令
    const promises = commandCategoryOptions.value.map(async (category) => {
      try {
        const params = { category: category.value, status: 1 }; // status: 1 表示启用状态
        const data = await getCommandTemplateListByCategory(params);
        commandsByCategoryMap.value[category.value] = Array.isArray(data) ? data : (data?.list || []);
      } catch (error) {
        console.error(`加载分类 ${category.label} 的指令失败:`, error);
        commandsByCategoryMap.value[category.value] = [];
      }
    });
    
    await Promise.all(promises);
  } catch (error) {
    console.error('加载指令列表失败:', error);
    ElMessage.error('加载指令列表失败');
  } finally {
    commandLoading.value = false;
  }
};

const saveStep = async () => {
  try {
    await formRef.value.validate();

    // 验证timeLimit范围
    if (editingStep.value.timeLimit !== undefined && editingStep.value.timeLimit !== null) {
      const timeLimit = Number(editingStep.value.timeLimit);
      if (isNaN(timeLimit) || timeLimit < 1 || timeLimit > 1440) {
        ElMessage.warning('时限范围必须在1-1440分钟之间');
        return;
      }
    }

    // 新增用新增接口，编辑用更新接口
    const hasId = editingStep.value.id && editingStep.value.id !== '';
    
    // 提取指令ID列表
    const commandIdList = editingStep.value.commands && Array.isArray(editingStep.value.commands)
      ? editingStep.value.commands.map(cmd => cmd.id).filter(id => id !== undefined && id !== null).map(id => String(id))
      : []
    
    // 构建保存数据，排除commands字段（后端只接受commandIdList）
    const { commands, ...restStepData } = editingStep.value
    // 确定 planLevel：优先使用编辑数据中的值，如果没有则从父步骤继承，最后使用 props.planLevel
    let finalPlanLevel = editingStep.value.planLevel
    if (!finalPlanLevel && parentStep.value) {
      // 如果是子步骤，尝试从父步骤获取
      finalPlanLevel = parentStep.value.planLevel
    }
    if (!finalPlanLevel) {
      finalPlanLevel = props.planLevel || ''
    }
    const stepData = {
      ...restStepData,
      planLevel: finalPlanLevel, // 确保包含planLevel
      responsiblePostId: normalizeResponsibleField(editingStep.value.responsiblePostId),
      responsibleDeptId: normalizeResponsibleField(editingStep.value.responsibleDeptId),
      responsibleUserId: normalizeResponsibleField(editingStep.value.responsibleUserId),
      timeLimit: editingStep.value.timeLimit !== undefined && editingStep.value.timeLimit !== null 
        ? Number(editingStep.value.timeLimit) 
        : undefined,
      commandIdList: commandIdList
      // stepOrder 已经包含在 restStepData 中：
      // - 新增时：在 addStep/addRootStep 中已设置为同级节点数量 + 1
      // - 编辑时：在 editStep 中通过 ...item 保留了原有的 stepOrder
    };
    
    if (hasId) {
      // 编辑：调用更新接口
      await updateStep(stepData);
      // ElMessage.success('更新步骤成功');
    } else {
      // 新增：调用新增接口
      await createStep(stepData);
      ElMessage.success('创建步骤成功');
    }
    
    // 关闭对话框
    closeEditDialog();
    
    // 刷新树数据
    await refreshTreeData();
    
  } catch (error) {
    if (error === false) {
      // 表单验证失败
      return;
    }
    console.error('保存步骤失败', error);
    ElMessage.error('操作失败，请稍后重试');
  } 
};

// 确认删除步骤
const confirmDeleteStep = async () => {
    try {
      let obj={
        id: deletingStep.value.id,
        cascade: true
      }
      // 调用删除接口
      await deleteStepApi(obj);
      ElMessage.success('删除步骤成功');
      
      // 刷新树数据
      await refreshTreeData();
      
      closeDeleteConfirm();
    } catch (error) {
      console.error('删除步骤失败', error);
      ElMessage.error('删除失败，请稍后重试');
    }
};
// 在树中查找节点
const findNodeById = (nodes, nodeId) => {
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].id === nodeId) {
      return nodes[i];
    }

    if (nodes[i].children && nodes[i].children.length > 0) {
      const found = findNodeById(nodes[i].children, nodeId);
      if (found) return found;
    }
  }
  return null;
};
// 查找父节点ID，用于更新接口
const findParentId = (nodes, nodeId, parentId) => {
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.id === nodeId) {
      return parentId;
    }
    if (node.children && node.children.length > 0) {
      const found = findParentId(node.children, nodeId, node.id);
      if (found) return found;
    }
  }
  return parentId;
};

// 处理复制到当前响应级别（从其他级别）
const handleCopyFromOtherLevel = () => {
  if (Number(props.treeData?.stepStage) !== 2) {
    ElMessage.warning('仅响应阶段支持复制');
    return;
  }
  if (!props.planId) {
    ElMessage.warning('请先创建并保存预案后再复制');
    return;
  }
  loadAvailablePlanLevels().then(() => {
    if (availablePlanLevels.value.length === 0) {
      ElMessage.warning('没有可选择的其他响应级别');
      return;
    }
    targetPlanLevel.value = '';
    showCopyDialog.value = true;
  });
};

// 确认复制到当前响应级别
const confirmCopyToOtherLevel = async () => {
  if (!targetPlanLevel.value) {
    ElMessage.warning('请选择来源响应级别');
    return;
  }
  
  copyLoading.value = true;
  try {
    // 拉取最新树，获取来源与目标根节点
    const treeData = await getStepTree({ planId: props.planId });
    const treeList = Array.isArray(treeData) ? treeData : (treeData?.list || []);
    const sourceRoot = findResponseRoot(treeList, targetPlanLevel.value);
    const targetRoot = findResponseRoot(treeList, props.planLevel) || props.treeData;

    if (!sourceRoot || !sourceRoot.children || sourceRoot.children.length === 0) {
      ElMessage.warning('来源响应级别没有可复制的步骤');
      return;
    }

    if (!targetRoot || !targetRoot.id) {
      ElMessage.warning('当前响应级别未找到根节点，请先创建');
      return;
    }

    // 清空当前响应级别的子步骤，防止重复
    if (targetRoot.children && targetRoot.children.length > 0) {
      await Promise.all(
        targetRoot.children.map(child =>
          deleteStepApi({ id: child.id, cascade: true })
        )
      );
    }
    
    // 复制来源的子步骤到当前响应级别
    const sortedChildren = [...sourceRoot.children].sort((a, b) => {
      const orderA = a.stepOrder || 0;
      const orderB = b.stepOrder || 0;
      return orderA - orderB;
    });

    for (const child of sortedChildren) {
      await copyStepRecursively(child, targetRoot.id, props.planLevel);
    }
    
    ElMessage.success('复制成功');
    showCopyDialog.value = false;
    // 刷新树数据
    await refreshTreeData();
  } catch (error) {
    console.error('复制失败', error);
    ElMessage.error('复制失败，请稍后重试');
  } finally {
    copyLoading.value = false;
  }
};

// 查找响应阶段指定级别的根节点（stepStage=2）
const findResponseRoot = (nodes, planLevel) => {
  for (const node of nodes) {
    if (
      Number(node.stepStage) === 2 &&
      String(node.planLevel) === String(planLevel) &&
      (!node.parentId || node.parentId === 0)
    ) {
      return node;
    }
    if (node.children && Array.isArray(node.children) && node.children.length > 0) {
      const found = findResponseRoot(node.children, planLevel);
      if (found) return found;
    }
  }
  return null;
};

// 递归复制步骤及其子步骤
const copyStepRecursively = async (step, newParentId, targetPlanLevel) => {
  // 构建新步骤数据
  const stepData = {
    planId: props.planId,
    planLevel: targetPlanLevel,
    parentId: newParentId || 0,
    stepOrder: step.stepOrder || 1,
    stepTitle: step.stepTitle,
    stepStage: step.stepStage,
    stepDescription: step.stepDescription,
    responsiblePostId: normalizeResponsibleField(step.responsiblePostId),
    responsibleDeptId: normalizeResponsibleField(step.responsibleDeptId),
    responsibleUserId: normalizeResponsibleField(step.responsibleUserId),
    timeLimit: step.timeLimit !== undefined && step.timeLimit !== null ? Number(step.timeLimit) : undefined,
    commandIdList: step.commandIdList && Array.isArray(step.commandIdList) 
      ? step.commandIdList.map(id => String(id))
      : [],
    configFields: step.configFields || undefined
  };
  
  // 创建新步骤
  const newStepId = await createStep(stepData);
  
  // 如果有子步骤，递归复制
  if (step.children && Array.isArray(step.children) && step.children.length > 0) {
    // 按照 stepOrder 排序子步骤
    const sortedChildren = [...step.children].sort((a, b) => {
      const orderA = a.stepOrder || 0;
      const orderB = b.stepOrder || 0;
      return orderA - orderB;
    });
    
    // 递归复制每个子步骤
    for (const child of sortedChildren) {
      await copyStepRecursively(child, newStepId, targetPlanLevel);
    }
  }
  
  return newStepId;
};

defineExpose({
 addRootStep
});
</script>

<style lang="scss" scoped>
.tree-step-container {
    padding:10px 20px;
    
    .treeHeader{
        display: flex;
        justify-content: space-between;
        margin-bottom: 8px;
    }
    .addBtn{
        // 右对齐
        // text-align: right;
        margin-bottom: 20px;
    }
}

.delete-confirm-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
}

.delete-confirm {
    background: white;
    padding: 20px;
    border-radius: 4px;
    min-width: 400px;
    max-width: 600px;

    h3 {
        margin-top: 0;
    }

    position: relative;

    .dialog-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 20px;

        button {
            padding: 8px 16px;
            border: none;
            border-radius: 4px;
            cursor: pointer;

            &.cancel-btn {
                background-color: #f5f5f5;
                color: #333;

                &:hover {
                    background-color: #e0e0e0;
                }
            }

            &.delete-btn {
                background-color: #f56c6c;
                color: white;

                &:hover {
                    background-color: #d44a4a;
                }
            }
        }
    }
}

.delete-confirm {
    p {
        margin: 15px 0;
    }
}

</style>