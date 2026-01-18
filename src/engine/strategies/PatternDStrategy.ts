/**
 * Pattern D 策略实现（跨业务关联）
 * 
 * 架构特点：
 * - 无左侧树，只有右侧列表
 * - 不支持拖拽操作
 * - 显示跨业务类型的关联数据
 * 
 * 使用场景：
 * - 跨业务关联查询（如：查看某个区域下的所有设备）
 * - 关联数据展示（如：查看某个项目关联的所有人员和设备）
 * - 多维度数据分析
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md 第2.7节
 */

import type { PatternStrategy } from '../PatternStrategy'
import type { TreeNode, EntityListParams, EntityListResponse, DragData } from '../types'

/**
 * Pattern D 策略实现类
 * 
 * 实现跨业务关联模式的数据加载和操作逻辑
 */
export class PatternDStrategy implements PatternStrategy {
  /**
   * 加载树数据（返回空数组）
   * 
   * Pattern D 特点：
   * - 无左侧树，返回空数组
   * - 页面只显示右侧列表
   * 
   * @param businessType 业务类型（equipment/region/personnel等）
   * @returns 空数组
   */
  async loadTreeData(businessType: string): Promise<TreeNode[]> {
    console.log(`[PatternDStrategy] Pattern D 无左侧树，返回空数组，业务类型: ${businessType}`)
    
    // Pattern D 无左侧树，直接返回空数组
    return []
  }

  /**
   * 加载跨业务关联数据
   * 
   * Pattern D 特点：
   * - 加载跨业务类型的关联数据
   * - 数据可能来自多个业务类型
   * - 支持复杂的关联查询
   * 
   * @param params 查询参数
   * @returns 跨业务关联数据列表
   */
  async loadEntityList(params: EntityListParams): Promise<EntityListResponse> {
    console.log(`[PatternDStrategy] 加载跨业务关联数据，参数:`, params)
    
    // TODO: 实际实现时，这里应该调用后端API
    // 例如：const response = await getCrossBusinessData(params)
    // 目前使用 Mock 数据模拟
    
    return this.mockCrossBusinessData(params)
  }

  /**
   * 处理拖拽操作（不支持）
   * 
   * Pattern D 特点：
   * - 无左侧树，不支持拖拽操作
   * - 如果需要建立关联，应该使用专门的关联功能
   * 
   * @param dragData 拖拽数据
   * @throws {Error} 抛出不支持错误
   */
  async handleDrag(dragData: DragData): Promise<void> {
    console.warn(`[PatternDStrategy] Pattern D 不支持拖拽操作:`, dragData)
    throw new Error('Pattern D（跨业务关联模式）不支持拖拽操作，无左侧树，请使用专门的关联功能')
  }

  // ==================== Mock 数据方法 ====================

