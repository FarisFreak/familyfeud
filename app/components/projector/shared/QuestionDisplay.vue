<script setup lang="ts">
import { computed } from 'vue'
import type { Question } from '~/types'

const props = defineProps<{
  question: Question | null | undefined
  isVisible: boolean
  variant?: 'compact' | 'expanded'
}>()

const variantClass = computed(() =>
  props.variant === 'expanded' ? 'max-h-[12cqw]' : 'max-h-[6cqw]'
)
</script>

<template>
  <div
    class="w-full overflow-hidden flex justify-center pb-[0.2cqw] transition-all duration-500"
    :class="[
      isVisible ? `${variantClass} opacity-100` : 'max-h-0 opacity-0',
    ]"
    style="transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1)"
  >
    <transition name="question" appear>
      <div
        v-if="isVisible && question"
        class="relative w-fit min-w-[50cqw] max-w-[70cqw] mx-auto flex items-center justify-center"
      >
        <div class="question-bg border-[0.2cqw] border-blue-400 bg-linear-to-b from-blue-800 to-blue-950 rounded-full shadow-[0_0_15px_rgba(59,130,246,0.6),inset_0_0_20px_rgba(0,0,0,1)] overflow-hidden" />
        <div class="question-text relative z-10 px-[3cqw] py-[0.8cqw] flex items-center justify-center w-full min-h-[3.5cqw]">
          <p class="font-oswald text-[2.2cqw] text-center text-yellow-300 font-bold tracking-wide uppercase leading-tight [text-shadow:2px_2px_4px_#000]">
            {{ question.question }}
          </p>
        </div>
      </div>
    </transition>
  </div>
</template>
