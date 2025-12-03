<template>
    <div class="tree-step-container">

        <div class="treeHeader">
            <div class="treeTitle">
                
            </div>
            <el-button type="danger" plain class='addBtn' size="small" @click="addRootStep">新增根步骤</el-button>
        </div>
        
        <StepItem :data="treeData" @edit-step="editStep" @fillIn="fillIn" @delete-step="deleteStep" @add-step="addStep"/>

        <div v-if="showEditDialog" class="edit-dialog-overlay" @click.self="closeEditDialog">
            <div class="edit-dialog">
                <el-form  ref="formRef" :model="editingStep" label-width="80px">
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
                    <el-form-item label="描述" prop="description" required >
                        <Editor v-model="editingStep.description" height="800"/>
                    </el-form-item>
                
                    <div class="dialog-actions">
                        <el-button @click="closeEditDialog" class="cancel-btn">取消</el-button>
                        <el-button @click="saveStep" class="save-btn">保存</el-button>
                    </div>
                </el-form>
            </div>
           
        </div>
        <FillInPage/>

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

// const props = defineProps(['treeData'])

const radio1 = ref(1)
const treeData = ref([
    {
        id: 'node-1',
        title: '召集会议',
        description: '详情信息',
        time:10,
        status: 'pending',
        level: 1,
        // resLevel:1,
        children: [
            {
                id: 'node-2',
                title: '确定应急响应等级',
                // description: '根据国家PMB-4.11-W54突发事件总体应急预案确定应急响应等级根据国家PMB-4.11-W54突发事件总体应急预案确定应急响应等级根据国家PMB-4.11-W54突发事件总体应急预案确定应急响应等级，纲举而目张。“党的十八大以来，我们把网络生态治理摆在重要位置，不断壮大网上主流价值、主流舆论、主流文化，有效打击遏制网络乱象，网络生态总体向上向好。实践，认识，再实践，再认识。端详中国特色治网之道，有战略判断，也凝练出一套行之有效的方法论：“坚持党的领导、坚持人民至上、坚持守正创新、坚持法治护航、坚持系统观念”。习近平总书记鲜明指出，“要健全网络生态治理长效机制，着力提升治理的前瞻性、精准性、系统性、协同性”。',
                description: '根据国家PMB-4.11-W54突发事件总体应急预案确',
                time:20,
                status: 'pending',
                level: 2,
                children: []
            },
            {
                id: 'node-3',
                title: '准备应急器材',
                description: '器材清单XXXXXXXXXXXXXXXXXXXX',
                time:20,
                status: 'pending',
                level: 2,
                children: [
                    {
                        id: 'node-4',
                        title: '召回休假人员',
                        description: '详情信息',
                        time:30,
                        status: 'pending',
                        level: 3,
                        children: []
                    }
                ]
            }
        ]
    },
    {
        id: 'node-1',
        title: '现场核实',
        description: '现场核实情况准确性，确定人员伤亡、财务损失情况',
        time:60,
        status: 'pending',
        level: 1,
        children: []
    },
    {
        id: 'node-1',
        title: '上报上级主管部门',
        description: '主管部门负责人XXXX',
        time:60,
        status: 'pending',
        level: 1,
        children: []
    },
]);

const showEditDialog = ref(false);
const showDeleteConfirm = ref(false);
const isAddingChild = ref(false);
const isAddingRoot = ref(false); // 新增：标识是否正在添加根节点

const parentStep = ref(null);

const editingStep = ref({});
const deletingStep = ref({});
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
    treeData.value.push(newNode);
  } else if (isAddingChild.value) {
    // 添加子节点
    if (!parentStep.value.children) {
      parentStep.value.children = [];
    }

    // 为新节点生成唯一ID
    const newId = 'node-' + Date.now();
    const newNode = {
      ...editingStep.value,
      id: newId
    };

    parentStep.value.children.push(newNode);
  } else {
    // 更新现有节点
    updateNodeInTree(treeData.value, editingStep.value);
  }

  // 重置状态
  closeEditDialog();
  isAddingChild.value = false;
  isAddingRoot.value = false;
  parentStep.value = null;
};

// 确认删除步骤
const confirmDeleteStep = () => {
    deleteNodeFromTree(treeData.value, deletingStep.value.id);
    closeDeleteConfirm();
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
</script>

<style lang="scss" scoped>
.tree-step-container {
    padding: 20px;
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
    max-width: 800px;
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