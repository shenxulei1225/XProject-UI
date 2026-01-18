/**
 * Pattern A 策略实现（手动分类）
 * 
 * 架构特点：
 * - 纯分类树，手动分类
 * - 拖拽行为：entity-category（实体拖拽到分类）
 * - 左侧树：显示分类树
 * - 右侧列表：显示选中分类下的实体
 * 
 * 使用场景：
 * - 人员管理（按部门分类）
 * - 文档管理（按文件夹分类）
 * - 任务管理（按项目分类）
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md 第2.7节
 */

import type { PatternStrategy } from '../PatternStrategy'
import type { TreeNode, EntityListParams, EntityListResponse, DragData } from '../types'

/**
 * Pattern A 策略实现类
 * 
 * 实现手动分类模式的数据加载和操作逻辑
 */
export class PatternAStrategy implements PatternStrategy {
  /**
   * 加载纯分类树
   * 
   * Pattern A 特点：
   * - 只加载分类节点，不包含模型节点
   * - 树节点类型为 'category'
   * - 支持多级分类
   * 
   * @param businessType 业务类型（equipment/region/personnel等）
   * @returns 分类树节点数组
   */
  async loadTreeData(businessType: string): Promise<TreeNode[]> {
    console.log(`[PatternAStrategy] 加载分类树，业务类型: ${businessType}`)
    
    // TODO: 实际实现时，这里应该调用后端API
    // 例如：const response = await getCategoryTree(businessType)
    // 目前使用 Mock 数据模拟
    
    return this.mockCategoryTree(businessType)
  }

  /**
   * 按分类查询实体列表
   * 
   * Pattern A 特点：
   * - 根据 categoryId 查询该分类下的实体
   * - 如果 categoryId 为 null，查询所有未分类的实体
   * - 支持分页
   * 
   * @param params 查询参数
   * @returns 实体列表响应
   */
  async loadEntityList(params: EntityListParams): Promise<EntityListResponse> {
    console.log(`[PatternAStrategy] 加载实体列表，参数:`, params)
    
    // TODO: 实际实现时，这里应该调用后端API
    // 例如：const response = await getEntityListByCategory(params)
    // 目前使用 Mock 数据模拟
    
    return this.mockEntityList(params)
  }

  /**
   * 处理拖拽操作（创建 entity-category 关联）
   * 
   * Pattern A 特点：
   * - 将实体拖拽到分类，创建实体与分类的关联关系
   * - 一个实体可以属于一个分类
   * - 拖拽到根节点表示取消分类
   * 
   * @param dragData 拖拽数据
   */
  async handleDrag(dragData: DragData): Promise<void> {
    console.log(`[PatternAStrategy] 处理拖拽操作:`, dragData)
    
    // TODO: 实际实现时，这里应该调用后端API
    // 例如：await updateEntityCategory(dragData.entityId, dragData.targetCategoryId)
    // 目前使用 Mock 数据模拟
    
    // 模拟API调用延迟
    await new Promise(resolve => setTimeout(resolve, 300))
    
    console.log(
      `[PatternAStrategy] 成功将实体 ${dragData.entityId} 移动到分类 ${dragData.targetCategoryId}`
    )
  }

  // ==================== Mock 数据方法 ====================

