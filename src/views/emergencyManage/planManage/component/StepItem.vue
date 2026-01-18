<template>
    <!-- 步骤项组件模板 -->
    <draggable
v-if="isEditMode && processedData && processedData.length > 0" v-model="localData" :animation="200"
        :disabled="!isEditMode" :force-fallback="false" handle=".node-content-wrapper" item-key="id"
        ghost-class="draggable-ghost" chosen-class="draggable-chosen" drag-class="draggable-drag" @end="handleDragEnd"
        class="step-list-draggable">
        <template #item="{ element: item, index }">
            <div class="step-item" :key="item?.id || `item-${index}`" v-if="item && typeof item === 'object'">
                <!-- 这个是大盒子，包括了循环的节点 -->

                <!-- 大步骤连接线 -->
                <div
class="specialLine"
                    v-if="(item?.children?.length && localData && localData[index + 1]) || (item.level == 2 && index == (localData?.length || 0) - 1 && isEditMode)">
                </div>
                
                <!-- 节点圆形标识 -->
                <div class="node-circle" :class="{ 'child-node-circle': item.level != 2 }" v-if="isExpand || item.level == 2">
                    <div class="num" v-if="item.level == 2">{{ index + 1 }}</div>
                </div>
                <!-- 节点内容包装器 -->
                <div class="node-content-wrapper" @click="nodeClick(item)" v-if="isExpand || item?.level == 2">
                    <div class="node-title" :class="{ 'child-node-title': item.level != 2, 'collapsed': !isNodeExpanded(item.id) }">
                        <div class="step-title-text" style="font-size: 14px;">
                            {{ item.stepTitle }}
                            <!-- <span v-if="item.timeLimit" style="display: inline-block;color:#46a1ff">
                                ({{ item.timeLimit }}分钟内)
                            </span> -->

                        </div>
                    </div>
                    <!-- 水平连接线，仅在 下一节点不存在时显示 -->
                     <!-- {{item}} -->
                     <!-- {{ localData }} -->
                    <div class="hasHorizontalLine" v-if="item.level != 2 && !localData?.[index - 1]">
                    </div>
                    <!-- 垂直连接线，当下一个节点存在时显示 -->
                    <div
class="hasVerticalLine"
                        :class="{ 'is-last': item.children?.length > 0 && !localData?.[index + 1] }"
                        v-if="(item.children?.length > 0 && !localData?.[index + 1]) || (!item.children?.length && localData?.[index + 1])">
                    </div>
                    <!-- <div style="font-size: 12px;" v-if="item.stepDescription">内容：</div> -->
                    <!-- 节点描述 -->
                    <!-- <el-tooltip :content="item.stepDescription" raw-content placement="left"
                        :disabled="!item.stepDescription" popper-class="node-desc-tooltip">
                        <div class="node-desc" v-html="item.stepDescription" v-if="item.stepDescription"></div>
                    </el-tooltip> -->
                    <transition name="slide-fade">
                        <div class="descBox" v-if="isExpand && isNodeExpanded(item.id)">
                            <div class="step-field-text step-description-text">步骤提示词:</div>
                            <div class="node-desc" v-html="item.stepDescription" v-if="item.stepDescription"></div>

                        </div>
                    </transition>

                    <transition name="slide-fade">
                        <div class="commandBox" v-if="isExpand && isNodeExpanded(item.id)&& item.commands && item.commands.length > 0">
                            <div
class="step-field-text"
                                v-if="isExpand && item.commands && item.commands.length > 0">指令：</div>
        
                                <!-- 标签显示 -->
                                <el-tag
