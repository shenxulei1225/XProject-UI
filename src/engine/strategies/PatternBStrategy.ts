/**
 * Pattern B 策略实现（按模型分类）
 * 
 * 架构特点：
 * - 分类+模型混合树，极速分类
 * - 拖拽行为：model-category（模型拖拽到分类）
 * - 左侧树：显示分类树和模型节点
 * - 右侧列表：显示选中分类或模型下的实体
 * 
 * 使用场景：
 * - 设备管理（按设备类型分类）
 * - 产品管理（按产品型号分类）
 * - 资产管理（按资产类型分类）
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md 第2.7节
 */

import type { PatternStrategy } from '../PatternStrategy'
import type { TreeNode, EntityListParams, EntityListResponse, DragData } from '../types'

/**
 * Pattern B 策略实现类
 * 
 * 实现按模型分类模式的数据加载和操作逻辑
 */
export class PatternBStrategy implements PatternStrategy {
  /**
   * 加载分类+模型混合树
   * 
   * Pattern B 特点：
   * - 树包含分类节点和模型节点
   * - 分类节点类型为 'category'
   * - 模型节点类型为 'model'
   * - 模型节点作为分类的子节点
   * 
   * @param businessType 业务类型（equipment/region/personnel等）
   * @returns 分类+模型混合树节点数组
   */
  async loadTreeData(businessType: string): Promise<TreeNode[]> {
    console.log(`[PatternBStrategy] 加载分类+模型混合树，业务类型: ${businessType}`)
    
    // TODO: 实际实现时，这里应该调用后端API
    // 例如：const response = await getCategoryModelTree(businessType)
    // 目前使用 Mock 数据模拟
    
    return this.mockCategoryModelTree(businessType)
  }

  /**
   * 按分类或模型查询实体列表
   * 
   * Pattern B 特点：
   * - 如果选中分类节点，查询该分类下所有模型的实体
   * - 如果选中模型节点，查询该模型的实体
   * - 支持分页
   * 
   * @param params 查询参数
   * @returns 实体列表响应
   */
  async loadEntityList(params: EntityListParams): Promise<EntityListResponse> {
    console.log(`[PatternBStrategy] 加载实体列表，参数:`, params)
    
    // TODO: 实际实现时，这里应该调用后端API
    // 例如：const response = await getEntityListByCategoryOrModel(params)
    // 目前使用 Mock 数据模拟
    
    return this.mockEntityList(params)
  }

  /**
   * 处理拖拽操作（创建 model-category 关联）
   * 
   * Pattern B 特点：
   * - 将模型拖拽到分类，创建模型与分类的关联关系
   * - 一个模型可以属于一个分类
   * - 拖拽模型会影响该模型下所有实体的分类
   * 
   * @param dragData 拖拽数据
   */
  async handleDrag(dragData: DragData): Promise<void> {
    console.log(`[PatternBStrategy] 处理拖拽操作:`, dragData)
    
    // TODO: 实际实现时，这里应该调用后端API
    // 例如：await updateModelCategory(dragData.entityId, dragData.targetCategoryId)
    // 目前使用 Mock 数据模拟
    
    // 模拟API调用延迟
    await new Promise(resolve => setTimeout(resolve, 300))
    
    console.log(
      `[PatternBStrategy] 成功将模型 ${dragData.entityId} 移动到分类 ${dragData.targetCategoryId}`
    )
  }

  // ==================== Mock 数据方法 ====================

