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
    <!-- 步骤条 - 使用面包屑箭头样式 -->
    <div class="custom-step-navigation">
      <div
        v-for="(step, index) in stepList"
        :key="index"
        class="step-item"
        :class="{
          'step-active': currentStep === index,
          'step-completed': currentStep > index,
          'step-pending': currentStep < index
        }"
      >
        <div class="step-content">
          <div class="step-number">
            <el-icon v-if="currentStep > index" class="check-icon">
              <Check />
            </el-icon>
            <span v-else>{{ index + 1 }}</span>
          </div>
          <span class="step-title">{{ step.title }}</span>
        </div>
        <el-icon v-if="index < stepList.length - 1" class="arrow-icon">
          <ArrowRight />
        </el-icon>
      </div>
    </div>

    <!-- 第一步：预案信息 -->
    <div v-show="currentStep === 0">
      <div class="form-title">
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
          <el-col :span="16">
            <el-form-item label="预案编号" prop="planNo" required v-if="formType != 'create'">
              <el-input v-model="formData.planNo" disabled placeholder="请输入预案编号" />
            </el-form-item>
          </el-col>
          <el-col :span="16">
            <el-form-item label="预案名称" prop="planName" required>
              <el-input v-model="formData.planName" placeholder="请输入预案名称" />
            </el-form-item>
          </el-col>

          <el-col :span="16">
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
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="16">
            <el-form-item label="响应级别" prop="planLevels" required>
              <!-- 整数输入 -->
              <el-input-number v-model="formData.planLevels" :min="1" :max="5" :step="1" placeholder="请输入响应级别" style="width: 100%"/>
            </el-form-item>
          </el-col>

          <el-col :span="16">
            <el-form-item label="状态" prop="status" required>
              <el-select v-model="formData.status" clearable placeholder="请选择状态" style="width: 100%">
                <el-option
                  v-for="dict in getIntDictOptions(DICT_TYPE.START_STOP_STATUS)"
                  :key="parseInt(dict.value as any)"
                  :label="dict.label"
                  :value="parseInt(dict.value as any)"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>

  

    <!-- 第二步：预警流程信息 -->
    <div v-show="currentStep === 1">
      <div class="form-title-wrapper">
        <div class="form-title">
          <h4>预警流程信息</h4>
        </div>
        <el-button 
          :type="isEditMode ? 'warning' : 'primary'" 
          :icon="isEditMode ? Lock : Edit"
          @click="toggleEditMode"
          size="small"
          class="edit-mode-button"
        >
          {{ isEditMode ? '退出编辑模式' : '进入编辑模式' }}
        </el-button>
      </div>

      <div class="table-container">
        <!-- 当 steps 为空时显示提示 -->
        <!-- <div v-if="!warningSteps || warningSteps.length === 0" class="tipBox" @click="addFirstStep('warning')">
          <el-icon class="add-icon"><DocumentAdd /></el-icon>
          <div class="tip-text">点击添加预警流程</div>
        </div> -->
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
        <div class="form-title">
          <h4>流程信息</h4>
        </div>
        <el-button 
          :type="isEditMode ? 'warning' : 'primary'" 
          :icon="isEditMode ? Lock : Edit"
          @click="toggleEditMode"
          size="small"
          class="edit-mode-button"
        >
          {{ isEditMode ? '退出编辑模式' : '进入编辑模式' }}
        </el-button>
      </div>

      <div class="table-container">
        <!-- 当 steps 为空时显示提示 -->
        <!-- <div v-if="!responseSteps || responseSteps.length === 0" class="tipBox" @click="addFirstStep('response')">
          <el-icon class="add-icon"><DocumentAdd /></el-icon>
          <div class="tip-text">点击添加响应流程</div>
        </div> -->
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
                @update-tree-data="updateTreeData"
                @change-active="handleChangeActiveResponse"
              />  
            </div>
            {{ item }}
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
      <div style="padding: 5px;">
        <el-button v-if="currentStep > 0" @click="currentStep = currentStep - 1">上一步</el-button>
        <el-button v-if="currentStep === 2" type="primary" @click="submitForm">确 定</el-button>
        <el-button v-if="currentStep === 1" type="primary" @click="goToResponseStep">下一步</el-button>
        <el-button v-if="currentStep === 0" type="primary" @click="handleNextStep">下一步</el-button>
        <el-button @click="dialogVisible = false">取 消</el-button>
      </div>
    </template>
  </el-drawer>
