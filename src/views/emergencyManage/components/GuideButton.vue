<template>
  <el-button
    :icon="QuestionFilled"
    circle
    type="primary"
    size="default"
    class="guide-button"
    :style="buttonStyle"
    @click="handleStartGuide"
    @mousedown="handleMouseDown"
    title="操作指引（可拖动）"
  />
</template>

<script lang="ts" setup>
import { QuestionFilled } from '@element-plus/icons-vue'
import { useGuide } from '@/hooks/web/useGuide'
import { getGuideConfig, markGuideCompleted, isGuideCompleted } from '../config/guideConfig'
import { ElMessageBox } from 'element-plus'

defineOptions({ name: 'GuideButton' })

interface Props {
  pageKey: string // 页面标识，用于区分不同页面的指引配置
  autoStart?: boolean // 是否自动开始（首次访问时）
  step?: number // 步骤索引（可选，用于多步骤页面的不同指引）
}

const props = withDefaults(defineProps<Props>(), {
  autoStart: false,
  step: undefined
})

const guideConfig = computed(() => getGuideConfig(props.pageKey, props.step))
// 创建指引实例 - useGuide 返回 driver 对象的所有方法
const guideInstance = computed(() => useGuide(guideConfig.value))

// 拖动相关
const isDragging = ref(false)
const hasMoved = ref(false) // 标记是否实际移动了鼠标
const justDragged = ref(false) // 标记是否刚刚完成拖动
const dragStartPos = ref({ x: 0, y: 0 })
const buttonPos = ref({ right: 20, bottom: 80 })
const isSnapping = ref(false) // 标记是否正在吸边动画中

// 按钮尺寸（用于计算位置）
const BUTTON_SIZE = 40 // 按钮直径约40px
const EDGE_MARGIN = 20 // 距离边缘的间距

// 按钮样式
const buttonStyle = computed(() => ({
  right: `${buttonPos.value.right}px`,
  bottom: `${buttonPos.value.bottom}px`,
  cursor: isDragging.value ? 'grabbing' : 'grab',
  transition: isSnapping.value ? 'right 0.3s ease-out, bottom 0.3s ease-out' : 'none'
}))

// 存储键名
const POSITION_STORAGE_KEY = 'emergency_guide_button_position'

/**
 * 加载保存的位置
 */
const loadSavedPosition = () => {
  if (typeof window === 'undefined') return
  const saved = localStorage.getItem(POSITION_STORAGE_KEY)
  if (saved) {
    try {
      const position = JSON.parse(saved)
      if (position.right !== undefined && position.bottom !== undefined) {
        buttonPos.value = position
      }
    } catch {
      // 忽略解析错误
    }
  }
}

/**
 * 保存位置
 */
const savePosition = () => {
  if (typeof window === 'undefined') return
  localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify(buttonPos.value))
}

/**
 * 自动吸边：将按钮吸附到最近的屏幕边缘（必须贴边）
 */
const snapToEdge = () => {
  if (typeof window === 'undefined') return
  
  const windowWidth = window.innerWidth
  const windowHeight = window.innerHeight
  
  // 计算按钮中心点的坐标
  const buttonCenterX = windowWidth - buttonPos.value.right - BUTTON_SIZE / 2
  const buttonCenterY = windowHeight - buttonPos.value.bottom - BUTTON_SIZE / 2
  
  // 计算到各边缘的距离
  const distanceToLeft = buttonCenterX
  const distanceToRight = windowWidth - buttonCenterX
  const distanceToTop = buttonCenterY
  const distanceToBottom = windowHeight - buttonCenterY
  
  // 找到最近的边缘
  const minDistance = Math.min(
    distanceToLeft,
    distanceToRight,
    distanceToTop,
    distanceToBottom
  )
  
  // 无论在哪里，都必须吸附到最近的边缘
  isSnapping.value = true
  
  if (minDistance === distanceToLeft) {
    // 吸附到左边缘
    buttonPos.value.right = windowWidth - BUTTON_SIZE / 2 - EDGE_MARGIN
  } else if (minDistance === distanceToRight) {
    // 吸附到右边缘
    buttonPos.value.right = EDGE_MARGIN
  } else if (minDistance === distanceToTop) {
    // 吸附到上边缘
    buttonPos.value.bottom = windowHeight - BUTTON_SIZE / 2 - EDGE_MARGIN
  } else {
    // 吸附到下边缘
    buttonPos.value.bottom = EDGE_MARGIN
  }
  
  // 动画结束后重置标志
  setTimeout(() => {
    isSnapping.value = false
  }, 300)
  
  // 保存新位置
  savePosition()
}

/**
 * 鼠标按下事件
 */
