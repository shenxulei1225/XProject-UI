<template>
    <!-- 步骤项组件模板 -->

    <template v-for="(item, index) in data" :key="index">
        <div class="step-item" :style="{ marginLeft: `${marginLeft}px` }" v-if="item">

            <div class="specialLine" v-if="item?.children?.length && data[index + 1]"></div>
            <!-- 节点内容包装器 -->
            <div class="node-content-wrapper" @click="nodeClick(item)" v-if="isExpand||item?.level == 2">
                <div class="node-title">
                    <span class="step-title-text" style="font-size: 14px;">
                        {{ item.stepTitle }}
                        <span style="display: inline-block;color:#46a1ff">
                            ({{ item.time??10 }}分钟内)
                        </span>
                        <!-- <template v-if="isExpand && isEditMode">
                            <span v-if="item.configFields" @click.stop="setFilds(item)" style="color: #67C23A;font-size: 12px;text-decoration: underline;margin-left: 3px;cursor: pointer;">已配置</span>
                            <span v-else @click.stop="setFilds(item)" style="color: #999;font-size: 12px;text-decoration: underline;margin-left: 3px;cursor: pointer;">配置表单</span>
                        </template> -->


                    </span>
                    <!-- 水平连接线，仅在特定条件下显示 -->
                    <div class="hasHorizontalLine" v-if="item.level != 2 && !data[index - 1]"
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
                <div style="font-size: 12px;color: #46a1ff;" v-if="isExpand">指令：</div>

                <div  class="instruction-list" v-if="isExpand">
                    <div class="instruction-item">指令1</div>
                    <div class="instruction-item">指令2</div>
                </div>

                <!-- 节点操作按钮 -->
                <div class="node-actions" :class="{ 'always-visible': isEditMode }" v-if="isExpand">
                    <!-- <el-dropdown trigger="hover" @command="handleCommand">
                        <el-icon class="gear-icon" :size="16" style="cursor: pointer;color:#46a1ff">
                            <Setting />
                        </el-icon>
                        <template #dropdown>
                            <el-dropdown-menu>
                                <el-dropdown-item :command="{ action: 'pointer', item }" >
                                    <el-icon><Pointer /></el-icon>
                                    <span style="margin-left: 5px;">添加指令</span>
                                </el-dropdown-item>
                                <el-dropdown-item :command="{ action: 'add', item }">
                                    <el-icon><Plus /></el-icon>
                                    <span style="margin-left: 5px;">新增子节点</span>
                                </el-dropdown-item>
                                <el-dropdown-item :command="{ action: 'edit', item }">
                                    <el-icon><Edit /></el-icon>
                                    <span style="margin-left: 5px;">编辑</span>
                                </el-dropdown-item>
                                <el-dropdown-item :command="{ action: 'delete', item }" >
                                    <el-icon><Delete /></el-icon>
                                    <span style="margin-left: 5px;">删除</span>
                                </el-dropdown-item>
                            </el-dropdown-menu>
                        </template>
                    </el-dropdown> -->
                    <div class="btn-item-group">
                        <div class="btn-item" @click.stop="addInstruction(item)">
                        <el-icon><Pointer /></el-icon>
                        <span>添加指令</span>
                    </div>
                    <div class="btn-item" @click.stop="addChildNode(item)">
                        <el-icon><Plus /></el-icon>
                        <span>新增子节点</span>
                    </div>
                    <div class="btn-item" @click.stop="editNode(item)">
                        <el-icon><Edit /></el-icon>
                        <span>编辑</span>
                    </div>
                    <div class="btn-item" @click.stop="deleteNode(item)">
                        <el-icon><Delete /></el-icon>
                        <span>删除</span>
                    </div>
                    </div>
                </div>

                <!-- 垂直连接线，当下一个节点存在时显示 -->
                <div class="hasVerticalLine"
                    v-if="(item.children?.length > 0 && !data[index + 1]) || (!item.children?.length && data[index + 1])">
                </div>
            </div>
            <!-- 节点圆形标识 -->
            <div class="node-circle" v-if="isExpand||item.level==2">
                <div class="num" v-if="item.level == 2">{{ index + 1 }}</div>
            </div>
            <!-- 递归渲染子节点 -->
            <template v-if="item.children?.length">
                <StepItem :isExpand="isExpand" :data="item.children" :marginLeft="marginLeft" :isEditMode="isEditMode" @edit-step="onEditStep" @fillIn="fillIn"
                    @delete-step="onDeleteStep" @add-step="onAddStep" @form-select="onFormSelect" />
            </template>
        </div>
    </template>
    <FormSelector ref="formSelectorRef" @select="handleFormSelect" />
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';
import { ElTooltip, ElDropdown, ElDropdownMenu, ElDropdownItem, ElIcon } from 'element-plus';
import { Setting, Edit, Delete, Plus, Pointer } from '@element-plus/icons-vue';
import FormSelector from '@/components/FormSelector/index.vue'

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
    }
});

// 定义事件发射器
const emit = defineEmits(['addStep', 'editStep', 'fillIn', 'deleteStep','form-select']);

const formSelectorRef = ref()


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

    // 节点内容包装器样式
    .node-content-wrapper {
        position: relative;
        // border: 1px solid #ddd;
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
            }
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
                color:#56a9ff ;
                max-width: 22px;
                height: 22px;
                border: 0.8px solid #56a9ff;
                border-radius: 25px;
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
                    margin-left: 5px;
                }
                &:hover {
                    max-width: 200px;
                    color: #46a1ff;
                    border-color: #46a1ff;
                    padding: 2px 10px;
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
        color: #46a1ff;
        position: relative;
        min-width: 20px;
        font-weight: bold;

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