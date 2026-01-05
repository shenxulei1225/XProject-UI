/**
 * 告警管理模块 - 状态管理
 * 
 * 实现实时告警状态管理、WebSocket 连接和消息处理、声音提示控制
 * 
 * @需求 FR-004 实时告警查看
 */
import { defineStore } from 'pinia'
import { store } from '../index'
import { getAccessToken } from '@/utils/auth'
import { CACHE_KEY, useCache } from '@/hooks/web/useCache'
import {
  AlarmRespVO,
  AlarmWebSocketMessage,
  LinkageExecutionWebSocketMessage,
  WebSocketMessageWrapper,
  WebSocketMessageTypeConstants,
  AlarmLevelEnum,
  AlarmStatusEnum,
  AlarmStatisticsRespVO
} from '@/api/alarm/types'

const { wsCache } = useCache()

// ======================= 缓存 Key =======================

const ALARM_CACHE_KEY = {
  SOUND_ENABLED: 'ALARM_SOUND_ENABLED',
  SOUND_VOLUME: 'ALARM_SOUND_VOLUME',
  REFRESH_INTERVAL: 'ALARM_REFRESH_INTERVAL'
}

// ======================= 状态接口定义 =======================

interface AlarmState {
  /** 实时告警列表 */
  realTimeAlarms: AlarmRespVO[]
  /** 告警统计数据 */
  statistics: AlarmStatisticsRespVO | null
  /** WebSocket 连接实例 */
  websocket: WebSocket | null
  /** WebSocket 连接状态 */
  wsConnected: boolean
  /** WebSocket 重连次数 */
  wsReconnectCount: number
  /** 声音提示开关 */
  soundEnabled: boolean
  /** 声音音量 (0-1) */
  soundVolume: number
  /** 是否正在播放声音 */
  isPlayingSound: boolean
  /** 新告警数量（未读） */
  unreadCount: number
  /** 最后更新时间 */
  lastUpdateTime: Date | null
  /** 自动刷新间隔（毫秒） */
  refreshInterval: number
  /** 自动刷新定时器 */
  refreshTimer: ReturnType<typeof setInterval> | null
}

// ======================= 声音资源 =======================

/** 告警声音配置 */
const ALARM_SOUNDS: Record<string, string> = {
  [AlarmLevelEnum.EMERGENCY]: '/sounds/alarm-emergency.mp3',
  [AlarmLevelEnum.CRITICAL]: '/sounds/alarm-critical.mp3',
  [AlarmLevelEnum.WARNING]: '/sounds/alarm-warning.mp3',
  [AlarmLevelEnum.INFO]: '/sounds/alarm-info.mp3'
}

/** 默认告警声音 */
const DEFAULT_ALARM_SOUND = '/sounds/alarm-default.mp3'

// ======================= WebSocket 配置 =======================

/** WebSocket 重连最大次数 */
const WS_MAX_RECONNECT_COUNT = 5

/** WebSocket 重连间隔（毫秒） */
const WS_RECONNECT_INTERVAL = 3000

/** 默认刷新间隔（毫秒） */
const DEFAULT_REFRESH_INTERVAL = 5000

// ======================= 辅助函数 =======================

/** 播放告警声音 */
function playSound(level: string, volume: number): void {
  const soundUrl = ALARM_SOUNDS[level] || DEFAULT_ALARM_SOUND
  
  try {
    const audio = new Audio(soundUrl)
    audio.volume = volume
    
    audio.play()
      .then(() => {
        console.log('[AlarmStore] 播放告警声音:', level)
      })
      .catch(error => {
        console.warn('[AlarmStore] 播放告警声音失败:', error)
      })
  } catch (error) {
    console.error('[AlarmStore] 创建音频对象失败:', error)
  }
}

/** 将 WebSocket 消息转换为告警对象 */
function wsMessageToAlarm(data: AlarmWebSocketMessage): AlarmRespVO {
  return {
    id: data.id,
    alarmCode: data.alarmCode,
    alarmTypeId: 0,
    alarmCategoryId: 0,
    alarmModelId: 0,
    alarmTypePath: data.alarmTypePath,
    alarmLevel: data.alarmLevel,
    alarmStatus: data.alarmStatus,
    alarmSource: data.alarmSource,
    alarmContent: data.alarmContent,
    deviceName: data.deviceName,
    locationName: data.locationName,
    triggerValue: data.triggerValue,
    thresholdValue: data.thresholdValue,
    triggerCount: data.triggerCount,
    escalationLevel: data.escalationLevel,
    durationSeconds: data.durationSeconds,
    createTime: data.createTime
  }
}

// ======================= Store 定义 =======================

