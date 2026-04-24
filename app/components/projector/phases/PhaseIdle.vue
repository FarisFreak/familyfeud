<script setup lang="ts">
import type { GameState } from '~/services/gameSync'

defineProps<{ state: GameState }>()
</script>

<template>
  <transition name="screen-fade" mode="out-in">
    <section class="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#020617]">

      <!-- Animated Background -->
      <div class="absolute inset-0 overflow-hidden pointer-events-none">
        <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-screen h-screen bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.15)_0%,transparent_70%)] animate-pulse-slow" />
        <div class="absolute top-1/4 left-1/4 w-[40vw] h-[40vw] bg-yellow-500/5 rounded-full blur-[100px] animate-float-slow" />
        <div class="absolute bottom-1/4 right-1/4 w-[40vw] h-[40vw] bg-blue-500/5 rounded-full blur-[100px] animate-float-slow-reverse" />
      </div>

      <!-- Logo & Title -->
      <div class="relative z-10 flex flex-col items-center mb-[4cqw]">
        <div class="relative mb-[2cqw] animate-logo-float">
          <div class="absolute inset-0 bg-yellow-400/30 rounded-full blur-[30px] animate-pulse-glow" />
          <div class="relative w-[20cqw] h-[20cqw] flex items-center justify-center border-[0.4cqw] border-yellow-400 bg-linear-to-br from-blue-800 via-blue-900 to-black rounded-full shadow-[0_0_50px_rgba(250,204,21,0.5),inset_0_0_30px_rgba(0,0,0,0.8)]">
            <span class="font-bebas text-yellow-300 text-[8cqw] [text-shadow:0_0_20px_rgba(250,204,21,1)]">FF</span>
          </div>
        </div>
        <h1 class="font-bebas text-[5cqw] text-transparent bg-clip-text bg-linear-to-b from-yellow-200 via-yellow-400 to-yellow-600 uppercase tracking-widest leading-none filter drop-shadow-[0_0_30px_rgba(250,204,21,0.6)] animate-title-glow">
          FAMILY FEUD
        </h1>
      </div>

      <!-- Team Cards -->
      <div class="relative z-10 grid grid-cols-2 gap-[4cqw] w-full max-w-[80cqw] px-[4cqw]">
        <!-- Team A -->
        <div class="team-card group relative flex flex-col items-center p-[1cqw] border-[0.3cqw] border-yellow-400/50 bg-linear-to-b from-blue-800/80 to-blue-950/90 rounded-[1.5cqw] shadow-[0_0_30px_rgba(59,130,246,0.3)] hover:shadow-[0_0_50px_rgba(250,204,21,0.5)] transition-all duration-500 animate-card-slide-left">
          <div class="absolute top-0 left-0 w-[2cqw] h-[2cqw] border-t-[0.2cqw] border-l-[0.2cqw] border-yellow-400 rounded-tl-[1cqw]" />
          <div class="absolute bottom-0 right-0 w-[2cqw] h-[2cqw] border-b-[0.2cqw] border-r-[0.2cqw] border-yellow-400 rounded-br-[1cqw]" />
          <div class="w-full text-center py-[0.3cqw] mb-[0.5cqw] border-b-[0.2cqw] border-yellow-400/30">
            <span class="font-oswald font-bold text-[2cqw] text-yellow-300 uppercase tracking-wider [text-shadow:2px_2px_4px_#000]">{{ state.teamAName }}</span>
          </div>
          <div class="relative w-full flex items-center justify-center">
            <div class="absolute inset-0 bg-yellow-400/10 rounded-[1cqw] blur-[10px]" />
            <span class="relative font-bebas text-yellow-400 text-[6cqw] leading-none [text-shadow:0_0_20px_rgba(250,204,21,1),3px_5px_0px_#000]">{{ state.teamAScore }}</span>
          </div>
          <div class="mt-[0.5cqw] flex items-center gap-[0.3cqw]">
            <div class="w-[0.5cqw] h-[0.5cqw] rounded-full bg-green-400 animate-ping-slow" />
            <span class="font-oswald text-[0.8cqw] text-green-300 uppercase">Ready</span>
          </div>
        </div>

        <!-- Team B -->
        <div class="team-card group relative flex flex-col items-center p-[1cqw] border-[0.3cqw] border-yellow-400/50 bg-linear-to-b from-blue-800/80 to-blue-950/90 rounded-[1.5cqw] shadow-[0_0_30px_rgba(59,130,246,0.3)] hover:shadow-[0_0_50px_rgba(250,204,21,0.5)] transition-all duration-500 animate-card-slide-right">
          <div class="absolute top-0 right-0 w-[2cqw] h-[2cqw] border-t-[0.2cqw] border-r-[0.2cqw] border-yellow-400 rounded-tr-[1cqw]" />
          <div class="absolute bottom-0 left-0 w-[2cqw] h-[2cqw] border-b-[0.2cqw] border-l-[0.2cqw] border-yellow-400 rounded-bl-[1cqw]" />
          <div class="w-full text-center py-[0.3cqw] mb-[0.5cqw] border-b-[0.2cqw] border-yellow-400/30">
            <span class="font-oswald font-bold text-[2cqw] text-yellow-300 uppercase tracking-wider [text-shadow:2px_2px_4px_#000]">{{ state.teamBName }}</span>
          </div>
          <div class="relative w-full flex items-center justify-center">
            <div class="absolute inset-0 bg-yellow-400/10 rounded-[1cqw] blur-[10px]" />
            <span class="relative font-bebas text-yellow-400 text-[6cqw] leading-none [text-shadow:0_0_20px_rgba(250,204,21,1),3px_5px_0px_#000]">{{ state.teamBScore }}</span>
          </div>
          <div class="mt-[0.5cqw] flex items-center gap-[0.3cqw]">
            <div class="w-[0.5cqw] h-[0.5cqw] rounded-full bg-green-400 animate-ping-slow" />
            <span class="font-oswald text-[0.8cqw] text-green-300 uppercase">Ready</span>
          </div>
        </div>
      </div>

      <!-- Waiting Indicator -->
      <div class="relative z-10 mt-[4cqw] flex flex-col items-center animate-fade-in" style="animation-delay: 0.6s">
        <div class="flex items-center gap-[0.5cqw]">
          <div v-for="i in 3" :key="i" class="w-[0.4cqw] h-[0.4cqw] rounded-full bg-yellow-400 animate-bounce-dot" :style="{ animationDelay: `${(i-1) * 0.2}s` }" />
        </div>
        <span class="font-oswald text-[1.2cqw] text-blue-300 uppercase tracking-[0.2em] mt-[0.3cqw]">
          Waiting for game to start...
        </span>
      </div>
    </section>
  </transition>
</template>
