<script setup lang="ts">
import { computed } from 'vue'
import type { GameState } from '~/services/gameSync'
import { useConfetti } from '~/composables/useConfetti'

const props = defineProps<{ state: GameState }>()
const { startConfetti } = useConfetti()

const winner = computed((): 'A' | 'B' | 'TIE' => {
  if (props.state.teamAScore > props.state.teamBScore) return 'A'
  if (props.state.teamBScore > props.state.teamAScore) return 'B'
  return 'TIE'
})

const winnerName = computed(() => {
  if (winner.value === 'TIE') return 'SERI!'
  return winner.value === 'A' ? props.state.teamAName : props.state.teamBName
})

// Auto-start confetti on mount
startConfetti()
</script>

<template>
  <transition name="screen-fade" mode="out-in" appear>
    <section class="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#020617] overflow-hidden">

      <!-- Celebration Background -->
      <div class="absolute inset-0 overflow-hidden pointer-events-none">
        <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150vw] h-[150vh] bg-[radial-gradient(circle_at_center,rgba(250,204,21,0.2)_0%,rgba(59,130,246,0.1)_30%,transparent_70%)] animate-pulse-slow" />
        <div
          v-for="i in 20"
          :key="`particle-${i}`"
          class="absolute w-[1cqw] h-[1cqw] rounded-full bg-yellow-400/30 animate-float-particle"
          :style="{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 3}s`,
            animationDuration: `${3 + Math.random() * 4}s`
          }"
        />
      </div>

      <!-- Trophy -->
      <div class="relative z-10 mb-[2cqw] animate-trophy-bounce">
        <div class="absolute inset-0 bg-yellow-400/40 rounded-full blur-2xl animate-pulse-glow" />
        <Icon name="i-lucide-trophy" class="w-[15cqw] h-[15cqw] text-yellow-400 drop-shadow-[0_0_30px_rgba(250,204,21,1)]" />
      </div>

      <!-- Winner Text -->
      <div class="relative z-10 text-center mb-[3cqw] animate-fade-in-up">
        <h1 class="font-bebas text-[9cqw] text-transparent bg-clip-text bg-linear-to-b from-yellow-200 via-yellow-400 to-yellow-600 uppercase tracking-widest leading-none filter drop-shadow-[0_0_40px_rgba(250,204,21,0.8)] animate-winner-glow">
          {{ winnerName }}
        </h1>
        <p class="font-oswald text-[2cqw] text-yellow-300 uppercase tracking-[0.2em] mt-[0.5cqw] animate-fade-in" style="animation-delay: 0.4s">
          {{ winner === 'TIE' ? 'SERI!' : 'MENANG!' }}
        </p>
      </div>

      <!-- Final Scores -->
      <div class="relative z-10 grid grid-cols-2 gap-[3cqw] w-full max-w-[70cqw] px-[4cqw] mb-[4cqw]">
        <!-- Team A -->
        <div class="winner-card relative flex flex-col items-center p-[1cqw] border-[0.3cqw] rounded-[1.5cqw] transition-all duration-500 animate-card-pop" :class="winner === 'A' ? 'border-yellow-400 bg-linear-to-b from-yellow-500/20 to-yellow-900/30 shadow-[0_0_50px_rgba(250,204,21,0.6)] scale-105' : 'border-blue-400/50 bg-linear-to-b from-blue-800/40 to-blue-950/50 shadow-[0_0_20px_rgba(59,130,246,0.3)]'">
          <div class="w-full text-center py-[0.3cqw] mb-[0.5cqw] border-b-[0.2cqw] border-yellow-400/30">
            <span class="font-oswald font-bold text-[2cqw] uppercase tracking-wider" :class="winner === 'A' ? 'text-yellow-300 [text-shadow:2px_2px_4px_#000]' : 'text-blue-300'">{{ state.teamAName }}</span>
          </div>
          <div class="relative w-full flex items-center justify-center">
            <span class="font-bebas text-[7cqw] leading-none" :class="winner === 'A' ? 'text-yellow-400 [text-shadow:0_0_30px_rgba(250,204,21,1),4px_6px_0px_#000]' : 'text-blue-300 [text-shadow:2px_4px_0px_#000]'">{{ state.teamAScore }}</span>
          </div>
          <div v-if="winner === 'A'" class="absolute -top-[1cqw] -right-[1cqw] w-[3cqw] h-[3cqw] flex items-center justify-center bg-yellow-400 rounded-full border-[0.2cqw] border-yellow-200 shadow-[0_0_20px_rgba(250,204,21,1)] animate-ping-slow">
            <Icon name="i-lucide-crown" class="w-[2cqw] h-[2cqw] text-yellow-900" />
          </div>
        </div>

        <!-- Team B -->
        <div class="winner-card relative flex flex-col items-center p-[1cqw] border-[0.3cqw] rounded-[1.5cqw] transition-all duration-500 animate-card-pop" :class="winner === 'B' ? 'border-yellow-400 bg-linear-to-b from-yellow-500/20 to-yellow-900/30 shadow-[0_0_50px_rgba(250,204,21,0.6)] scale-105' : 'border-blue-400/50 bg-linear-to-b from-blue-800/40 to-blue-950/50 shadow-[0_0_20px_rgba(59,130,246,0.3)]'" style="animation-delay: 0.2s">
          <div class="w-full text-center py-[0.3cqw] mb-[0.5cqw] border-b-[0.2cqw] border-yellow-400/30">
            <span class="font-oswald font-bold text-[2cqw] uppercase tracking-wider" :class="winner === 'B' ? 'text-yellow-300 [text-shadow:2px_2px_4px_#000]' : 'text-blue-300'">{{ state.teamBName }}</span>
          </div>
          <div class="relative w-full flex items-center justify-center">
            <span class="font-bebas text-[7cqw] leading-none" :class="winner === 'B' ? 'text-yellow-400 [text-shadow:0_0_30px_rgba(250,204,21,1),4px_6px_0px_#000]' : 'text-blue-300 [text-shadow:2px_4px_0px_#000]'">{{ state.teamBScore }}</span>
          </div>
          <div v-if="winner === 'B'" class="absolute -top-[1cqw] -right-[1cqw] w-[3cqw] h-[3cqw] flex items-center justify-center bg-yellow-400 rounded-full border-[0.2cqw] border-yellow-200 shadow-[0_0_20px_rgba(250,204,21,1)] animate-ping-slow">
            <Icon name="i-lucide-crown" class="w-[2cqw] h-[2cqw] text-yellow-900" />
          </div>
        </div>
      </div>
    </section>
  </transition>
</template>
