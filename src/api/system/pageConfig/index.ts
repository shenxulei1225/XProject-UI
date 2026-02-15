import request from '@/config/axios'
import type { ViewConfig } from '@/types/view-config'

// ==================== 类型定义 ====================

/**
 * 数据管理页面配置
 * 
 * 用于 page_type = 'data_management' 的页面
 * 
 * @see .kiro/specs/multi-view-architecture/design.md
 */
export interface DataManagementConfig {
  /** 本页面右侧列表使用的业务类型编码 */
  businessType?: string
  /** 架构模式 (A/B/C/D) */
  pattern: 'A' | 'B' | 'C' 
  /** 左侧树类型 */
  leftTreeType: 'category' | 'category-model'
  /** 右侧内容类型 */
  rightContentType: 'entity-list' | 'entity-list-with-detail' | 'relation-list'
  /** 拖拽行为 */
  dragBehavior: 'entity-category' | 'model-category' | 'none'
  /** 添加子节点行为 */
  addChildBehavior?: 'category' | 'entity-category' | 'select-model'
  /** 是否显示模型管理按钮 */
  showModelManage?: boolean
  /** 是否显示设备类型选择对话框 */
  showDeviceTypeSelect?: boolean
  /** 分类抽屉是否启用实体模式 */
  categoryDrawerEntityMode?: boolean
  
  // ==================== 多视图支持（新增） ====================
  
  /** 
   * 视图列表（支持多视图）
   * 
   * 当配置多个视图时，页面左侧面板顶部会显示 Tab 切换
   * 每个视图可以有不同的左侧树业务类型
   */
  views?: ViewConfig[]
  
  /** 
   * 默认视图ID
   * 
   * 必须是 views 数组中存在的视图ID
   * 如果不指定，默认使用第一个视图
   */
  defaultView?: string
  
  /** 
   * 左侧树的业务类型（新命名，替代 entitySourceBusinessType）
   * 
   * - 模式A/B: 不需要配置，自动使用当前页面的 businessType
   * - 模式C: 必须配置，指定左侧树的数据来源业务类型
   * 
   * 注意：如果配置了 views 数组，此字段会被忽略，以 views 中的配置为准
   */
  leftTreeBusinessType?: string
  
  /** 
   * @deprecated 请使用 leftTreeBusinessType
   * 实体来源业务类型（模式C特有）- 保留用于向后兼容
   */
  entitySourceBusinessType?: string
}

/**
 * 页面配置响应 VO
 */
export interface PageConfigRespVO {
  /** 主键ID */
  id: number
  /** 关联菜单ID */
  menuId: number
  /** 页面图标（用于菜单/列表展示） */
  icon?: string
  /** 页面类型 */
  pageType: string
  /** 配置内容(JSON) */
  config: Record<string, any>
  /** 创建时间 */
  createTime: string
  /** 更新时间 */
  updateTime: string
}

/**
 * 页面配置保存请求 VO
 */
export interface PageConfigSaveReqVO {
  /** 主键ID（更新时必填） */
  id?: number
  /** 关联菜单ID */
  menuId: number
  /** 页面图标（可选，用于菜单/列表展示） */
  icon?: string
  /** 页面类型 */
  pageType: string
  /** 配置内容(JSON) */
  config?: Record<string, any>
}

/**
 * 页面配置更新配置内容请求 VO（按菜单ID）
 */
export interface PageConfigUpdateConfigReqVO {
  /** 关联菜单ID */
  menuId: number
  /** 配置内容(JSON) */
  config: Record<string, any>
}

/**
 * 页面配置草稿创建请求 VO
 */
export interface PageConfigDraftCreateReqVO {
  /** 配置代码 */
  configCode?: string
  /** 页面类型 */
  pageType: string
  /** 配置内容(JSON) */
  config?: Record<string, any>
}

/**
 * 页面配置更新配置内容请求 VO（按配置ID）
 */
export interface PageConfigUpdateConfigByIdReqVO {
  /** 页面配置ID */
  id: number
  /** 配置内容(JSON) */
  config: Record<string, any>
}

/**
 * 页面配置发布请求 VO
 */
export interface PageConfigPublishReqVO {
  /** 页面配置ID */
  pageConfigId: number
  /** 页面名称 */
  pageName: string
  /** 业务类型代码 */
  businessType: string
  /** 父菜单ID */
  parentMenuId?: number
  /** 菜单图标 */
  icon?: string
}

