// composables/useGameSync.ts
import { ref, watch, onUnmounted } from 'vue'
import { createInitialState, GameStateManager } from '~/services/gameState'
import { gameSyncService, type GameState } from '~/services/gameSync'
import type { OperatorAction, Question, Team, GameMode } from '~/types'


// ─────────────────────────────────────────────
// SINGLETON PATTERN (PENTING: state konsisten antar komponen)
// ─────────────────────────────────────────────
let gameManager: GameStateManager | null = null
let isInitialized = false

export function useGameSync() {
  // ── Initialize singleton manager (hanya sekali di seluruh app) ──
  if (!gameManager) {
    gameManager = new GameStateManager(createInitialState())
    gameManager.loadQuestion()
    console.log('🎮 [GameSync] GameStateManager initialized')
  }

  // ── Reactive State ──
  const mode = ref<GameMode>('selector')
  const gameState = ref<GameState | null>(gameManager.getState())

  // ── Subscription Handles ──
  let unsubscribeManager: (() => void) | undefined
  let unsubscribeStateSync: (() => void) | undefined
  let unsubscribeActionSync: (() => void) | undefined

  // ── Helper: Konversi Internal State → Sync State ──
  const convertToSyncState = (internal: any): GameState => {
    const currentQ = gameManager!.getCurrentQuestion()
    return {
      currentQuestionId: currentQ?.id ?? null,
      currentQuestionIndex: internal.currentQuestionIndex,
      currentQuestionType: internal.currentQuestionType,
      questionOwner: internal.questionOwner,
      questions: gameManager!.getQuestions().map(q => ({
        id: q.id,
        question: q.question,
        type: q.type,
        multiplier: q.multiplier,
        answers: q.answers.map(a => ({
          id: a.id,
          text: a.text,
          points: a.points,
          revealed: a.revealed || false,
        }))
      })),
      // Core game state
      buzzerPressed: internal.buzzerPressed,
      buzzerLocked: internal.buzzerLocked,
      accumulatedPoints: internal.accumulatedPoints,
      currentMultiplier: internal.currentMultiplier,
      activeTeam: internal.activeTeam,
      playingTeam: internal.playingTeam,
      phase: internal.phase,
      giftedPoints: internal.giftedPoints,
      // Teams
      teamAName: internal.teamAName,
      teamAScore: internal.teamAScore,
      teamAStrikes: internal.teamAStrikes,
      teamBName: internal.teamBName,
      teamBScore: internal.teamBScore,
      teamBStrikes: internal.teamBStrikes,
      // UI flags
      isQuestionVisible: internal.isQuestionVisible,
      muteStrike: internal.muteStrike,
      debug: internal.debug,
      // Metadata
      // lastUpdated: new Date().toISOString(),
    }
  }

  // ── Setup: Operator Mode (Control Game + Broadcast) ──
  const setupOperatorMode = () => {
    console.log('🎬 [GameSync] Mode: OPERATOR')

    // Subscribe ke GameStateManager (sumber kebenaran)
    unsubscribeManager = gameManager!.subscribe((newState) => {
      const syncedState = convertToSyncState(newState)
      gameState.value = syncedState

      // Broadcast ke semua client (projector, selector, dll)
      gameSyncService.broadcastState(syncedState)
      console.log('📡 [Operator] Broadcasted state:', {
        phase: syncedState.phase,
        activeTeam: syncedState.activeTeam,
        strikes: `A:${syncedState.teamAStrikes} B:${syncedState.teamBStrikes}`
      })
    })

    // Optional: Subscribe ke action untuk feedback lokal
    unsubscribeActionSync = gameSyncService.subscribeAction((action) => {
      console.log('🔁 [Operator] Echo action:', action.type)
    })
  }

  // ── Setup: Projector Mode (Receive Only) ──
  const setupProjectorMode = () => {
    console.log('📺 [GameSync] Mode: PROJECTOR')

    // Ambil state terkini sebagai initial value
    gameState.value = gameSyncService.getCurrentState()

    // Subscribe ke state updates dari operator
    unsubscribeStateSync = gameSyncService.subscribeState((syncedState) => {
      console.log('📥 [Projector] State update:', {
        phase: syncedState.phase,
        activeTeam: syncedState.activeTeam,
        timestamp: new Date().toLocaleTimeString()
      })
      gameState.value = syncedState
    })

    // Subscribe ke actions untuk trigger visual/audio feedback
    unsubscribeActionSync = gameSyncService.subscribeAction((action) => {
      console.log('🔔 [Projector] Action received:', action.type)
      // Component bisa listen via callback jika perlu
    })
  }

  // ── Setup: Selector Mode (Hybrid: bisa kontrol + lihat) ──
  const setupSelectorMode = () => {
    console.log('🎯 [GameSync] Mode: SELECTOR')

    // Hybrid: subscribe ke manager untuk kontrol lokal
    unsubscribeManager = gameManager!.subscribe((newState) => {
      const syncedState = convertToSyncState(newState)
      gameState.value = syncedState
      // Selector biasanya tidak broadcast otomatis, tapi bisa manual
    })
  }

  // ── Cleanup Subscriptions ──
  const cleanupSubscriptions = () => {
    unsubscribeManager?.()
    unsubscribeStateSync?.()
    unsubscribeActionSync?.()
    unsubscribeManager = undefined
    unsubscribeStateSync = undefined
    unsubscribeActionSync = undefined
  }

  // ── Watch Mode Changes ──
  const stopWatch = watch(mode, (newMode, oldMode) => {
    console.log(`🔄 [GameSync] Mode change: ${oldMode} → ${newMode}`)

    cleanupSubscriptions()

    switch (newMode) {
      case 'operator':
        setupOperatorMode()
        break
      case 'projector':
        setupProjectorMode()
        break
      case 'selector':
        setupSelectorMode()
        break
    }
  }, { immediate: true }) // Jalankan sekali saat pertama load

  // ── Public: Send Action (Operator Only) ──
  const sendOperatorAction = (action: OperatorAction) => {
    if (mode.value !== 'operator') {
      console.warn('⚠️ [GameSync] sendOperatorAction called from non-operator mode')
      return
    }
    console.log('🎬 [Operator] Sending action:', action)
    gameSyncService.broadcastAction(action)
  }

  // ── Public: Game Actions Wrapper (Operator Controls) ──
  const gameActions = {
    // Game Flow
    startGame: () => gameManager!.startGame(),
    resetGame: () => gameManager!.resetGame(),
    homeScreen: () => gameManager!.homeScreen(),
    playScreen: () => gameManager!.playScreen(),
    winnerScreen: () => gameManager!.winnerScreen(),

    // Navigation
    nextRound: () => gameManager!.nextRound(),
    prevRound: () => gameManager!.prevRound(),
    selectRound: (questionId: string) => gameManager!.selectRound(questionId),

    // Teams
    updateTeamName: (team: Team, name: string) =>
      gameManager!.updateTeamName(team, name),
    updateTeamScore: (team: Team, score: number) =>
      gameManager!.updateTeamScore(team, score),

    // Buzz & Answers
    handleBuzz: (team: Team, force?: boolean, muteStrike?: boolean) =>
      gameManager!.handleBuzz(team, force, muteStrike),
    resetBuzzer: () => gameManager!.resetBuzzer(),
    revealAnswer: (answerId: string) => gameManager!.revealAnswer(answerId),
    toggleVisibilityQuestion: () => gameManager!.toggleVisibilityQuestion(),

    // Strikes & Awards
    addStrike: (team: Team, isTopSurvey = false, mute = false) =>
      gameManager!.addStrike(team, isTopSurvey, mute),
    reduceStrike: (team: Team) => gameManager!.reduceStrike(team),
    resetStrike: (team: Team) => gameManager!.resetStrike(team),
    confirmAward: () => gameManager!.confirmAward(),
    confirmAwardTopSurvey: (team: Team) => gameManager!.confirmAwardTopSurvey(team),

    // Helpers
    getCurrentQuestion: () => gameManager!.getCurrentQuestion(),
    getCurrentAnswers: () => gameManager!.getCurrentAnswers(),
    getQuestions: () => gameManager!.getQuestions(),
    loadQuestionJson: (questions: Question[]) =>
      gameManager?.loadQuestionJson(questions),
    toggleDebug: () => gameManager!.toggleDebug(),
    manualSync: () => gameManager!.manualSync(),
  }

  // ── Public: Callback Registration (For Projector Components) ──
  const onStateUpdate = (callback: (state: GameState) => void) => {
    return gameSyncService.subscribeState((newState: GameState) => {
      callback(newState)
    })
  }

  const onAction = (callback: (action: OperatorAction) => void) => {
    return gameSyncService.subscribeAction((action: OperatorAction) => {
      callback(action)
    })
  }

  // ── Cleanup on Unmount ──
  onUnmounted(() => {
    cleanupSubscriptions()
    stopWatch()
    console.log('🧹 [GameSync] Cleanup complete')
  })

  // ── Return API ──
  return {
    // State
    mode,
    gameState,
    gameManager,

    // Mode Control
    setMode: (m: GameMode) => { mode.value = m },

    // Operator Actions
    sendOperatorAction,
    ...gameActions,

    // Projector Callbacks
    onStateUpdate,
    onAction,

    // Utility
    convertToSyncState, // Expose jika perlu custom conversion
  }
}

// ─────────────────────────────────────────────
// TYPE EXPORTS (untuk convenience)
// ─────────────────────────────────────────────
export type UseGameSyncReturn = ReturnType<typeof useGameSync>
export type { GameState } from '~/services/gameSync'
