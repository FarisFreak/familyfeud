<script setup lang="ts">
import { computed } from 'vue'
import type { GameState } from '~/services/gameSync'
import QuestionDisplay from '../shared/QuestionDisplay.vue'
import type { Question } from '~/types';

const props = defineProps<{
  state: GameState
  currentQuestion: Question | null | undefined
  showBigMistake: boolean
  showBigCorrect: boolean
}>()

const answer = computed(() => {
  const answers = props.currentQuestion?.answers ?? []
  if (answers.length === 0) return ''
  const maxPoints = Math.max(...answers.map(a => a.points))
  return answers.find(a => a.points === maxPoints)?.text
})

const voidRound = computed(() => props.state.teamAStrikes >= 1 && props.state.teamBStrikes >= 1)

const showCorrectAnswer = ref(false)
let answerTimeout: ReturnType<typeof setTimeout> | null = null

watch(() => props.showBigCorrect, (isCorrect) => {
  if (answerTimeout) clearTimeout(answerTimeout)

  if (isCorrect) {
    answerTimeout = setTimeout(() => {
      showCorrectAnswer.value = true
    }, 2000)
  } else {
    showCorrectAnswer.value = false
  }
})

watch(() => props.showBigMistake, (isIncorrect) => {
  if (answerTimeout) clearTimeout(answerTimeout)

  if (isIncorrect && voidRound.value) {
    answerTimeout = setTimeout(() => {
      showCorrectAnswer.value = true
    }, 2000)
  } else {
    showCorrectAnswer.value = false
  }
})

onUnmounted(() => {
  if (answerTimeout) clearTimeout(answerTimeout)
})
</script>

<template>
  <section class="flex-1 flex flex-col gap-[2cqw] items-center justify-center w-full min-h-0">

    <!-- Question -->
    <QuestionDisplay
      :question="currentQuestion"
      :is-visible="state.isQuestionVisible"
      variant="expanded"
    />

    <!-- Center Display: Score / X / Check -->
    <div class="flex flex-col shrink-0 items-center justify-center z-10 mt-[4cqw]">
      <div class="flex items-center justify-center w-[20cqw] h-[20cqw] shrink-0 aspect-square mb-[2cqw] relative">
        <div class="absolute inset-0 border-[0.4cqw] border-yellow-400 bg-linear-to-b from-blue-700 via-blue-900 to-black rounded-full shadow-[0_0_50px_rgba(250,204,21,0.6),inset_0_0_40px_rgba(0,0,0,0.9)] overflow-hidden">
          <div class="absolute inset-x-0 top-0 h-[40%] bg-linear-to-b from-white/30 to-transparent pointer-events-none rounded-t-full" />
          <div class="absolute inset-0 rounded-full shadow-[inset_0_0_20px_rgba(250,204,21,0.4)] pointer-events-none" />
        </div>

        <transition name="mistake-splash" mode="out-in">
          <div v-if="showBigMistake" key="mistake" class="relative z-10 flex items-center justify-center w-full h-full">
            <Icon v-if="!showCorrectAnswer" name="i-lucide-x" class="w-[18cqw] h-[18cqw] object-contain drop-shadow-[0_0_20px_rgba(220,38,38,1)]" :class="{ 'animate-[fade-out_0.2s_ease-out_1.5s_forwards]': showCorrectAnswer && voidRound }" style="filter: brightness(0) saturate(100%) invert(29%) sepia(96%) saturate(1693%) hue-rotate(346deg) brightness(94%) contrast(97%);" />
            <span v-else class="font-oswald text-white text-[2.5cqw] font-bold uppercase tracking-wider text-center [text-shadow:2px_2px_4px_#000] animate-fade-in">
              {{ answer }}
            </span>
          </div>
          <div v-else-if="showBigCorrect" key="correct" class="relative z-10 flex items-center justify-center w-full h-full">
            <Icon v-if="!showCorrectAnswer" name="i-lucide-check" class="w-[18cqw] h-[18cqw] object-contain drop-shadow-[0_0_20px_rgba(34,197,94,1)] animate-[fade-out_0.2s_ease-out_1.5s_forwards]" style="filter: brightness(0) saturate(100%) invert(62%) sepia(98%) saturate(377%) hue-rotate(82deg) brightness(97%) contrast(86%);" />
            <span v-else class="font-oswald text-white text-[2.5cqw] font-bold uppercase tracking-wider text-center [text-shadow:2px_2px_4px_#000] animate-fade-in">
              {{ answer }}
            </span>
          </div>
          <div v-else key="score" class="relative z-10 flex items-center justify-center w-full h-full">
            <span class="font-bebas text-yellow-300 font-extrabold text-[12cqw] leading-none tracking-wider [text-shadow:3px_5px_10px_#000,0_0_30px_rgba(250,204,21,1)]">
              {{ state.accumulatedPoints }}
            </span>
          </div>
        </transition>
      </div>

      <h1 class="font-bebas text-[7cqw] text-transparent bg-clip-text bg-linear-to-b from-yellow-200 via-yellow-400 to-yellow-600 uppercase tracking-widest leading-none filter drop-shadow-[0_0_15px_rgba(250,204,21,0.5)] transition-transform duration-300 ease-in-out origin-center" :class="state.isQuestionVisible ? 'scale-[0.8]' : 'scale-100'">
        TOP SURVEY
      </h1>
    </div>
  </section>
</template>
