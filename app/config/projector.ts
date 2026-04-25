export const ANIMATION = {
  FLASH_DURATION: 2500,
  STRIKE_RESET_DELAY: 2500,
  CONFETTI_COUNT: 100,
  CONFETTI_DURATION: 5000,
  TRANSITION_ENTER: '0.5s ease',
  TRANSITION_LEAVE: '0.3s ease',
} as const

export const AUDIO = {
  BASE_PATH: '/',
  TRACKS: {
    BUZZER: 'buzzer.wav',
    CORRECT: 'good-answer.mp3',
    INCORRECT: 'wrong.mp3',
    REVEAL: 'fm-answer-reveal.mp3',
    VICTORY: 'victory.mp3',
    TITLE: 'title.mp3',
    GUEST: 'entrance.mp3',
  } as const,
  DEFAULT_VOLUME: 1,
} as const

export const VISUAL = {
  COLORS: {
    CORRECT_BG: 'rgba(34,197,94,0.3)',
    MISTAKE_BG: 'rgba(239,68,68,0.3)',
    PRIMARY: '#020617',
    ACCENT: '#fbbf24',
  },
  MAX_STRIKES: 3,
  STEAL_MODE_STRIKES: 1,
} as const

export const PHASE = {
  IDLE: 'idle',
  PLAYING: 'playing',
  WINNER: 'winner',
} as const

export const QUESTION_TYPE = {
  MAIN_GAME: 'main_game',
  TOP_SURVEY: 'top_survey',
} as const
