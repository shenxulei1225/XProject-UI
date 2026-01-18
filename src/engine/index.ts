/**
 * 页面模板引擎
 * 
 * 导出模板引擎的核心类和类型
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md
 */

// 导出配置解析器
export { ConfigParser } from './ConfigParser'

// 导出模板引擎
export { TemplateEngine } from './TemplateEngine'

// 导出配置缓存
export { ConfigCache } from './ConfigCache'

// 导出组件工厂
export { ComponentFactory } from './ComponentFactory'
export type { PageComponentConfig } from './ComponentFactory'

// 导出策略解析器
export { StrategyResolver } from './StrategyResolver'

// 导出数据加载器
export { DataLoader } from './DataLoader'

// 导出策略接口
export type { PatternStrategy } from './PatternStrategy'

// 导出 Hooks
export { useTemplateEngine } from './hooks/useTemplateEngine'
export type { UseTemplateEngineReturn } from './hooks/useTemplateEngine'
export { useDataLoader } from './hooks/useDataLoader'
export type { UseDataLoaderReturn } from './hooks/useDataLoader'
export { DataCache } from './DataCache'
export { getErrorMessage, extractUserFriendlyMessage, ERROR_MESSAGES } from './ErrorMessages'
export { useSectionLoader } from './hooks/useSectionLoader'
export type { UseSectionLoaderReturn } from './hooks/useSectionLoader'

// 导出组件
export { default as TemplateRenderer } from './components/TemplateRenderer.vue'
export { default as SectionRenderer } from './components/SectionRenderer.vue'

// 导出策略实现
export { PatternAStrategy } from './strategies/PatternAStrategy'
export { PatternBStrategy } from './strategies/PatternBStrategy'
export { PatternCStrategy } from './strategies/PatternCStrategy'
export { PatternDStrategy } from './strategies/PatternDStrategy'

// 导出类型定义
export type {
  // 页面类型
  PageType,
  LayoutType,
  SectionType,
  
  // 配置类型
  PageConfig,
  LayoutConfig,
  SectionConfig,
  SectionPosition,
  
  // 解析后的配置类型
  ParsedPageConfig,
  ParsedViewConfig,
  ParsedSectionConfig,
  
  // 数据类型
  TreeNode,
  EntityListParams,
  EntityListResponse,
  ViewData,
  SectionData,
  DragData
} from './types'



