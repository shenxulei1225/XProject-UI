<template>
  <!-- 将 Dialog 替换为 Drawer -->
  <el-drawer 
    v-model="dialogVisible" 
    :title="dialogTitle" 
    direction="rtl"
    size="65%"
    class="custom-drawer"
    @close="handleDrawerClose"
  >
    <!-- 步骤条 - 使用进度条样式 -->
    <div class="progress-step-navigation">
      <div class="progress-steps-container">
        <!-- 步骤标题行 -->
        <div class="step-titles-row">
          <div
            v-for="(step, index) in stepList"
            :key="`title-${index}`"
            class="step-title-item"
            :class="{
              'step-active': currentStep === index,
              'step-completed': currentStep > index,
              'step-pending': currentStep < index
            }"
            :style="{ left: `${(index / (stepList.length - 1)) * 100}%` }"
          >
            {{ step.title }}
          </div>
        </div>
        
        <!-- 进度条和图标行 -->
        <div class="progress-bar-row">
          <div class="progress-bar-container">
            <!-- 分段进度条 - 连接相邻步骤，所以只有 stepList.length - 1 个segment -->
            <div
              v-for="(step, index) in stepList.slice(0, stepList.length - 1)"
              :key="`segment-${index}`"
              class="progress-segment"
              :class="{
                'segment-completed': currentStep > index + 1,
                'segment-active': currentStep === index + 1,
                'segment-pending': currentStep < index + 1,
                'direction-forward': stepDirection === 'forward',
                'direction-backward': stepDirection === 'backward',
                'should-clear-on-backward': stepDirection === 'backward' && index === currentStep
              }"
              :style="{
                left: `${(index / (stepList.length - 1)) * 100}%`,
                width: `${(1 / (stepList.length - 1)) * 100}%`
              }"
            >
              <div class="segment-fill"></div>
            </div>
            
            <!-- 步骤图标 -->
            <div
              v-for="(step, index) in stepList"
              :key="`icon-${index}`"
              class="step-icon-item"
              :class="{
                'step-active': currentStep === index,
                'step-completed': currentStep > index,
                'step-pending': currentStep < index
              }"
              :style="{ left: `${(index / (stepList.length - 1)) * 100}%` }"
            >
              <div class="step-icon">
                  <!-- <img :src="check_icon" alt="check" /> -->
                  <i class="iconfont check-icon">&#xe6a3;</i>
                <!-- <span v-else>{{ index + 1 }}</span> -->
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 第一步：预案信息 -->
    <div v-show="currentStep === 0" class="form-container">
      <div class="section-title">
        <h4>预案信息</h4>
      </div>
      <el-form
        ref="formRef"
        v-loading="formLoading"
        :model="formData"
        :rules="formRules"
        label-width="100px"
        style="padding: 20px;"
      >
        <el-row :gutter="20">
          <el-col :span="18">
            <el-form-item label="预案编号" prop="planNo" required v-if="formType != 'create'">
              <el-input v-model="formData.planNo" disabled placeholder="请输入预案编号" style="width: 80%"/>
            </el-form-item>
          </el-col>
          <el-col :span="18">
            <el-form-item label="预案名称" prop="planName" required>
              <el-input 
                v-model="formData.planName" 
                placeholder="请输入预案名称" 
                style="width: 80%"
                @blur="handlePlanNameBlur"
              />
              
            </el-form-item>
          </el-col>

          <el-col :span="18">
            <el-form-item label="预案类型" prop="planType" required>
              <el-tree-select
                v-model="formData.planType"
                :data="planCategoryTreeOptions"
                :props="{ label: 'name', value: 'id', children: 'children' }"
                placeholder="请选择预案类型"
                check-strictly
                default-expand-all
                clearable
                :render-after-expand="false"
                style="width: 80%"
              />
              <el-button type="primary" link @click="openPlanTypeManage" style="margin-left: 5px;">
                <span >类型管理</span>
                </el-button>
            </el-form-item>
          </el-col>
          <!-- <el-col :span="16" v-if="formType == 'create'">
            <el-form-item label="响应级别" prop="planLevels" required>
              <el-input-number v-model="formData.planLevels"  :disabled="formType == 'update'" :min="1" :max="5" :step="1" placeholder="请输入响应级别" style="width: 100%"/>
            </el-form-item>
          </el-col> -->
          <el-col :span="22" v-if="formType == 'create'">
            <el-form-item label="响应级别数" prop="planLevels" required>
              <el-checkbox-group v-model="formData.planLevels" style="width: 80%">
                <el-checkbox
                  v-for="dict in getIntDictOptions(DICT_TYPE.ROMAN_NUMBER)"
                  :key="dict.value"
                  :label="dict.value"
                >
                  {{ dict.label }}级
                </el-checkbox>
              </el-checkbox-group>
              <div class="form-item-tip">
                <!-- 问号图标 -->
                <el-icon class="question-icon"><QuestionFilled /></el-icon>
                该预案需要设置的响应级别数量。
                <!-- 如选择"一级"和"二级"，则在响应阶段步骤中将创建对应级别的响应流程。 -->
              即将创建
              <template v-for="(level, index) in formData.planLevels" :key="level">
                {{ getIntDictOptions(DICT_TYPE.ROMAN_NUMBER).find(item => item.value === level)?.label }}级
                <span v-if="index < formData.planLevels.length - 1">、</span>
              </template>
              响应级别。
              </div>
            </el-form-item>
          </el-col>



          <!-- <el-col :span="18">
            <el-form-item label="状态" prop="status" required>
              <el-select
                v-model="formData.status"
                clearable
                placeholder="请选择状态"
                style="width: 80%"
              >
                <el-option
                  v-for="dict in getIntDictOptions(DICT_TYPE.START_STOP_STATUS)"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </el-select>
            </el-form-item>
          </el-col> -->
        </el-row>
      </el-form>
    </div>

  

    <!-- 第二步：预警流程信息 -->
    <div v-show="currentStep === 1">
      <div class="form-title-wrapper">
        <div class="section-title">
          <h4>应急预警</h4>
        </div>
          <!-- <el-button 
            :type="isEditMode ? 'warning' : 'primary'" 
            :icon="isEditMode ? Lock : Edit"
            @click="toggleEditMode"
            size="small"
            class="edit-mode-button"
          >
            {{ isEditMode ? '退出编辑模式' : '进入编辑模式' }}
          </el-button> -->
      </div>

      <div class="table-container">
     
        <!-- 当 steps 有数据时显示列表 -->
        <template v-for="(item,resIndex) in warningSteps" :key="resIndex">
          <div
            class="tableBox" 
            :class="{ 'expanded': activeWarningTree === resIndex, 'collapsed': activeWarningTree !== resIndex }"
            :style="getTableBoxStyle(resIndex, warningSteps.length, activeWarningTree)"
          >
            <div class="tableBody">
              <TreeStep 
                ref="warningTreeStepRef"
                :treeData="{...item, index: resIndex}" 
                :index="resIndex"
                :isActive="activeWarningTree===resIndex"
                :isEditMode="isEditMode"
                :plan-id="planId"
                :plan-level="convertPlanLevelsToRomanArray(formData.planLevels)?.[resIndex]"
                :plan-category-id="formData.planType"
                @update-tree-data="updateTreeData"
                @change-active="handleChangeActiveWarning"
                
              />  
            </div>
            <div v-if="!warningSteps[0]?.children" class="tipBox" @click="addResLevel(item,resIndex,'warning')">
              <el-icon class="add-icon"><DocumentAdd /></el-icon>
              <div class="tip-text">点击添加预警流程</div>
            </div>
          </div>
        </template>
      </div>
    </div>

    <!-- 第三步：响应流程信息 -->
    <div v-show="currentStep === 2">
      <div class="form-title-wrapper">
        <div class="section-title">
          <h4>应急响应</h4>
        </div>
        <!-- <el-button 
          :type="isEditMode ? 'warning' : 'primary'" 
          :icon="isEditMode ? Lock : Edit"
          @click="toggleEditMode"
          size="small"
          class="edit-mode-button"
        >
          {{ isEditMode ? '退出编辑模式' : '进入编辑模式' }}
        </el-button> -->
      </div>

      <div class="table-container">
       
        <!-- 当 steps 有数据时显示列表 -->
        <template v-for="(item,resIndex) in responseSteps" :key="resIndex">
          <div
            class="tableBox" 
            :class="{ 'expanded': activeResponseTree === resIndex, 'collapsed': activeResponseTree !== resIndex }"
            :style="getTableBoxStyle(resIndex, responseSteps.length, activeResponseTree)"
          >
            <div class="tableBody">
              <TreeStep 
                ref="responseTreeStepRef"
                :treeData="{...item, index: resIndex}" 
                :index="resIndex"
                :isActive="activeResponseTree===resIndex"
                :isEditMode="isEditMode"
                :plan-id="planId"
                :plan-level="convertPlanLevelsToRomanArray(formData.planLevels)?.[resIndex]"
                :plan-category-id="formData.planType"
                @update-tree-data="updateTreeData"
                @change-active="handleChangeActiveResponse"
              />  
            </div>
            
            <!-- <div v-if="!item.children" class="tipBox" @click="addResLevel(item,resIndex,'response')">
              <el-icon class="add-icon"><DocumentAdd /></el-icon>
              <div class="tip-text">点击添加响应流程</div>
            </div> -->
          </div>
        </template>
      </div>
    </div>

    <!-- 抽屉底部操作按钮 -->
    <template #footer>
      <div class="plan-form-footer" style="padding: 5px;">
        <el-button v-if="currentStep > 0" @click="handlePrevStep">上一步</el-button>
        <el-button v-if="currentStep === 2" type="primary" @click="submitForm">确 定</el-button>
        <el-button v-if="currentStep === 1" type="primary" @click="goToResponseStep">下一步</el-button>
        <el-button v-if="currentStep === 0" type="primary" @click="handleNextStep">下一步</el-button>
        <el-button @click="dialogVisible = false">取 消</el-button>
      </div>
    </template>

    <!-- 操作指引按钮 -->
    <GuideButton v-if="dialogVisible" page-key="planForm" :step="currentStep" />
  </el-drawer>

  <!-- 分类管理抽屉 -->
  <CategoryDrawer
    ref="categoryDrawerRef"
    :fixed-business-type-code="'emergency_event'"
    @success="handleCategoryManageSuccess"
  />