/**
 * 页面配置分页请求 VO
 */
export interface PageConfigPageReqVO {
  pageNo: number
  pageSize: number
  pageType?: string
  menuId?: number
}

// ==================== 页面类型常量 ====================

/** 数据管理页面 */
export const PAGE_TYPE_DATA_MANAGEMENT = 'data_management'
/** 驾驶舱页面 */
export const PAGE_TYPE_DASHBOARD = 'dashboard'
/** 统计页面 */
export const PAGE_TYPE_STATISTICS = 'statistics'
/** 实时监控页面 */
export const PAGE_TYPE_MONITOR = 'monitor'

// ==================== API 定义 ====================

/**
 * 页面配置 API
 * 
 * 提供页面配置的 CRUD 操作接口
 * 
 * @see XProject/.kiro/specs/architecture-pattern-alignment/design.md
 */
export const PageConfigApi = {
  /**
   * 创建页面配置
   * @param data 创建请求
   */
  createPageConfig: async (data: PageConfigSaveReqVO): Promise<number> => {
    return await request.post({
      url: '/system/page-config/create',
      data
    })
  },

  /**
   * 更新页面配置
   * @param data 更新请求
   */
  updatePageConfig: async (data: PageConfigSaveReqVO): Promise<boolean> => {
    return await request.put({
      url: '/system/page-config/update',
      data
    })
  },

  /**
   * 更新页面配置内容（仅更新 config 字段）
   * @param data 更新请求
   */
  updatePageConfigContent: async (data: PageConfigUpdateConfigReqVO): Promise<boolean> => {
    return await request.put({
      url: '/system/page-config/update-config',
      data
    })
  },

  createDraft: async (data: PageConfigDraftCreateReqVO): Promise<number> => {
    return await request.post({
      url: '/system/page-config/create-draft',
      data
    })
  },

  updatePageConfigById: async (data: PageConfigUpdateConfigByIdReqVO): Promise<boolean> => {
    return await request.put({
      url: '/system/page-config/update-config-by-id',
      data
    })
  },

  publish: async (data: PageConfigPublishReqVO): Promise<number> => {
    return await request.post({
      url: '/system/page-config/publish',
      data
    })
  },

  /**
   * 保存页面配置（存在则更新，不存在则创建）
   * @param data 保存请求
   */
  savePageConfig: async (data: PageConfigSaveReqVO): Promise<number> => {
    return await request.post({
      url: '/system/page-config/save',
      data
    })
  },

  /**
   * 删除页面配置
   * @param id 配置ID
   */
  deletePageConfig: async (id: number): Promise<boolean> => {
    return await request.delete({
      url: '/system/page-config/delete',
      params: { id }
    })
  },

  /**
   * 删除页面（配置 + 菜单）
   * @param pageConfigId 页面配置ID
   */
  deletePageWithMenu: async (pageConfigId: number): Promise<boolean> => {
    return await request.delete({
      url: '/system/page-config/delete-page',
      params: { pageConfigId }
    })
  },

  /**
   * 根据菜单ID删除页面配置
   * @param menuId 菜单ID
   */
  deletePageConfigByMenuId: async (menuId: number): Promise<boolean> => {
    return await request.delete({
      url: '/system/page-config/delete-by-menu',
      params: { menuId }
    })
  },

  /**
   * 获取页面配置
   * @param id 配置ID
   */
  getPageConfig: async (id: number): Promise<PageConfigRespVO> => {
    return await request.get({
      url: '/system/page-config/get',
      params: { id }
    })
  },

  /**
   * 根据菜单ID获取页面配置
   * 
   * 前端页面加载时调用，获取当前页面的配置
   * 
   * @param menuId 菜单ID
   */
  getPageConfigByMenuId: async (menuId: number): Promise<PageConfigRespVO | null> => {
    return await request.get({
      url: '/system/page-config/get-by-menu',
      params: { menuId }
    })
  },

  /**
   * 根据页面类型获取页面配置列表
   * @param pageType 页面类型
   */
  getPageConfigListByPageType: async (pageType: string): Promise<PageConfigRespVO[]> => {
    return await request.get({
      url: '/system/page-config/list-by-type',
      params: { pageType }
    })
  },

  /**
   * 获取页面配置分页
   * @param params 分页请求
   */
  getPageConfigPage: async (params: PageConfigPageReqVO) => {
    return await request.get({
      url: '/system/page-config/page',
      params
    })
  }
}
