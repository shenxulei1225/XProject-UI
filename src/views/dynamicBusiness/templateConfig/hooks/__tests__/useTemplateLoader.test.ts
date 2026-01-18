import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useTemplateLoader } from '../useTemplateLoader'
import { PageTemplateApi } from '@/api/system/pageTemplate'
import type { PageTemplate } from '@/api/system/pageTemplate'

// Mock API
vi.mock('@/api/system/pageTemplate', () => ({
  PageTemplateApi: {
    getPageTemplates: vi.fn()
  }
}))

// Mock ElMessage
vi.mock('element-plus', () => ({
  ElMessage: {
    error: vi.fn()
  }
}))

describe('useTemplateLoader', () => {
  const mockTemplates: PageTemplate[] = [
    {
      templateId: 'template-001',
      templateName: '多Tab数据管理页面',
      templateVersion: '1.0.0',
      templateType: 'page',
      pageType: 'data_management',
      pageName: '设备管理',
      pageDescription: '适用于核心数据管理场景',
      config: {},
      author: '系统',
      tags: ['核心数据', '多视图'],
      createTime: '2026-01-18'
    },
    {
      templateId: 'template-002',
      templateName: '单模式数据管理页面',
      templateVersion: '1.0.0',
      templateType: 'page',
      pageType: 'data_management',
      pageName: '人员管理',
      pageDescription: '适用于基础数据管理场景',
      config: {},
      author: '系统',
      tags: ['基础数据'],
      createTime: '2026-01-18'
    }
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('应该成功加载模板列表', async () => {
    // Mock API 返回
    vi.mocked(PageTemplateApi.getPageTemplates).mockResolvedValue(mockTemplates)

    const { templates, loading, loadTemplates } = useTemplateLoader()

    // 初始状态
    expect(templates.value).toEqual([])
    expect(loading.value).toBe(false)

    // 加载模板
    await loadTemplates()

    // 验证结果
    expect(templates.value).toEqual(mockTemplates)
    expect(loading.value).toBe(false)
    expect(PageTemplateApi.getPageTemplates).toHaveBeenCalledTimes(1)
  })

  it('应该在加载失败时设置错误状态', async () => {
    // 清除缓存以确保会调用 API
    const { clearCache, error, loading, loadTemplates } = useTemplateLoader()
    clearCache()
    
    // Mock API 抛出错误
    const mockError = new Error('加载失败')
    vi.mocked(PageTemplateApi.getPageTemplates).mockRejectedValue(mockError)

    // 加载模板
    await loadTemplates()

    // 验证错误状态
    expect(error.value).toEqual(mockError)
    expect(loading.value).toBe(false)
  })

  it('应该使用缓存避免重复加载', async () => {
    // 清除缓存以确保从头开始
    const { templates, loadTemplates, clearCache } = useTemplateLoader()
    clearCache()
    
    // Mock API 返回
    vi.mocked(PageTemplateApi.getPageTemplates).mockResolvedValue(mockTemplates)

    // 第一次加载
    await loadTemplates()
    expect(PageTemplateApi.getPageTemplates).toHaveBeenCalledTimes(1)

    // 第二次加载（应该使用缓存）
    await loadTemplates()
    expect(PageTemplateApi.getPageTemplates).toHaveBeenCalledTimes(1) // 仍然是 1 次
    expect(templates.value).toEqual(mockTemplates)
  })

  it('应该能够根据 ID 获取模板', async () => {
    // Mock API 返回
    vi.mocked(PageTemplateApi.getPageTemplates).mockResolvedValue(mockTemplates)

    const { getTemplateById, loadTemplates } = useTemplateLoader()

    // 加载模板
    await loadTemplates()

    // 根据 ID 获取模板
    const template = getTemplateById('template-001')
    expect(template).toEqual(mockTemplates[0])

    // 获取不存在的模板
    const notFound = getTemplateById('not-exist')
    expect(notFound).toBeUndefined()
  })

  it('应该能够清除缓存并重新加载', async () => {
    // Mock API 返回
    vi.mocked(PageTemplateApi.getPageTemplates).mockResolvedValue(mockTemplates)

    const { reload } = useTemplateLoader()

    // 第一次加载
    await reload()
    expect(PageTemplateApi.getPageTemplates).toHaveBeenCalledTimes(1)

    // 重新加载（清除缓存）
    await reload()
    expect(PageTemplateApi.getPageTemplates).toHaveBeenCalledTimes(2)
  })

  it('应该在加载过程中设置 loading 状态', async () => {
    // 清除缓存
    const { loading, loadTemplates, clearCache } = useTemplateLoader()
    clearCache()
    
    // Mock API 返回（延迟）
    let resolvePromise: (value: PageTemplate[]) => void
    const promise = new Promise<PageTemplate[]>((resolve) => {
      resolvePromise = resolve
    })
    vi.mocked(PageTemplateApi.getPageTemplates).mockReturnValue(promise)

    // 开始加载
    const loadPromise = loadTemplates()
    
    // 等待下一个 tick 以确保 loading 状态已更新
    await new Promise(resolve => setTimeout(resolve, 0))
    
    // 验证 loading 状态
    expect(loading.value).toBe(true)

    // 完成加载
    resolvePromise!(mockTemplates)
    await loadPromise
    
    // 验证 loading 状态
    expect(loading.value).toBe(false)
  })
})
