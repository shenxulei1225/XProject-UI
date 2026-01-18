/**
 * Pattern C 策略实现（分类详情）
 * 
 * 架构特点：
 * - 分类即实体，分类树就是实体树
 * - 不支持拖拽操作
 * - 左侧树：显示分类树（分类即实体）
 * - 右侧面板：显示选中分类的详情和关联数据
 * 
 * 使用场景：
 * - 区域管理（区域本身就是实体）
 * - 组织架构管理（部门本身就是实体）
 * - 项目管理（项目本身就是实体）
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md 第2.7节
 */

import type { PatternStrategy } from '../PatternStrategy'
import type { TreeNode, EntityListParams, EntityListResponse, DragData } from '../types'

/**
 * Pattern C 策略实现类
 * 
 * 实现分类详情模式的数据加载和操作逻辑
 */
export class PatternCStrategy implements PatternStrategy {
  /**
   * 加载分类树（分类即实体）
   * 
   * Pattern C 特点：
   * - 树节点既是分类也是实体
   * - 树节点类型为 'entity'
   * - 每个节点都有完整的实体信息
   * 
   * @param businessType 业务类型（equipment/region/personnel等）
   * @returns 分类树节点数组（分类即实体）
   */
  async loadTreeData(businessType: string): Promise<TreeNode[]> {
    console.log(`[PatternCStrategy] 加载分类树（分类即实体），业务类型: ${businessType}`)
    
    // TODO: 实际实现时，这里应该调用后端API
    // 例如：const response = await getEntityTree(businessType)
    // 目前使用 Mock 数据模拟
    
    return this.mockEntityTree(businessType)
  }

  /**
   * 加载分类详情和关联数据
   * 
   * Pattern C 特点：
   * - 不是加载列表，而是加载单个分类的详情
   * - 包含分类的基本信息和关联数据
   * - categoryId 必填，表示要查看的分类ID
   * 
   * @param params 查询参数
   * @returns 分类详情响应（包含详情和关联数据）
   */
  async loadEntityList(params: EntityListParams): Promise<EntityListResponse> {
    console.log(`[PatternCStrategy] 加载分类详情，参数:`, params)
    
    // TODO: 实际实现时，这里应该调用后端API
    // 例如：const response = await getCategoryDetail(params.categoryId)
    // 目前使用 Mock 数据模拟
    
    return this.mockCategoryDetail(params)
  }

  /**
   * 处理拖拽操作（不支持）
   * 
   * Pattern C 特点：
   * - 分类即实体，不支持拖拽操作
   * - 如果需要移动分类，应该使用专门的移动功能
   * 
   * @param dragData 拖拽数据
   * @throws {Error} 抛出不支持错误
   */
  async handleDrag(dragData: DragData): Promise<void> {
    console.warn(`[PatternCStrategy] Pattern C 不支持拖拽操作:`, dragData)
    throw new Error('Pattern C（分类详情模式）不支持拖拽操作，分类即实体，请使用专门的移动功能')
  }

  // ==================== Mock 数据方法 ====================

