import type { Team, OperatorAction } from '~/types'
import type { BuzzerMessage } from '~/services/websocket'
import type { UseGameSyncReturn } from './useGameSync'
import { AUDIO_ACTIONS, WS_MESSAGES, type AudioAction } from '~/config/operator'

export interface UseOperatorActionsOptions {
  gameSync: UseGameSyncReturn
  wsManager: UseWebSocketManagerReturn
}

export function useOperatorActions({ gameSync, wsManager }: UseOperatorActionsOptions) {
  const { gameState, sendOperatorAction, ...actions } = gameSync

  // ─────────────────────────────────────────────
  // Unified action handler - Simple & Type-Safe
  // ─────────────────────────────────────────────
  const executeAction = (
    actionFn?: () => void,
    options?: {
      audio?: OperatorAction['type']
      audioOp?: OperatorAction['audioOp']
      audioFadeOut?: OperatorAction['audioFadeOut']
      wsMessage?: BuzzerMessage
      condition?: () => boolean
    }
  ) => {
    // 1. Execute main action
    if (actionFn)
      actionFn()

    // 2. Trigger audio feedback
    if (options?.audio) {
      sendOperatorAction({ type: options.audio, audioOp: options.audioOp ?? undefined })
    }

    // 3. Send WebSocket message if connected AND condition met
    if (
      options?.wsMessage &&
      (!options.condition || options.condition()) &&
      wsManager.isConnected.value
    ) {
      wsManager.send(options.wsMessage)
    }
  }

  // ─────────────────────────────────────────────
  // Wrapped actions for template use
  // ─────────────────────────────────────────────
  return {
    // Buzz handling
    onBuzz: (team: Team, force = false) => {
      // ✅ Type assertion untuk memastikan literal type
      executeAction(
        () => actions.handleBuzz(team, force),
        { audio: gameState.value?.buzzerLocked ? undefined : AUDIO_ACTIONS.BUZZER, wsMessage: { type: 'buzzer', team } }
      )
    },

    onSwitchBuzz: (team?: Team | null) => {
      executeAction(
        () => actions.handleBuzz(team === 'A' ? 'B' : 'A', true, true),
        { wsMessage: { type: 'buzzer', team: team === 'A' ? 'B' : 'A', force: true } }
      )
    },

    onResetBuzzer: () => {
      executeAction(
        () => actions.resetBuzzer(),
        { wsMessage: { type: 'reset' } }
      )
    },

    // Answer reveal with smart audio selection
    onRevealAnswer: (answerId: string) => {
      const answers = actions.getCurrentAnswers()
      const isAlreadyRevealed = answers?.find(a => a.id === answerId)?.revealed
      const hasAwardedPoints = gameState.value?.giftedPoints !== null

      const audioType = (!isAlreadyRevealed && !hasAwardedPoints)
        ? AUDIO_ACTIONS.REVEAL
        : AUDIO_ACTIONS.REVEAL2

      executeAction(
        () => actions.revealAnswer(answerId),
        { audio: audioType }
      )
    },

    // Strike handling
    onAddStrike: (team: Team, isTopSurvey = false, mute = false) => {
      executeAction(
        () => actions.addStrike(team, isTopSurvey, mute),
        { audio: mute ? undefined : AUDIO_ACTIONS.INCORRECT }
      )
    },

    onReduceStrike: (team: Team) => actions.reduceStrike(team),
    onResetStrike: (team: Team) => actions.resetStrike(team),

    // Award handling
    onConfirmAward: () => {
      executeAction(
        () => actions.confirmAward(),
        { audio: AUDIO_ACTIONS.CORRECT }
      )
    },

    onConfirmAwardTopSurvey: (team: Team) => {
      executeAction(
        () => actions.confirmAwardTopSurvey(team),
        { audio: AUDIO_ACTIONS.CORRECT }
      )
    },

    onOperateAudio: (audio: AudioAction, audioOp?: OperatorAction['audioOp'], audioFadeOut?: OperatorAction['audioFadeOut']) => {
      executeAction(
        undefined,
        { audio, audioOp, audioFadeOut }
      )
    },

    onNextRound: () => {
      executeAction(
        () => actions.nextRound(),
        { wsMessage: { type: 'reset' } }
      )
    },

    onPrevRound: () => {
      executeAction(
        () => actions.prevRound(),
        { wsMessage: { type: 'reset' } }
      )
    },

    onSelectRound: (questionId: string) => {
      executeAction(
        () => actions.selectRound(questionId),
        { wsMessage: { type: 'reset' } }
      )
    },

    // Expose all original game actions (type-safe spread)
    ...actions,
  }
}

export type UseOperatorActionsReturn = ReturnType<typeof useOperatorActions>
