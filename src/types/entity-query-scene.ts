/**
 * 实体查询场景枚举
 * 
 * 用于统一实体查询接口，通过 scene 参数明确表达查询意图
 * 
 * @see UI/新接口设计方案（基于Scene枚举）.md
 */

/**
 * 实体查询场景枚举
 */
export enum EntityQueryScene {
  /** 模式A：点击分类查看实体列表 */
  PATTERN_A_CATEGORY_ENTITIES = 'PATTERN_A_CATEGORY_ENTITIES',
  
  /** 模式B：点击分类查看实体汇总列表 */
  PATTERN_B_CATEGORY_ENTITIES = 'PATTERN_B_CATEGORY_ENTITIES',
  
  /** 模式B：点击模型查看实体列表 */
  PATTERN_B_MODEL_ENTITIES = 'PATTERN_B_MODEL_ENTITIES',
  
  /** 模式C：点击分类查看跨业务类型实体列表 */
  PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS = 'PATTERN_C_CATEGORY_ENTITIES_CROSS_BUSINESS',
  
  /** 模式A/B/C：查看全部实体列表 */
  PATTERN_ABC_ALL_ENTITIES = 'PATTERN_ABC_ALL_ENTITIES',
  
  /** 模式D：查看实体关联关系 */
  PATTERN_D_ENTITY_RELATIONS = 'PATTERN_D_ENTITY_RELATIONS',
  
  /** 通用：以根实体获取子树 */
  ROOT_ENTITY_SUBTREE = 'ROOT_ENTITY_SUBTREE',
  
  /** 通用：获取模型实体树（需 enableTree=true） */
  MODEL_ENTITIES_TREE = 'MODEL_ENTITIES_TREE',
  
  /** 通用：获取分类下多个模型的实体树 */
  CATEGORY_MODELS_ENTITIES_TREE = 'CATEGORY_MODELS_ENTITIES_TREE'
}

/**
 * 实体查询参数接口
 */
export interface EntityQueryParams {
  /** 查询场景（必填） */
  scene: EntityQueryScene
  /** 业务类型编码（部分场景必填） */
  businessTypeCode?: string
  /** 模型ID（部分场景必填） */
  modelId?: number | string
  /** 分类ID（部分场景必填） */
  categoryId?: number | string
  /** 实体ID（部分场景必填） */
  entityId?: number | string
  /** 根实体ID（部分场景必填） */
  rootEntityId?: number | string
  /** 实体来源业务类型（模式C必填） */
  entitySourceBusinessType?: string
  /** 页码（LIST形态时使用，默认1） */
  pageNo?: number
  /** 每页条数（LIST形态时使用，默认20） */
  pageSize?: number
  /** 搜索关键词（可选） */
  keyword?: string
}