  /**
   * 生成 Mock 分类+模型混合树数据
   * 
   * @param businessType 业务类型
   * @returns Mock 分类+模型混合树
   */
  private mockCategoryModelTree(businessType: string): TreeNode[] {
    // 根据业务类型生成不同的分类+模型树
    switch (businessType) {
      case 'equipment':
        return [
          {
            id: 1,
            name: '生产设备',
            type: 'category',
            children: [
              {
                id: 101,
                name: 'CNC加工中心',
                type: 'model',
                parentId: 1,
                modelCode: 'CNC-X1000',
                children: []
              },
              {
                id: 102,
                name: '数控车床',
                type: 'model',
                parentId: 1,
                modelCode: 'CNC-L500',
                children: []
              },
              {
                id: 103,
                name: '激光切割机',
                type: 'model',
                parentId: 1,
                modelCode: 'LASER-C200',
                children: []
              }
            ]
          },
          {
            id: 2,
            name: '检测设备',
            type: 'category',
            children: [
              {
                id: 201,
                name: '三坐标测量仪',
                type: 'model',
                parentId: 2,
                modelCode: 'CMM-500',
                children: []
              },
              {
                id: 202,
                name: '光学检测仪',
                type: 'model',
                parentId: 2,
                modelCode: 'OPT-300',
                children: []
              }
            ]
          },
          {
            id: 3,
            name: '办公设备',
            type: 'category',
            children: [
              {
                id: 301,
                name: '台式电脑',
                type: 'model',
                parentId: 3,
                modelCode: 'Dell-5090',
                children: []
              },
              {
                id: 302,
                name: '激光打印机',
                type: 'model',
                parentId: 3,
                modelCode: 'HP-M428',
                children: []
              }
            ]
          }
        ]
      
      case 'product':
        return [
          {
            id: 1,
            name: '电子产品',
            type: 'category',
            children: [
              {
                id: 101,
                name: '智能手机',
                type: 'model',
                parentId: 1,
                modelCode: 'PHONE-X1',
                children: []
              },
              {
                id: 102,
                name: '平板电脑',
                type: 'model',
                parentId: 1,
                modelCode: 'PAD-T1',
                children: []
              }
            ]
          },
          {
            id: 2,
            name: '家用电器',
            type: 'category',
            children: [
              {
                id: 201,
                name: '冰箱',
                type: 'model',
                parentId: 2,
                modelCode: 'FRIDGE-F1',
                children: []
              },
              {
                id: 202,
                name: '洗衣机',
                type: 'model',
                parentId: 2,
                modelCode: 'WASHER-W1',
                children: []
              }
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
              {
                id: 101,
                name: '默认模型1-1',
                type: 'model',
                parentId: 1,
                modelCode: 'MODEL-1-1',
                children: []
              },
              {
                id: 102,
                name: '默认模型1-2',
                type: 'model',
                parentId: 1,
                modelCode: 'MODEL-1-2',
                children: []
              }
            ]
          },
          {
            id: 2,
            name: '默认分类2',
            type: 'category',
            children: [
              {
                id: 201,
                name: '默认模型2-1',
                type: 'model',
                parentId: 2,
                modelCode: 'MODEL-2-1',
                children: []
              }
            ]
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
    const { businessType, categoryId, modelId, pageNo = 1, pageSize = 20 } = params
    
    // 根据业务类型生成不同的实体列表
    let mockList: any[] = []
    
    if (businessType === 'equipment') {
      mockList = [
        { id: 1, name: 'CNC加工中心-001', modelId: 101, modelName: 'CNC加工中心', categoryId: 1, status: '运行中', location: '车间A' },
        { id: 2, name: 'CNC加工中心-002', modelId: 101, modelName: 'CNC加工中心', categoryId: 1, status: '维护中', location: '车间A' },
        { id: 3, name: 'CNC加工中心-003', modelId: 101, modelName: 'CNC加工中心', categoryId: 1, status: '运行中', location: '车间B' },
        { id: 4, name: '数控车床-001', modelId: 102, modelName: '数控车床', categoryId: 1, status: '运行中', location: '车间A' },
        { id: 5, name: '数控车床-002', modelId: 102, modelName: '数控车床', categoryId: 1, status: '停机', location: '车间B' },
        { id: 6, name: '激光切割机-001', modelId: 103, modelName: '激光切割机', categoryId: 1, status: '运行中', location: '车间C' },
        { id: 7, name: '三坐标测量仪-001', modelId: 201, modelName: '三坐标测量仪', categoryId: 2, status: '运行中', location: '检测室' },
        { id: 8, name: '三坐标测量仪-002', modelId: 201, modelName: '三坐标测量仪', categoryId: 2, status: '运行中', location: '检测室' },
        { id: 9, name: '光学检测仪-001', modelId: 202, modelName: '光学检测仪', categoryId: 2, status: '运行中', location: '检测室' },
        { id: 10, name: '台式电脑-001', modelId: 301, modelName: '台式电脑', categoryId: 3, status: '使用中', location: '办公室1' },
        { id: 11, name: '台式电脑-002', modelId: 301, modelName: '台式电脑', categoryId: 3, status: '使用中', location: '办公室2' },
        { id: 12, name: '激光打印机-001', modelId: 302, modelName: '激光打印机', categoryId: 3, status: '使用中', location: '办公室1' }
      ]
    } else if (businessType === 'product') {
      mockList = [
        { id: 1, name: '智能手机-黑色-128G', modelId: 101, modelName: '智能手机', categoryId: 1, price: 3999, stock: 50 },
        { id: 2, name: '智能手机-白色-128G', modelId: 101, modelName: '智能手机', categoryId: 1, price: 3999, stock: 30 },
        { id: 3, name: '智能手机-黑色-256G', modelId: 101, modelName: '智能手机', categoryId: 1, price: 4499, stock: 20 },
        { id: 4, name: '平板电脑-银色-64G', modelId: 102, modelName: '平板电脑', categoryId: 1, price: 2999, stock: 40 },
        { id: 5, name: '平板电脑-金色-128G', modelId: 102, modelName: '平板电脑', categoryId: 1, price: 3499, stock: 25 },
        { id: 6, name: '冰箱-双门-300L', modelId: 201, modelName: '冰箱', categoryId: 2, price: 2999, stock: 15 },
        { id: 7, name: '冰箱-三门-400L', modelId: 201, modelName: '冰箱', categoryId: 2, price: 3999, stock: 10 },
        { id: 8, name: '洗衣机-滚筒-8KG', modelId: 202, modelName: '洗衣机', categoryId: 2, price: 2499, stock: 20 },
        { id: 9, name: '洗衣机-滚筒-10KG', modelId: 202, modelName: '洗衣机', categoryId: 2, price: 2999, stock: 15 }
      ]
    } else {
      mockList = [
        { id: 1, name: '实体1', modelId: 101, modelName: '默认模型1-1', categoryId: 1, description: '这是实体1的描述' },
        { id: 2, name: '实体2', modelId: 101, modelName: '默认模型1-1', categoryId: 1, description: '这是实体2的描述' },
        { id: 3, name: '实体3', modelId: 102, modelName: '默认模型1-2', categoryId: 1, description: '这是实体3的描述' },
        { id: 4, name: '实体4', modelId: 201, modelName: '默认模型2-1', categoryId: 2, description: '这是实体4的描述' }
      ]
    }
    
    // 根据 modelId 或 categoryId 过滤
    if (modelId !== null && modelId !== undefined) {
      // 如果指定了模型ID，只返回该模型的实体
      mockList = mockList.filter(item => item.modelId === modelId)
    } else if (categoryId !== null && categoryId !== undefined) {
      // 如果只指定了分类ID，返回该分类下所有模型的实体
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