</template>
<script lang="ts" setup>
import { nextTick, computed } from 'vue'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { FormRules } from 'element-plus'
import { DocumentAdd, Edit, Lock, Check, QuestionFilled } from '@element-plus/icons-vue'
import * as PlanApi from '@/api/emergency/plan'
import TreeStep from './component/TreeStep.vue'
import GuideButton from '../components/GuideButton.vue'
import CategoryDrawer from '@/views/system/category/CategoryDrawer.vue'
import { createStep } from '@/api/emergency/step'
import { matchPlanType } from '@/utils/planTypeMatcher'
import check_icon from '@/assets/svgs/check_icon.svg'

defineOptions({ name: 'PlanForm' })

// 接收父组件传递的分类树数据
const props = defineProps<{
  planCategoryTreeOptions?: any[]
}>()

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const currentStep = ref(0) // 当前步骤：0-预案信息，1-预警流程，2-响应流程
const planId = ref<number | undefined>(undefined) // 创建的预案ID
const stepDirection = ref<'forward' | 'backward'>('forward') // 步骤切换方向：forward-前进，backward-后退

// 步骤列表配置
const stepList = [
  { title: '填写预案信息' },
  { title: '应急预警步骤' },
  { title: '应急响应步骤' }
]

interface StepItem {
  id?: number | string
  name?: string
  value?: string | number
  stepStage?: number | string
  planLevel?: string | number
  data?: any[]
  children?: StepItem[]
}