export const useAlarmStore = defineStore('alarm', {
  state: (): AlarmState => ({
    realTimeAlarms: [],
    statistics: null,
    websocket: null,
    wsConnected: false,
    wsReconnectCount: 0,
    soundEnabled: wsCache.get(ALARM_CACHE_KEY.SOUND_ENABLED) ?? true,
    soundVolume: wsCache.get(ALARM_CACHE_KEY.SOUND_VOLUME) ?? 0.7,
    isPlayingSound: false,
    unreadCount: 0,
    lastUpdateTime: null,
    refreshInterval: wsCache.get(ALARM_CACHE_KEY.REFRESH_INTERVAL) ?? DEFAULT_REFRESH_INTERVAL,
    refreshTimer: null
  }),

  getters: {
    /** 获取实时告警列表 */
    getRealTimeAlarms(): AlarmRespVO[] {
      return this.realTimeAlarms
    },

    /** 获取告警统计数据 */
    getStatistics(): AlarmStatisticsRespVO | null {
      return this.statistics
    },

    /** 获取 WebSocket 连接状态 */
    getWsConnected(): boolean {
      return this.wsConnected
    },

    /** 获取声音开关状态 */
    getSoundEnabled(): boolean {
      return this.soundEnabled
    },

    /** 获取声音音量 */
    getSoundVolume(): number {
      return this.soundVolume
    },

    /** 获取未读告警数量 */
    getUnreadCount(): number {
      return this.unreadCount
    },

    /** 获取紧急告警数量 */
    getEmergencyCount(): number {
      return this.realTimeAlarms.filter(
        alarm => alarm.alarmLevel === AlarmLevelEnum.EMERGENCY && 
                 alarm.alarmStatus !== AlarmStatusEnum.CLOSED
      ).length
    },

    /** 获取严重告警数量 */
    getCriticalCount(): number {
      return this.realTimeAlarms.filter(
        alarm => alarm.alarmLevel === AlarmLevelEnum.CRITICAL && 
                 alarm.alarmStatus !== AlarmStatusEnum.CLOSED
      ).length
    },

    /** 获取警告告警数量 */
    getWarningCount(): number {
      return this.realTimeAlarms.filter(
        alarm => alarm.alarmLevel === AlarmLevelEnum.WARNING && 
                 alarm.alarmStatus !== AlarmStatusEnum.CLOSED
      ).length
    },

    /** 获取信息告警数量 */
    getInfoCount(): number {
      return this.realTimeAlarms.filter(
        alarm => alarm.alarmLevel === AlarmLevelEnum.INFO && 
                 alarm.alarmStatus !== AlarmStatusEnum.CLOSED
      ).length
    },

    /** 获取活跃告警数量（未关闭） */
    getActiveCount(): number {
      return this.realTimeAlarms.filter(
        alarm => alarm.alarmStatus !== AlarmStatusEnum.CLOSED
      ).length
    },

    /** 按级别分组的告警 */
    getAlarmsByLevel(): Record<string, AlarmRespVO[]> {
      const grouped: Record<string, AlarmRespVO[]> = {
        [AlarmLevelEnum.EMERGENCY]: [],
        [AlarmLevelEnum.CRITICAL]: [],
        [AlarmLevelEnum.WARNING]: [],
        [AlarmLevelEnum.INFO]: []
      }
      this.realTimeAlarms.forEach(alarm => {
        if (alarm.alarmStatus !== AlarmStatusEnum.CLOSED) {
          grouped[alarm.alarmLevel]?.push(alarm)
        }
      })
      return grouped
    }
  },

  actions: {
    // ======================= 告警数据管理 =======================

    /** 设置实时告警列表 */
    setRealTimeAlarms(alarms: AlarmRespVO[]) {
      this.realTimeAlarms = alarms
      this.lastUpdateTime = new Date()
    },

    /** 添加新告警 */
    addAlarm(alarm: AlarmRespVO) {
      // 检查是否已存在
      const existingIndex = this.realTimeAlarms.findIndex(a => a.id === alarm.id)
      if (existingIndex === -1) {
        // 新告警添加到列表顶部
        this.realTimeAlarms.unshift(alarm)
        this.unreadCount++
        this.lastUpdateTime = new Date()
        
        // 播放告警声音
        if (this.soundEnabled && !this.isPlayingSound) {
          this.isPlayingSound = true
          playSound(alarm.alarmLevel, this.soundVolume)
          // 3秒后重置播放状态
          setTimeout(() => {
            this.isPlayingSound = false
          }, 3000)
        }
      }
    },

    /** 更新告警状态 */
    updateAlarmStatus(alarmId: number, newStatus: string, updateData?: Partial<AlarmRespVO>) {
      const index = this.realTimeAlarms.findIndex(a => a.id === alarmId)
      if (index !== -1) {
        this.realTimeAlarms[index] = {
          ...this.realTimeAlarms[index],
          alarmStatus: newStatus,
          ...updateData
        }
        this.lastUpdateTime = new Date()
      }
    },

    /** 更新告警（升级等） */
    updateAlarm(alarmId: number, updateData: Partial<AlarmRespVO>) {
      const index = this.realTimeAlarms.findIndex(a => a.id === alarmId)
      if (index !== -1) {
        this.realTimeAlarms[index] = {
          ...this.realTimeAlarms[index],
          ...updateData
        }
        this.lastUpdateTime = new Date()
        
        // 如果是升级，播放更强烈的声音
        if (updateData.escalationLevel && updateData.escalationLevel > 0 && this.soundEnabled) {
          playSound(AlarmLevelEnum.EMERGENCY, this.soundVolume)
        }
      }
    },

    /** 移除告警 */
    removeAlarm(alarmId: number) {
      const index = this.realTimeAlarms.findIndex(a => a.id === alarmId)
      if (index !== -1) {
        this.realTimeAlarms.splice(index, 1)
        this.lastUpdateTime = new Date()
      }
    },

    /** 清空告警列表 */
    clearAlarms() {
      this.realTimeAlarms = []
      this.unreadCount = 0
      this.lastUpdateTime = new Date()
    },

    /** 设置统计数据 */
    setStatistics(statistics: AlarmStatisticsRespVO) {
      this.statistics = statistics
    },

    /** 重置未读数量 */
    resetUnreadCount() {
      this.unreadCount = 0
    },

    // ======================= WebSocket 连接管理 =======================

    /** 连接 WebSocket */
    connectWebSocket() {
      // 如果已连接，先断开
      if (this.websocket) {
        this.websocket.close()
        this.websocket = null
      }

      const token = getAccessToken()
      if (!token) {
        console.warn('[AlarmStore] 未登录，无法连接 WebSocket')
        return
      }

      // 构建 WebSocket URL
      // 使用 infra 模块提供的 WebSocket 端点，路径为 /infra/ws
      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      const baseUrl = import.meta.env.VITE_BASE_URL || ''
      const wsHost = baseUrl.replace(/^https?:\/\//, '') || window.location.host
      const wsUrl = `${wsProtocol}//${wsHost}/infra/ws?token=${token}`

      try {
        const ws = new WebSocket(wsUrl)
        this.websocket = ws
        
        // WebSocket 事件处理
        ws.onopen = () => {
          console.log('[AlarmStore] WebSocket 连接成功')
          this.wsConnected = true
          this.wsReconnectCount = 0
        }
        
        ws.onmessage = (event: MessageEvent) => {
          this.handleWebSocketMessage(event)
        }
        
        ws.onclose = (event: CloseEvent) => {
          console.log('[AlarmStore] WebSocket 连接关闭:', event.code, event.reason)
          this.wsConnected = false
          this.websocket = null
          
          // 非正常关闭时尝试重连
          if (event.code !== 1000) {
            this.scheduleReconnect()
          }
        }
        
        ws.onerror = (event: Event) => {
          console.error('[AlarmStore] WebSocket 错误:', event)
          this.wsConnected = false
        }
        
        console.log('[AlarmStore] WebSocket 连接中...')
      } catch (error) {
        console.error('[AlarmStore] WebSocket 连接失败:', error)
        this.scheduleReconnect()
      }
    },

    /** 断开 WebSocket */
    disconnectWebSocket() {
      if (this.websocket) {
        this.websocket.close()
        this.websocket = null
      }
      this.wsConnected = false
      this.wsReconnectCount = 0
    },

    /** 安排重连 */
    scheduleReconnect() {
      if (this.wsReconnectCount >= WS_MAX_RECONNECT_COUNT) {
        console.warn('[AlarmStore] WebSocket 重连次数已达上限')
        return
      }

      this.wsReconnectCount++
      console.log(`[AlarmStore] ${WS_RECONNECT_INTERVAL / 1000}秒后尝试第${this.wsReconnectCount}次重连...`)
      
      setTimeout(() => {
        this.connectWebSocket()
      }, WS_RECONNECT_INTERVAL)
    },

    /** 处理 WebSocket 消息 */
    handleWebSocketMessage(event: MessageEvent) {
      try {
        const message: WebSocketMessageWrapper = JSON.parse(event.data)
        console.log('[AlarmStore] 收到 WebSocket 消息:', message.type)

        switch (message.type) {
          case WebSocketMessageTypeConstants.ALARM_NEW:
            this.handleNewAlarm(message.data as AlarmWebSocketMessage)
            break
          case WebSocketMessageTypeConstants.ALARM_STATUS_UPDATE:
            this.handleAlarmStatusUpdate(message.data as AlarmWebSocketMessage)
            break
          case WebSocketMessageTypeConstants.ALARM_ESCALATION:
            this.handleAlarmEscalation(message.data as AlarmWebSocketMessage)
            break
          case WebSocketMessageTypeConstants.LINKAGE_EXECUTION_RESULT:
            this.handleLinkageResult(message.data as LinkageExecutionWebSocketMessage)
            break
          case WebSocketMessageTypeConstants.LINKAGE_MANUAL_INTERVENTION:
            this.handleLinkageManualIntervention(message.data as LinkageExecutionWebSocketMessage)
            break
          default:
            console.warn('[AlarmStore] 未知消息类型:', message.type)
        }
      } catch (error) {
        console.error('[AlarmStore] 解析 WebSocket 消息失败:', error)
      }
    },

    /** 处理新告警消息 */
    handleNewAlarm(data: AlarmWebSocketMessage) {
      const alarm = wsMessageToAlarm(data)
      this.addAlarm(alarm)
    },

    /** 处理告警状态更新消息 */
    handleAlarmStatusUpdate(data: AlarmWebSocketMessage) {
      this.updateAlarmStatus(data.id, data.alarmStatus, {
        durationSeconds: data.durationSeconds
      })
    },

    /** 处理告警升级消息 */
    handleAlarmEscalation(data: AlarmWebSocketMessage) {
      this.updateAlarm(data.id, {
        escalationLevel: data.escalationLevel,
        durationSeconds: data.durationSeconds
      })
      
      // 升级时播放紧急声音
      if (this.soundEnabled) {
        playSound(AlarmLevelEnum.EMERGENCY, this.soundVolume)
      }
    },

    /** 处理联动执行结果消息 */
    handleLinkageResult(data: LinkageExecutionWebSocketMessage) {
      console.log('[AlarmStore] 联动执行结果:', data)
      // 可以使用 mitt 或其他事件总线通知组件
    },

    /** 处理联动需要人工介入消息 */
    handleLinkageManualIntervention(data: LinkageExecutionWebSocketMessage) {
      console.log('[AlarmStore] 联动需要人工介入:', data)
      // 播放警告声音
      if (this.soundEnabled) {
        playSound(AlarmLevelEnum.CRITICAL, this.soundVolume)
      }
    },

    // ======================= 声音控制 =======================

    /** 设置声音开关 */
    setSoundEnabled(enabled: boolean) {
      this.soundEnabled = enabled
      wsCache.set(ALARM_CACHE_KEY.SOUND_ENABLED, enabled)
    },

    /** 切换声音开关 */
    toggleSound() {
      this.soundEnabled = !this.soundEnabled
      wsCache.set(ALARM_CACHE_KEY.SOUND_ENABLED, this.soundEnabled)
    },

    /** 设置声音音量 */
    setSoundVolume(volume: number) {
      this.soundVolume = Math.max(0, Math.min(1, volume))
      wsCache.set(ALARM_CACHE_KEY.SOUND_VOLUME, this.soundVolume)
    },

    /** 播放告警声音 */
    playAlarmSound(level: string) {
      if (!this.soundEnabled || this.isPlayingSound) {
        return
      }

      this.isPlayingSound = true
      playSound(level, this.soundVolume)
      
      // 3秒后重置播放状态
      setTimeout(() => {
        this.isPlayingSound = false
      }, 3000)
    },

    /** 停止告警声音 */
    stopAlarmSound() {
      this.isPlayingSound = false
    },

    // ======================= 自动刷新控制 =======================

    /** 设置刷新间隔 */
    setRefreshInterval(interval: number) {
      this.refreshInterval = interval
      wsCache.set(ALARM_CACHE_KEY.REFRESH_INTERVAL, interval)
      
      // 如果定时器正在运行，重新启动
      if (this.refreshTimer) {
        this.stopAutoRefresh()
        this.startAutoRefresh()
      }
    },

    /** 启动自动刷新 */
    startAutoRefresh(callback?: () => void) {
      if (this.refreshTimer) {
        return
      }
      
      if (callback) {
        this.refreshTimer = setInterval(() => {
          callback()
        }, this.refreshInterval)
      }
      
      console.log(`[AlarmStore] 启动自动刷新，间隔: ${this.refreshInterval}ms`)
    },

    /** 停止自动刷新 */
    stopAutoRefresh() {
      if (this.refreshTimer) {
        clearInterval(this.refreshTimer)
        this.refreshTimer = null
        console.log('[AlarmStore] 停止自动刷新')
      }
    },

    // ======================= 生命周期 =======================

    /** 初始化 Store */
    init() {
      this.connectWebSocket()
    },

    /** 销毁 Store */
    destroy() {
      this.disconnectWebSocket()
      this.stopAutoRefresh()
      this.clearAlarms()
    }
  }
})

// ======================= 导出 =======================

/** 在 setup 外部使用 */
export const useAlarmStoreWithOut = () => {
  return useAlarmStore(store)
}
