import type { Config } from 'driver.js'

/**
 * 应急模块操作指引配置
 * 为每个页面定义操作指引步骤
 */

export interface GuideStep {
  element: string // CSS选择器，用于定位元素
  popover: {
    title: string // 标题
    description: string // 描述
    side?: 'top' | 'right' | 'bottom' | 'left' // 提示框位置
  }
}

/**
 * 预案管理页面指引配置
 */
export const planManageGuideSteps: GuideStep[] = [
  {
    element: '.plan-type-tree',
    popover: {
      title: '预案类型树',
      description: '左侧为预案类型树，可以点击类型来筛选对应的预案列表。点击"管理"可以管理预案分类。',
      side: 'right'
    }
  },
  // {
  //   element: '.pro-table-search, .el-form--inline',
  //   popover: {
  //     title: '搜索功能',
  //     description: '可以通过预案编号、预案名称、状态等条件进行搜索，快速找到需要的预案。',
  //     side: 'bottom'
  //   }
  // },
  {
    element: '.table-toolbar .toolbar-left .el-button--primary.btnAnimation',
    popover: {
      title: '新增预案',
      description: '点击"新增"按钮可以创建新的应急预案。',
      side: 'bottom'
    }
  },
  {
    element: '.el-table__body-wrapper',
    popover: {
      title: '预案列表',
      description: '这里显示所有的应急预案列表，您可以查看预案编号、名称、类型、状态等信息。点击"修改"可以编辑预案。',
      side: 'top'
    }
  }
]

/**
 * 预案表单页面指引配置 - 第一步：预案信息
 */
export const planFormGuideStepsStep0: GuideStep[] = [
  {
    element: '.custom-step-navigation',
    popover: {
      title: '步骤导航',
      description: '预案创建分为多个步骤，您可以通过顶部的步骤导航了解当前进度。',
      side: 'bottom'
    }
  },
  {
    element: '.form-container',
    popover: {
      title: '预案信息',
      description: '第一步：填写预案的基本信息，包括预案编号、名称、类型、响应级别等。请确保信息填写完整准确。',
      side: 'right'
    }
  },
  {
    element: '.plan-form-footer .el-button--primary',
    popover: {
      title: '下一步',
      description: '进入预警流程配置步骤。',
      side: 'top'
    }
  }
]

/**
 * 预案表单页面指引配置 - 第二步：预警流程信息
 */
export const planFormGuideStepsStep1: GuideStep[] = [
  // {
  //   element: '.custom-step-navigation',
  //   popover: {
  //     title: '步骤导航',
  //     description: '当前为第二步：预警阶段步骤配置。您可以在这里配置预警流程的各个步骤。',
  //     side: 'bottom'
  //   }
  // },
  // {
  //   element: '.form-title-wrapper',
  //   popover: {
  //     title: '预警流程信息',
  //     description: '在这里配置预警阶段的流程步骤。您可以点击"进入编辑模式"来编辑步骤。',
  //     side: 'bottom'
  //   }
  // },
  {
    element: '.table-container',
    popover: {
      title: '流程列表',
      description: '这里显示预警流程的步骤树。您可以点击步骤来编辑，也可以给当前添加子步骤。<br><strong>⚠️可以通过拖拽来调整步骤的顺序。</strong>',
      side: 'top'
    }
  },
  {
    element: '.plan-form-footer .el-button--primary',
    popover: {
      title: '下一步',
      description: '配置完成后，进入响应流程配置步骤。',
      side: 'top'
    }
  }
]

/**
 * 预案表单页面指引配置 - 第三步：响应流程信息
 */
// export const planFormGuideStepsStep2: GuideStep[] = [
//   {
//     element: '.custom-step-navigation',
//     popover: {
//       title: '步骤导航',
//       description: '当前为第三步：响应阶段步骤配置。您可以在这里配置响应流程的各个步骤。',
//       side: 'bottom'
//     }
//   },
//   {
//     element: '.form-title-wrapper',
//     popover: {
//       title: '响应流程信息',
//       description: '在这里配置响应阶段的流程步骤。您可以点击"进入编辑模式"来编辑步骤。',
//       side: 'bottom'
//     }
//   },
//   {
//     element: '.table-container',
//     popover: {
//       title: '流程列表',
//       description: '这里显示响应流程的步骤树。每个响应级别对应一个流程列，您可以分别配置。',
//       side: 'top'
//     }
//   },
//   {
//     element: '.plan-form-footer .el-button--primary',
//     popover: {
//       title: '完成',
//       description: '所有配置完成后，点击"确定"按钮保存预案。',
//       side: 'top'
//     }
//   }
// ]

/**
 * 预案表单页面指引配置（兼容旧版本，默认返回第一步的指引）
 */
export const planFormGuideSteps: GuideStep[] = planFormGuideStepsStep0

/**
 * 应急列表页面指引配置
 */
export const emergencyListGuideSteps: GuideStep[] = [
  {
    element: '.pro-table-search',
    popover: {
      title: '搜索功能',
      description: '您可以通过事件名称、状态等条件搜索应急事件。',
      side: 'bottom'
    }
  },
  {
    element: '.el-table__body-wrapper',
    popover: {
      title: '应急事件列表',
      description: '这里显示所有的应急事件，您可以查看事件详情、处理流程等信息。',
      side: 'top'
    }
  }
]