  /**
   * 生成 Mock 分类树数据
   * 
   * @param businessType 业务类型
   * @returns Mock 分类树
   */
  private mockCategoryTree(businessType: string): TreeNode[] {
    // 根据业务类型生成不同的分类树
    switch (businessType) {
      case 'personnel':
        return [
          {
            id: 1,
            name: '技术部',
            type: 'category',
            children: [
              { id: 11, name: '前端组', type: 'category', parentId: 1 },
              { id: 12, name: '后端组', type: 'category', parentId: 1 },
              { id: 13, name: '测试组', type: 'category', parentId: 1 }
            ]
          },
          {
            id: 2,
            name: '产品部',
            type: 'category',
            children: [
              { id: 21, name: '产品组', type: 'category', parentId: 2 },
              { id: 22, name: '设计组', type: 'category', parentId: 2 }
            ]
          },
          {
            id: 3,
            name: '运营部',
            type: 'category'
          }
        ]
      
      case 'equipment':
        return [
          {
            id: 1,
            name: '生产设备',
            type: 'category',
            children: [
              { id: 11, name: '加工设备', type: 'category', parentId: 1 },
              { id: 12, name: '检测设备', type: 'category', parentId: 1 }
            ]
          },
          {
            id: 2,
            name: '办公设备',
            type: 'category',
            children: [
              { id: 21, name: '电脑设备', type: 'category', parentId: 2 },
              { id: 22, name: '打印设备', type: 'category', parentId: 2 }
            ]
          }
        ]
      
      case 'region':
        return [
          {
            id: 1,
            name: '华东区',
            type: 'category',
            children: [
              { id: 11, name: '上海', type: 'category', parentId: 1 },
              { id: 12, name: '杭州', type: 'category', parentId: 1 },
              { id: 13, name: '南京', type: 'category', parentId: 1 }
            ]
          },
          {
            id: 2,
            name: '华北区',
            type: 'category',
            children: [
              { id: 21, name: '北京', type: 'category', parentId: 2 },
              { id: 22, name: '天津', type: 'category', parentId: 2 }
            ]
          }
        ]
      
      default:
        return [
          {
            id: 1,
            name: '默认分类1',
            type: 'category',
            children: [
              { id: 11, name: '子分类1-1', type: 'category', parentId: 1 },
              { id: 12, name: '子分类1-2', type: 'category', parentId: 1 }
            ]
          },
          {
            id: 2,
            name: '默认分类2',
            type: 'category'
          }
        ]
    }
  }

  /**
   * 生成 Mock 实体列表数据
   * 
   * @param params 查询参数
   * @returns Mock 实体列表
   */
  private mockEntityList(params: EntityListParams): EntityListResponse {
    const { businessType, categoryId, pageNo = 1, pageSize = 20 } = params
    
    // 根据业务类型和分类ID生成不同的实体列表
    let mockList: any[] = []
    
    if (businessType === 'personnel') {
      mockList = [
        { id: 1, name: '张三', position: '前端工程师', categoryId: 11, department: '技术部-前端组' },
        { id: 2, name: '李四', position: '后端工程师', categoryId: 12, department: '技术部-后端组' },
        { id: 3, name: '王五', position: '测试工程师', categoryId: 13, department: '技术部-测试组' },
        { id: 4, name: '赵六', position: '产品经理', categoryId: 21, department: '产品部-产品组' },
        { id: 5, name: '钱七', position: 'UI设计师', categoryId: 22, department: '产品部-设计组' }
      ]
    } else if (businessType === 'equipment') {
      mockList = [
        { id: 1, name: 'CNC加工中心-001', model: 'CNC-X1000', categoryId: 11, status: '运行中' },
        { id: 2, name: 'CNC加工中心-002', model: 'CNC-X1000', categoryId: 11, status: '维护中' },
        { id: 3, name: '三坐标测量仪-001', model: 'CMM-500', categoryId: 12, status: '运行中' },
        { id: 4, name: '台式电脑-001', model: 'Dell-5090', categoryId: 21, status: '使用中' },
        { id: 5, name: '激光打印机-001', model: 'HP-M428', categoryId: 22, status: '使用中' }
      ]
    } else if (businessType === 'region') {
      mockList = [
        { id: 1, name: '上海分公司', address: '上海市浦东新区', categoryId: 11, employees: 150 },
        { id: 2, name: '杭州分公司', address: '杭州市西湖区', categoryId: 12, employees: 80 },
        { id: 3, name: '南京分公司', address: '南京市鼓楼区', categoryId: 13, employees: 60 },
        { id: 4, name: '北京总部', address: '北京市朝阳区', categoryId: 21, employees: 300 },
        { id: 5, name: '天津分公司', address: '天津市和平区', categoryId: 22, employees: 50 }
      ]
    } else {
      mockList = [
        { id: 1, name: '实体1', categoryId: 11, description: '这是实体1的描述' },
        { id: 2, name: '实体2', categoryId: 12, description: '这是实体2的描述' },
        { id: 3, name: '实体3', categoryId: 11, description: '这是实体3的描述' }
      ]
    }
    
    // 根据 categoryId 过滤
    if (categoryId !== null && categoryId !== undefined) {
      mockList = mockList.filter(item => item.categoryId === categoryId)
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
