<template>
    <!-- 步骤项组件模板 -->
    
    <template v-for="(item, index) in data" :key="index">
        <div class="step-item" :style="{ marginLeft: `${marginLeft}px` }">
           
            <div class="specialLine" v-if="item.children.length&&data[index + 1]"></div>
            <!-- 节点内容包装器 -->
            <div class="node-content-wrapper" @click="nodeClick(item)">
                <!-- 节点标题 -->
                <div class="node-title">
                    {{ item.title }} ({{ item.time }}分钟内)
                    <!-- 水平连接线，仅在特定条件下显示 -->
                    <div class="hasHorizontalLine" v-if="item.level != 1 && !data[index - 1]"
                        :style="{ width: `${marginLeft + 10}px` }">
                    </div>
                </div>

                <!-- 节点描述 -->
                <div class="node-desc" v-html="item.description">
                    
                </div>

                <!-- 节点操作按钮 -->
                <div class="node-actions">
                    <button @click.stop="fillIn(item)" class="action-btn edit-btn">填报</button>
                    <button @click.stop="editNode(item)" class="action-btn edit-btn">编辑</button>
                    <button @click.stop="deleteNode(item)" class="action-btn delete-btn">删除</button>
                    <button @click.stop="addChildNode(item)" class="action-btn add-btn">新增子节点</button>
                </div>

                <!-- 垂直连接线，当下一个节点存在时显示 -->
                <div class="hasVerticalLine" v-if="(item.children.length > 0 && !data[index + 1]) || (!item.children.length && data[index + 1])"></div>
            </div>
 <!-- 节点圆形标识 -->
            <div class="node-circle">
                <div class="num" v-if="item.level==1">{{ index+1 }}</div>
            </div>
            <!-- 递归渲染子节点 -->
            <template v-if="item.children.length">
                <StepItem :data="item.children" :marginLeft="marginLeft" @edit-step="onEditStep" @fillIn="fillIn"
                    @delete-step="onDeleteStep" @add-step="onAddStep"/>
            </template>
        </div>
    </template>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';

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
    }
});

// 定义事件发射器
const emit = defineEmits(['addStep', 'editStep','fillIn', 'deleteStep']);


const nodeClick = (item) => {
    // 触发事件，将当前节点数据传递给父组件
    console.log('点击了节点：', item);
    emit('editStep', item);
};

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
    .specialLine{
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
        .num{
            width: 15px;
            height: 15px;
            font-size: 12px;
            color:#fff;
            position: absolute;
            left: 0px;
            top: 0px;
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

        &:hover {
            background-color: #f5f5f5;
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
        }

        &:hover {
            // opacity: 0.6;

            .node-actions {
                opacity: 1;
                // transform: translateX(0%);
                transition: all 0.5s;

            }
        }


    }

    // 节点标题样式
    .node-title {
        font-size: 16px;
        color: #46a1ff;
        position: relative;
        min-width: 20px;
        font-weight: bold;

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
        color: #666;
    }
}
</style>