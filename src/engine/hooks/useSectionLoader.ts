/**
 * 区域数据加载 Hook
 * 
 * 提供区域数据加载功能：
 * - 加载区域数据（统计卡片、图表、列表、树、地图）
 * - 错误处理
 * 
 * @see .kiro/specs/动态业务管理/页面模板引擎/design.md
 */

import { ref, computed, watch } from 'vue'
import type { Ref, ComputedRef } from 'vue'
import { DataLoader } from '../DataLoader'
import type { ParsedSectionConfig, SectionData } from '../types'

/**
 * useSectionLoader Hook 返回值
 */
export interface UseSectionLoaderReturn {
  /** 区域数据映射（sectionId -> SectionData） */
  sectionDataMap: Ref<Record<string, SectionData>>
  /** 加载状态映射（sectionId -> loading） */
  loadingMap: Ref<Record<string, boolean>>
  /** 错误信息映射（sectionId -> Error） */
  errorMap: Ref<Record<string, Error | null>>
  /** 加载区域数据 */
  loadSectionData: (section: ParsedSectionConfig) => Promise<void>
  /** 加载所有区域数据 */
  loadAllSections: () => Promise<void>
  /** 重新加载指定区域 */
  reloadSection: (sectionId: string) => Promise<void>
}

/**
 * 区域数据加载 Hook
 * 
 * 使用示例：
 * ```typescript
 * const { sectionDataMap, loadingMap, errorMap, loadAllSections } = useSectionLoader(
 *   computed(() => config.value?.sections || [])
 * )
 * 
 * // 加载所有区域数据
 * await loadAllSections()
 * ```
 * 
 * @param sections 区域配置列表（响应式引用）
 * @returns Hook 返回值
 */
export function useSectionLoader(
  sections: ComputedRef<ParsedSectionConfig[]>
): UseSectionLoaderReturn {
  const sectionDataMap = ref<Record<string, SectionData>>({})
  const loadingMap = ref<Record<string, boolean>>({})
  const errorMap = ref<Record<string, Error | null>>({})

  // 创建数据加载器实例
  const dataLoader = new DataLoader()

  /**
   * 加载单个区域数据
   */
  const loadSectionData = async (section: ParsedSectionConfig) => {
    loadingMap.value[section.id] = true
    errorMap.value[section.id] = null

    try {
      console.log('[useSectionLoader] 开始加载区域数据:', {
        sectionId: section.id,
        sectionType: section.type
      })

      // 将 ParsedSectionConfig 转换为 SectionConfig
      const sectionConfig = {
        sectionId: section.id,
        sectionName: section.name,
        sectionType: section.type,
        pattern: section.pattern,
        position: section.position,
        config: section.config
      }

      const data = await dataLoader.loadSectionData(sectionConfig)
      sectionDataMap.value[section.id] = data

      console.log('[useSectionLoader] 区域数据加载成功:', {
        sectionId: section.id
      })
    } catch (e) {
      errorMap.value[section.id] = e as Error
      console.error('[useSectionLoader] 区域数据加载失败:', {
        sectionId: section.id,
        error: e
      })
    } finally {
      loadingMap.value[section.id] = false
    }
  }

  /**
   * 加载所有区域数据
   */
  const loadAllSections = async () => {
    const sectionsList = sections.value
    if (!sectionsList || sectionsList.length === 0) {
      return
    }

    console.log('[useSectionLoader] 开始加载所有区域数据:', {
      sectionCount: sectionsList.length
    })

    // 并行加载所有区域数据
    await Promise.all(sectionsList.map(section => loadSectionData(section)))

    console.log('[useSectionLoader] 所有区域数据加载完成')
  }

  /**
   * 重新加载指定区域
   */
  const reloadSection = async (sectionId: string) => {
    const section = sections.value.find(s => s.id === sectionId)
    if (section) {
      await loadSectionData(section)
    }
  }

  // 监听区域配置变化，自动重新加载
  watch(
    sections,
    (newSections) => {
      if (newSections && newSections.length > 0) {
        // 清除旧数据
        sectionDataMap.value = {}
        loadingMap.value = {}
        errorMap.value = {}
        // 加载新数据
        loadAllSections()
      }
    },
    { immediate: false }
  )

  return {
    sectionDataMap,
    loadingMap,
    errorMap,
    loadSectionData,
    loadAllSections,
    reloadSection
  }
}




