type="primary" color="#e6f1fc" v-for="(command, index) in item.commands" :key="command?.id || index"
                                    class="node-command-tag" size="small">
                                    {{ (command && typeof command === 'object' && command.name) ? command.name : '加载中...' }}
                                </el-tag>
                        </div>
                    </transition>
                    <transition name="slide-fade">
                        <div class="otherBox" v-if="isExpand && isNodeExpanded(item.id)">
                            <div class="resUser">
                                    <div class="step-field-text">负责人：</div>
                                    <div class="fieldV" v-if="item.responsibleUserId">
                                        <template v-if="getUserInfo(item.responsibleUserId)">
                                            {{ getUserInfo(item.responsibleUserId).name }}<span v-if="getUserInfo(item.responsibleUserId).deptName"> - {{ getUserInfo(item.responsibleUserId).deptName }}</span>
                                        </template>
                                        <template v-else>加载中...</template>
                                    </div>
                                    <div class="fieldV" v-else>--</div>
                            </div>
                            <!-- 响应时限 -->
                            <div class="timeLimit" v-if="item.timeLimit">
                                    <div class="step-field-text">响应时限：</div>
                                    <!-- <div class="fieldV">{{ item.timeLimit ?? '60分钟以内'}}</div> -->
                                    <div class="fieldV">{{ formatTimeLimit(item.timeLimit) }}</div>
                            </div>
                        </div>
                    </transition>
                

                    <!-- 节点操作按钮 -->
                    <div class="node-actions" v-if="isExpand">
                        <div class="btn-item" @click.stop="toggleNodeExpand(item.id, item)">
                            <el-icon>
                                <ArrowDown v-if="!isNodeExpanded(item.id)" />
                                <ArrowUp v-else />
                            </el-icon>
                            <span>{{ isNodeExpanded(item.id) ? '收起' : '展开' }}</span>
                        </div>
                        <div class="btn-item" @click.stop="editNode(item)" >
                            <el-icon><EditPen /></el-icon>
                            <span>修改节点</span>
                        </div>

                        <div class="btn-item" @click.stop="addChildNode(item)">
                            <el-icon>
                                <Plus />
                            </el-icon>
                            <span>新增子节点</span>
                        </div>
                        <div class="btn-item" @click.stop="deleteNode(item)" style="color: #f56c6c;">
                            <el-icon>
                                <Delete />
                            </el-icon>
                            <span>删除</span>
                        </div>
                    </div>

                    
                </div>
                <!-- 递归渲染子节点 -->
                <transition name="slide-down">
                    <div v-if="item.children?.length && isNodeExpanded(item.id)" class="children-container">
                        <StepItem
:isExpand="isExpand" :data="item.children" :marginLeft="marginLeft"
                            :isEditMode="isEditMode" :planId="planId" :planLevel="planLevel"
                            :planCategoryId="planCategoryId" :rootTreeData="rootTreeData" :isFirstLevel="false"
                            @edit-step="onEditStep" @fill-in="fillIn" @delete-step="onDeleteStep" @add-step="onAddStep"
                            @form-select="onFormSelect" @add-root-step="onAddRootStep" />
                    </div>
                </transition>
            </div>
        </template>
    </draggable>
    <!-- 第一层节点后的新增节点 -->
    <div
v-if="isEditMode && isFirstLevel && (isExpand || data.some(item => item?.level == 2))"
        class="step-item add-node-item" :style="{ marginLeft: `${marginLeft}px` }">
        <div class="node-content-wrapper" @click="handleAddRootNode">
            <div class="node-title" style="margin-bottom: 0;">
                <div class="step-title-text" style="font-size: 14px; font-style: italic;">
                    <!-- <el-icon style="vertical-align: middle; margin-right: 4px;"><Plus /></el-icon> -->
                    新增步骤
                </div>
            </div>
        </div>
        <!-- 节点圆形标识 -->
        <div class="node-circle">
            <div class="addHasVerticalLine"></div>
            <div class="num" style="color: #fff; font-size: 14px; font-weight: bold;">+</div>
        </div>
    </div>
    <FormSelector ref="formSelectorRef" @select="handleFormSelect" />
    <CommandSelect ref="commandSelectRef" :plan-category-id="props.planCategoryId" @confirm="handleCommandConfirm" />
</template>

