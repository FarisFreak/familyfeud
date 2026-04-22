import { createInitialState, GameStateManager } from "~/services/gameState";
import type { GameState, Team } from "~/types";

let manager: GameStateManager | null = null;

export function useGameState() {
  if (!manager) {
    manager = new GameStateManager(createInitialState());
    manager.loadQuestion();
  }

  const gameState = ref<GameState>(manager.getState());

  const unsubscribe = manager.subscribe((newState: GameState) => {
    gameState.value = newState;
  });

  onUnmounted(() => {
    unsubscribe();
  })

  return {
    gameState,

    startGame: () => manager!.startGame(),
    updateTeamName: (team: Team, name: string) => manager!.updateTeamName(team, name),
    toggleVisibilityQuestion: () => manager!.toggleVisibilityQuestion(),
    handleBuzz: (team: Team, force?: boolean) => manager!.handleBuzz(team, force),
    resetBuzzer: () => manager!.resetBuzzer(),
    revealAnswer: (answerId: string) => manager!.revealAnswer(answerId),
    addStrike: (team: Team) => manager!.addStrike(team),
    reduceStrike: (team: Team) => manager!.reduceStrike(team),
    resetStrike: (team: Team) => manager!.resetStrike(team),
    confirmAward: () => manager!.confirmAward(),
    confirmAwardTopSurvey: (team: Team) => manager!.confirmAwardTopSurvey(team),
    nextRound: () => manager!.nextRound(),
    prevRound: () => manager!.prevRound(),
    homeScreen: () => manager!.homeScreen(),
    resetGame: () => manager!.resetGame(),

    // Helpers
    getCurrentQuestion: () => manager!.getCurrentQuestion(),
    getQuestions: () => manager!.getQuestions(),
  }
}
