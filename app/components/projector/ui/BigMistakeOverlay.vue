<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  show: boolean
  activeTeam: 'A' | 'B' | null
  teamAStrikes: number
  teamBStrikes: number
  isSwitchControl: boolean
  questionType: 'main_game' | 'top_survey'
}>()

const strikeCount = computed(() => {
  if (props.questionType === 'main_game' && (props.teamAStrikes === 0 && props.teamBStrikes === 0)) return 1; // Dummy
  if (props.activeTeam === 'A') {
    return props.isSwitchControl ? props.teamBStrikes : props.teamAStrikes
  }
  if (props.activeTeam === 'B') {
    return props.isSwitchControl ? props.teamAStrikes : props.teamBStrikes
  }
  return 0
})

const teamKey = computed(() =>
  props.isSwitchControl
    ? (props.activeTeam === 'A' ? 'b' : 'a')
    : (props.activeTeam === 'A' ? 'a' : 'b')
)
</script>

<template>
  <transition v-if="questionType === 'main_game'" name="mistake-splash">
    <div
      v-if="show"
      class="absolute inset-0 z-50 flex items-center justify-center gap-[1cqw] bg-black/60 backdrop-blur-sm"
    >
      <div
        v-for="n in strikeCount"
        :key="`mistake-${teamKey}-${n}`"
        class="flex items-center justify-center gap-[4cqw] px-[6cqw] py-[4cqw] border-[0.5cqw] border-red-600 bg-red-950/90 rounded-[2cqw] shadow-[0_0_100px_rgba(220,38,38,1)]"
      >
        <span class="font-bebas text-red-500 font-extrabold text-[30cqw] leading-none [text-shadow:0_0_30px_#000,0_0_50px_rgba(220,38,38,1)] scale-[1.2] pt-[2cqw]">
          X
        </span>
      </div>
    </div>
  </transition>
</template>
