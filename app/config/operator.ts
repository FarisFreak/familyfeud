export const AUDIO_ACTIONS = {
  BUZZER: 'PLAY_AUDIO_BUZZER',
  REVEAL: 'PLAY_AUDIO_REVEAL',
  REVEAL2: 'PLAY_AUDIO_REVEAL2',
  CORRECT: 'PLAY_AUDIO_CORRECT',
  INCORRECT: 'PLAY_AUDIO_INCORRECT',
  TITLE: 'PLAY_TITLE',
  GUEST: 'PLAY_GUEST',
} as const

export const WS_MESSAGES = {
  BUZZER: 'buzzer',
  RESET: 'reset',
} as const

export const PING_THRESHOLDS = {
  EXCELLENT: 50,
  GOOD: 150,
} as const

export type AudioAction = typeof AUDIO_ACTIONS[keyof typeof AUDIO_ACTIONS]
export type WsMessageType = typeof WS_MESSAGES[keyof typeof WS_MESSAGES]