<script setup>
import { ref, watch, onMounted, computed, reactive } from 'vue';
import { ElTooltip, ElDropdown, ElDropdownMenu, ElDropdownItem, ElIcon, ElMessage } from 'element-plus';
import { Setting, EditPen, Delete, Plus, Pointer, Rank, ArrowDown, ArrowUp } from '@element-plus/icons-vue';
import FormSelector from '@/components/FormSelector/index.vue'
import CommandSelect from '@/views/emergencyManage/command/CommandSelect.vue'
import { updateStep } from '@/api/emergency/step'
import { getCommandTemplateById } from '@/api/emergency/command'
import draggable from 'vuedraggable'
import * as UserApi from '@/api/system/user'
import * as DeptApi from '@/api/system/dept'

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
const emit = defineEmits(['addStep', 'editStep', 'fillIn', 'deleteStep', 'form-select', 'add-root-step', 'step-order-change']);

const formSelectorRef = ref()
const commandSelectRef = ref()
const currentStepItem = ref(null) // 当前操作的步骤项

// 节点展开/收起状态管理
const nodeExpandState = ref(new Map()) // 使用 Map 存储每个节点的展开状态，key 为节点 id，value 为 boolean

// 递归获取所有子节点的 id
const getAllChildNodeIds = (children) => {
    if (!children || !Array.isArray(children) || children.length === 0) {
        return []
    }
    const ids = []
    children.forEach(child => {
        if (child && child.id !== undefined && child.id !== null) {
            ids.push(child.id)
            // 递归获取子节点的子节点
            if (child.children && Array.isArray(child.children) && child.children.length > 0) {
                ids.push(...getAllChildNodeIds(child.children))
            }
        }
    })
    return ids
}

// 切换节点展开/收起状态
const toggleNodeExpand = (nodeId, item) => {
    if (nodeId === undefined || nodeId === null) return
    const currentState = nodeExpandState.value.get(nodeId) ?? true // 默认展开
    const newState = !currentState
    nodeExpandState.value.set(nodeId, newState)
    
    // 如果收起节点，同时收起所有子节点
    if (!newState && item && item.children && Array.isArray(item.children) && item.children.length > 0) {
        const childIds = getAllChildNodeIds(item.children)
        childIds.forEach(childId => {
            nodeExpandState.value.set(childId, false)
        })
    }
}

// 检查节点是否展开
const isNodeExpanded = (nodeId) => {
    if (nodeId === undefined || nodeId === null) return true // 如果没有 id，默认展开
    return nodeExpandState.value.get(nodeId) ?? true // 默认展开
}

// 处理HTML内容，清理不需要的颜色继承
const cleanHtmlContent = (html) => {
    if (!html) return html

    // 创建临时DOM元素来处理HTML
    const tempDiv = document.createElement('div')
    tempDiv.innerHTML = html

    // 处理所有li元素
    const lis = tempDiv.querySelectorAll('li')
    lis.forEach(li => {
        // 如果li有颜色样式，移除li的颜色，只保留内部span的颜色
        if (li.hasAttribute('style') && li.getAttribute('style').includes('color')) {
            const liColor = li.style.color
            li.style.color = '' // 移除li的颜色

            // 为li添加一个marker颜色样式，使用原来的颜色
            li.style.setProperty('--marker-color', liColor)
        }
    })

    return tempDiv.innerHTML
}

// 指令缓存，避免重复请求
const commandCache = ref(new Map())

// 用户信息缓存，存储 userId -> { name, deptName }，使用 reactive 对象确保响应式
const userInfoCache = reactive({})

// 部门信息缓存，存储 deptId -> { name }，使用 reactive 对象确保响应式
const deptInfoCache = reactive({})

// 根据ID获取指令详情
const getCommandById = async (id) => {
    // 先检查缓存
    if (commandCache.value.has(id)) {
        return commandCache.value.get(id)
    }
    
    try {
        const command = await getCommandTemplateById(id)
        // 缓存结果
        commandCache.value.set(id, command)
        return command
    } catch (error) {
        console.error(`获取指令详情失败 (ID: ${id}):`, error)
        return null
    }
}

