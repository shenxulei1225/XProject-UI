/**
 * 预案类型自动匹配工具
 * 用于根据预案名称自动匹配预案类型
 */

/** 匹配结果接口 */
export interface MatchResult {
  id: number | string
  name: string
  score: number
}

/** 树节点接口 */
export interface TreeNode {
  id?: number | string
  name?: string
  children?: TreeNode[]
}

/**
 * 扁平化树结构，获取所有叶子节点
 * @param nodes 树节点数组
 * @returns 叶子节点数组
 */
export const flattenTreeToLeafNodes = (nodes: TreeNode[]): Array<{ id: number | string, name: string }> => {
  const result: Array<{ id: number | string, name: string }> = []
  if (!nodes || nodes.length === 0) return result
  
  const traverse = (nodeList: TreeNode[]) => {
    nodeList.forEach(node => {
      if (node.children && node.children.length > 0) {
        // 有子节点，继续遍历
        traverse(node.children)
      } else {
        // 叶子节点，添加到结果中
        if (node.id !== undefined && node.name) {
          result.push({ id: node.id, name: node.name })
        }
      }
    })
  }
  
  traverse(nodes)
  return result
}

/**
 * 从预案名称中提取关键词（去除常见词）
 * @param planName 预案名称
 * @returns 关键词数组
 */
export const extractKeywords = (planName: string): string[] => {
  if (!planName) return []
  
  // 常见需要过滤的词
  const stopWords = ['预案', '专项', '应急', '管理', '方案', '计划', '措施', '制度', '规定', '办法']
  
  // 提取关键词：去除停用词，保留有意义的词
  const keywords: string[] = []
  
  // 方法1：直接使用原名称（用于完整匹配）
  keywords.push(planName)
  
  // 方法2：去除停用词后提取关键词
  let filteredName = planName
  stopWords.forEach(word => {
    filteredName = filteredName.replace(new RegExp(word, 'g'), '')
  })
  
  // 提取2-4字的词作为关键词
  for (let len = 4; len >= 2; len--) {
    for (let i = 0; i <= filteredName.length - len; i++) {
      const keyword = filteredName.substring(i, i + len)
      if (keyword.trim() && !stopWords.includes(keyword)) {
        keywords.push(keyword)
      }
    }
  }
  
  // 去重并过滤空字符串
  return [...new Set(keywords)].filter(k => k.trim().length > 0)
}

/**
 * 匹配类型：根据预案名称自动匹配类型
 * @param planName 预案名称
 * @param treeData 类型树数据
 * @param currentPlanType 当前已选择的类型（如果已有类型则不自动匹配）
 * @param minScore 最小匹配得分阈值，默认20
 * @returns 匹配到的类型ID，如果没有匹配则返回null
 */
export const matchPlanType = (
  planName: string,
  treeData: TreeNode[],
  currentPlanType?: number | string | null,
  minScore: number = 20
): number | string | null => {
  if (!planName || !planName.trim()) return null
  
  // 如果已经有类型了，不自动匹配（避免覆盖用户选择）
  if (currentPlanType) return null
  
  if (!treeData || treeData.length === 0) return null
  
  // 获取所有叶子节点
  const leafNodes = flattenTreeToLeafNodes(treeData)
  if (leafNodes.length === 0) return null
  
  // 提取关键词
  const keywords = extractKeywords(planName)
  
  // 匹配逻辑：优先精确匹配，其次包含匹配
  let bestMatch: MatchResult | null = null
  
  leafNodes.forEach(node => {
    const typeName = node.name || ''
    let score = 0
    
    keywords.forEach(keyword => {
      // 精确匹配得分最高
      if (typeName === keyword) {
        score = Math.max(score, 100)
      }
      // 类型名称包含关键词
      else if (typeName.includes(keyword) && keyword.length >= 2) {
        // 关键词越长，得分越高
        score = Math.max(score, keyword.length * 10)
      }
      // 关键词包含类型名称（反向匹配）
      else if (keyword.includes(typeName) && typeName.length >= 2) {
        score = Math.max(score, typeName.length * 8)
      }
    })
    
    // 更新最佳匹配
    if (score > 0 && (!bestMatch || score > bestMatch.score)) {
      bestMatch = { id: node.id, name: node.name, score }
    }
  })
  
  // 如果找到匹配（得分阈值设为20，避免误匹配）
  if (bestMatch !== null) {
    const match = bestMatch as MatchResult
    if (match.score >= minScore) {
      return match.id
    }
  }
  
  return null
}

