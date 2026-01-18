/**
 * 架构模式配置类型定义
 * 
 * 用于定义业务类型对应的架构模式和行为配置
 * 支持 4 种模式 A/B/C/D
 * 
 * @see XProject/.kiro/specs/architecture-pattern-alignment/design.md
 */

/**
 * 架构模式类型（新版 4 种模式）
 * - A: Category-Entity 分类查看模式（手动一个个分类）
 * - B: Category-Model-Entity 三层模式（极速分类）
 * - C: Category即Entity（分类即实体）
 * - D: Entity-Entity 跨Model关联（业务关联）
 * 
 * 模式映射关系（旧 -> 新）：
 * - 原模式A -> 模式A（保持不变）
 * - 原模式C -> 模式B
 * - 原模式G -> 模式C
 * - 原模式E -> 模式D
 * - 原模式B、F -> 已删除/合并
 */
export type ArchitecturePattern = 'A' | 'B' | 'C' | 'D'

/**
 * 左侧树类型
 * - category: 纯分类树（模式A/C）
 * - category-model: 分类+模型混合树（模式B）
 */
export type LeftTreeType = 'category' | 'category-model'

/**
 * 右侧内容类型
 * - entity-list: 实体列表（模式A/B）
 * - entity-list-with-detail: 双Tab：实体列表 + 分类详情（模式C）
 * - relation-list: 关联数据列表（模式D，在详情页展示）
 */
export type RightContentType = 'entity-list' | 'entity-list-with-detail' | 'relation-list'

/**
 * 拖拽行为类型
 * - entity-category: 拖拽实体直接关联分类（模式A）
 * - model-category: 拖拽实体关联模型到分类（模式B）
 * - none: 不支持拖拽（模式C/D）
 */
export type DragBehavior = 'entity-category' | 'model-category' | 'none'

/**
 * 添加子节点行为类型
 * - category: 添加普通分类（模式A/B）
 * - entity-category: 添加实体分类（模式C）
 * - select-model: 先选择模型（模式B）
 */
export type AddChildBehavior = 'category' | 'entity-category' | 'select-model'

/**
 * 模式配置接口
 * 定义业务类型对应的架构模式和行为
 * 
 * 注意：Pattern 仅适用于数据管理页面
 */
export interface PatternConfig {
  /** 架构模式标识 (A/B/C/D) */
  pattern: ArchitecturePattern
  /** 左侧树类型 */
  leftTreeType: LeftTreeType
  /** 右侧内容类型 */
  rightContentType: RightContentType
  /** 拖拽行为 */
  dragBehavior: DragBehavior
  /** 添加子节点行为 */
  addChildBehavior: AddChildBehavior
  /** 是否显示模型管理按钮 */
  showModelManage: boolean
  /** 是否显示设备类型选择对话框 */
  showDeviceTypeSelect: boolean
  /** 分类抽屉是否启用实体模式 */
  categoryDrawerEntityMode: boolean
  /** 
   * 实体来源业务类型（模式C特有）
   * 当左侧分类树和右侧实体列表来自不同业务类型时使用
   * 例如：区域管理页面，左侧是 region 分类，右侧是 equipment 实体
   */
  entitySourceBusinessType?: string
}

/**
 * 模式配置映射表类型
 * 业务类型代码 -> 模式配置
 */
export type PatternConfigMap = Record<string, PatternConfig>
