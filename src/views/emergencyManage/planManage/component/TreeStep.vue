<template>
    <div class="tree-step-container">
        <div class="treeHeader">
            <div class="treeTitle">
              {{treeData?.stepTitle ?? ''}}
                <!-- {{ romanLevels[index] }}级响应 -->
            </div>
            <div  style="display: flex;justify-content: center;align-items: center;color: #67C23A;cursor: pointer;">
                <img :src="expandRightIcon" v-if="isActive&&treeData.stepStage != 1" @click="changeActive('left')" style="width: 12px;height: 12px;margin-right: 10px;margin-top: 2px; vertical-align:middle;" />
                <img :src="expandLeftIcon" v-if="!isActive&&treeData.stepStage != 1" @click="changeActive('right')" style="width: 12px;height: 12px;margin-right: 10px;margin-top: 2px; vertical-align:middle;" />
                <img :src="addIcon" v-if="isActive && isEditMode && treeData" @click="addRootStep(treeData)" style="width: 12px;height: 12px;margin-right: 10px;margin-top: 2px; vertical-align:middle;" />
                <img :src="deleteIcon" v-if="isActive && isEditMode" @click="deleteResLevel" style="width: 12px;height: 12px;margin-right: 5px;margin-top: 2px; vertical-align:middle;" />
            </div>
        </div>

        <StepItem :isExpand="isActive" :data="treeData?.children ?? []" :isEditMode="isEditMode" @edit-step="editStep" @delete-step="deleteStep" @add-step="addStep" @form-select="handleFormSelect"/>

        <div v-if="showEditDialog" class="edit-dialog-overlay" >
            <div class="edit-dialog" style="padding-top: 40px;">
                <button class="dialog-close-btn" type="button" @click="closeEditDialog">
                    <span class="dialog-close-icon">×</span>
                </button>
                <el-form  ref="formRef" :model="editingStep" :rules="rules" label-width="90px">
                    <el-form-item label="标题" prop="stepTitle" >
                        <el-input v-model="editingStep.stepTitle" type="text" placeholder="请输入步骤标题" />
                    </el-form-item>
                    <!-- <el-form-item label="阶段选择" prop="stepStage" >
                          <el-select v-model="editingStep.stepStage" placeholder="请选择"   :disabled="isStageLocked">
                            <template v-for="item in getIntDictOptions(DICT_TYPE.PHASE_CATEGORY)" :key="item.value" >
                                <el-option :label="item.label" :value="item.value"/>
                            </template>
                        </el-select>
                    </el-form-item> -->
                    <el-row :gutter="16">
                        <el-col :span="12">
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
                        <el-col :span="12">
                            <!-- 排序 -->
                            <el-form-item label="排序" prop="stepOrder" >
                                <el-input-number 
                                    v-model="editingStep.stepOrder" 
                                    :min="1" 
                                    :max="100" 
                                    placeholder="请输入" 
                                    style="width: 100%;"
                                />
                            </el-form-item>
                        </el-col>
                    </el-row>
                    <el-form-item label="描述" prop="stepDescription" >
                        <Editor v-model="editingStep.stepDescription" height="280px"/>
                    </el-form-item>
                
                    <div class="dialog-actions">
                        <el-button @click="closeEditDialog" class="cancel-btn">取消</el-button>
                        <el-button @click="saveStep" class="save-btn">保存</el-button>
                    </div>
                </el-form>
            </div>
           
        </div>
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
import { ref, defineProps, defineEmits } from 'vue';
import StepItem from './StepItem.vue';
import {ElMessageBox,ElMessage  } from 'element-plus'
import addIcon from '@/assets/imgs/add-icon.svg'
import deleteIcon from '@/assets/imgs/delete-icon.svg'
import expandLeftIcon from '@/assets/imgs/expand-left-icon.svg'
import expandRightIcon from '@/assets/imgs/expand-right-icon.svg'
import { createStep, updateStep,getStepTree, deleteStep as deleteStepApi } from '@/api/emergency/step'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import * as UserApi from '@/api/system/user'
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
    }
})
// 定义 emits
const emit = defineEmits([
  'update-tree-data',
  'change-active'
])
const romanLevels = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const rules = {
  stepTitle: [
    { required: true, message: '请输入步骤标题', trigger: 'blur' },
    { min: 1, max: 20, message: '长度在 1 到 20 个字符', trigger: 'blur' }
  ],
  stepStage: [
    { required: true, message: '请选择步骤阶段', trigger: 'change' }
  ],
  stepDescription: [
    { required: true, message: '请输入步骤描述', trigger: 'blur' }
]
}

const showEditDialog = ref(false);
const showDeleteConfirm = ref(false);
const isAddingChild = ref(false);
const isAddingRoot = ref(false); // 标识是否正在添加根节点

const parentStep = ref(null);

