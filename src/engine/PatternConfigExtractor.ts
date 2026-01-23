/**
 * 模式配置提取器
 * 
 * 职责：从配置中提取模式配置
 * - 从 PageConfigRespVO 中提取 PatternConfig
 * - 独立提取，不依赖解析结果
 * 
 * @see UI/配置架构分析与优化方案.md
 */

import type { PatternConfig } from '@/types/pattern-config'
import type { PageConfigRespVO } from '@/api/system/pageConfig'
import { DEFAULT_PATTERN_CONFIG, getPatternDefaults, normalizeConfig } from '@/config/pattern-config-map'
import type { ArchitecturePattern } from '@/types/pattern-config'
import type { DataManagementConfig } from '@/api/system/pageConfig'

/**
 * 模式配置提取器类
 * 
 * 职责：从配置中提取模式配置
 */
export class PatternConfigExtractor {
  /**
   * 提取模式配置
   * 从后端配置中提取模式相关的配置
   * 
   * @param rawConfig 后端原始配置
   * @returns 模式配置
   */
  extract(rawConfig: PageConfigRespVO): PatternConfig {
    // 如果配置中没有 pattern，返回默认配置
    if (!rawConfig.config?.pattern) {
      return DEFAULT_PATTERN_CONFIG
    }

    // 提取模式配置（从 config 中提取，当前主要是数据管理配置）
    const configContent = rawConfig.config as Record<string, any>
    
    // 使用 normalizeConfig 处理配置兼容性
    const dmConfig = normalizeConfig(configContent as DataManagementConfig)

    // 如果有 pattern，先获取该模式的默认配置
    let config: PatternConfig = DEFAULT_PATTERN_CONFIG
    if (dmConfig.pattern) {
      config = getPatternDefaults(dmConfig.pattern as ArchitecturePattern)
    }

    // 然后用后端配置覆盖
    return {
      ...config,
      pattern: (dmConfig.pattern || config.pattern) as ArchitecturePattern,
      leftTreeType: dmConfig.leftTreeType || config.leftTreeType,
      rightContentType: dmConfig.rightContentType || config.rightContentType,
      dragBehavior: dmConfig.dragBehavior || config.dragBehavior,
      addChildBehavior: dmConfig.addChildBehavior || config.addChildBehavior,
      showModelManage: dmConfig.showModelManage ?? config.showModelManage,
      showDeviceTypeSelect: dmConfig.showDeviceTypeSelect ?? config.showDeviceTypeSelect,
      categoryDrawerEntityMode: dmConfig.categoryDrawerEntityMode ?? false
    }
  }
}
