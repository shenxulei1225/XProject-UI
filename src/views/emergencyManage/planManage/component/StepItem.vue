<template>
    <!-- 步骤项组件模板 -->
    <draggable
        v-if="isEditMode && processedData && processedData.length > 0"
        v-model="localData"
        :animation="200"
        :disabled="!isEditMode"
        :force-fallback="false"
        handle=".node-content-wrapper"
        item-key="id"
        ghost-class="draggable-ghost"
        chosen-class="draggable-chosen"
        drag-class="draggable-drag"
        @end="handleDragEnd"
        class="step-list-draggable"
    >
        <template #item="{ element: item, index }">
            <div class="step-item" :style="{ marginLeft: `${marginLeft}px` }" v-if="item">

            <div class="specialLine" v-if="item?.children?.length && localData[index + 1]||(item.level==2&&index==localData.length-1&&isEditMode)"></div>
            <!-- 节点内容包装器 -->
            <div class="node-content-wrapper" @click="nodeClick(item)" v-if="isExpand||item?.level == 2">
                <!-- 拖拽手柄 -->
                <!-- <div class="drag-handle" v-if="isEditMode" @click.stop>
                    <el-icon><Rank /></el-icon>
                </div> -->
                <div class="node-title">
                    <span class="step-title-text" style="font-size: 14px;">
                        {{ item.stepTitle }}
                        <span v-if="item.timeLimit" style="display: inline-block;color:#46a1ff">
                            ({{ item.timeLimit }}分钟内)
                        </span>
                        <!-- <template v-if="isExpand && isEditMode">
                            <span v-if="item.configFields" @click.stop="setFilds(item)" style="color: #67C23A;font-size: 12px;text-decoration: underline;margin-left: 3px;cursor: pointer;">已配置</span>
                            <span v-else @click.stop="setFilds(item)" style="color: #999;font-size: 12px;text-decoration: underline;margin-left: 3px;cursor: pointer;">配置表单</span>
                        </template> -->


                    </span>
                    <!-- 水平连接线，仅在特定条件下显示 -->
                    <div class="hasHorizontalLine" v-if="item.level != 2 && !localData[index - 1]"
                        :style="{ width: `${marginLeft + 10}px` }">
                    </div>
                </div>
                <!-- <div style="font-size: 12px;" v-if="item.stepDescription">内容：</div> -->
                <!-- 节点描述 -->
                <el-tooltip 
                    :content="item.stepDescription" 
                    raw-content
                    placement="left"
                    :disabled="!item.stepDescription"
                    popper-class="node-desc-tooltip"
                    
                >
                    <div class="node-desc" v-html="item.stepDescription" v-if="item.stepDescription"></div>
                </el-tooltip>
                <div style="font-size: 12px;color: #46a1ff;" v-if="isExpand && item.commands && item.commands.length > 0">指令：</div>

                <div  class="instruction-list" v-if="isExpand && item.commands && item.commands.length > 0">
                    <div 
                        v-for="(command, cmdIndex) in item.commands" 
                        :key="command.id || cmdIndex"
                        class="instruction-item"
                    >
                        {{ command.name }}
                    </div>
                </div>
                <!-- <div v-else-if="isExpand && (!item.commands || item.commands.length === 0)" class="instruction-empty">
                    <span style="color: #999; font-size: 12px;">暂未添加指令</span>
                </div> -->

                <!-- 节点操作按钮 -->
                <div class="node-actions" v-if="isExpand">
                 
                    <div class="btn-item" @click.stop="addChildNode(item)" style="color: #67C23A;">
                        <el-icon><Plus /></el-icon>
                        <span>子节点</span>
                    </div>
                    <!-- <div class="btn-item" @click.stop="editNode(item)">
                        <el-icon><Edit /></el-icon>
                        <span>编辑</span>
                    </div> -->
                    <div class="btn-item" @click.stop="deleteNode(item)" style="color: #f56c6c;">
                        <el-icon><Delete /></el-icon>
                        <span>删除</span>
                    </div>
                    <!-- </div> -->
                </div>

                <!-- 垂直连接线，当下一个节点存在时显示 -->
                <div class="hasVerticalLine"
                    v-if="(item.children?.length > 0 && !localData[index + 1]) || (!item.children?.length && localData[index + 1])">
                </div>
            </div>
            <!-- 节点圆形标识 -->
            <div class="node-circle" v-if="isExpand||item.level==2">
                <div class="num" v-if="item.level == 2">{{ index + 1 }}</div>
            </div>
            <!-- 递归渲染子节点 -->
            <template v-if="item.children?.length">
                <StepItem :isExpand="isExpand" :data="item.children" :marginLeft="marginLeft" :isEditMode="isEditMode" :planId="planId" :planLevel="planLevel" :planCategoryId="planCategoryId" :rootTreeData="rootTreeData" :isFirstLevel="false" @edit-step="onEditStep" @fillIn="fillIn"
                    @delete-step="onDeleteStep" @add-step="onAddStep" @form-select="onFormSelect" @add-root-step="onAddRootStep" />
            </template>
            </div>
        </template>
    </draggable>
    <template v-else>
        <template v-for="(item, index) in processedData" :key="index">
            <div class="step-item" :style="{ marginLeft: `${marginLeft}px` }" v-if="item">

            <div class="specialLine" v-if="item?.children?.length && processedData[index + 1]||(item.level==2&&index==processedData.length-1&&isEditMode)"></div>
            <!-- 节点内容包装器 -->
            <div class="node-content-wrapper" @click="nodeClick(item)" v-if="isExpand||item?.level == 2">
                <div class="node-title">
                    <span class="step-title-text" style="font-size: 14px;">
                        {{ item.stepTitle }}
                        <span v-if="item.timeLimit" style="display: inline-block;color:#46a1ff">
                            ({{ item.timeLimit }}分钟内)
                        </span>
                    </span>
                    <!-- 水平连接线，仅在特定条件下显示 -->
                    <div class="hasHorizontalLine" v-if="item.level != 2 && !processedData[index - 1]"
                        :style="{ width: `${marginLeft + 10}px` }">
                    </div>
                </div>
                <div style="font-size: 12px;color: #46a1ff;">内容：</div>
                <!-- 节点描述 -->
                <el-tooltip 
                    :content="item.stepDescription" 
                    raw-content
                    placement="left"
                    :disabled="!item.stepDescription"
                    popper-class="node-desc-tooltip"
                >
                    <div class="node-desc" v-html="item.stepDescription"></div>
                </el-tooltip>
                <div style="font-size: 12px;color: #46a1ff;" v-if="isExpand && item.commands && item.commands.length > 0">指令：</div>

                <div  class="instruction-list" v-if="isExpand && item.commands && item.commands.length > 0">
                    <div 
                        v-for="(command, cmdIndex) in item.commands" 
                        :key="command.id || cmdIndex"
                        class="instruction-item"
                    >
                        {{ command.name }}
                    </div>
                </div>

                <!-- 节点操作按钮 -->
                <div class="node-actions" v-if="isExpand">
                 
                    <div class="btn-item" @click.stop="addChildNode(item)" style="color: #67C23A;">
                        <el-icon><Plus /></el-icon>
                        <span>子节点</span>
                    </div>
                    <div class="btn-item" @click.stop="deleteNode(item)" style="color: #f56c6c;">
                        <el-icon><Delete /></el-icon>
                        <span>删除</span>
                    </div>
                </div>

                <!-- 垂直连接线，当下一个节点存在时显示 -->
                <div class="hasVerticalLine"
                    v-if="(item.children?.length > 0 && !processedData[index + 1]) || (!item.children?.length && processedData[index + 1])">
                </div>
            </div>
            <!-- 节点圆形标识 -->
            <div class="node-circle" v-if="isExpand||item.level==2">
                <div class="num" v-if="item.level == 2">{{ index + 1 }}</div>
            </div>
            <!-- 递归渲染子节点 -->
            <template v-if="item.children?.length">
                <StepItem :isExpand="isExpand" :data="item.children" :marginLeft="marginLeft" :isEditMode="isEditMode" :planId="planId" :planLevel="planLevel" :planCategoryId="planCategoryId" :rootTreeData="rootTreeData" :isFirstLevel="false" @edit-step="onEditStep" @fillIn="fillIn"
                    @delete-step="onDeleteStep" @add-step="onAddStep" @form-select="onFormSelect" @add-root-step="onAddRootStep" @step-order-change="onStepOrderChange" />
            </template>
        </div>
    </template>
    </template>
    <!-- 第一层节点后的新增节点 -->
    <div 
        v-if="isEditMode && isFirstLevel && (isExpand || data.some(item => item?.level == 2))" 
        class="step-item add-node-item" 
        :style="{ marginLeft: `${marginLeft}px` }"
    >
        <div class="node-content-wrapper" @click="handleAddRootNode">
            <div class="node-title">
                <span class="step-title-text" style="font-size: 14px; color: #67C23A;font-style: italic;">
                    <!-- <el-icon style="vertical-align: middle; margin-right: 4px;"><Plus /></el-icon> -->
                    新增步骤
                </span>
            </div>
            <!-- <div style="font-size: 12px;color: #46a1ff;">内容：</div> -->
            <div class="node-desc" style="color: #999; font-style: italic;">
                点击添加新的步骤
            </div>
        </div>
        <!-- 节点圆形标识 -->
        <div class="node-circle">
            <div class="num" style="color: #fff; font-size: 14px; font-weight: bold;">+</div>
        </div>
    </div>
    <FormSelector ref="formSelectorRef" @select="handleFormSelect" />
    <CommandSelect ref="commandSelectRef" :plan-category-id="props.planCategoryId" @confirm="handleCommandConfirm" />
