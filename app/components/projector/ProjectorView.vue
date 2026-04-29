<script lang="ts" setup>
import { toRefs, watch, computed } from 'vue'
import { useGameSync } from '~/composables/useGameSync'
import { useVisualFeedback } from '~/composables/useVisualFeedback'
import { useAudioManager } from '~/composables/useAudioManager'
import { useStrikeLogic } from '~/composables/useStrikeLogic'
import { AUDIO, PHASE } from '~/config/projector'

// Phase Components
import PhaseIdle from './phases/PhaseIdle.vue'
import PhaseWinner from './phases/PhaseWinner.vue'
import PhasePlaying from './phases/PhasePlaying.vue'
import type { OperatorAction } from '~/types'

// ─────────────────────────────────────────────
// INIT COMPOSABLES
// ─────────────────────────────────────────────
const gameSync = useGameSync()
const { gameState, setMode, onAction } = toRefs(gameSync) // ✅ Maintain reactivity!

// Set mode HARUS sebelum komponen render
setMode.value('projector')

const visual = useVisualFeedback()
const { play: playAudio, stop: stopAudio, preload } = useAudioManager()
const { isSwitchControl_MG, evaluateStrike, shouldResetIndicators } = useStrikeLogic()

// Preload audio
preload(['BUZZER', 'CORRECT', 'INCORRECT', 'REVEAL', 'TITLE', 'GUEST'])

// ─────────────────────────────────────────────
// AUDIO HANDLER
// ─────────────────────────────────────────────
const handleOperatorAction = (action: OperatorAction) => {
  const audioMap: Record<string, string> = {
    'PLAY_AUDIO_BUZZER': AUDIO.TRACKS.BUZZER,
    'PLAY_AUDIO_REVEAL': AUDIO.TRACKS.REVEAL,
    'PLAY_AUDIO_REVEAL2': AUDIO.TRACKS.REVEAL,
    'PLAY_AUDIO_CORRECT': AUDIO.TRACKS.CORRECT,
    'PLAY_AUDIO_INCORRECT': AUDIO.TRACKS.INCORRECT,
    'PLAY_TITLE': AUDIO.TRACKS.TITLE,
    'PLAY_GUEST': AUDIO.TRACKS.GUEST,
  }
  const track = audioMap[action.type]
  if (track) {
    if (action.audioOp === 'STOP')
      stopAudio(track, action.audioFadeOut);
    else
      playAudio(track)
  }
}

// Subscribe actions via composable
onAction.value(handleOperatorAction)

// ─────────────────────────────────────────────
// STATE WATCHER (Gunakan deep: true untuk nested changes)
// ─────────────────────────────────────────────
watch(
  () => gameState.value, // ✅ Access via getter function untuk proper tracking
  (newVal, oldVal) => {
    if (!newVal || !oldVal) return

    // A. Correct answer
    if (oldVal.giftedPoints === null && newVal.giftedPoints !== null && newVal.buzzerLocked) {
      visual.playCorrect()
      playAudio(AUDIO.TRACKS.CORRECT)
    }

    // B. Question changed
    if (newVal.currentQuestionId !== oldVal.currentQuestionId) {
      visual.resetIndicators()
    }

    // C. Winner phase
    if (oldVal.phase !== PHASE.WINNER && newVal.phase === PHASE.WINNER) {
      console.log('🏆 Winner phase detected')
    }

    // D. Strike logic
    const strikeAIncreased = newVal.teamAStrikes > (oldVal.teamAStrikes ?? 0)
    const strikeBIncreased = newVal.teamBStrikes > (oldVal.teamBStrikes ?? 0)


    const strikeDummy =
      !strikeAIncreased && !strikeBIncreased &&
      (newVal.buzzerLocked === oldVal.buzzerLocked) &&
      (newVal.buzzerPressed !== oldVal.buzzerPressed) &&
      newVal.accumulatedPoints === 0;

    if (strikeAIncreased || strikeBIncreased) {
      if (!newVal.muteStrike) {
        visual.playMistake()
        playAudio(AUDIO.TRACKS.INCORRECT)
      }

      const strikingTeam = strikeAIncreased ? 'A' : 'B'
      evaluateStrike(oldVal, newVal, strikingTeam)

      setTimeout(() => {
        if (shouldResetIndicators(gameState.value, newVal.currentQuestionType!)) {
          visual.resetIndicators()
        }
      }, 2500)
    } else if (strikeDummy) {
      if (!newVal.muteStrike) {
        visual.playMistake()
        playAudio(AUDIO.TRACKS.INCORRECT)

        setTimeout(() => {
          visual.resetIndicators()
        }, 2500)
      }
    }
  },
  { deep: true } // ✅ Penting: track nested property changes!
)

// ─────────────────────────────────────────────
// COMPUTED HELPERS
// ─────────────────────────────────────────────
const currentQuestion = computed(() => {
  if (!gameState.value?.currentQuestionId) return null
  return gameState.value.questions?.find(q => q.id === gameState.value!.currentQuestionId)
})
</script>

<template>
  <!-- Loading State -->
  <div v-if="!gameState" class="flex items-center justify-center h-screen w-screen bg-[#020617] text-white text-xl font-bold">
    Loading...
  </div>

  <!-- Phase Router - perhatikan: gameState, BUKAN projectorState -->
  <PhaseIdle v-else-if="gameState.phase === 'idle'" :state="gameState" />

  <PhaseWinner v-else-if="gameState.phase === 'winner'" :state="gameState" />

  <PhasePlaying
    v-else-if="gameState.phase === 'playing'"
    :state="gameState"
    :current-question="currentQuestion"
    :show-big-mistake="visual.showBigMistake.value"
    :show-big-correct="visual.showBigCorrect.value"
    :flash-mistake="visual.flashMistake.value"
    :flash-correct="visual.flashCorrect.value"
    :is-switch-control_-m-g="isSwitchControl_MG"
  />

  <!-- Debug Panel -->
  <div v-if="gameState?.debug" class="fixed bottom-0 right-0 p-2 bg-black/80 text-white text-xs z-100 max-h-[30vh] overflow-auto">
    <pre>{{ gameState }}</pre>
  </div>
</template>

<style scoped>

</style>