  /**
   * 生成 Mock 分类树数据（分类即实体）
   * 
   * @param businessType 业务类型
   * @returns Mock 分类树（分类即实体）
   */
  private mockEntityTree(businessType: string): TreeNode[] {
    // 根据业务类型生成不同的实体树
    switch (businessType) {
      case 'region':
        return [
          {
            id: 1,
            name: '华东区',
            type: 'entity',
            code: 'HD',
            manager: '张三',
            phone: '13800138001',
            address: '上海市浦东新区',
            children: [
              {
                id: 11,
                name: '上海分公司',
                type: 'entity',
                parentId: 1,
                code: 'HD-SH',
                manager: '李四',
                phone: '13800138011',
                address: '上海市浦东新区世纪大道1号',
                employees: 150
              },
              {
                id: 12,
                name: '杭州分公司',
                type: 'entity',
                parentId: 1,
                code: 'HD-HZ',
                manager: '王五',
                phone: '13800138012',
                address: '杭州市西湖区文三路1号',
                employees: 80
              },
              {
                id: 13,
                name: '南京分公司',
                type: 'entity',
                parentId: 1,
                code: 'HD-NJ',
                manager: '赵六',
                phone: '13800138013',
                address: '南京市鼓楼区中山路1号',
                employees: 60
              }
            ]
          },
          {
            id: 2,
            name: '华北区',
            type: 'entity',
            code: 'HB',
            manager: '钱七',
            phone: '13800138002',
            address: '北京市朝阳区',
            children: [
              {
                id: 21,
                name: '北京总部',
                type: 'entity',
                parentId: 2,
                code: 'HB-BJ',
                manager: '孙八',
                phone: '13800138021',
                address: '北京市朝阳区建国路1号',
                employees: 300
              },
              {
                id: 22,
                name: '天津分公司',
                type: 'entity',
                parentId: 2,
                code: 'HB-TJ',
                manager: '周九',
                phone: '13800138022',
                address: '天津市和平区南京路1号',
                employees: 50
              }
            ]
          },
          {
            id: 3,
            name: '华南区',
            type: 'entity',
            code: 'HN',
            manager: '吴十',
            phone: '13800138003',
            address: '广州市天河区',
            children: [
              {
                id: 31,
                name: '广州分公司',
                type: 'entity',
                parentId: 3,
                code: 'HN-GZ',
                manager: '郑十一',
                phone: '13800138031',
                address: '广州市天河区天河路1号',
                employees: 120
              },
              {
                id: 32,
                name: '深圳分公司',
                type: 'entity',
                parentId: 3,
                code: 'HN-SZ',
                manager: '王十二',
                phone: '13800138032',
                address: '深圳市南山区科技园1号',
                employees: 200
              }
            ]
          }
        ]
      
      case 'organization':
        return [
          {
            id: 1,
            name: '技术中心',
            type: 'entity',
            code: 'TECH',
            manager: '张技术',
            phone: '13800138001',
            description: '负责公司所有技术研发工作',
            children: [
              {
                id: 11,
                name: '研发部',
                type: 'entity',
                parentId: 1,
                code: 'TECH-RD',
                manager: '李研发',
                phone: '13800138011',
                description: '负责产品研发',
                employees: 50
              },
              {
                id: 12,
                name: '测试部',
                type: 'entity',
                parentId: 1,
                code: 'TECH-QA',
                manager: '王测试',
                phone: '13800138012',
                description: '负责产品测试',
                employees: 20
              }
            ]
          },
          {
            id: 2,
            name: '业务中心',
            type: 'entity',
            code: 'BIZ',
            manager: '赵业务',
            phone: '13800138002',
            description: '负责公司业务运营',
            children: [
              {
                id: 21,
                name: '销售部',
                type: 'entity',
                parentId: 2,
                code: 'BIZ-SALES',
                manager: '钱销售',
                phone: '13800138021',
                description: '负责产品销售',
                employees: 30
              },
              {
                id: 22,
                name: '客服部',
                type: 'entity',
                parentId: 2,
                code: 'BIZ-CS',
                manager: '孙客服',
                phone: '13800138022',
                description: '负责客户服务',
                employees: 15
              }
            ]
          }
        ]
      
      default:
        return [
          {
            id: 1,
            name: '默认实体1',
            type: 'entity',
            code: 'DEFAULT-1',
            description: '这是默认实体1的描述',
            children: [
              {
                id: 11,
                name: '默认子实体1-1',
                type: 'entity',
                parentId: 1,
                code: 'DEFAULT-1-1',
                description: '这是默认子实体1-1的描述'
              },
              {
                id: 12,
                name: '默认子实体1-2',
                type: 'entity',
                parentId: 1,
                code: 'DEFAULT-1-2',
                description: '这是默认子实体1-2的描述'
              }
            ]
          },
          {
            id: 2,
            name: '默认实体2',
            type: 'entity',
            code: 'DEFAULT-2',
            description: '这是默认实体2的描述'
          }
        ]
    }
  }

  /**
   * 生成 Mock 分类详情数据
   * 
   * @param params 查询参数
   * @returns Mock 分类详情
   */
  private mockCategoryDetail(params: EntityListParams): EntityListResponse {
    const { categoryId } = params
    
    if (categoryId === null || categoryId === undefined) {
      return {
        list: [],
        total: 0
      }
    }
    
    // 模拟分类详情数据
    // 在 Pattern C 中，list 包含分类的详细信息和关联数据
    const detail = {
      id: categoryId,
      name: `分类${categoryId}详情`,
      type: 'entity',
      code: `CODE-${categoryId}`,
      description: `这是分类${categoryId}的详细描述信息`,
      createTime: '2024-01-01 10:00:00',
      updateTime: '2024-01-15 15:30:00',
      // 关联数据
      relatedData: {
        // 统计信息
        statistics: {
          totalEmployees: 150,
          totalRevenue: 5000000,
          totalProjects: 25
        },
        // 最近活动
        recentActivities: [
          { id: 1, type: '新增员工', content: '张三入职', time: '2024-01-15 10:00:00' },
          { id: 2, type: '项目启动', content: '项目A启动', time: '2024-01-14 14:30:00' },
          { id: 3, type: '业绩达成', content: '完成季度目标', time: '2024-01-13 16:00:00' }
        ],
        // 关联项目
        relatedProjects: [
          { id: 1, name: '项目A', status: '进行中', progress: 60 },
          { id: 2, name: '项目B', status: '进行中', progress: 30 },
          { id: 3, name: '项目C', status: '已完成', progress: 100 }
        ]
      }
    }
    
    return {
      list: [detail],
      total: 1
    }
  }
}
