<!--
  模板渲染器组件
  
  根据 PageConfig 动态渲染页面组件
  
  职责：
  - 根据 pageType 选择对应的页面组件
  - 显示加载状态（骨架屏）
  - 显示错误状态
  - 实现组件懒加载
  
  @see .kiro/specs/动态业务管理/页面模板引擎/design.md
-->

<script setup lang="ts">
import { computed, defineAsyncComponent, watch } from 'vue'
import { ElSkeleton, ElResult, ElButton } from 'element-plus'
import ErrorBoundary from './ErrorBoundary.vue'
import type { ParsedPageConfig } from '../types'

import type { PatternConfig } from '@/types/pattern-config'

/**
 * 组件属性
 */
interface Props {
  /** 解析后的页面配置 */
  config: ParsedPageConfig | null
  /** 模式配置 */
  patternConfig?: PatternConfig | null
  /** 原始配置中的业务类型（用于数据加载，优先级高于路由参数） */
  businessType?: string | null
  /** 加载状态 */
  loading?: boolean
  /** 错误信息 */
  error?: Error | null
}

/**
 * 组件事件
 */
interface Emits {
  /** 刷新事件 */
  (e: 'refresh'): void
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  error: null
})

const emit = defineEmits<Emits>()

// 添加日志追踪 businessType 传递
watch(() => props.businessType, (newBusinessType) => {
  console.log('[TemplateRenderer] 📋 接收到的 businessType prop:', {
    businessType: newBusinessType,
    configPageType: props.config?.pageType,
    configPageName: props.config?.pageName,
    willPassToPageComponent: newBusinessType
  })
}, { immediate: true })

// 调试日志：追踪传递给页面组件的 props
watch([() => props.config, () => props.businessType], ([config, businessType]) => {
  if (import.meta.env.DEV && config) {
    console.log('[TemplateRenderer] 📤 传递给页面组件的 props:', {
      pageType: config?.pageType,
      businessType: businessType,
      hasPatternConfig: !!props.patternConfig,
      configKeys: config ? Object.keys(config) : [],
      viewsCount: config?.views?.length || 0
    })
  }
}, { immediate: true })

/**
 * 根据 pageType 选择对应的页面组件
 * 使用 defineAsyncComponent 实现组件懒加载
 * 
 * @todo 临时方案：当前使用硬编码 switch 语句
 * - 需要采用注册机制实现页面组件动态加载
 * - 注册机制应该支持：
 *   1. 页面组件注册（pageType -> 组件加载器）
 *   2. 组件懒加载配置（loadingComponent, errorComponent, delay, timeout）
 *   3. 组件加载错误处理
 *   4. 支持动态注册新页面类型，无需修改核心代码
 */
const PageComponent = computed(() => {
  if (!props.config) return null

  const { pageType } = props.config

  // TODO: 临时硬编码映射，未来应使用注册机制
  // 根据 pageType 动态加载对应的页面组件
  switch (pageType) {
    case 'multi-tab-data-management':
      return defineAsyncComponent({
        loader: () => import('../pages/MultiTabDataManagementPage.vue'),
        loadingComponent: ElSkeleton,
        errorComponent: ElResult,
        delay: 200,
        timeout: 10000
      })

    case 'single-pattern-page':
      return defineAsyncComponent({
        loader: () => import('../pages/SinglePatternPage.vue'),
        loadingComponent: ElSkeleton,
        errorComponent: ElResult,
        delay: 200,
        timeout: 10000
      })

    case 'mixed-pattern-dashboard':
      return defineAsyncComponent({
        loader: () => import('../pages/MixedPatternDashboard.vue'),
        loadingComponent: ElSkeleton,
        errorComponent: ElResult,
        delay: 200,
        timeout: 10000
      })

    default:
      return null
  }
})

/**
 * 处理刷新按钮点击
 */
const handleRefresh = () => {
  emit('refresh')
}

/**
 * 处理渲染错误
 */
const handleRenderError = (error: Error) => {
  console.error('[TemplateRenderer] 组件渲染失败:', error)
  // 错误已由 ErrorBoundary 处理，这里只记录日志
}
</script>

<template>
  <ErrorBoundary @retry="handleRefresh" @error="handleRenderError">
    <div class="template-renderer">
      <!-- 加载中状态：显示骨架屏 -->
      <el-skeleton v-if="loading" :rows="10" animated />

      <!-- 错误状态：显示错误提示 -->
      <el-result
        v-else-if="error"
        icon="error"
        title="页面加载失败"
        :sub-title="error.message"
      >
        <template #extra>
          <el-button type="primary" @click="handleRefresh">重试</el-button>
          <el-button @click="() => $router.push('/')">返回首页</el-button>
        </template>
      </el-result>

      <!-- 渲染页面组件 -->
      <component
        v-else-if="PageComponent && config"
        :is="PageComponent"
        :config="config"
        :pattern-config="patternConfig"
        :businessType="businessType"
      />

      <!-- 不支持的页面类型或配置未加载 -->
      <el-result
        v-else
        icon="warning"
        :title="config ? '不支持的页面类型' : '页面配置未加载'"
        :sub-title="config ? `pageType: ${config.pageType || '未知'}` : '请检查菜单配置或刷新页面重试'"
      >
        <template #extra>
          <el-button @click="handleRefresh">刷新页面</el-button>
          <el-button @click="() => $router.push('/')">返回首页</el-button>
        </template>
      </el-result>
    </div>
  </ErrorBoundary>
</template>

<style scoped>
.template-renderer {
  width: 100%;
  height: calc(100vh - var(--top-tool-height, 50px) - var(--tags-view-height, 35px) - var(--app-content-padding, 10px) * 2);
}
</style>
