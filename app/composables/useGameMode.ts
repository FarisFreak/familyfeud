// composables/useGameMode.ts
import { ref, onUnmounted } from 'vue';
import { GameStateManager, createInitialState } from '~/services/gameState';
import { gameSyncService, type GameState } from '~/services/gameSync';
import type { OperatorAction, Question, Team } from '~/types';


export type GameMode = 'selector' | 'projector' | 'operator';

// Singleton instances (PENTING: agar state konsisten antar komponen)
let gameManager: GameStateManager | null = null;

export function useGameMode() {

  // Inisialisasi singleton manager sekali saja
  if (!gameManager) {
    gameManager = new GameStateManager(createInitialState());
    gameManager.loadQuestion();
  }

  const mode = ref<GameMode>('selector');
  const gameState = ref<GameState>(createInitialState());

  // Subscribe ke GameStateManager (untuk Operator)
  const unsubscribeManager = gameManager.subscribe((newState) => {
    // Konversi GameStateManager → GameState untuk gameSync
    const syncedState = convertToSyncState(newState);
    gameState.value = syncedState;

    // Broadcast jika mode operator
    if (mode.value === 'operator') {
      console.log('📡 Broadcasting from Operator:', syncedState);
      gameSyncService.broadcastState(syncedState);
    }
  });

  // Subscribe ke gameSync (untuk Projector)
  let unsubscribeStateSync: (() => void) | undefined;
  let unsubscribeActionSync: (() => void) | undefined;

  const setupProjectorStateSync = () => {
    unsubscribeStateSync = gameSyncService.subscribeState((syncedState) => {
      console.log('📥 Projector received (state):', syncedState);
      gameState.value = syncedState;
    });
  };

  const setupProjectorActionSync = () => {
    unsubscribeActionSync = gameSyncService.subscribeAction((action) => {
      console.log('📥 Projector received (action):', action);
    })
  }

  const cleanupProjectorStateSync = () => {
    if (unsubscribeStateSync) {
      unsubscribeStateSync();
      unsubscribeStateSync = undefined;
    }
  };

  const cleanupProjectorActionSync = () => {
    if (unsubscribeActionSync) {
      unsubscribeActionSync();
      unsubscribeActionSync = undefined;
    }
  }

  // Watch mode changes
  const stopWatch = watch(mode, (newMode) => {
    if (newMode === 'projector') {
      setupProjectorStateSync();
      setupProjectorActionSync();
    } else {
      cleanupProjectorStateSync();
      cleanupProjectorActionSync();
    }
  }, { immediate: true }); // immediate: true agar langsung cek saat pertama load

  // ─────────────────────────────────────────────
  // ✅ NEW: Send Action from Operator
  // ─────────────────────────────────────────────
  const sendOperatorAction = (action: OperatorAction) => {
    console.log('🎬 Sending action:', action);
    gameSyncService.broadcastAction(action);
  };

  // Cleanup semua subscription
  onUnmounted(() => {
    unsubscribeManager();
    cleanupProjectorStateSync();
    stopWatch();
  });

  // Helper: konversi internal state → state untuk broadcast
  const convertToSyncState = (internal: any): GameState => {
    const currentQ = gameManager!.getCurrentQuestion();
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
      // Tambahkan field lain sesuai kebutuhan...
      buzzerPressed: internal.buzzerPressed,
      buzzerLocked: internal.buzzerLocked,
      accumulatedPoints: internal.accumulatedPoints,
      currentMultiplier: internal.currentMultiplier,
      activeTeam: internal.activeTeam,
      playingTeam: internal.playingTeam,
      phase: internal.phase,
      giftedPoints: internal.giftedPoints,
      teamAName: internal.teamAName,
      teamAScore: internal.teamAScore,
      teamAStrikes: internal.teamAStrikes,
      teamBName: internal.teamBName,
      teamBScore: internal.teamBScore,
      teamBStrikes: internal.teamBStrikes,
      isQuestionVisible: internal.isQuestionVisible,
      muteStrike: internal.muteStrike,
      debug: internal.debug
    };
  };

  // Expose actions (wrapper ke gameManager)
  return {
    mode,
    gameState,
    gameManager,

    // Mode switching
    setMode: (m: GameMode) => { mode.value = m; },

    manualSync: () => gameManager!.manualSync(),
    startGame: () => gameManager!.startGame(),
    updateTeamName: (team: Team, name: string) => gameManager!.updateTeamName(team, name),
    updateTeamScore: (team: Team, score: number) => gameManager!.updateTeamScore(team, score),
    toggleVisibilityQuestion: () => gameManager!.toggleVisibilityQuestion(),
    handleBuzz: (team: Team, force?: boolean) => gameManager!.handleBuzz(team, force),
    resetBuzzer: () => gameManager!.resetBuzzer(),
    revealAnswer: (answerId: string) => gameManager!.revealAnswer(answerId),
    addStrike: (team: Team, isTopSurvey: boolean = false, mute: boolean = false) => gameManager!.addStrike(team, isTopSurvey, mute),
    reduceStrike: (team: Team) => gameManager!.reduceStrike(team),
    resetStrike: (team: Team) => gameManager!.resetStrike(team),
    confirmAward: () => gameManager!.confirmAward(),
    confirmAwardTopSurvey: (team: Team) => gameManager!.confirmAwardTopSurvey(team),
    selectRound: (questionId: string) => gameManager!.selectRound(questionId),
    nextRound: () => gameManager!.nextRound(),
    prevRound: () => gameManager!.prevRound(),
    homeScreen: () => gameManager!.homeScreen(),
    winnerScreen: () => gameManager!.winnerScreen(),
    playScreen: () => gameManager!.playScreen(),
    resetGame: () => gameManager!.resetGame(),

    // Helpers
    getCurrentQuestion: () => gameManager!.getCurrentQuestion(),
    getCurrentAnswers: () => gameManager!.getCurrentAnswers(),
    getQuestions: () => gameManager!.getQuestions(),
    loadQuestionJson: (questions: Question[]) => gameManager?.loadQuestionJson(questions),

    toggleDebug: () => gameManager!.toggleDebug(),

    sendOperatorAction,
  };
}
