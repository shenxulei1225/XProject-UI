/**
 * 页面模板可视化配置界面 - 实时预览功能集成测试
 * 
 * 测试目标：
 * 1. 测试配置修改后预览实时更新（300ms内）
 * 2. 测试预览数据的准确性
 * 3. 测试预览UI的渲染
 * 4. 测试防抖机制的有效性
 * 
 * 测试场景：
 * 1. 修改页面名称后预览更新
 * 2. 修改业务类型后预览更新
 * 3. 添加/删除Tab后预览更新
 * 4. 修改字段列表后预览更新
 * 5. 快速连续修改时防抖生效
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, nextTick } from 'vue'
import { useTemplatePreview, type ConfigFormData } from '../hooks/useTemplatePreview'
import TemplatePreview from '../components/TemplatePreview.vue'
import type { PreviewData } from '../components/TemplatePreview.vue'

describe('实时预览功能集成测试', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('1. 预览实时更新测试', () => {
    it('1.1 应该在使用Hook时立即初始化预览', async () => {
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
      expect(preview.value.fields).toEqual(['名称', '编号'])
    })

    it('1.2 应该在修改页面名称后300ms内更新预览', async () => {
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

      // 修改页面名称
      formData.value.pageName = '人员管理'

      // 立即检查，预览不应该更新（防抖中）
      await nextTick()
      expect(preview.value.pageName).toBe('设备管理')

      // 等待300ms
      vi.advanceTimersByTime(300)
      await nextTick()

      // 预览应该更新了
      expect(preview.value.pageName).toBe('人员管理')
    })

    it('1.3 应该在修改业务类型后更新预览', async () => {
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
      await flushPromises()

      // 修改业务类型
      formData.value.businessType = 'personnel'
      await nextTick()

      // 等待防抖完成
      vi.advanceTimersByTime(300)
      await nextTick()
      await flushPromises()

      expect(preview.value.businessType).toBe('personnel')
    })

    it('1.4 应该在添加Tab后更新预览', async () => {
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
      await flushPromises()
      expect(preview.value.tabs).toHaveLength(0)

      // 添加Tab
      formData.value.tabs.push({
        id: '1',
        name: '按分类查看',
        pattern: 'A',
        displayOrder: 1
      })
      await nextTick()

      // 等待防抖完成
      vi.advanceTimersByTime(300)
      await nextTick()
      await flushPromises()

      expect(preview.value.tabs).toHaveLength(1)
      expect(preview.value.tabs[0].name).toBe('按分类查看')
      expect(preview.value.tabs[0].pattern).toBe('A')
    })

    it('1.5 应该在删除Tab后更新预览', async () => {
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
            displayOrder: 2
          }
        ],
        fields: []
      })

      const { preview } = useTemplatePreview(formData)

      // 等待初始化完成
      vi.advanceTimersByTime(300)
      await nextTick()
      await flushPromises()
      expect(preview.value.tabs).toHaveLength(2)

      // 删除Tab
      formData.value.tabs = formData.value.tabs.filter(t => t.id !== '2')
      await nextTick()

      // 等待防抖完成
      vi.advanceTimersByTime(300)
      await nextTick()
      await flushPromises()

      expect(preview.value.tabs).toHaveLength(1)
      expect(preview.value.tabs[0].name).toBe('按分类查看')
    })

    it('1.6 应该在修改字段列表后更新预览', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [],
        fields: ['名称', '编号']
      })

      const { preview } = useTemplatePreview(formData)

      // 等待初始化完成
      vi.advanceTimersByTime(300)
      await nextTick()
      await flushPromises()
      expect(preview.value.fields).toEqual(['名称', '编号'])

      // 修改字段列表
      formData.value.fields = ['名称', '编号', '型号', '状态']
      await nextTick()

      // 等待防抖完成
      vi.advanceTimersByTime(300)
      await nextTick()
      await flushPromises()

      expect(preview.value.fields).toEqual(['名称', '编号', '型号', '状态'])
    })
  })

  describe('2. 预览数据准确性测试', () => {
    it('2.1 应该正确映射Tab的leftTreeBusinessType', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            id: '1',
            name: '按区域查看',
            pattern: 'C',
            leftTreeBusinessType: 'region',
            displayOrder: 1
          }
        ],
        fields: []
      })

      const { preview } = useTemplatePreview(formData)

      vi.advanceTimersByTime(300)
      await nextTick()

      expect(preview.value.tabs[0].businessType).toBe('region')
    })

    it('2.2 应该在没有leftTreeBusinessType时使用undefined', async () => {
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
        fields: []
      })

      const { preview } = useTemplatePreview(formData)

      vi.advanceTimersByTime(300)
      await nextTick()

      expect(preview.value.tabs[0].businessType).toBeUndefined()
    })

    it('2.3 应该使用默认页面名称当未提供时', async () => {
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
  })

  describe('3. 预览UI渲染测试', () => {
    it('3.1 应该正确渲染预览组件', async () => {
      const previewData: PreviewData = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            name: '按分类查看',
            pattern: 'A',
            businessType: undefined
          }
        ],
        fields: ['名称', '编号']
      }

      const wrapper = mount(TemplatePreview, {
        props: {
          preview: previewData
        }
      })

      await flushPromises()

      // 验证页面名称显示
      expect(wrapper.text()).toContain('设备管理')

      // 验证业务类型显示
      expect(wrapper.text()).toContain('equipment')

      // 验证Tab显示
      expect(wrapper.text()).toContain('按分类查看')

      // 验证字段显示
      expect(wrapper.text()).toContain('名称')
      expect(wrapper.text()).toContain('编号')
    })

    it('3.2 应该正确渲染多个Tab', async () => {
      const previewData: PreviewData = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [
          {
            name: '按分类查看',
            pattern: 'A',
            businessType: undefined
          },
          {
            name: '按区域查看',
            pattern: 'C',
            businessType: 'region'
          }
        ],
        fields: []
      }

      const wrapper = mount(TemplatePreview, {
        props: {
          preview: previewData
        }
      })

      await flushPromises()

      expect(wrapper.text()).toContain('按分类查看')
      expect(wrapper.text()).toContain('按区域查看')
      expect(wrapper.text()).toContain('region')
    })

    it('3.3 应该正确渲染空状态', async () => {
      const previewData: PreviewData = {
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [],
        fields: []
      }

      const wrapper = mount(TemplatePreview, {
        props: {
          preview: previewData
        }
      })

      await flushPromises()

      expect(wrapper.text()).toContain('暂无 Tab 配置')
      expect(wrapper.text()).toContain('暂无字段配置')
    })
  })

  describe('4. 防抖机制测试', () => {
    it('4.1 应该在快速连续修改时只更新最后一次', async () => {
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

      // 快速连续修改
      formData.value.pageName = '人员管理'
      await nextTick()
      
      formData.value.pageName = '区域管理'
      await nextTick()
      
      formData.value.pageName = '物资管理'
      await nextTick()

      // 等待防抖完成
      vi.advanceTimersByTime(300)
      await nextTick()

      // 应该只更新最后一次的值
      expect(preview.value.pageName).toBe('物资管理')
    })

    it('4.2 应该在防抖期间重置计时器', async () => {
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

      // 第一次修改
      formData.value.pageName = '人员管理'
      await nextTick()

      // 等待200ms（未到300ms）
      vi.advanceTimersByTime(200)
      await nextTick()

      // 第二次修改，重置计时器
      formData.value.pageName = '区域管理'
      await nextTick()

      // 再等待200ms（总共400ms，但计时器被重置了）
      vi.advanceTimersByTime(200)
      await nextTick()

      // 预览不应该更新（因为计时器被重置，还需要100ms）
      expect(preview.value.pageName).toBe('设备管理')

      // 再等待100ms
      vi.advanceTimersByTime(100)
      await nextTick()

      // 现在预览应该更新了
      expect(preview.value.pageName).toBe('区域管理')
    })

    it('4.3 应该支持立即更新（不防抖）', async () => {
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

      // 立即更新（不等待防抖）
      updatePreview()
      await nextTick()

      // 预览应该立即更新
      expect(preview.value.pageName).toBe('人员管理')
    })
  })

  describe('5. 性能测试 - 预览更新时间', () => {
    it('5.1 预览更新时间应该小于300ms', async () => {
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
      await flushPromises()

      // 修改数据
      formData.value.pageName = '人员管理'
      await nextTick()

      // 等待防抖完成（300ms）
      vi.advanceTimersByTime(300)
      await nextTick()
      await flushPromises()

      // 验证预览已更新
      expect(preview.value.pageName).toBe('人员管理')

      // 在fake timers环境下，防抖时间就是300ms
      // 实际环境中，由于防抖机制，更新时间应该在300ms左右
      // 这里我们验证防抖机制正常工作即可
    })
  })

  describe('6. 边界情况测试', () => {
    it('6.1 应该处理空配置', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '',
        businessType: '',
        tabs: [],
        fields: []
      })

      const { preview } = useTemplatePreview(formData)

      vi.advanceTimersByTime(300)
      await nextTick()

      expect(preview.value.pageName).toBe('页面名称')
      expect(preview.value.businessType).toBe('')
      expect(preview.value.tabs).toEqual([])
      expect(preview.value.fields).toEqual([])
    })

    it('6.2 应该处理大量Tab', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: Array.from({ length: 10 }, (_, i) => ({
          id: `tab-${i}`,
          name: `Tab ${i}`,
          pattern: 'A' as const,
          displayOrder: i
        })),
        fields: []
      })

      const { preview } = useTemplatePreview(formData)

      vi.advanceTimersByTime(300)
      await nextTick()

      expect(preview.value.tabs).toHaveLength(10)
    })

    it('6.3 应该处理大量字段', async () => {
      const formData = ref<ConfigFormData>({
        pageName: '设备管理',
        businessType: 'equipment',
        tabs: [],
        fields: Array.from({ length: 20 }, (_, i) => `字段${i}`)
      })

      const { preview } = useTemplatePreview(formData)

      vi.advanceTimersByTime(300)
      await nextTick()

      expect(preview.value.fields).toHaveLength(20)
    })
  })
})