  /**
   * 生成 Mock 跨业务关联数据
   * 
   * @param params 查询参数
   * @returns Mock 跨业务关联数据
   */
  private mockCrossBusinessData(params: EntityListParams): EntityListResponse {
    const { businessType, pageNo = 1, pageSize = 20 } = params
    
    // 根据业务类型生成不同的跨业务关联数据
    let mockList: any[] = []
    
    // 示例：区域-设备关联
    if (businessType === 'region-equipment') {
      mockList = [
        {
          id: 1,
          regionId: 11,
          regionName: '上海分公司',
          equipmentId: 1,
          equipmentName: 'CNC加工中心-001',
          equipmentModel: 'CNC-X1000',
          equipmentStatus: '运行中',
          installDate: '2023-01-15',
          location: '车间A'
        },
        {
          id: 2,
          regionId: 11,
          regionName: '上海分公司',
          equipmentId: 2,
          equipmentName: 'CNC加工中心-002',
          equipmentModel: 'CNC-X1000',
          equipmentStatus: '维护中',
          installDate: '2023-02-20',
          location: '车间A'
        },
        {
          id: 3,
          regionId: 11,
          regionName: '上海分公司',
          equipmentId: 3,
          equipmentName: '三坐标测量仪-001',
          equipmentModel: 'CMM-500',
          equipmentStatus: '运行中',
          installDate: '2023-03-10',
          location: '检测室'
        },
        {
          id: 4,
          regionId: 12,
          regionName: '杭州分公司',
          equipmentId: 4,
          equipmentName: '数控车床-001',
          equipmentModel: 'CNC-L500',
          equipmentStatus: '运行中',
          installDate: '2023-04-05',
          location: '车间B'
        },
        {
          id: 5,
          regionId: 12,
          regionName: '杭州分公司',
          equipmentId: 5,
          equipmentName: '激光切割机-001',
          equipmentModel: 'LASER-C200',
          equipmentStatus: '运行中',
          installDate: '2023-05-12',
          location: '车间C'
        }
      ]
    }
    // 示例：项目-人员关联
    else if (businessType === 'project-personnel') {
      mockList = [
        {
          id: 1,
          projectId: 1,
          projectName: '项目A',
          personnelId: 1,
          personnelName: '张三',
          position: '前端工程师',
          role: '开发',
          joinDate: '2024-01-01',
          workload: 80
        },
        {
          id: 2,
          projectId: 1,
          projectName: '项目A',
          personnelId: 2,
          personnelName: '李四',
          position: '后端工程师',
          role: '开发',
          joinDate: '2024-01-01',
          workload: 100
        },
        {
          id: 3,
          projectId: 1,
          projectName: '项目A',
          personnelId: 3,
          personnelName: '王五',
          position: '测试工程师',
          role: '测试',
          joinDate: '2024-01-05',
          workload: 60
        },
        {
          id: 4,
          projectId: 2,
          projectName: '项目B',
          personnelId: 4,
          personnelName: '赵六',
          position: '产品经理',
          role: '产品',
          joinDate: '2024-01-10',
          workload: 100
        },
        {
          id: 5,
          projectId: 2,
          projectName: '项目B',
          personnelId: 5,
          personnelName: '钱七',
          position: 'UI设计师',
          role: '设计',
          joinDate: '2024-01-10',
          workload: 80
        }
      ]
    }
    // 示例：区域-人员关联
    else if (businessType === 'region-personnel') {
      mockList = [
        {
          id: 1,
          regionId: 11,
          regionName: '上海分公司',
          personnelId: 1,
          personnelName: '张三',
          position: '前端工程师',
          department: '技术部',
          joinDate: '2023-01-15',
          status: '在职'
        },
        {
          id: 2,
          regionId: 11,
          regionName: '上海分公司',
          personnelId: 2,
          personnelName: '李四',
          position: '后端工程师',
          department: '技术部',
          joinDate: '2023-02-20',
          status: '在职'
        },
        {
          id: 3,
          regionId: 11,
          regionName: '上海分公司',
          personnelId: 3,
          personnelName: '王五',
          position: '测试工程师',
          department: '技术部',
          joinDate: '2023-03-10',
          status: '在职'
        },
        {
          id: 4,
          regionId: 12,
          regionName: '杭州分公司',
          personnelId: 4,
          personnelName: '赵六',
          position: '产品经理',
          department: '产品部',
          joinDate: '2023-04-05',
          status: '在职'
        },
        {
          id: 5,
          regionId: 12,
          regionName: '杭州分公司',
          personnelId: 5,
          personnelName: '钱七',
          position: 'UI设计师',
          department: '产品部',
          joinDate: '2023-05-12',
          status: '在职'
        }
      ]
    }
    // 默认跨业务数据
    else {
      mockList = [
        {
          id: 1,
          sourceType: '业务类型A',
          sourceId: 1,
          sourceName: '实体A-1',
          targetType: '业务类型B',
          targetId: 101,
          targetName: '实体B-1',
          relationType: '关联类型1',
          createTime: '2024-01-01 10:00:00'
        },
        {
          id: 2,
          sourceType: '业务类型A',
          sourceId: 1,
          sourceName: '实体A-1',
          targetType: '业务类型B',
          targetId: 102,
          targetName: '实体B-2',
          relationType: '关联类型1',
          createTime: '2024-01-02 11:00:00'
        },
        {
          id: 3,
          sourceType: '业务类型A',
          sourceId: 2,
          sourceName: '实体A-2',
          targetType: '业务类型C',
          targetId: 201,
          targetName: '实体C-1',
          relationType: '关联类型2',
          createTime: '2024-01-03 12:00:00'
        }
      ]
    }
    
    // 模拟分页
    const total = mockList.length
    const start = (pageNo - 1) * pageSize
    const end = start + pageSize
    const list = mockList.slice(start, end)
    
    return {
      list,
      total
    }
  }
}
