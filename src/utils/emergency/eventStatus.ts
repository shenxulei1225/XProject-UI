import { DICT_TYPE, getDictLabel } from '@/utils/dict'

export type EventStatusTagType = 'success' | 'info' | 'warning' | 'danger'

/** 事件状态文案：与 emergencyList/index.vue 列表单元格展示保持一致 */
export const getEventStatusLabel = (status: string | undefined): string => {
  // 手动映射（UI 统一口径）
  if (status === 'pending') return '待确认'
  if (status === 'warning') return '预警阶段'
  if (status === 'responding') return '响应中'
  if (status === 'processing') return '处理中'
  if (status === 'monitoring') return '监控中'
  if (status === 'closed') return '事件终止'
  if (status === 'cancelled') return '事件取消'

  // 兜底：走字典
  if (!status) {
    return getDictLabel(DICT_TYPE.EVENT_STATUS, 'pending') || '待响应'
  }
  return getDictLabel(DICT_TYPE.EVENT_STATUS, status) || status
}

/** 事件状态 Tag 类型：与页面现有映射保持一致 */
export const getEventStatusTagType = (status: string | undefined): EventStatusTagType => {
  if (!status) return 'info'
  const map: Record<string, EventStatusTagType> = {
    pending: 'info',
    warning: 'warning',
    responding: 'warning',
    processing: 'info',
    monitoring: 'success',
    closed: 'success',
    cancelled: 'danger'
  }
  return map[status] || 'info'
}


