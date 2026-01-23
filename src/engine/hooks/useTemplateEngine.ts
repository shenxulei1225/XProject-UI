/**
 * 模板引擎 Hook
 * 
 * 简化后的 Hook，只使用配置，不加载
 * 
 * 职责：
 * - 提供响应式页面配置
 * - 不再负责加载和解析（由 usePageConfigLoader 和 TemplateEngine.process 负责）
 * 
 * @see UI/配置架构分析与优化方案.md
 */

import { computed, type Ref } from 'vue'
import type { ParsedPageConfig } from '../types'

/**
 * useTemplateEngine Hook 返回值
 */
export interface UseTemplateEngineReturn {
  /** 解析后的页面配置 */
  pageConfig: Ref<ParsedPageConfig | null>
}

/**
 * 模板引擎 Hook（简化版）
 * 
 * 使用示例：
 * ```typescript
 * const { pageConfig } = useTemplateEngine(processedConfig)
 * ```
 * 
 * @param processedConfig 已处理的配置（包含 pageConfig 和 patternConfig）
 * @returns Hook 返回值
 */
export function useTemplateEngine(
  processedConfig: Ref<{ pageConfig: ParsedPageConfig; patternConfig: any } | null>
): UseTemplateEngineReturn {
  // 只返回页面配置，不再负责加载
  const pageConfig = computed(() => processedConfig.value?.pageConfig || null)

  return {
    pageConfig
  }
}
