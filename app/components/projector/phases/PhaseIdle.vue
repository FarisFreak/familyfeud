<script setup lang="ts">
import type { GameState } from '~/services/gameSync'
import akwLogo from '~/assets/images/akw-psd.png'

defineProps<{ state: GameState }>()
</script>

<template>
  <transition name="screen-fade" mode="out-in" appear>
    <section class="absolute inset-0 overflow-hidden bg-blue-900">

      <!-- BACKGROUND -->
      <div class="absolute inset-0 pointer-events-none">

        <!-- SUNBURST (soft) -->
        <div class="absolute inset-0 opacity-[0.10]"
          style="background: repeating-conic-gradient(from 0deg, #155dfc 0deg 12deg, #02002f 12deg 24deg);" />

        <!-- HALFTONE -->
        <div class="absolute inset-0 opacity-[0.06]"
          style="background-image: radial-gradient(#ffffff22 1px, transparent 1px); background-size: 12px 12px;" />

        <!-- vignette -->
        <div class="absolute inset-0 bg-gradient-to-b from-transparent to-black/50" />

      </div>

      <!-- LOGO -->
      <div class="relative z-20 flex justify-center mt-[3cqw]">
        <img :src="akwLogo" class="w-[25cqw]" />
      </div>

      <!-- SCORE AREA -->
      <div class="relative z-20 mt-[2cqw] flex justify-center items-center gap-[6cqw] px-[25cqw]">

        <!-- TEAM A -->
        <div class="flex-1 flex flex-col items-center">
          <span class="font-oswald text-white uppercase mb-[0.5cqw] tracking-wide"
            :class="[
              state.teamAScore > 0 || state.teamBScore > 0 ? 'text-[1.4cqw]' : 'text-[3cqw]'
            ]">
            {{ state.teamAName }}
          </span>

          <span v-if="state.teamAScore > 0 || state.teamBScore > 0" class="font-bebas text-[9cqw] text-white leading-none"
            style="text-shadow: 3px 4px 0 #000;">
            {{ state.teamAScore }}
          </span>
        </div>

        <!-- BUTTON -->
        <div class="flex-1 flex flex-col items-center">

          <div
            class="w-[8cqw] h-[8cqw] rounded-full border-[0.4cqw] border-white flex justify-center align-center items-center"
            style="
              background: linear-gradient(180deg, #ff4d4d, #b91c1c);
              box-shadow: 0 8px 0 #7f1d1d;
            ">
            <span class="font-bebas text-yellow-400 text-[3cqw] font-bold mt-[0.5cqw] tracking-widest">
              VS
            </span>
          </div>

        </div>

        <!-- TEAM B -->
        <div class="flex-1 flex flex-col items-center">
          <span class="font-oswald text-white uppercase mb-[0.5cqw] tracking-wide"
            :class="[
              state.teamAScore > 0 || state.teamBScore > 0 ? 'text-[1.4cqw]' : 'text-[3cqw]'
            ]">
            {{ state.teamBName }}
          </span>

          <span v-if="state.teamAScore > 0 || state.teamBScore > 0" class="font-bebas text-[9cqw] text-white leading-none"
            style="text-shadow: 3px 4px 0 #000;">
            {{ state.teamBScore }}
          </span>
        </div>

      </div>

      <!-- TEAM STATUS -->
      <!-- <div class="relative z-20 mt-[3cqw] flex justify-center gap-[4cqw]">

        <div class="px-[2cqw] py-[0.8cqw] rounded-[1cqw] border-[0.15cqw] border-yellow-400 bg-[#0F172A]">
          <span class="text-yellow-300 text-[1cqw] font-oswald uppercase">
            Team A Ready
          </span>
        </div>

        <div class="px-[2cqw] py-[0.8cqw] rounded-[1cqw] border-[0.15cqw] border-yellow-400 bg-[#0F172A]">
          <span class="text-yellow-300 text-[1cqw] font-oswald uppercase">
            Team B Ready
          </span>
        </div>

      </div> -->

      <!-- WAITING -->
      <div class="absolute bottom-[3cqw] w-full flex flex-col items-center z-20">
        <div class="flex gap-[0.5cqw]">
          <div v-for="i in 3" :key="i" class="w-[0.4cqw] h-[0.4cqw] rounded-full bg-yellow-400 animate-bounce"
            :style="{ animationDelay: `${(i - 1) * 0.2}s` }" />
        </div>

        <span class="mt-[0.5cqw] text-white text-[1cqw] uppercase tracking-[0.2em]">
          Waiting for game...
        </span>
      </div>

    </section>
  </transition>
</template>
