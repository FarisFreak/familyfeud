<script setup lang="ts">
import { computed } from 'vue'
import type { GameState } from '~/services/gameSync'
import QuestionDisplay from '../shared/QuestionDisplay.vue'
import type { Question } from '~/types';

const props = defineProps<{
  state: GameState
  currentQuestion: Question | null | undefined
}>()

const answersGridClass = computed(() => {
  const count = props.currentQuestion?.answers?.length ?? 0
  return count > 4 ? 'grid-cols-2' : 'grid-cols-1'
})
</script>

<template>
  <section class="flex-1 flex flex-col gap-[0.5cqw] items-center justify-center w-full min-h-0">

    <!-- Question -->
    <QuestionDisplay
      :question="currentQuestion"
      :is-visible="state.isQuestionVisible"
    />

    <!-- Points Counter -->
    <div class="flex flex-col gap-[0.5cqw] items-center justify-center w-full px-[14cqw]">
      <div class="font-bebas text-[2.8cqw] md:text-[3.5cqw] leading-none pt-[0.7cqw] pb-[0.2cqw] border-[0.3cqw] border-yellow-400 bg-blue-900 w-[9cqw] rounded-xl text-center text-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.5),inset_0_0_10px_rgba(250,204,21,0.3)] z-20 translate-y-[0.8cqw] mb-[-0.8cqw]">
        {{ state.accumulatedPoints }}
      </div>

      <!-- Answers Grid -->
      <div class="relative p-[0.8cqw] rounded-[2cqw] bg-linear-to-b from-yellow-300 via-yellow-500 to-yellow-600 shadow-[0_0_25px_rgba(0,0,0,0.8),inset_0_0_10px_rgba(255,255,255,0.5)] w-full">
        <div
          :key="currentQuestion?.id"
          class="bg-blue-950 rounded-[1.2cqw] grid grid-rows-4 grid-flow-col auto-rows-fr gap-[0.6cqw] p-[0.6cqw] w-full border-[0.2cqw] border-blue-800 shadow-[inset_0_0_40px_rgba(0,0,0,0.5)]"
          :class="answersGridClass"
        >
          <div
            v-for="(answer, index) in currentQuestion?.answers"
            :key="answer.id"
            class="flip-card w-full h-full aspect-9/1"
            :class="{ revealed: answer.revealed }"
          >
            <div class="rounded-md overflow-visible h-full border-[0.1cqw] border-blue-300/80 shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
              <div class="flip-inner rounded-md shadow-[inset_0_0_12px_rgba(0,0,0,0.8)] h-full">
                <!-- Front: Number -->
                <div class="flip-front bg-linear-to-b from-blue-500 via-blue-600 to-blue-800 flex items-center justify-center h-full">
                  <div class="relative w-[4.5cqw] h-[3cqw] flex items-center justify-center rounded-[50%] bg-linear-to-b from-blue-700 to-blue-900 shadow-[inset_0_2px_5px_rgba(0,0,0,0.8),0_2px_3px_rgba(255,255,255,0.3)] border-[0.2cqw] border-blue-300">
                    <span class="font-bebas text-white text-[2.4cqw] pt-[0.3cqw] [text-shadow:2px_2px_0px_rgba(0,0,0,0.8)]">
                      {{ index + 1 }}
                    </span>
                  </div>
                </div>
                <!-- Back: Answer + Points -->
                <div class="flip-back bg-linear-to-b from-cyan-400 via-blue-500 to-blue-700 flex items-center justify-between w-full h-full divide-x-[0.2cqw] divide-blue-800">
                  <div class="flex-1 flex items-center justify-start h-full pl-[1cqw] bg-linear-to-b from-blue-600 via-blue-700 to-blue-800">
                    <span class="font-oswald text-white font-bold text-[2.2cqw] tracking-wide uppercase [text-shadow:2px_2px_3px_#000] pt-[0.2cqw]">
                      {{ answer.text }}
                    </span>
                  </div>
                  <div class="w-[5.5cqw] flex items-center justify-center h-full bg-linear-to-b from-blue-500 to-blue-700">
                    <span class="font-bebas text-yellow-400 text-[2.8cqw] [text-shadow:2px_2px_3px_#000] pt-[0.4cqw]">
                      {{ answer.points }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