const handleMouseDown = (e: MouseEvent) => {
  // 如果点击的是按钮本身（不是图标），允许拖动
  if (e.target === e.currentTarget || (e.target as HTMLElement).closest('.el-button')) {
    isDragging.value = true
    hasMoved.value = false
    justDragged.value = false
    dragStartPos.value = {
      x: e.clientX,
      y: e.clientY
    }
    
    // 添加全局事件监听
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    
    // 阻止默认行为
    e.preventDefault()
    e.stopPropagation()
  }
}

/**
 * 鼠标移动事件
 */
const handleMouseMove = (e: MouseEvent) => {
  if (!isDragging.value) return
  
  // 计算移动距离
  const deltaX = Math.abs(dragStartPos.value.x - e.clientX)
  const deltaY = Math.abs(dragStartPos.value.y - e.clientY)
  
  // 如果移动距离超过5px，认为是拖动
  if (deltaX > 5 || deltaY > 5) {
    hasMoved.value = true
    
    // 计算实际移动距离（注意 bottom 是反向的）
    const moveX = dragStartPos.value.x - e.clientX
    const moveY = e.clientY - dragStartPos.value.y
    
    // 更新位置
    const newRight = Math.max(0, Math.min(window.innerWidth - 40, buttonPos.value.right + moveX))
    const newBottom = Math.max(0, Math.min(window.innerHeight - 40, buttonPos.value.bottom - moveY))
    
    buttonPos.value = {
      right: newRight,
      bottom: newBottom
    }
    
    // 更新起始位置
    dragStartPos.value = {
      x: e.clientX,
      y: e.clientY
    }
  }
}

/**
 * 鼠标抬起事件
 */
const handleMouseUp = () => {
  if (isDragging.value) {
    // 如果实际移动了，执行吸边并保存位置
    if (hasMoved.value) {
      // 执行自动吸边
      snapToEdge()
      
      justDragged.value = true
      // 延迟重置标志，确保点击事件不会触发
      setTimeout(() => {
        justDragged.value = false
      }, 100)
    }
    
    isDragging.value = false
    hasMoved.value = false
    
    // 移除全局事件监听
    document.removeEventListener('mousemove', handleMouseMove)
    document.removeEventListener('mouseup', handleMouseUp)
  }
}

/**
 * 开始操作指引
 */
const handleStartGuide = () => {
  // 如果正在拖动、已经移动过或刚刚完成拖动，不触发指引
  if (isDragging.value || hasMoved.value || justDragged.value) {
    return
  }
  
  // 检查元素是否存在
  const firstStep = guideConfig.value.steps?.[0]
  if (firstStep && firstStep.element) {
    // 等待DOM更新
    nextTick(() => {
      // 检查元素是否存在且可见
      const element = document.querySelector(firstStep.element as string)
      const isVisible = element && (element as HTMLElement).offsetParent !== null
      if (!element || !isVisible) {
        ElMessageBox.alert(
          '页面元素尚未加载完成，请稍后再试。',
          '提示',
          {
            confirmButtonText: '确定',
            type: 'warning'
          }
        )
        return
      }
      
      // driver.js 返回的对象包含 drive 方法
      const driver = guideInstance.value
      if (driver) {
        // driver.js 的方法名是 drive
        if (typeof driver.drive === 'function') {
          driver.drive()
        } else {
          // 如果 drive 不存在，尝试直接调用（driver 实例可能是可调用的）
          console.warn('driver.drive 方法不存在，请检查 driver.js 版本')
        }
        
        // 监听指引完成事件
        const handleGuideComplete = () => {
          markGuideCompleted(props.pageKey)
          document.removeEventListener('driver:done', handleGuideComplete)
        }
        document.addEventListener('driver:done', handleGuideComplete)
      }
    })
  }
}

/**
 * 自动开始指引（首次访问时）
 */
onMounted(() => {
  // 加载保存的位置
  loadSavedPosition()
  
  if (props.autoStart && !isGuideCompleted(props.pageKey)) {
    // 延迟一下，确保页面元素都已渲染
    setTimeout(() => {
      handleStartGuide()
    }, 500)
  }
})

// 组件卸载时清理事件监听
onUnmounted(() => {
  document.removeEventListener('mousemove', handleMouseMove)
  document.removeEventListener('mouseup', handleMouseUp)
})
</script>

<style lang="scss" scoped>
.guide-button {
  position: fixed;
  z-index: 1000;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  user-select: none;
  -webkit-user-select: none;
  
  &:hover:not(:active) {
    transform: scale(1.1);
    transition: transform 0.3s;
  }
  
  &:active {
    cursor: grabbing !important;
  }
}
</style>

