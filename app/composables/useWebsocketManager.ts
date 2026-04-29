import { ref, computed, onUnmounted } from 'vue'  // ✅ Tambahkan 'computed'
import { websocketService, type BuzzerMessage } from '~/services/websocket'
import { WS_MESSAGES } from '~/config/operator'

export interface UseWebSocketManagerOptions {
  onBuzzer?: (team: 'A' | 'B') => void
  onReset?: () => void
}

export function useWebSocketManager(options?: UseWebSocketManagerOptions) {
  const status = ref<'connected' | 'connecting' | 'disconnected'>('disconnected')
  const ping = ref<number | null>(null)
  const lastMessage = ref<string>('')

  let subscriptions: Array<() => void> = []
  let statusInterval: ReturnType<typeof setInterval> | null = null

  const connect = async () => {
    try {
      await websocketService.connect()
      status.value = websocketService.getStatus()

      // Subscribe Buzzer
      const buzzerSub = websocketService.onMessage((message: BuzzerMessage) => {
        // ✅ Type guard untuk TypeScript
        if (message.type === WS_MESSAGES.BUZZER && 'team' in message && message.team) {
          lastMessage.value = `${message.team} • ${new Date().toLocaleTimeString()}`
          options?.onBuzzer?.(message.team)
        }
        if (message.type === WS_MESSAGES.RESET) {
          options?.onReset?.()
        }
      })
      subscriptions.push(buzzerSub)

      // Subscribe Ping
      const pingSub = websocketService.onPingUpdate((ms) => {
        ping.value = ms
      })
      subscriptions.push(pingSub)

      // Status polling
      statusInterval = setInterval(() => {
        status.value = websocketService.getStatus()
      }, 2000)

    } catch (error) {
      console.error('❌ WebSocket connection failed:', error)
      status.value = 'disconnected'
    }
  }

  const reconnect = () => websocketService.reconnect();

  const disconnect = () => {
    subscriptions.forEach(unsub => unsub())
    subscriptions = []

    if (statusInterval) {
      clearInterval(statusInterval)
      statusInterval = null
    }

    websocketService.disconnect()
    status.value = 'disconnected'
  }

  const send = (message: BuzzerMessage) => {
    if (status.value === 'connected') {
      websocketService.send(message)
    }
  }

  onUnmounted(disconnect)

  return {
    status,
    ping,
    lastMessage,
    reconnect,
    connect,
    disconnect,
    send,
    isConnected: computed(() => status.value === 'connected'), // ✅ Sekarang computed tersedia
  }
}

// ✅ Export return type untuk digunakan di composables lain
export type UseWebSocketManagerReturn = ReturnType<typeof useWebSocketManager>