const editingStep = ref({});
const deletingStep = ref({});
const isStageLocked = ref(false); // 子节点阶段保持与父节点一致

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
      responsiblePostId: node.responsiblePostId || undefined,
      responsibleDeptId: node.responsibleDeptId || undefined,
      responsibleUserId: node.responsibleUserId || undefined,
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
const addRootStep = (item) => {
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
  
  editingStep.value = {
    id: '', // 新增节点没有ID
    stepTitle: '',
    planId: props.planId,
    parentId: item.id, // 根节点的parentId为0
    stepStage: Number(item?.stepStage),
    planLevel:props.planLevel,
    level: item.level + 1, // 根节点层级为1
    children: [],
    responsibleUserId: undefined,
    responsibleDeptId: undefined,
    responsiblePostId: undefined
  };
  showEditDialog.value = true;
  // 加载用户列表
  searchUser('');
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
// 编辑步骤
const editStep = async (item) => {
    editingStep.value = { 
      ...item, 
      planId: props.planId,
      stepStage:Number(item.stepStage) || '',
      responsibleUserId: item.responsibleUserId || undefined,
      responsibleDeptId: item.responsibleDeptId || undefined,
      responsiblePostId: item.responsiblePostId || undefined
    }; 
    isStageLocked.value = true;
    showEditDialog.value = true;
    // 加载用户列表
    await searchUser('');
    // 如果已有选中的用户，需要确保该用户在列表中
    if (item.responsibleUserId) {
      const selectedUser = userList.value.find(u => u.id === item.responsibleUserId);
      if (!selectedUser) {
        // 如果不在列表中，尝试获取用户详情
        try {
          const res = await UserApi.getUser(item.responsibleUserId);
          if (res) {
            userList.value.unshift(res);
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


// 删除步骤
const deleteStep = (item) => {
    deletingStep.value = { ...item };
    showDeleteConfirm.value = true;
};

// 新增步骤
const addStep = (item) => {
console.log('item:', item);
    if (!props.planId) {
      ElMessage.warning('请先创建并保存预案后再添加步骤');
      return;
    }
    isAddingChild.value = true;
    isAddingRoot.value = false; // 不是添加根节点
    parentStep.value = item;
    isStageLocked.value = true;
    editingStep.value = {
        id: '', // 新增节点没有ID
        stepTitle: '',
        planId: props.planId,
        parentId: item.id,
        stepStage: Number(item?.stepStage),
        stepDescription: '',
        level: item.level + 1,
        children: [],
        responsibleUserId: undefined,
        responsibleDeptId: undefined,
        responsiblePostId: undefined
    };
    showEditDialog.value = true;
    // 加载用户列表
    searchUser('');
};

// 关闭编辑对话框
const closeEditDialog = () => {
    showEditDialog.value = false;
    editingStep.value = {};
  isAddingRoot.value = false; 
  isStageLocked.value = false;
};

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

const formRef = ref(null);
const saveStep = async () => {
  try {
    await formRef.value.validate();

    // 新增用新增接口，编辑用更新接口
    const hasId = editingStep.value.id && editingStep.value.id !== '';
    
    if (hasId) {
      // 编辑：调用更新接口
      await updateStep(editingStep.value);
      ElMessage.success('更新步骤成功');
    } else {
      // 新增：调用新增接口
      await createStep(editingStep.value);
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
    }
    .addBtn{
        // 右对齐
        // text-align: right;
        margin-bottom: 20px;
    }
}

.edit-dialog-overlay,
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

.edit-dialog,
.delete-confirm {
    background: white;
    padding: 20px;
    border-radius: 4px;
    min-width: 400px;
    max-width: 600px;
    // min-height: 500px;

    h3 {
        margin-top: 0;
    }

    position: relative;

    .form-group {
        margin-bottom: 15px;

        label {
            display: block;
            margin-bottom: 5px;
            font-weight: bold;
        }

        input,
        textarea,
        select {
            width: 100%;
            padding: 8px;
            border: 1px solid #ddd;
            border-radius: 4px;
            box-sizing: border-box;
        }

        textarea {
            min-height: 100px;
            resize: vertical;
        }
    }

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

            &.save-btn,
            &.delete-btn {
                background-color: #409eff;
                color: white;

                &:hover {
                    background-color: #337ecc;
                }
            }

            &.delete-btn {
                background-color: #f56c6c;

                &:hover {
                    background-color: #d44a4a;
                }
            }
        }
    }
}

.dialog-close-btn {
    position: absolute;
    top: 10px;
    right: 10px;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    // border: 1px solid #dcdfe6;
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: #ffffff;
    cursor: pointer;
    padding: 0;
    outline: none;
    transition: all 0.2s;

    .dialog-close-icon {
        font-size: 20px;
        line-height: 1;
        color: #909399;
    }

    &:hover {
        background-color: #f5f7fa;
        border-color: #c0c4cc;

        .dialog-close-icon {
            color: #606266;
        }
    }
}

.delete-confirm {
    p {
        margin: 15px 0;
    }
}
</style>