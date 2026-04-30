<script setup lang="ts">
import { computed } from 'vue'
import StrikeIndicator from './StrikeIndicator.vue'
import { useStrikeLogic } from '~/composables/useStrikeLogic'
import { VISUAL } from '~/config/projector'

const props = defineProps<{
  teamId: 'A' | 'B'
  name: string
  score: number
  strikes: number
  isActive: boolean
  isEliminated: boolean
  questionOwner: 'A' | 'B' | null
  opponentStrikes: number
  questionType: 'main_game' | 'top_survey'
  bankPoints: number
}>()

const { getMaxStrikeIndicators } = useStrikeLogic()

const maxIndicators = computed(() => {
  // Map props ke nilai strikes sebenarnya untuk masing-masing tim
  const teamAStrikes = props.teamId === 'A' ? props.strikes : props.opponentStrikes
  const teamBStrikes = props.teamId === 'B' ? props.strikes : props.opponentStrikes

  return getMaxStrikeIndicators(
    props.isActive ? props.teamId : null,  // activeTeam
    props.questionOwner,                    // questionOwner
    teamAStrikes,                           // ✅ teamAStrikes yang benar
    teamBStrikes,                           // ✅ teamBStrikes yang benar
    props.teamId                            // checkingTeam
  )
})

const showStrikeIndicators = computed(() => props.questionType === 'main_game')
</script>

<template>
  <div
    class="flex flex-col items-center w-[12cqw] transition-transform duration-300"
    :class="[
      isActive ? 'scale-105 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]' : '',
      strikes > 0 && !isActive ? 'opacity-50 grayscale' : ''
    ]"
  >
    <!-- Strike Indicators (Main Game Only) -->
    <div v-if="showStrikeIndicators" class="flex items-center justify-center gap-[0.5cqw] w-full mb-[0.2cqw] transition-opacity duration-150 ease-in-out" :class="[ props.bankPoints > 0 ? 'opacity-100' : 'opacity-0' ]">
      <StrikeIndicator
        v-for="n in maxIndicators"
        :key="n"
        :active="strikes >= n"
        size="md"
        class="bg-red-500"
      />
    </div>

    <!-- Team Name -->
    <div
      class="w-full text-center py-[0.1cqw] border-t-[0.3cqw] border-x-[0.3cqw] rounded-t-lg transition-colors duration-300"
      :class="[
        isActive
          ? 'bg-linear-to-b from-yellow-300 to-yellow-500 border-yellow-200 shadow-[0_0_20px_rgba(250,204,21,0.6)]'
          : isEliminated
            ? 'bg-linear-to-b from-gray-500 to-gray-700 border-gray-400 shadow-none'
            : 'bg-linear-to-b from-blue-500 to-blue-800 border-blue-300 shadow-[0_0_10px_rgba(0,0,0,0.3)]'
      ]"
    >
      <span
        class="font-oswald font-bold tracking-wider uppercase transition-all duration-300"
        :class="[
          isActive
            ? 'text-black text-[1.6cqw] text-shadow-none'
            : 'text-white text-[1.4cqw] [text-shadow:2px_2px_3px_#000]'
        ]"
      >
        {{ name }}
      </span>
    </div>

    <!-- Team Score -->
    <div
      class="w-full h-[4cqw] border-[0.3cqw] rounded-lg rounded-t-none flex items-center justify-center relative overflow-hidden transition-all duration-300"
      :class="[
        isActive
          ? 'bg-blue-900 border-yellow-300 shadow-[0_0_25px_rgba(250,204,21,0.6)]'
          : isEliminated
            ? 'bg-gray-900 border-gray-500 shadow-none'
            : 'bg-blue-950 border-blue-300 shadow-[0_0_15px_rgba(0,0,0,0.5)]'
      ]"
    >
      <div
        class="absolute inset-0 pointer-events-none"
        :class="[
          isActive
            ? 'bg-[radial-gradient(circle,rgba(250,204,21,0.2)_0%,transparent_70%)] animate-pulse'
            : 'bg-[linear-gradient(180deg,rgba(255,255,255,0.1)_0%,transparent_50%,rgba(0,0,0,0.3)_100%)]'
        ]"
      />
      <span
        class="font-bebas leading-none transition-all duration-300 pt-[0.5cqw]"
        :class="[
          isActive
            ? 'text-yellow-400 text-[4cqw] [text-shadow:0_0_20px_rgba(250,204,21,1)]'
            : isEliminated
              ? 'text-gray-400 text-[3.5cqw]'
              : 'text-yellow-400 text-[3.5cqw] [text-shadow:0_0_10px_rgba(250,204,21,0.8)]'
        ]"
      >
        {{ score }}
      </span>
    </div>
  </div>
</template>
