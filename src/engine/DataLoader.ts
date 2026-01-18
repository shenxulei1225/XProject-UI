/**
 * 数据加载器
 * 
 * 根据配置加载视图数据和区域数据
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md 第2.6节
 */

import type { ViewConfig } from '@/types/view-config'
import type { 
  ViewData, 
  SectionConfig, 
  SectionData,
  EntityListParams
} from './types'
import { StrategyResolver } from './StrategyResolver'
import { DataCache } from './DataCache'

/**
 * 数据加载器类
 * 
 * 职责：
 * - 加载视图数据（树数据 + 实体列表）
 * - 加载区域数据（统计卡片、图表、列表、树、地图）
 * - 使用StrategyResolver选择对应的数据加载策略
 * 
 * 使用示例：
 * ```typescript
 * const loader = new DataLoader()
 * const viewData = await loader.loadViewData(view, 'equipment')
 * const sectionData = await loader.loadSectionData(section)
 * ```
 */
export class DataLoader {
  private strategyResolver: StrategyResolver
  private viewDataCache: DataCache<ViewData>

  constructor(cacheTTL: number = 5 * 60 * 1000) {
    this.strategyResolver = new StrategyResolver()
    this.viewDataCache = new DataCache(cacheTTL)
  }

  /**
   * 加载视图数据
   * 
   * 根据视图配置和业务类型加载树数据和实体列表
   * 支持数据缓存，避免重复加载
   * 
   * @param view 视图配置
   * @param businessType 页面业务类型
   * @param forceReload 是否强制重新加载（忽略缓存）
   * @returns 视图数据（包含树数据和实体列表）
   * 
   * 实现逻辑：
   * 1. 检查缓存，如果存在且未过期则直接返回
   * 2. 根据视图的pattern选择对应的策略
   * 3. 使用策略加载树数据
   * 4. 使用策略加载实体列表
   * 5. 缓存数据并返回组合后的视图数据
   */
  async loadViewData(view: ViewConfig, businessType: string, forceReload: boolean = false): Promise<ViewData> {
    // 生成缓存键
    const cacheKey = `view-data:${view.id}:${businessType}:${view.pattern}`
    
    // 检查缓存（除非强制重新加载）
    if (!forceReload) {
      const cached = this.viewDataCache.get<ViewData>(cacheKey)
      if (cached) {
        console.log('[DataLoader] 从缓存加载视图数据:', cacheKey)
        return cached
      }
    }
    
    // 1. 根据pattern选择策略
    const strategy = this.strategyResolver.resolve(view.pattern)
    
    // 2. 确定树的业务类型（优先使用视图配置的，否则使用页面业务类型）
    const treeBusinessType = view.leftTreeBusinessType || businessType
    
    // 3. 加载树数据
    const treeData = await strategy.loadTreeData(treeBusinessType)
    
    // 4. 加载实体列表（初始加载，不指定分类或模型）
    const params: EntityListParams = {
      businessType: treeBusinessType,
      categoryId: null,
      modelId: null,
      pageNo: 1,
      pageSize: 20
    }
    const entityList = await strategy.loadEntityList(params)
    
    const viewData: ViewData = {
      treeData,
      entityList
    }
    
    // 5. 缓存数据
    this.viewDataCache.set(cacheKey, viewData)
    console.log('[DataLoader] 视图数据已缓存:', cacheKey)
    
    return viewData
  }
  
  /**
   * 清除视图数据缓存
   * @param viewId 视图ID，如果不提供则清除所有缓存
   * @param businessType 业务类型，如果不提供则清除该视图的所有业务类型缓存
   */
  clearViewDataCache(viewId?: string, businessType?: string): void {
    if (viewId && businessType) {
      // 清除特定视图和业务类型的所有模式缓存
      const keys = this.viewDataCache.keys()
      keys.forEach(key => {
        if (key.startsWith(`view-data:${viewId}:${businessType}:`)) {
          this.viewDataCache.clear(key)
        }
      })
    } else if (viewId) {
      // 清除特定视图的所有缓存
      const keys = this.viewDataCache.keys()
      keys.forEach(key => {
        if (key.startsWith(`view-data:${viewId}:`)) {
          this.viewDataCache.clear(key)
        }
      })
    } else {
      // 清除所有视图数据缓存
      this.viewDataCache.clear()
    }
  }