// 根据部门ID获取部门信息
const getDeptById = async (deptId) => {
    if (!deptId) return null
    
    // 先检查缓存
    if (deptInfoCache[deptId]) {
        return deptInfoCache[deptId]
    }
    
    try {
        const dept = await DeptApi.getDept(deptId)
        // 缓存结果
        deptInfoCache[deptId] = dept
        return dept
    } catch (error) {
        console.error(`获取部门详情失败 (ID: ${deptId}):`, error)
        return null
    }
}

// 根据用户ID获取用户信息（包括部门名称）
const getUserById = async (userId) => {
    if (!userId) return null
    
    const userIdStr = String(userId)
    
    // 先检查缓存
    if (userInfoCache[userIdStr]) {
        return userInfoCache[userIdStr]
    }
    
    try {
        const user = await UserApi.getUser(Number(userId))
        if (!user) return null
        
        // 获取部门信息
        let deptName = ''
        if (user.deptId) {
            const dept = await getDeptById(user.deptId)
            if (dept) {
                deptName = dept.name || ''
            }
        }
        
        // 构建用户信息对象
        const userInfo = {
            name: user.nickname || user.username || '',
            deptName: deptName
        }
        
        // 缓存结果（使用响应式对象，确保视图更新）
        userInfoCache[userIdStr] = userInfo
        return userInfo
    } catch (error) {
        console.error(`获取用户详情失败 (ID: ${userId}):`, error)
        return null
    }
}

// 获取用户信息（从缓存或异步加载）
const getUserInfo = (userId) => {
    if (!userId) return null
    
    const userIdStr = String(userId)
    
    // 如果缓存中有，直接返回
    if (userInfoCache[userIdStr]) {
        return userInfoCache[userIdStr]
    }
    
    // 如果缓存中没有，异步加载
    getUserById(userId).catch(err => {
        console.error('加载用户信息失败:', err)
    })
    
    return null
}

// 格式化响应时限显示
const formatTimeLimit = (timeLimit) => {
    if (!timeLimit || timeLimit === null || timeLimit === undefined) {
        return ''
    }
    
    const minutes = Number(timeLimit)
    if (isNaN(minutes) || minutes <= 0) {
        return ''
    }
    
    // 如果小于等于60分钟，显示"XX分钟以内"
    if (minutes <= 60) {
        return `${minutes}分钟以内`
    }
    
    // 如果超过60分钟，转换为小时和分钟
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60
    
    // 如果刚好是整数小时（没有余数分钟），显示"X小时以内"
    if (remainingMinutes === 0) {
        return `${hours}小时以内`
    }
    
    // 如果有余数分钟，显示"X小时X分钟以内"
    return `${hours}小时${remainingMinutes}分钟以内`
}

// 将 commandIdList 转换为 commands 对象数组
const convertCommandIdListToCommands = async (item) => {
    // 如果已经有 commands 且是对象数组（包含 name 属性），直接返回
    if (item.commands && Array.isArray(item.commands) && item.commands.length > 0) {
        // 检查第一个元素是否是对象且有 name 属性
        const firstCommand = item.commands[0]
        if (typeof firstCommand === 'object' && firstCommand !== null && firstCommand.name) {
            return item.commands
        }
    }
    
    // 如果有 commandIdList，根据 ID 获取指令详情
    if (item.commandIdList && Array.isArray(item.commandIdList) && item.commandIdList.length > 0) {
        // 过滤掉无效的 ID
        const validIds = item.commandIdList.filter(id => id !== null && id !== undefined && id !== '')
        if (validIds.length === 0) {
            return []
        }
        
        const commandPromises = validIds.map(id => getCommandById(String(id)))
        const commands = await Promise.all(commandPromises)
        // 过滤掉 null 值
        return commands.filter(cmd => cmd !== null)
    }
    
    return []
}

