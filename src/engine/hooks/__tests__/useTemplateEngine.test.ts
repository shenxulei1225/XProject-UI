/**
 * useTemplateEngine Hook 单元测试
 * 
 * 测试内容：
 * - 配置加载功能
 * - 缓存机制
 * - 错误处理
 * - 刷新功能
 * - menuId 变化时的自动重新加载
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useTemplateEngine } from '../useTemplateEngine'
import { TemplateEngine } from '../../TemplateEngine'
import { PageConfigApi } from '@/api/system/pageConfig'

// Mock TemplateEngine
vi.mock('../../TemplateEngine')
vi.mock('@/api/system/pageConfig')

// Mock @vueuse/core 的 watchDebounced
vi.mock('@vueuse/core', async () => {
  const actual = await vi.importActual('@vueuse/core')
  return {
    ...actual,
    watchDebounced: vi.fn((source, callback, options) => {
      // 在测试中使用普通的 watch，因为防抖逻辑在测试中不重要
      const { watch } = require('vue')
      return watch(source, callback, { immediate: false })
    })
  }
})

describe('useTemplateEngine', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('配置加载', () => {
    it('应该在 menuId 有效时加载配置', async () => {
      const menuId = ref(1)
      const mockConfig = {
        pageType: 'multi-tab-data-management',
        pageName: '测试页面',
        views: [],
        defaultViewId: undefined,
        layout: {
          type: 'left-tree-right-list',
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      const mockTemplateEngine = {
        parseConfig: vi.fn().mockResolvedValue(mockConfig)
      }

      vi.mocked(TemplateEngine).mockImplementation(() => mockTemplateEngine as any)

      const { pageConfig, loading, error } = useTemplateEngine(menuId)

      // 等待加载完成
      await new Promise(resolve => setTimeout(resolve, 100))

      expect(mockTemplateEngine.parseConfig).toHaveBeenCalledWith(1)
      expect(pageConfig.value).toEqual(mockConfig)
      expect(loading.value).toBe(false)
      expect(error.value).toBeNull()
    })

    it('应该在 menuId 无效时跳过加载', async () => {
      const menuId = ref(0)
      const mockTemplateEngine = {
        parseConfig: vi.fn()
      }

      vi.mocked(TemplateEngine).mockImplementation(() => mockTemplateEngine as any)

      const { pageConfig, loading } = useTemplateEngine(menuId)

      // 等待一下确保没有调用
      await new Promise(resolve => setTimeout(resolve, 100))

      expect(mockTemplateEngine.parseConfig).not.toHaveBeenCalled()
      expect(pageConfig.value).toBeNull()
      expect(loading.value).toBe(false)
    })
  })

  describe('错误处理', () => {
    it('应该在配置加载失败时设置错误状态', async () => {
      const menuId = ref(1)
      const mockError = new Error('配置加载失败')

      const mockTemplateEngine = {
        parseConfig: vi.fn().mockRejectedValue(mockError)
      }

      vi.mocked(TemplateEngine).mockImplementation(() => mockTemplateEngine as any)

      const { pageConfig, loading, error } = useTemplateEngine(menuId)

      // 等待加载完成
      await new Promise(resolve => setTimeout(resolve, 100))

      expect(error.value).toEqual(mockError)
      expect(loading.value).toBe(false)
      expect(pageConfig.value).toBeNull()
    })
  })

  describe('刷新功能', () => {
    it('应该能够刷新配置', async () => {
      const menuId = ref(1)
      const mockConfig = {
        pageType: 'multi-tab-data-management',
        pageName: '测试页面',
        views: [],
        defaultViewId: undefined,
        layout: {
          type: 'left-tree-right-list',
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      const mockTemplateEngine = {
        parseConfig: vi.fn().mockResolvedValue(mockConfig),
        clearCache: vi.fn()
      }

      vi.mocked(TemplateEngine).mockImplementation(() => mockTemplateEngine as any)

      const { refresh } = useTemplateEngine(menuId)

      // 等待初始加载
      await new Promise(resolve => setTimeout(resolve, 100))

      // 刷新配置
      await refresh()

      expect(mockTemplateEngine.clearCache).toHaveBeenCalledWith(1)
      expect(mockTemplateEngine.parseConfig).toHaveBeenCalledTimes(2)
    })
  })

  describe('menuId 变化', () => {
    it('应该在 menuId 变化时自动重新加载', async () => {
      const menuId = ref(1)
      const mockConfig1 = {
        pageType: 'multi-tab-data-management',
        pageName: '页面1',
        views: [],
        defaultViewId: undefined,
        layout: {
          type: 'left-tree-right-list',
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      const mockConfig2 = {
        pageType: 'single-pattern-page',
        pageName: '页面2',
        views: [],
        defaultViewId: undefined,
        layout: {
          type: 'left-tree-right-list',
          leftWidth: '300px',
          rightWidth: 'auto'
        },
        sections: []
      }

      const mockTemplateEngine = {
        parseConfig: vi.fn()
          .mockResolvedValueOnce(mockConfig1)
          .mockResolvedValueOnce(mockConfig2)
      }

      vi.mocked(TemplateEngine).mockImplementation(() => mockTemplateEngine as any)

      const { pageConfig } = useTemplateEngine(menuId)

      // 等待初始加载
      await new Promise(resolve => setTimeout(resolve, 100))

      expect(pageConfig.value).toEqual(mockConfig1)

      // 更改 menuId
      menuId.value = 2

      // 等待重新加载
      await new Promise(resolve => setTimeout(resolve, 100))

      expect(mockTemplateEngine.parseConfig).toHaveBeenCalledTimes(2)
      expect(mockTemplateEngine.parseConfig).toHaveBeenLastCalledWith(2)
      expect(pageConfig.value).toEqual(mockConfig2)
    })
  })
})

