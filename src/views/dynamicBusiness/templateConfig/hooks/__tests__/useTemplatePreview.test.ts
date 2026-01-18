import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref, nextTick } from 'vue'
import { useTemplatePreview, type ConfigFormData } from '../useTemplatePreview'

describe('useTemplatePreview', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('预览数据生成', () => {
    it('应该生成基本预览数据', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: '按分类查看',
            pattern: 'A',
            displayOrder: 1
          }
        ],
        fields: ['名称', '编号']
      })

      const { preview } = useTemplatePreview(formData)

      // 等待防抖完成
      vi.advanceTimersByTime(300)
      await nextTick()

      expect(preview.value.pageName).toBe('设备管理')
      expect(preview.value.businessType).toBe('equipment')
      expect(preview.value.tabs).toHaveLength(1)
      expect(preview.value.tabs[0].name).toBe('按分类查看')
      expect(preview.value.fields).toEqual(['名称', '编号'])
    })

    it('应该使用默认页面名称当未提供时', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '',
        businessType: 'equipment',
        tabs: [],
        fields: []
      })

      const { preview } = useTemplatePreview(formData)

      vi.advanceTimersByTime(300)
      await nextTick()

      expect(preview.value.pageName).toBe('页面名称')
    })

    it('应该正确映射 Tab 数据', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: '按分类查看',
            pattern: 'A',
            displayOrder: 1
          },
          {
            id: '2',
            name: '按区域查看',
            pattern: 'C',
            leftTreeBusinessType: 'region',
            displayOrder: 2
          }
        ],
        fields: []
      })

      const { preview } = useTemplatePreview(formData)

      vi.advanceTimersByTime(300)
      await nextTick()

      expect(preview.value.tabs).toHaveLength(2)
      expect(preview.value.tabs[0]).toEqual({
        name: '按分类查看',
        pattern: 'A',
        businessType: undefined
      })
      expect(preview.value.tabs[1]).toEqual({
        name: '按区域查看',
        pattern: 'C',
        businessType: 'region'
      })
    })

    it('应该正确映射字段列表', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [],
        fields: ['名称', '编号', '型号', '状态']
      })

      const { preview } = useTemplatePreview(formData)

      vi.advanceTimersByTime(300)
      await nextTick()

      expect(preview.value.fields).toEqual(['名称', '编号', '型号', '状态'])
    })
  })

  describe('防抖优化', () => {
    it('应该在 300ms 后更新预览', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [],
        fields: []
      })

      const { preview } = useTemplatePreview(formData)

      // 等待初始化完成
      vi.advanceTimersByTime(300)
      await nextTick()

      expect(preview.value.pageName).toBe('设备管理')

      // 修改数据
      formData.value.pageName = '人员管理'

      // 立即检查，预览不应该更新
      await nextTick()
      expect(preview.value.pageName).toBe('设备管理')

      // 等待 300ms
      vi.advanceTimersByTime(300)
      await nextTick()

      // 现在预览应该更新了
      expect(preview.value.pageName).toBe('人员管理')
    })

    it('应该合并多次快速修改', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [],
        fields: []
      })

      const { preview } = useTemplatePreview(formData)

      // 快速修改多次
      formData.value.pageName = '人员管理'
      await nextTick()
      
      formData.value.pageName = '区域管理'
      await nextTick()
      
      formData.value.pageName = '物资管理'
      await nextTick()

      // 等待 300ms
      vi.advanceTimersByTime(300)
      await nextTick()

      // 应该只更新最后一次的值
      expect(preview.value.pageName).toBe('物资管理')
    })

    it('应该在防抖期间重置计时器', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [],
        fields: []
      })

      const { preview } = useTemplatePreview(formData)

      // 等待初始化完成
      vi.advanceTimersByTime(300)
      await nextTick()

      expect(preview.value.pageName).toBe('设备管理')

      // 第一次修改
      formData.value.pageName = '人员管理'
      await nextTick()

      // 等待 200ms（未到 300ms）
      vi.advanceTimersByTime(200)
      await nextTick()

      // 第二次修改，重置计时器
      formData.value.pageName = '区域管理'
      await nextTick()

      // 再等待 200ms（总共 400ms，但计时器被重置了）
      vi.advanceTimersByTime(200)
      await nextTick()

      // 预览不应该更新（因为计时器被重置，还需要 100ms）
      expect(preview.value.pageName).toBe('设备管理')

      // 再等待 100ms
      vi.advanceTimersByTime(100)
      await nextTick()

      // 现在预览应该更新了
      expect(preview.value.pageName).toBe('区域管理')
    })
  })

  describe('立即更新', () => {
    it('应该支持立即更新预览', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [],
        fields: []
      })

      const { preview, updatePreview } = useTemplatePreview(formData)

      // 等待初始化完成
      vi.advanceTimersByTime(300)
      await nextTick()

      // 修改数据
      formData.value.pageName = '人员管理'

      // 立即更新
      updatePreview()
      await nextTick()

      // 预览应该立即更新
      expect(preview.value.pageName).toBe('人员管理')
    })
  })

  describe('响应式更新', () => {
    it('应该在初始化时生成预览', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: '按分类查看',
            pattern: 'A',
            displayOrder: 1
          }
        ],
        fields: ['名称', '编号']
      })

      const { preview } = useTemplatePreview(formData)

      vi.advanceTimersByTime(300)
      await nextTick()

      expect(preview.value.pageName).toBe('设备管理')
      expect(preview.value.businessType).toBe('equipment')
      expect(preview.value.tabs).toHaveLength(1)
      expect(preview.value.fields).toEqual(['名称', '编号'])
    })
  })

  describe('边界情况', () => {
    it('应该处理空 Tab 列表', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [],
        fields: []
      })

      const { preview } = useTemplatePreview(formData)

      vi.advanceTimersByTime(300)
      await nextTick()

      expect(preview.value.tabs).toEqual([])
    })

    it('应该处理空字段列表', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [],
        fields: []
      })

      const { preview } = useTemplatePreview(formData)

      vi.advanceTimersByTime(300)
      await nextTick()

      expect(preview.value.fields).toEqual([])
    })

    it('应该处理空业务类型', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: '',
        tabs: [],
        fields: []
      })

      const { preview } = useTemplatePreview(formData)

      vi.advanceTimersByTime(300)
      await nextTick()

      expect(preview.value.businessType).toBe('')
    })
  })
})