// 处理步骤数据，包括转换 commandIdList
const processStepItem = async (item, level = null) => {
    if (!item || typeof item !== 'object') {
        return item
    }
    
    // 确定当前节点的level：
    // 1. 优先使用item.level（保留从父组件传入的正确值）
    // 2. 如果item.level不存在，且传入了level参数，使用传入的level（用于递归计算子节点level）
    // 3. 如果都没有，且是第一层节点，默认为2
    let itemLevel
    if (item.level !== undefined) {
        itemLevel = item.level // 优先使用原有的level值（从organizeTreeData设置的）
    } else if (level !== null && level !== undefined) {
        itemLevel = level // 使用传入的level参数（用于递归计算）
    } else if (props.isFirstLevel) {
        itemLevel = 2 // 只有第一层节点才默认设置为2
    }
    // 如果还是没有确定level，保持undefined（不应该发生，但为了安全）
    
    const processedItem = {
        ...item,
        // 确保level属性被设置（如果确定了值）
        ...(itemLevel !== undefined && { level: itemLevel }),
        stepDescription: cleanHtmlContent(item.stepDescription)
    }
    
    // 转换指令列表：如果有 commandIdList 或者 commands 不是有效的对象数组，则转换
    const needsConversion = item.commandIdList || 
        (item.commands && (!Array.isArray(item.commands) || item.commands.length === 0 || 
        (item.commands.length > 0 && (typeof item.commands[0] !== 'object' || !item.commands[0].name))))
    
    if (needsConversion) {
        processedItem.commands = await convertCommandIdListToCommands(item)
    } else if (item.commands) {
        // 保持原有的 commands
        processedItem.commands = item.commands
    }
    
    // 递归处理子节点（子节点会在递归渲染时自己处理，这里也可以提前处理以提高性能）
    if (item.children && Array.isArray(item.children) && item.children.length > 0) {
        // 确定父节点的level，用于计算子节点level（如果子节点没有level的话）
        const parentLevel = itemLevel !== undefined ? itemLevel : (item.level !== undefined ? item.level : 2)
        const childrenPromises = item.children.map(child => {
            // 优先使用子节点自身的level（如果存在），只有在不存在时才根据父节点计算
            if (child.level !== undefined) {
                // 子节点已有level，直接使用，不传递level参数让其保持原值
                return processStepItem(child, null)
            } else {
                // 子节点没有level，根据父节点计算
                const childLevel = parentLevel + 1
                return processStepItem(child, childLevel)
            }
        })
        processedItem.children = await Promise.all(childrenPromises)
    }
    
    return processedItem
}

// 计算属性：处理数据
const processedData = computed(() => {
    const data = Array.isArray(props.data) ? props.data : []
    // 注意：由于异步操作，这里先返回基本处理的数据
    // 实际的指令转换会在 watch 中异步完成
    // 对于第一层节点，如果没有level则默认为2；对于子节点，保持原有level值
    return data.map(item => ({
        ...item,
        // 只有在是第一层且没有level时才设置为2，否则保留原有值
        level: item.level !== undefined ? item.level : (props.isFirstLevel ? 2 : undefined),
        stepDescription: cleanHtmlContent(item.stepDescription)
    }))
})

// 本地数据副本，用于拖拽（乐观更新）
const localData = ref([])

// 异步处理指令数据
const processCommandsAsync = async (data) => {
    if (!Array.isArray(data) || data.length === 0) {
        return []
    }
    
    // 处理数据：优先使用item自身的level，只有在第一层且没有level时才默认设置为2
    const processedPromises = data.map(item => {
        // 如果item已经有level，使用它；否则，只有第一层节点才默认设置为2
        const itemLevel = item.level !== undefined ? item.level : (props.isFirstLevel ? 2 : undefined)
        // 传入level参数，让processStepItem处理
        return processStepItem(item, itemLevel !== undefined ? itemLevel : null)
    })
    return await Promise.all(processedPromises)
}

// 递归收集所有节点的负责人ID
const collectResponsibleUserIds = (items) => {
    const userIds = new Set()
    if (!Array.isArray(items)) return userIds
    
    items.forEach(item => {
        if (item && item.responsibleUserId) {
            userIds.add(item.responsibleUserId)
        }
        if (item && item.children && Array.isArray(item.children)) {
            const childUserIds = collectResponsibleUserIds(item.children)
            childUserIds.forEach(id => userIds.add(id))
        }
    })
    return userIds
}

