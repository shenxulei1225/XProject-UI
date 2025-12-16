<template>
    <div class="tree-step-container">
        <div class="treeHeader">
            <div class="treeTitle">
                {{ treeData.name }}
            </div>
            <div  style="display: flex;justify-content: center;align-items: center;color: #67C23A;cursor: pointer;">
                <img :src="expandRightIcon" v-if="isActive" @click="changeActive('left')" style="width: 12px;height: 12px;margin-right: 10px;margin-top: 2px; vertical-align:middle;" />
                <img :src="expandLeftIcon" v-else @click="changeActive('right')" style="width: 12px;height: 12px;margin-right: 10px;margin-top: 2px; vertical-align:middle;" />
                <img :src="addIcon" v-if="isActive && isEditMode" @click="addRootStep" style="width: 12px;height: 12px;margin-right: 10px;margin-top: 2px; vertical-align:middle;" />
                <img :src="deleteIcon" v-if="isActive && isEditMode" @click="deleteResLevel" style="width: 12px;height: 12px;margin-right: 5px;margin-top: 2px; vertical-align:middle;" />
                <!-- <span style="font-size: 12px;">新增根步骤</span> -->
            </div>
            <!-- <el-button type="success" plain link :icon="Plus" class='addBtn' size="small" @click="addRootStep">新增根步骤</el-button> -->
            <!-- <el-button type="danger" plain link :icon="Delete" class='addBtn' size="small" @click="deleteResLevel">删除方案</el-button> -->
        </div>
        
        <StepItem :isExpand="isActive" :data="treeData.data" :isEditMode="isEditMode" @edit-step="editStep" @fill-in="fillIn" @delete-step="deleteStep" @add-step="addStep" @form-select="handleFormSelect"/>

        <div v-if="showEditDialog" class="edit-dialog-overlay" @click.self="closeEditDialog">
            <div class="edit-dialog">
                <el-form  ref="formRef" :model="editingStep" label-width="90px">
                    <el-form-item label="标题" prop="title" required >
                        <el-input v-model="editingStep.title" type="text" placeholder="请输入步骤标题" />
                    </el-form-item>
                    <el-form-item label="时限" prop="time" required >
                        <el-input-number v-model="editingStep.time" :min="1" :max="60" placeholder="请输入" />
                        <el-radio-group v-model="radio1">
                            <el-radio :value="1" size="large">分钟</el-radio>
                            <el-radio :value="2" size="large">小时</el-radio>
                            <el-radio :value="3" size="large">天</el-radio>
                        </el-radio-group>
                    </el-form-item>
                    <!-- <el-form-item label="信息填报" prop="title" required >
                        <el-select v-model="editingStep.report" placeholder="请选择"  style="width: 80%;">
                            <template v-for="item in tableData" :key="item.title" >
                                <el-option :label="item.title" :value="item.title"/>
                            </template>
                        </el-select>
                        <el-button type="primary" link @click="preview" style="width: 5%;margin-left: 2.5%;">预览</el-button>
                        <el-button type="primary" link @click="openFormConfig" style="width: 5%;margin-left: 2.5%;">管理</el-button>
                    </el-form-item> -->
                    <el-form-item label="描述" prop="description" required >
                        <Editor v-model="editingStep.description" height="280px"/>
                    </el-form-item>
                
                    <div class="dialog-actions">
                        <el-button @click="closeEditDialog" class="cancel-btn">取消</el-button>
                        <el-button @click="saveStep" class="save-btn">保存</el-button>
                    </div>
                </el-form>
            </div>
           
        </div>
        <!-- <FillInPage/> -->
        <FormConfig ref="formConfigRef" />
        <div v-if="showDeleteConfirm" class="delete-confirm-overlay" @click.self="closeDeleteConfirm">
            <div class="delete-confirm">
                <h3>确认删除</h3>
                <p>确定要删除 "{{ deletingStep.title }}" 吗？</p>
                <div class="dialog-actions">
                    <el-button @click="closeDeleteConfirm" class="cancel-btn">取消</el-button>
                    <el-button @click="confirmDeleteStep" class="delete-btn">删除</el-button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, reactive, defineProps, defineEmits, defineOptions } from 'vue';
import StepItem from './StepItem.vue';
import FillInPage from './fillInPage.vue';
import { Plus,Delete } from '@element-plus/icons-vue'
import {ElMessageBox,ElMessage  } from 'element-plus'
import addIcon from '@/assets/imgs/add-icon.svg'
import deleteIcon from '@/assets/imgs/delete-icon.svg'
import expandLeftIcon from '@/assets/imgs/expand-left-icon.svg'
import expandRightIcon from '@/assets/imgs/expand-right-icon.svg'
import {tableData} from '@/components/FormConfig/data.js'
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
    }
})
// 定义 emits
const emit = defineEmits([
  'update-tree-data',
  'change-active'
])

const radio1 = ref(1)

const showEditDialog = ref(false);
const showDeleteConfirm = ref(false);
const isAddingChild = ref(false);
const isAddingRoot = ref(false); // 标识是否正在添加根节点

const parentStep = ref(null);

const editingStep = ref({});
const deletingStep = ref({});