/**
 * 配置表单管理页面指引配置
 */
export const configFormManageGuideSteps: GuideStep[] = [
  {
    element: '.pro-table-search',
    popover: {
      title: '搜索功能',
      description: '您可以通过表单名称搜索配置表单。',
      side: 'bottom'
    }
  },
  {
    element: '.pro-table-header button[type="button"]',
    popover: {
      title: '新增表单',
      description: '点击"新增"按钮可以创建新的配置表单。',
      side: 'bottom'
    }
  },
  {
    element: '.el-table__body-wrapper',
    popover: {
      title: '表单列表',
      description: '这里显示所有的配置表单，您可以进行编辑、预览、删除等操作。',
      side: 'top'
    }
  }
]

/**
 * 字段匹配管理页面指引配置
 */
export const fieldsMatchGuideSteps: GuideStep[] = [
  {
    element: '.left-panel .panel-card',
    popover: {
      title: '分类树',
      description: '左侧为分类树，显示当前业务的所有分类。<br/><strong>⚠️⚠️⚠️注意：</strong>模型是指当前分类下的具体物品。例如：「消防设备 / 灭火器」是分类，「泡沫灭火器 A 型号」就是模型',
      side: 'right'
    }
  },
  {
    element: '.left-panel .el-select',
    popover: {
      title: '业务类型选择',
      description: '选择不同的业务类型，系统会显示对应业务类型下的分类树。',
      side: 'bottom'
    }
  },
  {
    element: '.center-panel .card-header .el-button--primary',
    popover: {
      title: '创建模型',
      description: '点击可以创建新的业务模型。模型创建后可以拖动绑定到左侧分类。',
      side: 'bottom'
    }
  },
  {
    element: '.center-panel .model-list-container',
    popover: {
      title: '模型列表',
      description: '这里显示当前分类下的所有模型。您可以将字段从右侧字段池拖拽到模型卡片上来添加字段。模型卡片也可以拖拽到分类树节点上来绑定分类。',
      side: 'left'
    }
  },
  {
    element: '.right-panel .card-header .el-button--primary',
    popover: {
      title: '创建字段',
      description: '点击"创建字段"按钮可以创建新的字段。字段创建后会自动显示在字段池中。',
      side: 'bottom'
    }
  },
  {
    element: '.right-panel .field-pool-container',
    popover: {
      title: '字段池',
      description: '右侧为字段池，显示所有可用的字段。您可以点击字段进行编辑，也可以将字段拖拽到左侧的模型卡片上来为模型添加字段。',
      side: 'left'
    }
  }
]

/**
 * 获取指定页面的指引配置
 * @param pageKey 页面标识
 * @param step 步骤索引（可选，用于多步骤页面的不同指引）
 */
export const getGuideConfig = (pageKey: string, step?: number): Config => {
  let steps: GuideStep[] = []
  
  switch (pageKey) {
    case 'planManage':
      steps = planManageGuideSteps
      break
    case 'planForm':
      // 根据步骤返回不同的指引配置
      if (step === 0) {
        steps = planFormGuideStepsStep0
      } else if (step === 1) {
        steps = planFormGuideStepsStep1
      } else if (step === 2) {
        // 第三步指引已注释，使用第一步的指引
        steps = planFormGuideStepsStep0
      } else {
        // 默认返回第一步的指引
        steps = planFormGuideStepsStep0
      }
      break
    case 'emergencyList':
      steps = emergencyListGuideSteps
      break
    case 'configFormManage':
      steps = configFormManageGuideSteps
      break
    case 'fieldsMatch':
      steps = fieldsMatchGuideSteps
      break
    default:
      steps = []
  }

  return {
    showProgress: true,
    nextBtnText: '下一步',
    prevBtnText: '上一步',
    doneBtnText: '完成',
    steps: steps.map(step => ({
      element: step.element,
      popover: {
        title: step.popover.title,
        description: step.popover.description,
        side: step.popover.side || 'bottom'
      }
    }))
  }
}

/**
 * 本地存储键名
 */
export const GUIDE_STORAGE_KEY = 'emergency_guide_completed'

/**
 * 检查指定页面的指引是否已完成
 */
export const isGuideCompleted = (pageKey: string): boolean => {
  if (typeof window === 'undefined') return false
  const completed = localStorage.getItem(GUIDE_STORAGE_KEY)
  if (!completed) return false
  try {
    const pages = JSON.parse(completed)
    return pages.includes(pageKey)
  } catch {
    return false
  }
}

/**
 * 标记指定页面的指引为已完成
 */
export const markGuideCompleted = (pageKey: string): void => {
  if (typeof window === 'undefined') return
  const completed = localStorage.getItem(GUIDE_STORAGE_KEY)
  let pages: string[] = []
  if (completed) {
    try {
      pages = JSON.parse(completed)
    } catch {
      pages = []
    }
  }
  if (!pages.includes(pageKey)) {
    pages.push(pageKey)
    localStorage.setItem(GUIDE_STORAGE_KEY, JSON.stringify(pages))
  }
}

/**
 * 清除所有指引完成记录
 */
export const clearGuideCompleted = (): void => {
  if (typeof window === 'undefined') return
  localStorage.removeItem(GUIDE_STORAGE_KEY)
}

