<script setup lang="ts">
import type { AudioAction } from '~/config/operator';
import type { GameState, OperatorAction, Question } from '~/types'

const props = defineProps<{
  gameState: GameState
  fileName: string
  questions: Question[]
  onOpenFile: () => void
  onPrevRound: () => void
  onNextRound: () => void
  onSelectRound: (id: string) => void
  onPlayScreen: () => void
  onHomeScreen: () => void
  onWinnerScreen: () => void
  onManualSync: () => void
  onResetGame: () => void
  onOperateAudio: (audio: AudioAction, audioOp?: OperatorAction['audioOp'], audioFadeOut?: OperatorAction['audioFadeOut']) => void
}>()

const questionOptions = computed(() =>
  props.questions.map(q => ({ label: q.id, value: q.id }))
)

const selectedQuestion = computed<string | undefined>({
  get: () => props.gameState.currentQuestionId ?? undefined,
  set: (val) => { if (val) props.onSelectRound(val) }
})

const canPrev = computed(() => props.gameState.currentQuestionIndex > 0)
const canNext = computed(() =>
  props.gameState.currentQuestionIndex < props.questions.length - 1
)
const canPlay = computed(() =>
  props.gameState.phase !== 'playing' && props.gameState.currentQuestionId
)

const titleAudioState = ref<boolean>(false);
const guestAudioState = ref<boolean>(false);

const playTitleAudio = () => {
  props.onOperateAudio('PLAY_TITLE', 'PLAY')
  titleAudioState.value = true;
}

const stopTitleAudio = () => {
  props.onOperateAudio('PLAY_TITLE', 'STOP', true)
  titleAudioState.value = false;
}

const playGuestAudio = () => {
  props.onOperateAudio('PLAY_GUEST', 'PLAY')
  guestAudioState.value = true;
}

const stopGuestAudio = () => {
  props.onOperateAudio('PLAY_GUEST', 'STOP', true)
  guestAudioState.value = false;
}
</script>

<template>
  <div class="flex flex-col gap-4">

    <!-- File & Navigation -->
    <div class="grid grid-cols-5 gap-2 bg-gray-600 text-white p-4 rounded-lg">
      <!-- File Info -->
      <div class="col-span-5 gap-2 flex justify-between items-center">
        <span class="text-white/50 text-sm truncate">{{ fileName || '(Default)' }}</span>
        <UButton @click="onOpenFile" size="xs" color="info" label="Load Question Set" />
      </div>
      <USeparator class="col-span-5" />

      <!-- Navigation Controls -->
      <UButton
        @click="onPrevRound"
        icon="i-lucide-chevron-left"
        class="col-span-1 w-full justify-center"
        :disabled="!canPrev"
      />

      <UFieldGroup class="col-span-3">
        <USelect
          v-model="selectedQuestion"
          :items="questionOptions"
          value-attribute="value"
          option-attribute="label"
          placeholder="Select Question"
          class="w-full"
        />
        <UButton
          @click="onPlayScreen"
          icon="i-lucide-play"
          :disabled="!canPlay"
          :color="canPlay ? 'primary' : 'secondary'"
        />
      </UFieldGroup>

      <UButton
        @click="onNextRound"
        icon="i-lucide-chevron-right"
        class="col-span-1 w-full justify-center"
        :disabled="!canNext"
      />

      <!-- Screen Controls -->
      <div class="col-span-4 w-full flex flex-col gap-2">
        <UButton @click="onHomeScreen" size="xs" color="info" class="w-full justify-center" label="Home Screen" />
        <UButton @click="onWinnerScreen" size="xs" color="info" class="w-full justify-center" label="Winner Screen" />
        <div class="flex gap-2">
          <UButton @click="onSelectRound(selectedQuestion!)" color="error" class="flex-1 justify-center" label="Reset Round"/>
          <UButton @click="onResetGame" color="error" class="flex-1 justify-center" label="Reset Game"/>
        </div>
      </div>
      <UButton
        @click="onManualSync"
        size="xs"
        color="info"
        class="w-full h-full justify-center"
        label="Sync"
      />

      <USeparator class="col-span-5" hidden/>

      <!-- Music Controls (Placeholder) -->
      <div class="col-span-5 flex gap-5" hidden>
        <div class="flex-1 flex flex-col gap-2">
          <span class="text-xs text-center text-gray-300">Title Music</span>
          <div class="flex gap-2">
            <UButton @click="playTitleAudio" icon="i-lucide-play" size="xs" class="flex-1 w-full justify-center" :disabled="titleAudioState"/>
            <UButton @click="stopTitleAudio" icon="i-lucide-square" color="error" size="xs" class="flex-1 w-full justify-center" :disabled="!titleAudioState" />
          </div>
        </div>
        <div class="flex-1 flex flex-col gap-2">
          <span class="text-xs text-center text-gray-300">Guest Music</span>
          <div class="flex gap-2">
            <UButton @click="playGuestAudio" icon="i-lucide-play" size="xs" class="flex-1 w-full justify-center" :disabled="guestAudioState"/>
            <UButton @click="stopGuestAudio" icon="i-lucide-square" color="error" size="xs" class="flex-1 w-full justify-center" :disabled="!guestAudioState" />
          </div>
        </div>
      </div>
    </div>

    <!-- Question Info Card -->
    <div class="flex flex-col gap-2 bg-gray-600 text-white p-4 rounded-lg">
      <span class="font-bold text-xl text-center">
        {{ (props.gameState.currentQuestionId ?? '-') + " (" + (props.gameState.currentQuestionType ?? '-') + ")" }}
      </span>
      <USeparator />

      <!-- Points Display -->
      <div class="flex flex-col gap-2 bg-green-500 p-4 rounded-lg text-center">
        <div class="flex items-center justify-center gap-2">
          <span class="font-bold">{{ gameState.currentQuestionType === 'main_game' ? 'Bank' : '' }} Points</span>
          <span class="text-sm opacity-80">(x{{ gameState.currentMultiplier }})</span>
        </div>
        <span class="font-bold text-4xl">{{ gameState.accumulatedPoints }}</span>
      </div>
    </div>
  </div>
</template>