// 监听 processedData 的变化，同步到本地数据
watch(processedData, async (newData) => {
    // 先设置基本数据
    localData.value = [...(newData || [])]
    
    // 异步处理指令数据
    try {
        const processed = await processCommandsAsync(newData)
        localData.value = processed
        
        // 预加载所有负责人的用户信息
        const userIds = collectResponsibleUserIds(processed)
        userIds.forEach(userId => {
            const userIdStr = String(userId)
            if (userId && !userInfoCache[userIdStr]) {
                getUserById(userId).catch(err => {
                    console.error('预加载用户信息失败:', err)
                })
            }
        })
    } catch (error) {
        console.error('处理指令数据失败:', error)
    }
}, { deep: true, immediate: true })

// 监听 marginLeft 的变化，更新CSS变量
watch(() => props.marginLeft, (newMarginLeft) => {
    document.documentElement.style.setProperty('--dynamic-margin-left', `${newMarginLeft}px`);
}, { immediate: true })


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

const setFilds = (item) => {
    console.log('这是节点！！！！！！！', item);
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
                responsiblePostId: normalizeResponsibleField(item.responsiblePostId),
                responsibleDeptId: normalizeResponsibleField(item.responsibleDeptId),
                responsibleUserId: normalizeResponsibleField(item.responsibleUserId),
                timeLimit: item.timeLimit !== undefined && item.timeLimit !== null ? Number(item.timeLimit) : undefined,
                commandIdList: item.commands && Array.isArray(item.commands)
                    ? item.commands.map(cmd => cmd.id).filter(id => id !== undefined && id !== null).map(id => String(id))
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
            responsiblePostId: normalizeResponsibleField(step.responsiblePostId),
            responsibleDeptId: normalizeResponsibleField(step.responsibleDeptId),
            responsibleUserId: normalizeResponsibleField(step.responsibleUserId),
            timeLimit: step.timeLimit !== undefined && step.timeLimit !== null ? Number(step.timeLimit) : undefined,
            commandIdList: commandIdList.map(id => String(id))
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
    // padding-left: 10px;
    padding-left: var(--step-item-padding-left);
    margin-left: var(--dynamic-margin-left);
    position: relative;
    cursor: pointer;

    // border: 1px solid red;
    .specialLine {
        position: absolute;
        top: 10px;
        left: -0px;
        border-left: 1px solid var(--main-color);
        transform: translateX(-50%);
        // width: 100px;
        height: 100%;
    }

    // 节点圆形标识样式
    .node-circle {
        width: var(--circle-width);
        height: var(--circle-width);
        border-radius: 50%;
        padding: 5px;
        background-color: var(--main-color);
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
        .addHasVerticalLine{
            &:before{
                content: '';
                position: absolute;
                // width: var(--circle-width);
                width: 1px;
                // height: 100%;
                height: calc(100% + var(--node-content-wrapper-margin-bottom));
                // background:var(--main-color);
                left: calc(50% - 1px);
                // left: 0px;
                border-left: 1px solid var(--main-color);
                top: 0px;
                z-index: -1;
                transform: translate(0, -50%); 
                transform: translate(50% , -50%); 
            }
        }
    }

    // 子节点圆环样式（浅蓝色外圈，白色内圈）
    .node-circle.child-node-circle {
        background-color: #4be1ff; // 浅蓝色外圈
        // 保持原有的 position: absolute 定位，不覆盖父级样式
        z-index: 2;
        &::before {
            content: '';
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 9px;
            height: 9px;
            border-radius: 50%;
            background-color: #fff; // 白色内圈
            z-index: 2;
        }
        
        &::after {
            content: '';
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background-color: #4be1ff; // 浅蓝色中心
            z-index: 3;
        }
    }

    // 新增节点样式
    &.add-node-item {
        .node-content-wrapper {
            cursor: pointer;
            // border: 1px dashed #67C23A;
            border-radius: 4px;
            // padding: -5px 0px 0px 5px;

            // &:hover {
            //     background-color: #f0f9ff;
            //     border-color: #67C23A;
            // }
        }
    }

    // 节点内容包装器样式
    .node-content-wrapper {
        position: relative;
        // border: 1px solid #ddd;
        // border: 1px dashed #409eff;
        box-shadow: 0 0 6px 0 rgba(0, 0, 0, 0.1);
        border-radius: 6px;
        margin-bottom: var(--node-content-wrapper-margin-bottom);
        // margin-left: 10px;
        padding: var(--node-content-wrapper-padding-left);
        padding-top: var(--node-content-wrapper-padding-top);
        padding-bottom: var(--node-content-wrapper-padding-top);
        // margin-bottom: 10px;
        // overflow: hidden;
        // background-color: #f5f5f5;
        // padding: 5px;
        // box-sizing: border-box;


         // 水平连接线样式
         .hasHorizontalLine {
            position: absolute;
            width: var(--horizontal-line-length);
            top: var(--circle-width);
            // top: 30px;
            left: var(--hasHorizontalLine-position-left);
            // left:0;
            border-top: 1px solid #46a1ff;
            // transform: translateX(calc(-100% - 0px));
        }

        // 垂直连接线样式
        .hasVerticalLine {
            position: absolute;
            top: calc(var(--circle-width) + var(--circle-width) / 2 - 2px);
            bottom: 0px;
            left: var(--hasVerticalLine-position-left);
            width: 1px; 
            // height: 100%;
            height: calc(100% + var(--node-content-wrapper-margin-bottom));
            border-left: 1px solid #46a1ff;
            // background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            transform: translateX(-50%);
            z-index: 0;
            // border: 1px solid red;
        }
        .is-last{
            height: calc(100% + var(--circle-width)/2 - 5px + var(--node-content-wrapper-padding-top));
        }

        .node-actions {
            position: absolute;
            // margin-top: 10px;
            right: var(--node-content-wrapper-padding-left);
            top: 2px;
            // transform: translateX(100%);
            // opacity: 0;
            display: flex;
            gap: 5px;

            &.always-visible {
                opacity: 1;
            }

            .node-btn {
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

            // .btn-item-group {
            //     display: flex;
            //     justify-content: start;
            //     align-items: center;
            //     gap: 5px;
            //     border-radius: 25px;

            //     &:hover {
            //         background-color: #f5f5f5;
            //     }
            // }


            .btn-item {
                color:#46a1ff ;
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
                font-size: 11px;

                span {
                    margin-left: 2px;
                }

            }
        }



        // 编辑模式下，即使不hover也显示按钮
        .node-actions.always-visible {
            opacity: 1;
        }

        .step-field-text{
            font-size: 12px;
            color: #7d7d7d;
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
        margin-bottom: 8px;
        
        // 收起状态时 margin-bottom 为 0
        &.collapsed {
            margin-bottom: 0;
        }
        &::before {
            content: '';
            position: absolute;
            left: calc(-1 * var(--node-content-wrapper-padding-left));
            top: 10%;
            bottom: 10%;
            width: 3px;
            background: #0072da;
            border-radius: 2px;
        }

        .step-title-text {
            // display: flex;
            max-width: 100%;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            font-weight: 500;
            // vertical-align: middle;
           
        }

       
    }
    .child-node-title{
        &::before { 
            content: '';
            position: absolute;
            left: calc(-1 * var(--node-content-wrapper-padding-left));
            top: 10%;
            bottom: 10%;
            width: 3px;
            background: #4be1ff;
            border-radius: 2px;
        }
    }

    // // 子节点标题前的伪元素颜色改为浅蓝色
    // &:has(.child-node-circle) .node-title::before {
    //     background: #87CEEB; // 浅蓝色
    // }

    .descBox{
        display: flex;
        align-items:flex-start;
        justify-content: start;
        font-size: 12px;
        // 避免容器变窄时子元素被挤压到下一行导致高度被撑开
        flex-wrap: nowrap;
        .step-description-text{
            // max-width: 100%;
            // width: 65px;
            height: 100%;
            // max-width: 80px;
            min-width: 65px;
            // background-color: red;
            color: #7d7d7d;
        }
         // 节点描述样式
        .node-desc {
            // 允许在收起时可收缩并配合省略控制高度
            flex: 1 1 auto;
            min-width: 0;
            position: relative;
            min-height: 20px;
            // margin-top: 5px;
            color: #000;
            line-height: 1.5;
            padding-left: 12px;
            // 避免收起时宽度变窄导致长文本换行撑高，最多展示 2 行
            display: -webkit-box;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 2;
            line-clamp: 2;
            overflow: hidden;
            text-overflow: ellipsis;
            word-break: break-word;
            max-height: 42px; // 2 行 * 行高 21px

            // 重置列表项的默认颜色
            :deep(li) {
                color: #000 !important;
            }

            // 设置marker颜色为用户设置的颜色
            :deep(li[style*="--marker-color"])::marker {
                color: var(--marker-color);
            }
        }

    }
    .commandBox{
        display:flex;
        margin-top: 15px;
        .node-command-tag{
            color: #318ce1;
            border: none;
            margin-right: 5px;
        }
    }
    .otherBox{
        margin-top: 15px;
        font-size: 12px;
        color: #7d7d7d;
        display:flex;
        
        .resUser{
            display:flex;
        }
        .timeLimit{
            display:flex;
            margin-left: 30px;
        }
        .fieldV{
            color: #000;
        }
    }
   
}

// 内容区域的淡入淡出动画
.slide-fade-enter-active {
    transition: all 0.3s ease-out;
}

.slide-fade-leave-active {
    transition: all 0.3s ease-in;
}

.slide-fade-enter-from {
    opacity: 0;
    transform: translateY(-10px);
}

.slide-fade-leave-to {
    opacity: 0;
    transform: translateY(-10px);
}

// 子节点容器的下拉动画
.slide-down-enter-active {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    overflow: hidden;
}

.slide-down-leave-active {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    overflow: hidden;
}

.slide-down-enter-from {
    opacity: 0;
    transform: translateY(-20px);
    max-height: 0;
}

.slide-down-enter-to {
    opacity: 1;
    transform: translateY(0);
    max-height: 10000px;
}

.slide-down-leave-from {
    opacity: 1;
    transform: translateY(0);
    max-height: 10000px;
}

.slide-down-leave-to {
    opacity: 0;
    transform: translateY(-20px);
    max-height: 0;
}
</style>

<style lang="scss">
:root {

    // 主要颜色
    --main-color: #0072da;

    // 步骤项的左边的距离 
    --step-item-padding-left: 15px;

    // node-content-wrapper距下面的距离
    --node-content-wrapper-margin-bottom: 15px;

    //node-content-wrapper的内边距
    --node-content-wrapper-padding-left: 10px;
    --node-content-wrapper-padding-top: 8px;

    // 动态marginLeft变量（通过JavaScript设置）
    --dynamic-margin-left: 40px;

    // 圆宽高
    --circle-width: 15px;

    // 水平线的长度
    --horizontal-line-length: calc(var(--dynamic-margin-left) + var(--circle-width) / 1);

    //水平连接线的位置是相对node-title步骤标题的左边的距离
    // 步骤盒子左边的marginLeft *2 + 容器盒子的内边距 + 圆的宽度/2 - 线条本身的宽度2px
    --hasHorizontalLine-position-left: calc(-1 * (var(--node-content-wrapper-padding-left) + var(--step-item-padding-left) + var(--dynamic-margin-left) + var(--circle-width) / 2 - 2px ) );

    // 垂直连接线的位置是相对于node-content-wrapper整个盒容器的左边的距离
    --hasVerticalLine-position-left: calc(-1 * var(--step-item-padding-left));


}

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