</template>
<script lang="ts" setup>
import { nextTick, computed } from 'vue'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { FormRules, ElMessageBox } from 'element-plus'
import { DocumentAdd, Edit, Lock, Check, ArrowRight } from '@element-plus/icons-vue'
import * as PlanApi from '@/api/emergency/plan'
import * as PlanGroupApi from '@/api/emergency/planGroup'
import { handleTree } from '@/utils/tree'
import TreeStep from './component/TreeStep.vue'
import { createStep } from '@/api/emergency/step'

defineOptions({ name: 'PlanForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const currentStep = ref(0) // 当前步骤：0-预案信息，1-预警流程，2-响应流程
const planId = ref<number | undefined>(undefined) // 创建的预案ID

// 步骤列表配置
const stepList = [
  { title: '填写预案信息' },
  { title: '预警阶段步骤' },
  { title: '响应阶段步骤' }
]

interface StepItem {
  id?: number | string
  name?: string
  value?: string | number
  stepStage?: number | string
  data?: any[]
}

const formData = ref<{
  planNo: string
  planName: string
  planType: string | number
  planLevels: number | null
  customConfig: Record<string, unknown> | null
  status: number
  steps: StepItem[]
}>({
  planNo: '',
  planName: '',
  planType: '',
  planLevels: 3,
  customConfig: null,
  status: 0,
  steps: []
})

const customConfigText = ref('') // 自定义配置的文本输入

const formRules = reactive<FormRules>({
  planNo: [{ required: true, message: '预案编号不能为空', trigger: 'blur' }],
  planName: [{ required: true, message: '预案名称不能为空', trigger: 'blur' }],
  planType: [{ required: true, message: '预案类型不能为空', trigger: 'change' }],
  planLevels: [{ required: true, message: '响应级别不能为空', trigger: 'change' }],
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
  return steps.filter(step => Number(step?.stepStage) === 2)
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

// 预案分类树选项
const planCategoryTreeOptions = ref<any[]>([])

/** 获取预案分类树数据 */
const getPlanCategoryTreeOptions = async () => {
  try {
    const data = await PlanGroupApi.getPlanGroupTree({})
    // 如果返回的是树形数据，直接使用；否则使用 handleTree 转换
    let treeData: any[] = []
    if (Array.isArray(data) && data.length > 0 && data[0].children) {
      treeData = data
    } else {
      treeData = handleTree(data || [], 'id', 'parentId', 'children')
    }
    // 过滤出只有叶子节点可选的树
    planCategoryTreeOptions.value = filterLeafNodesOnly(treeData)
  } catch (error) {
    console.error('获取预案分类树数据失败:', error)
    planCategoryTreeOptions.value = []
  }
}

/** 过滤树，只允许选择叶子节点 */
const filterLeafNodesOnly = (nodes: any[]): any[] => {
  return nodes.map(node => {
    const hasChildren = node.children && node.children.length > 0
    return {
      ...node,
      children: hasChildren ? filterLeafNodesOnly(node.children) : undefined,
      disabled: hasChildren // 有子节点的节点禁用
    }
  })
}

/** 生成预案唯一码，前缀 + 时间戳 + 随机字符串 */
const generatePlanNo = (): string => {
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `PLAN-${timestamp}${random}`
}



const getPlanDetailById = async (id) => {
  const result = await PlanApi.getPlanById({ id })
  // 处理 planLevels：如果是数组，取长度；如果是数字，直接使用；否则为 null
  let planLevelsValue: number | null = null
  if (Array.isArray(result?.planLevels)) {
    planLevelsValue = result.planLevels.length
  } else if (typeof result?.planLevels === 'number') {
    planLevelsValue = result.planLevels
  } else if (result?.planLevels !== undefined && result?.planLevels !== null && result?.planLevels !== '') {
    const numValue = Number(result.planLevels)
    planLevelsValue = isNaN(numValue) ? null : numValue
  }
  
  formData.value = {
    ...formData.value,
    ...result,
    planLevels: planLevelsValue,
    customConfig: result?.customConfig ?? null,
    steps: result?.steps ?? [],
    status: result.status ? Number(result.status) : 0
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
/** 将数值级别转换为罗马数字数组 */
const convertPlanLevelsToRomanArray = (level: number | string | null) => {
  if (level === null || level === undefined) return []
  const numericLevel = Number(level)
  if (Number.isNaN(numericLevel) || numericLevel < 1) return []
  return romanLevels.slice(0, Math.min(numericLevel, romanLevels.length))
}

// 预案响应分组列表
// const planGroupList = ref<any>([])
// const getPlanGroupList = async () => {
//   const result = await PlanGroupApi.getPlanGroupList({})
//   planGroupList.value = result?.data
// }
const organizeTreeData = () => {

  // 写个递归将formData.value.steps每一级标注level
  const markLevel = (steps: any[], level: number) => {
    steps.forEach((step: any) => {
      step.level = level
      if (step.children && step.children.length > 0) {
        markLevel(step.children, level + 1)
      }
    })
  }
  markLevel(formData.value.steps, 1)
  console.log('formData.value.steps:', formData.value.steps)


  // // 如果 steps 为空或不是数组，直接返回
  // if (!formData.value.steps || !Array.isArray(formData.value.steps)) {
  //   return
  // }

  // // 收集所有扁平数据（可能分散在 steps 的 data 字段中，或者 steps 本身就是扁平数据）
  // let flatData: any[] = []
  
  // // 遍历 steps，收集所有扁平数据
  // formData.value.steps.forEach((step: any) => {
  //   if (step.data && Array.isArray(step.data)) {
  //     // 如果 step 有 data 字段，收集 data 中的数据
  //     // 需要将树形数据扁平化
  //     const flattenTree = (nodes: any[]): any[] => {
  //       let result: any[] = []
  //       nodes.forEach(node => {
  //         // 移除 children 字段，因为我们要重新构建树
  //         const { children, ...nodeWithoutChildren } = node
  //         result.push(nodeWithoutChildren)
  //         if (children && Array.isArray(children) && children.length > 0) {
  //           result = result.concat(flattenTree(children))
  //         }
  //       })
  //       return result
  //     }
  //     flatData = flatData.concat(flattenTree(step.data))
  //   } else if (step.id && (step.parentId !== undefined || step.stepTitle)) {
  //     // 如果 step 本身就是步骤数据（有 id 和 parentId 或 stepTitle），直接收集
  //     // 移除 children 字段（如果存在）
  //     const { children, ...stepWithoutChildren } = step
  //     flatData.push(stepWithoutChildren)
  //   }
  // })

  // // 如果没有扁平数据，直接返回
  // if (flatData.length === 0) {
  //   return
  // }

  // // 找出所有 parentId 为 null 的根节点
  // const rootNodes = flatData.filter(item => 
  //   item.parentId === null || 
  //   item.parentId === 0 || 
  //   item.parentId === undefined ||
  //   item.parentId === ''
  // )
  
  // // 为每个根节点构建树
  // const treeArrays: any[][] = []
  
  // rootNodes.forEach(rootNode => {
  //   // 构建以该根节点为起点的树，并标注 level
  //   const buildTree = (parentId: any, level: number): any[] => {
  //     const children = flatData.filter(item => item.parentId === parentId)
  //     if (children.length === 0) {
  //       return []
  //     }
  //     return children.map(child => ({
  //       ...child,
  //       level: level,
  //       children: buildTree(child.id, level + 1)
  //     }))
  //   }
    
  //   // 每个根节点形成一个树数组（包含该根节点及其所有子节点）
  //   // 根节点的 level 为 1
  //   const tree = [{
  //     ...rootNode,
  //     level: 1,
  //     children: buildTree(rootNode.id, 2)
  //   }]
    
  //   treeArrays.push(tree)
  // })

  // // 将多个树数组放到 formData.value.steps 中
  // // 每个树数组作为一个 StepItem 的 data 字段
  // if (treeArrays.length > 0) {
  //   // 如果原来的 steps 结构是 [{id, name, value, data}, ...]，需要保留元数据
  //   const originalSteps = formData.value.steps
  //   const hasMetadata = originalSteps.length > 0 && originalSteps[0]?.name && originalSteps[0]?.value
    
  //   if (hasMetadata) {
  //     // 保留元数据，更新 data 字段
  //     formData.value.steps = treeArrays.map((tree, index) => ({
  //       ...(originalSteps[index] || {}),
  //       data: tree
  //     })) as StepItem[]
  //   } else {
  //     // // 如果没有元数据，将每个树数组作为 StepItem 的 data 字段
  //     formData.value.steps = treeArrays.map((tree, index) => tree) as StepItem[]
  //   }
  // }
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
    // 验证 planLevels 不能为空
    if (formData.value.planLevels === null || formData.value.planLevels === undefined) {
      message.warning('响应级别不能为空')
      formLoading.value = false
      return
    }
    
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
      
      const planLevelsArray = convertPlanLevelsToRomanArray(formData.value.planLevels)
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
          planLevel: ''
        }
        createStep(warningObj).then(res => {
        let thenObj={
          planId: planId.value,
          parentId: res,
          stepTitle: `点击添加步骤标题`,
          stepDescription: `点击添加步骤描述`,
          stepStage:1,
        }
         createStep(thenObj)
      })
      
      const createStepPromises = planLevelsArray.map((level: string) => {
        const obj = {
          planId: planId.value,
          parentId: null,
          stepTitle: `${level}级响应`,
          stepStage:2,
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
            stepTitle: `点击添加步骤标题`,
            stepDescription: `点击添加步骤描述`,
            stepStage:2,
          }
          createStep(thenObj)
        }
      })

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
    currentStep.value = 1

  } catch (error) {
    console.error('创建预案失败:', error)
  } finally {
    formLoading.value = false
  }
}

/** 跳转到响应流程步骤 */
const goToResponseStep = () => {
  currentStep.value = 2
}

/** 打开弹窗 */
const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = type === 'create' ? '新增预案' : '修改预案'
  formType.value = type
  currentStep.value = 0 // 重置到第一步
  planId.value = undefined
  hasRefreshed.value = false // 重置刷新标志
  resetForm()

  // 获取预案分类树数据
  await getPlanCategoryTreeOptions()

  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      const data = await PlanApi.getPlanById({ id })
      // 处理 planLevels：如果是数组，取长度；如果是数字，直接使用；否则为 null
      let planLevelsValue: number | null = null
      if (Array.isArray(data?.planLevels)) {
        planLevelsValue = data.planLevels.length
      } else if (typeof data?.planLevels === 'number') {
        planLevelsValue = data.planLevels
      } else if (data?.planLevels !== undefined && data?.planLevels !== null && data?.planLevels !== '') {
        const numValue = Number(data.planLevels)
        planLevelsValue = isNaN(numValue) ? null : numValue
      }
      
      formData.value = {
        ...formData.value,
        ...data,
        planLevels: planLevelsValue,
        customConfig: data?.customConfig ?? null,
        steps: data?.steps ?? [],
        status: data.status ? Number(data.status) : 0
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
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const hasRefreshed = ref(false) // 标记是否已经刷新过列表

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
    planLevels: null,
    customConfig: null,
    status: 0,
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

</style>


<style lang="scss">
/* 自定义步骤导航样式 - 面包屑箭头风格 */
.custom-step-navigation {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 10px;
  padding: 0 0 20px 0;
  width: 90%;
  max-width: 800px;
  margin-left: auto;
  margin-right: auto;

  .step-item {
    display: flex;
    align-items: center;
    position: relative;
    transition: all 0.3s ease;

    &:hover:not(.step-active) {
      .step-content {
        background-color: #ecf5ff;
        transform: translateY(-2px);
      }

      .step-number {
        border-color: #409eff;
        color: #409eff;
      }

      .step-title {
        color: #409eff;
      }
    }
  }

  .step-content {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 20px;
    border-radius: 20px;
    transition: all 0.3s ease;
    cursor: pointer;
  }

  .step-number {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    font-weight: 600;
    transition: all 0.3s ease;
    flex-shrink: 0;
  }

  .step-title {
    font-size: 14px;
    font-weight: 500;
    white-space: nowrap;
    transition: all 0.3s ease;
  }

  .arrow-icon {
    margin: 0 8px;
    font-size: 16px;
    color: #dcdfe6;
    transition: all 0.3s ease;
  }

  /* 已完成状态 */
  .step-completed {
    .step-content {
      background-color: #f0f9ff;
    }

    .step-number {
      background: linear-gradient(135deg, #67c23a, #85ce61);
      color: white;
      border: 2px solid #67c23a;
    }

    .step-title {
      color: #67c23a;
      font-weight: 600;
    }

    .arrow-icon {
      color: #67c23a;
    }

    .check-icon {
      font-size: 16px;
    }
  }

  /* 当前激活状态 */
  .step-active {
    .step-content {
      background: linear-gradient(135deg, #409eff, #66b1ff);
      box-shadow: 0 4px 12px rgba(64, 158, 255, 0.3);
      transform: scale(1.05);
    }

    .step-number {
      background: white;
      color: #409eff;
      border: 2px solid white;
      font-weight: 700;
    }

    .step-title {
      color: white;
      font-weight: 600;
    }

    .arrow-icon {
      color: #409eff;
      font-weight: bold;
    }
  }

  /* 待处理状态 */
  .step-pending {
    .step-content {
      background-color: #f5f7fa;
    }

    .step-number {
      background-color: white;
      color: #c0c4cc;
      border: 2px solid #e4e7ed;
    }

    .step-title {
      color: #909399;
    }

    .arrow-icon {
      color: #dcdfe6;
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
  margin-bottom: 12px;
}

/* 样式1：带左边框的现代样式（当前使用） */
.form-title {
  position: relative;
  padding: 12px 20px;
  padding-left: 16px;
  border-left: 4px solid #409EFF;
  background: linear-gradient(to right, rgba(64, 158, 255, 0.08), transparent);
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  width: fit-content;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);

  h4 {
    margin: 0;
    color: #303133;
    font-weight: 600;
    font-size: 16px;
    letter-spacing: 0.5px;
  }
}

/* 样式3：卡片式标题（备用） */
/* .form-title {
  padding: 12px 24px;
  background: #fff;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  width: fit-content;

  h4 {
    margin: 0;
    color: #409EFF;
    font-weight: 600;
    font-size: 16px;
    position: relative;
    padding-left: 12px;

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 50%;
      transform: translateY(-50%);
      width: 4px;
      height: 18px;
      background: #409EFF;
      border-radius: 2px;
    }
  }
} */

.descriptionText {
  color: #999;
}

.tagText {
  cursor: pointer;
}
</style>