</template>

<script setup>
import { ref, watch, onMounted, computed } from 'vue';
import { ElTooltip, ElDropdown, ElDropdownMenu, ElDropdownItem, ElIcon, ElMessage } from 'element-plus';
import { Setting, Edit, Delete, Plus, Pointer, Rank } from '@element-plus/icons-vue';
import FormSelector from '@/components/FormSelector/index.vue'
import CommandSelect from '@/views/emergencyManage/command/CommandSelect.vue'
import { updateStep } from '@/api/emergency/step'
import draggable from 'vuedraggable'

// 定义组件属性
const props = defineProps({
    // 步骤数据数组
    data: {
        type: Array,
        required: true,
        default: () => []
    },
    // 左边距，用于控制层级缩进
    marginLeft: {
        type: [String, Number],
        required: false,
        default: 40
    },
    isExpand: {
        type: Boolean,
    },
    isEditMode: {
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
    // 根节点数据，用于新增根节点
    rootTreeData: {
        type: Object,
        default: null
    },
    // 是否为第一层节点
    isFirstLevel: {
        type: Boolean,
        default: false
    },
    // 预案分类ID
    planCategoryId: {
        type: [Number, String],
        default: undefined
    }
});

// 定义事件发射器
const emit = defineEmits(['addStep', 'editStep', 'fillIn', 'deleteStep','form-select', 'add-root-step', 'step-order-change']);

const formSelectorRef = ref()
const commandSelectRef = ref()
const currentStepItem = ref(null) // 当前操作的步骤项

// 为数据项添加假数据（用于测试）
const addMockCommands = (data) => {
    if (!Array.isArray(data)) return data
    return data.map(item => {
        const newItem = { ...item }
        // 如果项没有 commands 或 commands 为空，添加假数据
        if (!newItem.commands || newItem.commands.length === 0) {
            newItem.commands = [
                { id: 1, name: '启动应急预案' },
                { id: 2, name: '通知相关人员' },
                { id: 3, name: '启动应急响应' }
            ]
        }
        // 递归处理子节点
        if (newItem.children && newItem.children.length > 0) {
            newItem.children = addMockCommands(newItem.children)
        }
        return newItem
    })
}

// 计算属性：返回带有假数据的数据
const processedData = computed(() => {
    return addMockCommands(props.data || [])
})

// 本地数据副本，用于拖拽（乐观更新）
const localData = ref([...processedData.value || []])

// 监听 processedData 的变化，同步到本地数据
watch(processedData, (newData) => {
    localData.value = [...(newData || [])]
}, { deep: true, immediate: true })


const onFormSelect = (result) => {
  emit('form-select', result);
};
const handleFormSelect = (result) => {
  console.log('选中的表单:', result);
  emit('form-select', result);
}
const nodeClick = (item) => {
    // 触发事件，将当前节点数据传递给父组件
    console.log('点击了节点：', item);
    emit('editStep', item);
};

const setFilds = (item)=>{
    console.log('这是节点！！！！！！！',item);
    formSelectorRef.value.openSelector(item)
}
// 填报功能（测试组件用）
const fillIn = (item) => {
    console.log('填报：', item);
    emit('fillIn', item);
};
// 编辑节点
const editNode = (item) => {
    console.log('编辑节点：', item);
    emit('editStep', item);
};

// 删除节点
const deleteNode = (item) => {
    console.log('删除节点：', item);
    emit('deleteStep', item);
};

// 新增子节点
const addChildNode = (item) => {
    console.log('新增子节点：', item);
    emit('addStep', item);
};

// 处理下拉菜单命令
const handleCommand = (command) => {
    const { action, item } = command;
    switch (action) {
        case 'edit':
            editNode(item);
            break;
        case 'delete':
            deleteNode(item);
            break;
        case 'add':
            addChildNode(item);
            break;
    }
};

// 处理子组件的事件（冒泡）
const onEditStep = (item) => {
    emit('editStep', item);
};

const onDeleteStep = (item) => {
    emit('deleteStep', item);
};

const onAddStep = (item) => {
    emit('addStep', item);
};

const onAddRootStep = (treeData) => {
    emit('add-root-step', treeData);
};

const onStepOrderChange = (data) => {
    emit('step-order-change', data);
};

// 处理拖拽结束事件
const handleDragEnd = async (evt) => {
    if (evt.oldIndex === evt.newIndex) {
        return; // 位置没有改变
    }
    
    const items = [...props.data];
    const movedItem = items[evt.oldIndex];
    
    // 移除原位置的项
    items.splice(evt.oldIndex, 1);
    // 插入到新位置
    items.splice(evt.newIndex, 0, movedItem);
    
    // 更新所有受影响节点的 stepOrder
    const updatePromises = items.map((item, index) => {
        const newStepOrder = index + 1;
        if (item.stepOrder !== newStepOrder) {
            return updateStep({
                id: item.id,
                planId: props.planId,
                planLevel: props.planLevel,
                parentId: item.parentId || 0,
                stepOrder: newStepOrder,
                stepTitle: item.stepTitle,
                stepStage: item.stepStage || '',
                stepDescription: item.stepDescription || '',
                responsiblePostId: item.responsiblePostId || undefined,
                responsibleDeptId: item.responsibleDeptId || undefined,
                responsibleUserId: item.responsibleUserId || undefined,
                timeLimit: item.timeLimit !== undefined && item.timeLimit !== null ? Number(item.timeLimit) : undefined,
                commandIdList: item.commands && Array.isArray(item.commands) 
                    ? item.commands.map(cmd => cmd.id).filter(id => id !== undefined && id !== null).map(id => Number(id))
                    : []
            });
        }
        return Promise.resolve();
    });
    
    try {
        await Promise.all(updatePromises);
        // ElMessage.success('排序更新成功');
        // 触发事件通知父组件刷新数据
        emit('step-order-change', items);
    } catch (error) {
        console.error('更新排序失败', error);
        ElMessage.error('更新排序失败，请稍后重试');
        // 失败后刷新数据以恢复原状
        emit('step-order-change', props.data);
    }
};

const addInstruction = (item) => {
    console.log('添加指令：', item);
    currentStepItem.value = item
    // 如果步骤项已有指令，传入已选指令列表
    const existingCommands = item.commands || []
    commandSelectRef.value.openSelector(existingCommands)
};

// 处理新增根节点
const handleAddRootNode = () => {
    if (props.rootTreeData) {
        emit('add-root-step', props.rootTreeData);
    }
};

// 处理指令选择确认
const handleCommandConfirm = async (commands) => {
    if (currentStepItem.value) {
        // 更新步骤项的指令列表
        if (!currentStepItem.value.commands) {
            currentStepItem.value.commands = []
        }
        currentStepItem.value.commands = commands
        console.log('已选择指令：', commands)
        
        // 提取指令ID列表
        const commandIdList = commands.map(cmd => cmd.id).filter(id => id !== undefined && id !== null)
        
        // 构建更新数据
        const step = currentStepItem.value
        console.log('step：', step)
        const payload = {
            id: step.id,
            planId: props.planId,
            planLevel: props.planLevel,
            parentId: step.parentId || 0,
            stepOrder: step.stepOrder || 1,
            stepTitle: step.stepTitle,
            stepStage: step.stepStage || '',
            stepDescription: step.stepDescription || '',
            responsiblePostId: step.responsiblePostId || undefined,
            responsibleDeptId: step.responsibleDeptId || undefined,
            responsibleUserId: step.responsibleUserId || undefined,
            timeLimit: step.timeLimit !== undefined && step.timeLimit !== null ? Number(step.timeLimit) : undefined,
            commandIdList: commandIdList.map(id => Number(id))
        }
        
        try {
            // 调用步骤修改接口
            await updateStep(payload)
            ElMessage.success('更新指令成功')
        } catch (error) {
            console.error('更新指令失败', error)
            ElMessage.error('更新指令失败，请稍后重试')
        }
    }
};
</script>

<style lang="scss" scoped>
.step-item {
    padding-left: 10px;
    position: relative;
    cursor: pointer;

    // border: 1px solid red;
    .specialLine {
        position: absolute;
        top: 10px;
        left: -0px;
        border-left: 1px solid #46a1ff;
        transform: translateX(-50%);
        // width: 100px;
        height: 100%;
    }

    // 节点圆形标识样式
    .node-circle {
        width: 15px;
        height: 15px;
        border-radius: 50%;
        padding: 5px;
        background-color: #46a1ff;
        // background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        position: absolute;
        left: 0px;
        top: 0px;
        transform: translate(-50%, 50%);

        .num {
            width: 15px;
            height: 15px;
            font-size: 12px;
            color: #fff;
            position: absolute;
            left: 0px;
            top: -1px;
            // border: 1px solid red;
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 1;
        }
    }

    // 新增节点样式
    &.add-node-item {
        .node-circle {
            background-color: #67C23A;
        }
        
        .node-content-wrapper {
            cursor: pointer;
            // border: 1px dashed #67C23A;
            border-radius: 4px;
            // padding: -5px 0px 0px 5px;
            
            &:hover {
                background-color: #f0f9ff;
                border-color: #67C23A;
            }
        }
    }

    // 节点内容包装器样式
    .node-content-wrapper {
        position: relative;
        // border: 1px solid #ddd;
        // border: 1px dashed #409eff;
        border-radius: 4px;
        // padding: 10px;
        // margin-bottom: 10px;
        // overflow: hidden;
        // background-color: #f5f5f5;
        // padding: 5px;
        // box-sizing: border-box;

        &:hover {
            background-color: #f5f5f5;
            
        }

        .instruction-list{
            padding-left: 12px;
            .instruction-item{
                font-size: 12px;
                color: #999;
                cursor: pointer;
                margin-bottom: 4px;
                &::before{
                    content: '';
                    display: inline-block;
                    width: 9px;
                    height: 9px;
                    // background-color: #999;
                    border: 1px solid #999;
                    border-radius: 50%;
                    margin-right: 3px;
                }
                &:hover {
                    color: #46a1ff;
                }
            }
        }
        
        .instruction-empty {
            padding-left: 12px;
        }

        // 垂直连接线样式
        .hasVerticalLine {
            position: absolute;
            top: 13px;
            bottom: 0;
            left: -10px;
            width: 1px;
            height: 100%;
            border-left: 1px solid #46a1ff;
            // background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            transform: translateX(-50%);
            z-index: 0;
        }

        .node-actions {
            position: absolute;
            // margin-top: 10px;
            right: 0;
            top: 2px;
            // transform: translateX(100%);
            opacity: 0;
            display: flex;
            gap: 5px;
            
            &.always-visible {
                opacity: 1;
            }
            .node-btn{
                font-size: 12px;
                color: #46a1ff;
                cursor: pointer;
                margin-right: 6px;
                border-radius: 3px;
                background-color: rgb(241, 240, 240);
                cursor: pointer;
                // font-size: 14px;
                &:hover {
                    // background-color: white;
                    color: #8dc4fa;
                    // border-color: #46a1ff;
                }
            }

            .action-btn {
                font-size: 14px;
                margin-right: 6px;
                padding: 2px 8px;
                border: 1px solid #ccc;
                border-radius: 3px;
                background-color: rgb(241, 240, 240);
                cursor: pointer;

                &:hover {
                    background-color: white;
                }
            }

            .edit-btn {
                color: #409eff;
                border-color: #409eff;
            }

            .delete-btn {
                color: #f56c6c;
                border-color: #f56c6c;
            }

            .add-btn {
                color: #67c23a;
                border-color: #67c23a;
            }

            .gear-icon {
                color: #666;
                transition: color 0.3s;
                
                &:hover {
                    color: #46a1ff;
                }
            }
            .btn-item-group{
                display: flex;
                justify-content: start;
                align-items: center;
                gap: 5px;
                border-radius: 25px;
                &:hover{
                    background-color: #f5f5f5;
                }
            }

        
            .btn-item{
                // color:#56a9ff ;
                height: 22px;
                // border: 0.8px solid #56a9ff;
                display: flex;
                justify-content: start;
                align-items: center;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                // padding: 2px 8px;
                padding-left: 4px;
                cursor: pointer;
                transition: all 0.3s;
                font-size: 12px;
                span{
                    margin-left: 2px;
                }
               
            }
        }

        &:hover {
            // opacity: 0.6;

            .node-actions {
                opacity: 1;
                // transform: translateX(0%);
                transition: all 0.5s;

            }
        }
        
        // 编辑模式下，即使不hover也显示按钮
        .node-actions.always-visible {
            opacity: 1;
        }


    }

    // 节点标题样式
    .node-title {
        font-size: 16px;
        // color: #46a1ff;
        color: #000;
        position: relative;
        min-width: 20px;
        // font-weight: bold;

        .step-title-text {
            display: inline-block;
            max-width: 100%;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            vertical-align: middle;
        }

        // 水平连接线样式
        .hasHorizontalLine {
            position: absolute;
            top: 13px;
            left: -5px;
            border-top: 1px solid #46a1ff;
            transform: translateX(calc(-100% - 5px));
        }
    }

    // 节点描述样式
    .node-desc {
        font-size: 12px;
        position: relative;
        min-height: 20px;
        margin-top: 5px;
        color: #999;
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 1;
        line-clamp: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        word-break: break-word;
        line-height: 1.5;
        padding-left: 12px;
    }
}

</style>

<style lang="scss">
    .node-desc-tooltip {
        width: 300px;
        max-width: 300px;
        word-wrap: break-word;
        word-break: break-word;
        white-space: normal;
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        background-color: rgba(0, 0, 0, 0.8) !important;
    }

</style>