const formData = ref<{
  planNo: string
  planName: string
  planType: string | number
  planLevels: number[]
  customConfig: Record<string, unknown> | null
  status: number
  steps: StepItem[]
}>({
  planNo: '',
  planName: '',
  planType: '',
  planLevels: [1, 2, 3],
  customConfig: null,
  status: 1,
  steps: []
})

const customConfigText = ref('') // 自定义配置的文本输入

const formRules = reactive<FormRules>({
  planNo: [{ required: true, message: '预案编号不能为空', trigger: 'blur' }],
  planName: [{ required: true, message: '预案名称不能为空', trigger: 'blur' }],
  planType: [{ required: true, message: '预案类型不能为空', trigger: 'change' }],
  planLevels: [{ 
    required: true, 
    type: 'array',
    min: 1,
    message: '请至少选择一个响应级别', 
    trigger: 'change' 
  }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})

const formRef = ref() // 表单 Ref

const resLevelList = ref<any>([
])

// 根据阶段过滤步骤数据，只取首个根节点
const warningSteps = computed(() => {
  const steps = formData.value?.steps || []
  return steps.filter(step => Number(step?.stepStage) === 1)
})
const responseSteps = computed(() => {
  const steps = formData.value?.steps || []
  const filteredSteps = steps.filter(step => Number(step?.stepStage) === 2)
  
  // 按照 planLevel 的罗马数字顺序排序：I -> II -> III -> IV -> V
  return filteredSteps.sort((a, b) => {
    const levelA = String(a?.planLevel || '')
    const levelB = String(b?.planLevel || '')
    
    // 如果 planLevel 为空，放到最后
    if (!levelA && !levelB) return 0
    if (!levelA) return 1
    if (!levelB) return -1
    
    // 根据罗马数字在 romanLevels 数组中的索引进行排序
    const indexA = romanLevels.indexOf(levelA)
    const indexB = romanLevels.indexOf(levelB)
    
    // 如果找不到索引，放到最后
    if (indexA === -1 && indexB === -1) return 0
    if (indexA === -1) return 1
    if (indexB === -1) return -1
    
    return indexA - indexB
  })
})

/**
 * 计算每个流程列的宽度：
 * - 收起列：始终占总宽度的 20%
 * - 展开列：占用剩余宽度 = 100% - 20% * (总列数 - 1)
 */
const getTableBoxStyle = (
  index: number,
  total: number,
  activeIndex: number
) => {
  const collapsedPercent = 20

  // 基础：所有列先按收起列宽度计算
  let widthPercent = collapsedPercent

  if (total <= 0) {
    return {}
  }

  // 当前为展开列时，占用剩余宽度
  if (index === activeIndex) {
    const collapsedTotal = collapsedPercent * (total - 1)
    widthPercent = Math.max(0, 100 - collapsedTotal)
  }

  const isLast = index === total - 1

  return {
    flex: `0 0 ${widthPercent}%`,
    borderRight: isLast ? 'none' : '1px solid #ebeef5'
  }
}

// 预案分类树选项（从父组件接收，并过滤为只允许选择叶子节点）
const planCategoryTreeOptions = computed(() => {
  const treeData = props.planCategoryTreeOptions || []
  return filterLeafNodesOnly(treeData)
})

/** 判断节点是否是叶子节点 */
const isLeafNode = (nodeId: any, tree: any[]): boolean => {
  if (!nodeId || !tree || tree.length === 0) return false
  
  const findNode = (nodes: any[]): any => {
    for (const node of nodes) {
      if (node.id == nodeId) {
        return node
      }
      if (node.children && node.children.length > 0) {
        const found = findNode(node.children)
        if (found) return found
      }
    }
    return null
  }
  
  const node = findNode(tree)
  if (!node) return false
  
  // 叶子节点：没有子节点或子节点数组为空
  return !node.children || node.children.length === 0
}

/** 过滤树，只允许选择叶子节点 */
const filterLeafNodesOnly = (nodes: any[]): any[] => {
  if (!nodes || nodes.length === 0) return []
  return nodes.map(node => {
    const hasChildren = node.children && node.children.length > 0
    return {
      ...node,
      children: hasChildren ? filterLeafNodesOnly(node.children) : undefined,
      disabled: hasChildren // 有子节点的节点禁用
    }
  })
}

/** 处理预案名称失焦事件：自动匹配类型 */
const handlePlanNameBlur = () => {
  const planName = formData.value.planName
  if (!planName || !planName.trim()) return
  
  // 如果已经有类型了，不自动匹配
  if (formData.value.planType) return
  
  const treeData = props.planCategoryTreeOptions || []
  const matchedTypeId = matchPlanType(planName, treeData, formData.value.planType)
  if (matchedTypeId) {
    formData.value.planType = matchedTypeId
    // 可选：显示提示信息
    // message.success(`已自动匹配类型：${matchedTypeName}`)
  }
}

/** 生成预案唯一码，前缀 + 时间戳 + 随机字符串 */
const generatePlanNo = (): string => {
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `PLAN-${timestamp}${random}`
}



const getPlanDetailById = async (id) => {
  const result = await PlanApi.getPlanById({ id })
  // 处理 planLevels：后端返回的可能是罗马数字数组，需要转换为数字数组
  let planLevelsValue: number[] = []
  if (Array.isArray(result?.planLevels)) {
    // 判断是罗马数字数组还是数字数组
    if (result.planLevels.length > 0 && typeof result.planLevels[0] === 'string') {
      // 罗马数字数组，转换为数字数组
      planLevelsValue = convertRomanArrayToPlanLevels(result.planLevels as string[])
    } else {
      // 已经是数字数组，直接使用
      planLevelsValue = result.planLevels as number[]
    }
  } else if (typeof result?.planLevels === 'number') {
    // 如果是单个数字，转换为数组（兼容旧数据）
    planLevelsValue = Array.from({ length: result.planLevels }, (_, i) => i + 1)
  }
  
  // 处理 status：确保始终是数字类型，避免字符串类型导致匹配不到字典选项
  let statusValue: number = 1
  if (result?.status !== undefined && result?.status !== null && result?.status !== '') {
    const numStatus = Number(result.status)
    statusValue = isNaN(numStatus) ? 1 : numStatus
  }
  
  formData.value = {
    ...formData.value,
    ...result,
    planLevels: planLevelsValue,
    customConfig: result?.customConfig ?? null,
    steps: result?.steps ?? [],
    status: statusValue
  }
}

const updateTreeData = async () => {
 await getPlanDetailById(planId.value)
  organizeTreeData()
  ElMessage.success('数据更新成功');
}

const activeWarningTree = ref(0)
const activeResponseTree = ref(0)
const warningTreeStepRef = ref()
const responseTreeStepRef = ref()

const isEditMode = ref(true) // 编辑模式状态

// 切换编辑模式
const toggleEditMode = () => {
  isEditMode.value = !isEditMode.value
}
// 处理活跃
const handleChangeActive = (payload, stage: 'warning' | 'response') => {
  const activeRef = stage === 'warning' ? activeWarningTree : activeResponseTree
  if (activeRef.value === payload.index) {
    if (activeRef.value >= 2) {
      activeRef.value = 0
    } else {
      activeRef.value++
    }
  } else {
    activeRef.value = payload.index
  }
}

const handleChangeActiveWarning = (payload) => handleChangeActive(payload, 'warning')
const handleChangeActiveResponse = (payload) => handleChangeActive(payload, 'response')
const romanLevels = ['I', 'II', 'III', 'IV', 'V']
// 添加第一个响应流程
const getTreeRefByStage = (stage: 'warning' | 'response') => {
  return stage === 'warning' ? warningTreeStepRef : responseTreeStepRef
}

const addFirstStep = (stage: 'warning' | 'response' = 'response') => {
  if (!planId.value) {
    message.warning('请先创建并保存预案后再添加流程')
    return
  }
  
  // 初始化第一个步骤项
  
  const firstLevel = romanLevels[0] || 'I'
  
  // 初始化 steps 数组，添加第一个响应级别
  if (!formData.value.steps || formData.value.steps.length === 0) {
    formData.value.steps = [{
      id: Date.now(),
      name: `${firstLevel}级响应`,
      value: firstLevel,
      data: []
    }]
    
    // 初始化 resLevelList
    if (!resLevelList.value || resLevelList.value.length === 0) {
      resLevelList.value = [{
        data: []
      }]
    }
    
    const treeRef = getTreeRefByStage(stage)
    nextTick(() => {
      if (treeRef.value && treeRef.value[0] && treeRef.value[0].addRootStep) {
        treeRef.value[0].addRootStep()
      }
    })
  }
}

const addResLevel = (_item: any, index: number, stage: 'warning' | 'response' = 'response') => {
  // 展开
  if (stage === 'warning') {
    activeWarningTree.value = index
  } else {
    activeResponseTree.value = index
  }
  // 根据stage判断是预警还是响应
  const treeRef = getTreeRefByStage(stage)
  if (treeRef.value && treeRef.value[0] && treeRef.value[0].addRootStep) {
    treeRef.value[0].addRootStep({..._item,stepStage: Number(_item.stepStage)});
  }

}
/** 将数值级别数组转换为罗马数字数组 */
const convertPlanLevelsToRomanArray = (levels: number[] | null) => {
  if (!levels || !Array.isArray(levels) || levels.length === 0) return []
  // 对级别进行排序，确保顺序正确
  const sortedLevels = [...levels].sort((a, b) => a - b)
  // 将数字级别转换为对应的罗马数字
  return sortedLevels
    .map(level => {
      const numericLevel = Number(level)
      if (Number.isNaN(numericLevel) || numericLevel < 1 || numericLevel > romanLevels.length) return null
      return romanLevels[numericLevel - 1]
    })
    .filter(level => level !== null) as string[]
}

/** 将罗马数字数组转换为数值级别数组 */
const convertRomanArrayToPlanLevels = (romanArray: string[] | null | undefined): number[] => {
  if (!romanArray || !Array.isArray(romanArray) || romanArray.length === 0) return []
  // 将罗马数字转换为对应的数字级别
  return romanArray
    .map(roman => {
      const index = romanLevels.indexOf(roman)
      return index >= 0 ? index + 1 : null
    })
    .filter(level => level !== null) as number[]
}

// 预案响应分组列表
// const planGroupList = ref<any>([])
// const getPlanGroupList = async () => {
//   const result = await PlanGroupApi.getPlanGroupList({})
//   planGroupList.value = result?.data
// }
const organizeTreeData = () => {
  // 递归排序函数：按照 stepOrder 排序
  const sortByStepOrder = (steps: any[]): any[] => {
    if (!steps || steps.length === 0) return steps
    
    // 对当前层级进行排序
    const sorted = [...steps].sort((a, b) => {
      const aOrder = Number(a?.stepOrder)
      const bOrder = Number(b?.stepOrder)
      
      // 如果 stepOrder 无效，放到最后
      if (isNaN(aOrder) && isNaN(bOrder)) return 0
      if (isNaN(aOrder)) return 1
      if (isNaN(bOrder)) return -1
      
      // 按 stepOrder 升序排列
      return aOrder - bOrder
    })
    
    // 递归排序子节点（直接修改原对象）
    sorted.forEach(step => {
      if (step.children && step.children.length > 0) {
        step.children = sortByStepOrder(step.children)
      }
    })
    
    return sorted
  }

  // 先按 stepOrder 排序
  formData.value.steps = sortByStepOrder(formData.value.steps)

  // 写个递归将formData.value.steps每一级标注level
  const markLevel = (steps: any[], level: number) => {
    steps.forEach((step: any) => {
      step.level = level
      if (step.children && step.children.length > 0) {
        markLevel(step.children, level + 1)
      }
      // if (step.commandIdList && step.commandIdList.length > 0) {
      //  console.log('step.commandIdList:', step.commandIdList)
      // //  step.commandIdList里转为数字
      // const step.commandIdList = step.commandIdList.map((id: string) => Number(id))
      // }
    })
  }
  markLevel(formData.value.steps, 1)
  console.log('formData.value.steps:', formData.value.steps)
}

/** 下一步：创建/更新预案并跳转到流程信息 */
const handleNextStep = async () => {
  // 校验表单
  if (!formRef.value) return
  const valid = await formRef.value.validate()
  if (!valid) return

  // // 处理自定义配置
  // if (customConfigText.value.trim()) {
  //   try {
  //     formData.value.customConfig = JSON.parse(customConfigText.value)
  //   } catch (error) {
  //     message.warning('自定义配置格式错误，请输入有效的JSON格式')
  //     return
  //   }
  // } else {
  //   // 后端要求无值时传 null
    formData.value.customConfig = null
  // }

  // 提交创建预案请求
  formLoading.value = true
  try {
    console.log('formData.value.planLevels:', formData.value)
    // 验证 planLevels 不能为空
    if (!formData.value.planLevels || !Array.isArray(formData.value.planLevels) || formData.value.planLevels.length === 0) {
      message.warning('请至少选择一个响应级别')
      formLoading.value = false
      return
    }
    
    // 将数字级别数组转换为罗马数字数组，用于发送给后端和创建步骤
    const planLevels = convertPlanLevelsToRomanArray(formData.value.planLevels)
    if (formType.value === 'update' && planId.value) {
      // 修改：更新已有预案
      const payload = {
        ...formData.value,
        id: planId.value,
        planLevels
      }
      await PlanApi.updatePlan(payload)
      message.success('预案更新成功，请继续填写流程信息')
    } else {
      // 新增：创建预案
      const data = {
        planNo: generatePlanNo(),
        planName: formData.value.planName,
        planType: formData.value.planType,
        planLevels,
        customConfig: formData.value.customConfig,
        status: formData.value.status,
        steps: []
      }
      
      // 复用已转换的 planLevels，避免重复转换
      const planLevelsArray = planLevels
      console.log('data:', data)
      const result = await PlanApi.createPlan(data)
      console.log('result:', result)
      planId.value = result

      // 等待1秒后再执行createStep
      await new Promise(resolve => setTimeout(resolve, 300))

      const warningObj = {
          planId: planId.value,
          parentId: null,
          stepStage:1,
          stepTitle: `预警阶段`,
          stepOrder: 0,
          planLevel: ''
        }
        createStep(warningObj).then(res => {
        let thenObj={
          planId: planId.value,
          parentId: res,
          stepTitle: `点击添加标题`,
          stepDescription: `点击添加步骤描述`,
          stepStage:1,
          planLevel: '' // 预警阶段的子步骤，planLevel 设置为空字符串
        }
         createStep(thenObj)
      })
      
      const createStepPromises = planLevelsArray.map((level: string, index: number) => {
        const obj = {
          planId: planId.value,
          parentId: null,
          stepTitle: `${level}级响应`,
          stepStage:2,
          stepOrder: index + 1,
          planLevel: level
        }
        console.log('obj:', obj)
        return createStep(obj)
      })
      
      await Promise.all(createStepPromises).then(res => {
        // 添加对应数量的步骤
        for (let i = 0; i < res.length; i++) {
          let thenObj={
            planId: planId.value,
            parentId: res[i],
            stepTitle: `点击添加标题`,
            stepDescription: `点击添加步骤描述`,
            stepStage:2,
            planLevel: planLevelsArray[i] // 从父步骤的响应级别继承
          }
          createStep(thenObj)
        }
      })
      await new Promise(resolve => setTimeout(resolve, 1000))
      message.success('预案创建成功，请继续填写流程信息')
    }
    // 获取预案响应分组列表
    // await getPlanGroupList()
    // console.log('planGroupList:', planGroupList.value)

   await getPlanDetailById(planId.value)
    // 跳转前,整理一下数据

    organizeTreeData()
    console.log('formData:', formData.value)
    // 跳转到下一步
    stepDirection.value = 'forward'
    currentStep.value = 1

  } catch (error) {
    console.error('创建预案失败:', error)
  } finally {
    formLoading.value = false
  }
}

/** 跳转到响应流程步骤 */
const goToResponseStep = async () => {
  // 保存预警流程数据
  if (!planId.value) {
    message.warning('预案ID不存在，无法保存数据')
    return
  }

  formLoading.value = true
  try {
    // 将数字级别数组转换为罗马数字数组
    const planLevels = convertPlanLevelsToRomanArray(formData.value.planLevels)
    
    // 更新预案数据
    const payload = {
      ...formData.value,
      id: planId.value,
      planLevels
    }
    await PlanApi.updatePlan(payload)
    
    // 刷新数据
    await getPlanDetailById(planId.value)
    organizeTreeData()
    
    message.success('预警流程保存成功')
    
    // 跳转到下一步
    stepDirection.value = 'forward'
    currentStep.value = 2
  } catch (error) {
    console.error('保存预警流程失败:', error)
    message.error('保存失败，请稍后重试')
  } finally {
    formLoading.value = false
  }
}

/** 处理上一步 */
const handlePrevStep = () => {
  stepDirection.value = 'backward'
  currentStep.value = currentStep.value - 1
}

/** 打开弹窗 */
const open = async (type: string, id?: number, defaultPlanType?: string | number) => {
  dialogVisible.value = true
  dialogTitle.value = type === 'create' ? '新增预案' : '修改预案'
  formType.value = type
  currentStep.value = 0 // 重置到第一步
  planId.value = undefined
  hasRefreshed.value = false // 重置刷新标志
  resetForm()

  // 新增时，如果有默认类型且是叶子节点，则设置默认类型
  if (type === 'create' && defaultPlanType) {
    // 验证是否是叶子节点
    const treeData = props.planCategoryTreeOptions || []
    const isLeaf = isLeafNode(defaultPlanType, treeData)
    if (isLeaf) {
      formData.value.planType = defaultPlanType
    }
  }

  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      const data = await PlanApi.getPlanById({ id })
      // 处理 planLevels：后端返回的可能是罗马数字数组，需要转换为数字数组
      let planLevelsValue: number[] = []
      if (Array.isArray(data?.planLevels)) {
        // 判断是罗马数字数组还是数字数组
        if (data.planLevels.length > 0 && typeof data.planLevels[0] === 'string') {
          // 罗马数字数组，转换为数字数组
          planLevelsValue = convertRomanArrayToPlanLevels(data.planLevels as string[])
        } else {
          // 已经是数字数组，直接使用
          planLevelsValue = data.planLevels as number[]
        }
      } else if (typeof data?.planLevels === 'number') {
        // 如果是单个数字，转换为数组（兼容旧数据）
        planLevelsValue = Array.from({ length: data.planLevels }, (_, i) => i + 1)
      }
      
      formData.value = {
        ...formData.value,
        ...data,
        planLevels: planLevelsValue,
        customConfig: data?.customConfig ?? null,
        steps: data?.steps ?? [],
        status: data?.status !== undefined && data?.status !== null && data?.status !== '' ? Number(data.status) : 1
      }
      customConfigText.value = data?.customConfig ? JSON.stringify(data.customConfig, null, 2) : ''
      planId.value = id
    } catch (error) {
      console.error('获取预案信息失败:', error)
    } finally {
      formLoading.value = false
    }
   
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 提交表单 */
const emit = defineEmits(['success', 'refresh-category']) // 定义 success 事件，用于操作成功后的回调
const hasRefreshed = ref(false) // 标记是否已经刷新过列表

/** 分类管理相关 */
const categoryDrawerRef = ref()
const openPlanTypeManage = () => {
  categoryDrawerRef.value?.open('create', undefined, 1)
}

/** 分类管理成功后刷新分类树 */
const handleCategoryManageSuccess = () => {
  emit('refresh-category')
}

const submitForm = async () => {
  // 这里可以保存流程信息
  // TODO: 调用保存流程信息的接口
  message.success(t('common.createSuccess'))
  hasRefreshed.value = true // 标记已刷新
  dialogVisible.value = false
  // 发送操作成功的事件
  emit('success')
}

/** 处理抽屉关闭事件 */
const handleDrawerClose = () => {
  // 如果还没有刷新过，则刷新列表（用于处理点击取消按钮的情况）
  if (!hasRefreshed.value) {
    emit('success')
  }
  // 重置刷新标志
  hasRefreshed.value = false
}

/** 重置表单 */
const resetForm = () => {
  formData.value = {
    planNo: '',
    planName: '',
    planType: '',
    planLevels: [1, 2, 3],
    customConfig: null,
    status: 1,
    steps: []
  }
  customConfigText.value = ''
  formRef.value?.resetFields()
}

// const editItem = (item: any) => { 
//   // 关闭所有编辑状态
//   processList.value.forEach(processItem => {
//     processItem.isEdit = false
//   })
//   // 开启当前项的编辑状态
//   item.isEdit = true
  
// }
// const finishEdit = (item: any) => {
//   item.isEdit = false
// }
</script>
<style lang="scss">
.table-container{
  display: flex;
  // 提示添加盒
  > .tipBox{
    width: 33.33%;
    height: 100%;
    max-height: 400px;
    min-height: 400px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    cursor: pointer;
    transition: all .3s;
   
    &:hover {
      border-radius: 5px;
      box-shadow: 0 2px 12px 0 rgba(0,0,0,.1);
      transform: translateY(-2px);
      
    }

    .add-icon {
      font-size: 40px;
      color: #C0C4CC;
      margin-bottom: 12px;
    }
    
    .tip-text {
      font-size: 14px;
      color: #909399;
    }
  }
  
  .tableBox{
     height: 100%;
    // border-right: 1px solid #ebeef5;
    transition: all 0.3s ease;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    
    &.expanded {
      flex: 0 0 60%;
      .tableBody {
        flex: 1;
      }
    }
    
    &.collapsed {
      flex: 0 0 20%;
      .tableBody {
        flex: 1;
      }
    }
    .tableBody{
      // width: 100%;
       overflow-y: auto;
      flex: 1;
    //  height: 400px;
    //  border-right: 1px solid #ebeef5;
    }
    .tipBox{
      width: 100%;
      height: 300px;
      max-height: 300px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      cursor: pointer;
      transition: all .3s;
     
      &:hover {
        border-radius: 5px;
        box-shadow: 0 2px 12px 0 rgba(0,0,0,.1);
        transform: translateY(-2px);
        
      }

      .add-icon {
        font-size: 40px;
        color: #C0C4CC;
        margin-bottom: 12px;
      }
      
      .tip-text {
        font-size: 14px;
        color: #909399;
      }

    }
  }
}

.form-item-tip {
  font-size: 12px;
  color: #666 !important;
  line-height: 1;
  display: block;
  display: flex;
  align-items: center;
  justify-content: start;
  
  .question-icon {
    margin-right: 4px;
  }
}

</style>


<style lang="scss">
/* 进度条步骤导航样式 */
.progress-step-navigation {
  margin-bottom: 20px;
  padding: 0px 0;
  width: 100%;

  .progress-steps-container {
    display: flex;
    flex-direction: column;
    width: 100%;
    padding: 0 60px;
    position: relative;
  }

  .step-titles-row {
    position: relative;
    margin-bottom: 0px;
    height: 24px;
    z-index: 3;

    .step-title-item {
      position: absolute;
      top: 0;
      transform: translateX(-50%);
      text-align: center;
      font-size: 14px;
      font-weight: 500;
      color: #303133;
      white-space: nowrap;
      transition: all 0.3s ease;

      &.step-completed {
        color: #303133;
      }

      &.step-active {
        color: #303133;
      }

      &.step-pending {
        color: #909399;
      }
    }
  }

  .progress-bar-row {
    position: relative;
    height: 40px;
    display: flex;
    align-items: center;
  }

  .progress-bar-container {
    width: 100%;
    height: 10px;
    position: relative;
    border-radius: 2px;
    overflow: visible;
  }

  .progress-segment {
    position: absolute;
    top: 0;
    height: 100%;
    background: #e6f1fc;
    border-radius: 0;
    overflow: hidden;

    .segment-fill {
      height: 100%;
      background: #0072da;
      transform-origin: left;
    }

    // 已完成状态：已完成到当前步骤，使用深蓝色
    &.segment-completed {
      background: #e6f1fc;
      .segment-fill {
        width: 100%;
        transition: none;
      }
    }

    // 当前激活状态：当前步骤到下一步骤
    &.segment-active {
      background: #e6f1fc;
      
      // 前进方向：从左到右填充
      &.direction-forward .segment-fill {
        width: 0%;
        border-radius: 10px;
        animation: fillForward 1s ease forwards;
      }
      
      // 后退方向：从右到左清空（只对应该清空的 segment 生效）
      &.direction-backward.should-clear-on-backward .segment-fill {
        width: 100%;
        border-radius: 10px;
        animation: fillBackward 1s ease forwards;
      }
      
      // 后退时，不应该清空的 segment 保持填充状态
      &.direction-backward:not(.should-clear-on-backward) .segment-fill {
        width: 100%;
        border-radius: 10px;
        transition: none;
      }
    }

    // 待处理状态：后面没完成的步骤
    &.segment-pending {
      background: #e6f1fc;
      
      .segment-fill {
        width: 0%;
        background: #e6f1fc;
        transition: none;
      }
      
      // 后退时，如果这个 segment 刚刚从 active 变为 pending，先播放清空动画
      &.should-clear-on-backward .segment-fill {
        width: 100%;
        background: #0072da;
        border-radius: 10px;
        animation: fillBackward 1s ease forwards;
      }
    }
  }

  // 前进动画：从左到右填充
  @keyframes fillForward {
    from {
      width: 0%;
    }
    to {
      width: 100%;
    }
  }

  // 后退动画：从右到左清空
  @keyframes fillBackward {
    from {
      width: 100%;
      transform-origin: right;
    }
    to {
      width: 0%;
      transform-origin: right;
    }
  }

  .step-icon-item {
    position: absolute;
    top: 50%;
    transform: translate(-50%, -50%);
    z-index: 3;
    transition: all 0.3s ease;

    .step-icon {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      // border:3px solid #409eff;
      display: flex;
      align-items: center;
      justify-content: center;
      // font-size: 14px;
      font-weight: 600;
      transition: all 0.3s ease;
      position: relative;
      background: #fff;

      .check-icon {
        font-size: 22px !important;
      }
    }

    // 已完成状态
    &.step-completed {
      .step-icon {
        color: #0072DA;
        border: 3px solid #0072DA;
      }
    }

    // 当前激活状态
    &.step-active {
      .step-icon {
        color: #a7d5ff;
        border: 3px solid #a7d5ff;
      }
    }

    // 待处理状态
    &.step-pending {
      .step-icon {
        color: #e6f1fc;
        border: 3px solid #e6f1fc;
        // font-size: 38px;
      }
    }
  }
}

/* 添加自定义样式减少标题底部间距 */
.custom-drawer {
  .el-drawer__header {
    margin-bottom: 10px !important; /* 默认是 20px 或更大 */
  }
}

.form-title-wrapper {
  display: flex;
  justify-content: space-between;
  align-items: center;
  // margin-bottom: 12px;
}



.descriptionText {
  color: #999;
}

.tagText {
  cursor: pointer;
}
</style>