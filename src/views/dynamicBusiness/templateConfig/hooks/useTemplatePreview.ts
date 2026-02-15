import { ref, watch, type Ref } from 'vue'
import { useDebounceFn } from '@vueuse/core'
import type { PreviewData } from '../components/TemplatePreview.vue'
import type { TabConfig } from '@/api/system/pageTemplate'

/**
 * 配置表单数据接口
 */
export interface ConfigFormData {
  pageName: string
  businessType: string
  /** 页面图标（可选，用于菜单展示） */
  pageIcon?: string
  parentMenuId?: number | null  // 新增：父菜单ID
  tabs: TabConfig[]  // 使用 TabConfig 类型，包含 topLevelCategoryId 和 categorySystemName
  fields: string[]
}

/**
 * 模板预览 Hook
 * 
 * 功能：
 * 1. 根据配置表单数据生成预览数据
 * 2. 使用防抖优化（300ms），避免频繁更新
 * 3. 自动响应配置变化
 * 
 * @param formData 配置表单数据
 * @returns 预览数据和更新函数
 */
export function useTemplatePreview(formData: Ref<ConfigFormData>) {
  const preview = ref<PreviewData>({
    pageName: '',
    businessType: '',
    tabs: [],
    fields: []
  })

  /**
   * 生成预览数据
   */
  const generatePreview = () => {
    preview.value = {
      pageName: formData.value.pageName || '页面名称',
      businessType: formData.value.businessType,
      tabs: formData.value.tabs.map(tab => ({
        name: tab.name,
        pattern: tab.pattern,
        businessType: tab.leftTreeBusinessType,
        categoryType: tab.leftTreeCategoryTypeCode
      })),
      fields: formData.value.fields
    }
  }

  /**
   * 防抖更新预览（300ms）
   * 避免用户快速输入时频繁更新预览
   */
  const debouncedUpdate = useDebounceFn(() => {
    generatePreview()
  }, 300)

  /**
   * 立即更新预览（不防抖）
   * 用于初始化或需要立即更新的场景
   */
  const updatePreview = () => {
    generatePreview()
  }

  // 监听表单数据变化，自动更新预览
  watch(
    formData,
    () => {
      debouncedUpdate()
    },
    { deep: true, immediate: true }
  )

  return {
    preview,
    updatePreview,
    debouncedUpdate
  }
}