const handleFormSelect = (result) => {
  console.log('处理表单选择:', result);
  
  // 获取节点ID
  const nodeId = result.data.id;
  
  // 创建新的数据副本
  const newData = JSON.parse(JSON.stringify(props.treeData.data));
  
//   console.log('更新前的数据:', JSON.parse(JSON.stringify(newData)));
//   console.log('目标节点ID:', nodeId);
//   console.log('新的configFields:', result.form);
  
  // 在树中查找并更新节点的configFields
  const updated = updateNodeConfigFields(newData, nodeId, result.form);
  
//   console.log('更新结果:', updated);
//   console.log('更新后的数据:', JSON.parse(JSON.stringify(newData)));
  
  if (!updated) {
    console.warn('未找到对应节点:', nodeId);
  }
  // 发送更新事件到父组件
  const obj = {
    data: newData,
    index: props.index
  };
  console.log('发送的树数据:', obj);
  emit('update-tree-data', obj);
};

// 查找并更新节点的configFields字段
const updateNodeConfigFields = (nodes, nodeId, configFields) => {
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    
    if (node.id === nodeId) {
      // 确保节点有configFields字段，即使原来是undefined
      node.configFields = JSON.parse(JSON.stringify(configFields));
      console.log('找到节点并更新configFields:', node);
      return true;
    }

    // 递归处理子节点
    if (node.children && node.children.length > 0) {
      if (updateNodeConfigFields(node.children, nodeId, configFields)) {
        return true;
      }
    }
  }
  return false;
};
// 新增：添加根步骤的方法
const addRootStep = () => {
  console.log('新增根步骤');
  isAddingChild.value = false;
  isAddingRoot.value = true; // 正在添加根节点
  parentStep.value = null;
  
  editingStep.value = {
    id: '', // 新增节点没有ID
    title: '',
    description: '',
    time: 1,
    status: 'pending',
    level: 1, // 根节点层级为1
    children: []
  };
  showEditDialog.value = true;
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
const editStep = (item) => {
    console.log('编辑步骤:', item);
    editingStep.value = { ...item }; 
    showEditDialog.value = true;
};
// 填报功能（测试组件用）
const fillIn = (item) => {
    console.log('填报功能:', item);
    
};
// 展开收起
const changeActive = (direction) => {
  emit('change-active', { index: props.index, direction });
    
};


// 删除步骤
const deleteStep = (item) => {
    console.log('删除步骤:', item);
    deletingStep.value = { ...item };
    showDeleteConfirm.value = true;
};

// 新增步骤
const addStep = (item) => {
    console.log('新增子步骤:', item);
    isAddingChild.value = true;
    isAddingRoot.value = false; // 不是添加根节点
    parentStep.value = item;
    editingStep.value = {
        id: '', // 新增节点没有ID
        title: '',
        description: '',
        time:1,
        status: 'pending',
        level: item.level + 1,
        children: []
    };
    showEditDialog.value = true;
};

// 关闭编辑对话框
const closeEditDialog = () => {
    showEditDialog.value = false;
    editingStep.value = {};
  isAddingRoot.value = false; 
};

// 关闭删除确认框
const closeDeleteConfirm = () => {
    showDeleteConfirm.value = false;
    deletingStep.value = {};
};

// 保存步骤
const saveStep = () => {
  if (isAddingRoot.value) {
    // 添加根节点
    const newId = 'node-' + Date.now();
    const newNode = {
      ...editingStep.value,
      id: newId
    };
    let obj = {
        data:[...props.treeData.data, newNode],
        index: props.index
    }
     emit('update-tree-data', obj);
  } else if (isAddingChild.value) {
   // 添加子节点
    const newData = JSON.parse(JSON.stringify(props.treeData.data));
    const parentNode = findNodeById(newData, parentStep.value.id);
    
    if (parentNode) {
      if (!parentNode.children) {
        parentNode.children = [];
      }
      
      const newId = 'node-' + Date.now();
      const newNode = {
        ...editingStep.value,
        id: newId
      };
      
      parentNode.children.push(newNode);

      let obj = {
        data: newData,
        index: props.index
    }
     emit('update-tree-data', obj);
    }
  } else {
   // 更新现有节点
    const newData = JSON.parse(JSON.stringify(props.treeData.data));
    updateNodeInTree(newData, editingStep.value);
     let obj = {
        data: newData,
        index: props.index
    }
     emit('update-tree-data', obj);
  }

  // 重置状态
  closeEditDialog();
  isAddingChild.value = false;
  isAddingRoot.value = false;
  parentStep.value = null;
};

// 确认删除步骤
const confirmDeleteStep = () => {
    const newData = JSON.parse(JSON.stringify(props.treeData.data));
    deleteNodeFromTree(newData, deletingStep.value.id);
     let obj = {
        data: newData,
        index: props.index
    }
     emit('update-tree-data', obj);
    closeDeleteConfirm();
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
// 在树中更新节点
const updateNodeInTree = (nodes, updatedNode) => {
    for (let i = 0; i < nodes.length; i++) {
        if (nodes[i].id === updatedNode.id) {
            nodes[i] = { ...updatedNode };
            return true;
        }

        if (nodes[i].children && nodes[i].children.length > 0) {
            if (updateNodeInTree(nodes[i].children, updatedNode)) {
                return true;
            }
        }
    }
    return false;
};

// 从树中删除节点
const deleteNodeFromTree = (nodes, nodeId) => {
    for (let i = 0; i < nodes.length; i++) {
        if (nodes[i].id === nodeId) {
            nodes.splice(i, 1);
            return true;
        }

        if (nodes[i].children && nodes[i].children.length > 0) {
            if (deleteNodeFromTree(nodes[i].children, nodeId)) {
                return true;
            }
        }
    }
    return false;
};

// 修改弹窗
const formConfigRef = ref()

const openFormConfig = () => {
  formConfigRef.value.openDrawer()
}
const preview = () => { 
   
}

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

.delete-confirm {
    p {
        margin: 15px 0;
    }
}
</style>