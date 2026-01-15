import { computed, type Ref } from 'vue'

export interface AttachmentItem {
  name: string
  url: string
}

/**
 * 事件附件处理 Composable
 */
export function useEventAttachments(eventDetail: Ref<any>) {
  /**
   * 判断是否为图片URL
   */
  const isImageUrl = (url: string) => {
    const clean = (url || '').split('?')[0].toLowerCase()
    return ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'].some((ext) => clean.endsWith(ext))
  }

  /**
   * 标准化附件数据
   */
  const normalizedAttachments = computed<AttachmentItem[]>(() => {
    const raw = eventDetail.value?.attachments
    // 新结构：{ photos: AttachmentItem[] }
    if (raw && typeof raw === 'object' && !Array.isArray(raw) && Array.isArray((raw as any).photos)) {
      return (raw as any).photos
        .filter((it: any) => it && (it.url || it.name))
        .map((it: any) => ({ name: it.name || '', url: it.url || '' }))
        .filter((it: AttachmentItem) => !!it.url)
    }
    // 旧结构：AttachmentItem[]
    if (Array.isArray(raw)) {
      return raw
        .filter((it: any) => it && (it.url || it.name))
        .map((it: any) => (typeof it === 'string'
          ? { name: (it as string).split('/').pop() || it, url: it as string }
          : { name: it.name || '', url: it.url || '' }))
        .filter((it: AttachmentItem) => !!it.url)
    }
    // 兼容字符串（逗号分隔）
    if (typeof raw === 'string') {
      return raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((url) => ({ name: url.split('/').pop() || url, url }))
    }
    return []
  })

  /**
   * 图片附件列表
   */
  const imageAttachments = computed(() => normalizedAttachments.value.filter((it) => isImageUrl(it.url)))

  /**
   * 文件附件列表
   */
  const fileAttachments = computed(() => normalizedAttachments.value.filter((it) => !isImageUrl(it.url)))

  /**
   * 图片预览URL列表
   */
  const imagePreviewUrls = computed(() => imageAttachments.value.map((it) => it.url))

  return {
    normalizedAttachments,
    imageAttachments,
    fileAttachments,
    imagePreviewUrls,
    isImageUrl
  }
}

