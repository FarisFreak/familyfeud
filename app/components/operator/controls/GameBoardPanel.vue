<script setup lang="ts">
import type { Question, Answer } from '~/types'

const props = defineProps<{
  question: Question | null | undefined
  questionType: 'main_game' | 'top_survey'
  onRevealAnswer: (id: string) => void
  onToggleVisibility: () => void
}>()

const answers = computed(() => props.question?.answers ?? [])
</script>

<template>
  <div class="col-span-2 flex flex-col gap-2 bg-gray-600 text-white p-4 rounded-lg">

    <!-- Question Display -->
    <div class="flex flex-col gap-2 bg-gray-400/50 text-white p-4 rounded-lg">
      <div class="flex justify-between items-center">
        <span class="text-sm text-gray-300">Question :</span>
        <UButton
          @click="onToggleVisibility"
          size="xs"
          variant="subtle"
          icon="i-lucide-eye"
          :color="question?.question ? 'primary' : 'secondary'"
        />
      </div>
      <span class="text-lg text-amber-300 min-h-6">
        {{ question?.question || '-' }}
      </span>
    </div>

    <!-- Main Game: Answer Grid -->
    <template v-if="questionType === 'main_game'">
      <div class="grid grid-rows-3 grid-flow-col auto-rows-fr gap-2">
        <UButton
          v-for="answer in answers"
          :key="answer.id"
          @click="onRevealAnswer(answer.id)"
          :variant="answer.revealed ? 'solid' : 'soft'"
          size="xl"
          class="flex justify-between uppercase transition-all"
          :class="{ 'bg-gray-500 text-white': !answer.revealed, 'bg-green-600': answer.revealed }"
        >
          <span class="text-lg font-bold">{{ answer.text }}</span>
          <span class="text-lg font-bold">{{ answer.points }}</span>
        </UButton>
      </div>
    </template>

    <!-- Top Survey: Compact Layout -->
    <template v-else-if="questionType === 'top_survey'">
      <div class="flex gap-2 h-full w-full">
        <!-- Top Answer (Large) -->
        <div
          v-if="answers[0]"
          class="flex-1 flex justify-between items-center bg-green-900/50 font-bold text-lg w-full h-full p-3 rounded-lg uppercase"
        >
          <span>{{ answers[0].text }}</span>
          <span class="text-yellow-400">{{ answers[0].points }}</span>
        </div>

        <!-- Other Answers (Stacked) -->
        <div v-if="answers.length > 1" class="flex-1 flex flex-col gap-1">
          <div
            v-for="answer in answers.slice(1)"
            :key="answer.id"
            class="flex justify-between bg-gray-500 text-white text-xs font-bold p-2 rounded-lg uppercase"
          >
            <span>{{ answer.text }}</span>
            <span class="text-yellow-400">{{ answer.points }}</span>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