  /**
   * 加载区域数据
   * 
   * 根据区域配置加载对应类型的数据
   * 
   * @param section 区域配置
   * @returns 区域数据
   * 
   * 支持的区域类型：
   * - stat-card: 统计卡片
   * - chart: 图表
   * - list: 列表
   * - tree: 树形结构
   * - map: 地图
   */
  async loadSectionData(section: SectionConfig): Promise<SectionData> {
    switch (section.sectionType) {
      case 'stat-card':
        return await this.loadStatCardData(section)
      
      case 'chart':
        return await this.loadChartData(section)
      
      case 'list':
        return await this.loadListData(section)
      
      case 'tree':
        return await this.loadTreeData(section)
      
      case 'map':
        return await this.loadMapData(section)
      
      default:
        throw new Error(`不支持的区域类型: ${section.sectionType}`)
    }
  }

  /**
   * 加载统计卡片数据
   * 
   * @param section 区域配置
   * @returns 统计卡片数据
   */
  private async loadStatCardData(section: SectionConfig): Promise<SectionData> {
    // TODO: 实现真实的数据加载逻辑
    // 当前使用Mock数据
    return {
      sectionId: section.sectionId,
      data: {
        title: section.sectionName,
        value: 1234,
        unit: '个',
        trend: '+12%',
        trendType: 'up' as const
      }
    }
  }

  /**
   * 加载图表数据
   * 
   * @param section 区域配置
   * @returns 图表数据
   */
  private async loadChartData(section: SectionConfig): Promise<SectionData> {
    // TODO: 实现真实的数据加载逻辑
    // 当前使用Mock数据
    return {
      sectionId: section.sectionId,
      data: {
        title: section.sectionName,
        chartType: section.config?.chartType || 'line',
        xAxis: ['1月', '2月', '3月', '4月', '5月', '6月'],
        series: [
          {
            name: '数据1',
            data: [120, 200, 150, 80, 70, 110]
          },
          {
            name: '数据2',
            data: [80, 120, 100, 130, 90, 150]
          }
        ]
      }
    }
  }

  /**
   * 加载列表数据
   * 
   * @param section 区域配置
   * @returns 列表数据
   */
  private async loadListData(section: SectionConfig): Promise<SectionData> {
    // TODO: 实现真实的数据加载逻辑
    // 当前使用Mock数据
    return {
      sectionId: section.sectionId,
      data: {
        title: section.sectionName,
        list: [
          { id: 1, name: '项目1', status: '进行中', progress: 60 },
          { id: 2, name: '项目2', status: '已完成', progress: 100 },
          { id: 3, name: '项目3', status: '待开始', progress: 0 }
        ],
        total: 3
      }
    }
  }

  /**
   * 加载树数据
   * 
   * @param section 区域配置
   * @returns 树数据
   */
  private async loadTreeData(section: SectionConfig): Promise<SectionData> {
    // TODO: 实现真实的数据加载逻辑
    // 当前使用Mock数据
    return {
      sectionId: section.sectionId,
      data: {
        title: section.sectionName,
        treeData: [
          {
            id: 1,
            name: '根节点1',
            children: [
              { id: 11, name: '子节点1-1' },
              { id: 12, name: '子节点1-2' }
            ]
          },
          {
            id: 2,
            name: '根节点2',
            children: [
              { id: 21, name: '子节点2-1' }
            ]
          }
        ]
      }
    }
  }

  /**
   * 加载地图数据
   * 
   * @param section 区域配置
   * @returns 地图数据
   */
  private async loadMapData(section: SectionConfig): Promise<SectionData> {
    // TODO: 实现真实的数据加载逻辑
    // 当前使用Mock数据
    return {
      sectionId: section.sectionId,
      data: {
        title: section.sectionName,
        center: [116.404, 39.915], // 北京坐标
        zoom: 12,
        markers: [
          { id: 1, name: '位置1', position: [116.404, 39.915], type: 'equipment' },
          { id: 2, name: '位置2', position: [116.414, 39.925], type: 'equipment' },
          { id: 3, name: '位置3', position: [116.394, 39.905], type: 'equipment' }
        ]
      }
    }
  }
}
