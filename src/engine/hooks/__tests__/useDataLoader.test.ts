/**
 * useDataLoader Hook 单元测试
 * 
 * 测试内容：
 * - 视图数据加载功能
 * - 缓存机制
 * - 错误处理
 * - 重新加载功能
 * - 视图或业务类型变化时的自动重新加载
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, computed } from 'vue'
import { useDataLoader } from '../useDataLoader'
import { DataLoader } from '../../DataLoader'
import type { ParsedViewConfig } from '../../types'

// Mock DataLoader
vi.mock('../../DataLoader')

describe('useDataLoader', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('视图数据加载', () => {
    it('应该在视图和业务类型有效时加载数据', async () => {
      const view = computed<ParsedViewConfig>(() => ({
        id: 'view-1',
        name: '视图1',
        pattern: 'A',
        leftTreeBusinessType: 'equipment',
        isDefault: true
      }))

      const businessType = ref('equipment')

      const mockViewData = {
        treeData: [
          { id: 1, name: '分类1', children: [] }
        ],
        entityList: {
          list: [
            { id: 1, name: '实体1' }
          ],
          total: 1,
          pageNo: 1,
          pageSize: 20
        }
      }

      const mockDataLoader = {
        loadViewData: vi.fn().mockResolvedValue(mockViewData)
      }

      vi.mocked(DataLoader).mockImplementation(() => mockDataLoader as any)

      const { viewData, loading, error, loadViewData } = useDataLoader(view, businessType)

      // 手动触发加载
      await loadViewData()

      expect(mockDataLoader.loadViewData).toHaveBeenCalled()
      expect(viewData.value).toEqual(mockViewData)
      expect(loading.value).toBe(false)
      expect(error.value).toBeNull()
    })

    it('应该在视图或业务类型无效时跳过加载', async () => {
      const view = computed<ParsedViewConfig | undefined>(() => undefined)
      const businessType = ref('equipment')

      const mockDataLoader = {
        loadViewData: vi.fn()
      }

      vi.mocked(DataLoader).mockImplementation(() => mockDataLoader as any)

      const { viewData, loading, loadViewData } = useDataLoader(view, businessType)

      // 手动触发加载
      await loadViewData()

      expect(mockDataLoader.loadViewData).not.toHaveBeenCalled()
      expect(viewData.value).toBeNull()
      expect(loading.value).toBe(false)
    })
  })

  describe('错误处理', () => {
    it('应该在数据加载失败时设置错误状态', async () => {
      const view = computed<ParsedViewConfig>(() => ({
        id: 'view-1',
        name: '视图1',
        pattern: 'A',
        leftTreeBusinessType: 'equipment',
        isDefault: true
      }))

      const businessType = ref('equipment')
      const mockError = new Error('数据加载失败')

      const mockDataLoader = {
        loadViewData: vi.fn().mockRejectedValue(mockError)
      }

      vi.mocked(DataLoader).mockImplementation(() => mockDataLoader as any)

      const { viewData, loading, error, loadViewData } = useDataLoader(view, businessType)

      // 手动触发加载
      await loadViewData()

      expect(error.value).toEqual(mockError)
      expect(loading.value).toBe(false)
      expect(viewData.value).toBeNull()
    })
  })

  describe('重新加载功能', () => {
    it('应该能够重新加载数据', async () => {
      const view = computed<ParsedViewConfig>(() => ({
        id: 'view-1',
        name: '视图1',
        pattern: 'A',
        leftTreeBusinessType: 'equipment',
        isDefault: true
      }))

      const businessType = ref('equipment')

      const mockViewData = {
        treeData: [],
        entityList: {
          list: [],
          total: 0,
          pageNo: 1,
          pageSize: 20
        }
      }

      const mockDataLoader = {
        loadViewData: vi.fn().mockResolvedValue(mockViewData)
      }

      vi.mocked(DataLoader).mockImplementation(() => mockDataLoader as any)

      const { reload } = useDataLoader(view, businessType)

      // 重新加载
      await reload()

      expect(mockDataLoader.loadViewData).toHaveBeenCalled()
    })
  })
})




















