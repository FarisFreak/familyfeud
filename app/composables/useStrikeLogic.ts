// ~/composables/useStrikeLogic.ts
import { ref } from 'vue'
import type { GameState } from '~/services/gameSync'
import { VISUAL } from '~/config/projector'

export interface StrikeEvaluation {
  isSwitchControl: boolean
  isControlNullified: boolean
  opponent: 'A' | 'B'
  strikingTeam: 'A' | 'B'
}

export function useStrikeLogic() {
  const isSwitchControl_MG = ref(false)

  // Helper: Get strikes count for a team
  const getStrikes = (state: GameState, team: 'A' | 'B'): number =>
    team === 'A' ? state.teamAStrikes : state.teamBStrikes

  const evaluateStrike = (
    oldState: GameState,
    newState: GameState,
    strikingTeam: 'A' | 'B'
  ): StrikeEvaluation => {
    const opponent = strikingTeam === 'A' ? 'B' : 'A'
    const opponentStrikes = getStrikes(newState, opponent)

    const isSwitchControl =
      oldState.activeTeam === strikingTeam &&
      newState.activeTeam === opponent &&
      opponentStrikes === 0

    const isControlNullified =
      oldState.activeTeam === strikingTeam &&
      newState.activeTeam === null &&
      opponentStrikes > 0

    isSwitchControl_MG.value = isSwitchControl

    return { isSwitchControl, isControlNullified, opponent, strikingTeam }
  }

  const shouldResetIndicators = (
    state: GameState | null,
    questionType: string
  ): boolean => {
    if (!state) return true
    const bothHaveStrikes = state.teamAStrikes > 0 && state.teamBStrikes > 0
    return !bothHaveStrikes || questionType === 'main_game'
  }

  const getMaxStrikeIndicators = (
    activeTeam: 'A' | 'B' | null,
    questionOwner: 'A' | 'B' | null,
    teamAStrikes: number,
    teamBStrikes: number,
    checkingTeam: 'A' | 'B'
  ): number => {
    // Helper lokal untuk akses strikes
    const getTeamStrikes = (team: 'A' | 'B'): number =>
      team === 'A' ? teamAStrikes : teamBStrikes

    // ✅ LOGIKA STEAL MODE (UPDATED):
    // Tim yang sedang aktif (checkingTeam) sedang mencoba mencuri poin,
    // karena mereka BUKAN pemilik pertanyaan asli (questionOwner).
    // Cukup cek: aktif + bukan owner = steal mode (1 indicator)
    const isStealMode =
      activeTeam === checkingTeam &&        // Tim ini sedang aktif
      questionOwner !== null &&             // Ada pemilik pertanyaan
      questionOwner !== checkingTeam        // Pemiliknya adalah tim LAWAN

    return isStealMode ? VISUAL.STEAL_MODE_STRIKES : VISUAL.MAX_STRIKES
  }

  return {
    isSwitchControl_MG,
    evaluateStrike,
    shouldResetIndicators,
    getMaxStrikeIndicators,
  }
}
