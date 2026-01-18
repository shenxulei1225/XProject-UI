/**
 * Pattern策略接口
 * 
 * 定义不同架构模式的数据加载策略
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md 第2.7节
 */

import type { TreeNode, EntityListParams, EntityListResponse, DragData } from './types'

/**
 * Pattern策略接口
 * 
 * 不同的架构模式（A/B/C/D）需要实现此接口，提供对应的数据加载和操作逻辑
 * 
 * 架构模式说明：
 * - Pattern A（手动分类）：纯分类树，手动分类，dragBehavior: entity-category
 * - Pattern B（按模型分类）：分类+模型混合树，极速分类，dragBehavior: model-category
 * - Pattern C（分类详情）：分类树（分类即实体），显示分类详情+关联数据
 * - Pattern D（跨业务关联）：无左侧树，显示跨业务关联数据
 */
export interface PatternStrategy {
  /**
   * 加载树数据
   * 
   * 根据业务类型加载左侧树的数据
   * 
   * @param businessType 业务类型（equipment/region/personnel等）
   * @returns 树节点数组
   * 
   * 实现说明：
   * - Pattern A: 加载纯分类树
   * - Pattern B: 加载分类+模型混合树
   * - Pattern C: 加载分类树（分类即实体）
   * - Pattern D: 返回空数组（无左侧树）
   */
  loadTreeData(businessType: string): Promise<TreeNode[]>

  /**
   * 加载实体列表
   * 
   * 根据查询参数加载右侧实体列表数据
   * 
   * @param params 查询参数
   * @returns 实体列表响应（包含列表和总数）
   * 
   * 实现说明：
   * - Pattern A: 按分类查询实体
   * - Pattern B: 按分类或模型查询实体
   * - Pattern C: 加载分类详情和关联数据
   * - Pattern D: 加载跨业务关联数据
   */
  loadEntityList(params: EntityListParams): Promise<EntityListResponse>

  /**
   * 处理拖拽操作
   * 
   * 处理用户将实体拖拽到分类的操作
   * 
   * @param dragData 拖拽数据
   * @returns Promise<void>
   * 
   * 实现说明：
   * - Pattern A: 创建entity-category关联
   * - Pattern B: 创建model-category关联
   * - Pattern C: 抛出不支持错误（分类即实体，不支持拖拽）
   * - Pattern D: 抛出不支持错误（无左侧树，不支持拖拽）
   */
  handleDrag(dragData: DragData): Promise<void>
}
