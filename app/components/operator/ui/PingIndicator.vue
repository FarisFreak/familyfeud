<script setup lang="ts">
import { PING_THRESHOLDS } from '~/config/operator'

const props = defineProps<{
  ping: number | null
}>()

const pingClass = computed(() => {
  const ms = props.ping
  if (!ms) return 'text-gray-400 bg-gray-900/40'
  if (ms < PING_THRESHOLDS.EXCELLENT) return 'text-green-400 bg-green-900/40'
  if (ms < PING_THRESHOLDS.GOOD) return 'text-yellow-400 bg-yellow-900/40'
  return 'text-red-400 bg-red-900/40'
})
</script>

<template>
  <div class="flex items-center gap-2 px-4 py-2 rounded-lg cursor-default" :class="pingClass">
    <UIcon name="i-lucide-activity" class="size-4" />
    <span class="font-mono">{{ ping ?? '-' }}ms</span>
  </div>
</template>
