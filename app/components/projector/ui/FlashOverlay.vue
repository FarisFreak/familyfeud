<script setup lang="ts">
defineProps<{
  flashCorrect: boolean
  flashMistake: boolean
  showBackground?: boolean
}>()
</script>

<template>
  <div class="absolute inset-0 z-0 pointer-events-none overflow-hidden">
    <!-- Base ambient glow -->
    <!-- <div
      v-if="showBackground"
      class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90vw] h-[90vh] bg-blue-700/30 rounded-full blur-[100px] transition-opacity duration-700"
      :class="(flashMistake || flashCorrect) ? 'opacity-0' : 'opacity-100'"
    /> -->
    <div class="absolute inset-0 opacity-[0.10]"
      style="background: repeating-conic-gradient(from 0deg, #1e3a8a 0deg 12deg, #1e40af 12deg 24deg);"
    />

    <!-- Correct Flash -->
    <div
      class="absolute inset-0 transition-opacity duration-300 transform-gpu"
      :class="flashCorrect ? 'opacity-100 animate-pulse-green' : 'opacity-0'"
    >
      <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120vw] h-[120vh] bg-[radial-gradient(circle_at_center,rgba(34,197,94,0.3)_0%,transparent_60%)]" />
      <div class="absolute top-[-20%] left-1/2 -translate-x-1/2 w-[80vw] h-[60vh] bg-green-500/40 blur-[100px] rounded-[100%]" />
      <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(20,83,45,0.8)_100%)]" />
    </div>

    <!-- Mistake Flash -->
    <div
      class="absolute inset-0 transition-opacity duration-150 transform-gpu"
      :class="flashMistake ? 'opacity-100 animate-flash-red' : 'opacity-0'"
    >
      <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120vw] h-[120vh] bg-[radial-gradient(circle_at_center,rgba(239,68,68,0.3)_0%,transparent_60%)]" />
      <div class="absolute top-[-20%] left-1/2 -translate-x-1/2 w-[80vw] h-[60vh] bg-red-600/50 blur-[100px] rounded-[100%]" />
      <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(127,29,29,0.9)_100%)]" />
    </div>

    <!-- Marquee bulbs overlay -->
    <!-- <div
      class="absolute inset-0 marquee-bulbs transition-opacity duration-500"
      :class="(flashMistake || flashCorrect) ? 'opacity-20' : 'opacity-40'"
    /> -->
    <div class="absolute inset-0 opacity-[0.06]"
      style="background-image: radial-gradient(#ffffff22 1px, transparent 1px); background-size: 12px 12px;"
    />

    <!-- Vignette -->
    <!-- <div
      class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(2,6,23,0.95)_100%)] transition-opacity duration-500"
      :class="(flashMistake || flashCorrect) ? 'opacity-50' : 'opacity-100'"
    /> -->
    <div class="absolute inset-0 bg-gradient-to-b from-transparent to-black/40" />

  </div>
</template>
