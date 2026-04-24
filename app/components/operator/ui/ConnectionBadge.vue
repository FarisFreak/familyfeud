<script setup lang="ts">
defineProps<{
  status: 'connected' | 'connecting' | 'disconnected'
}>()

const statusConfig = {
  connected: { icon: 'i-lucide-wifi', color: 'bg-green-900/50 text-green-300', label: 'Connected' },
  connecting: { icon: 'i-lucide-wifi-sync', color: 'bg-yellow-900/50 text-yellow-300', label: 'Connecting' },
  disconnected: { icon: 'i-lucide-wifi-off', color: 'bg-red-900/50 text-red-300', label: 'Disconnected' },
}
</script>

<template>
  <div class="flex items-center gap-2 px-4 py-2 rounded-lg" :class="statusConfig[status].color">
    <UIcon v-if="status === 'connected'" name="i-lucide-wifi" class="size-5" />
    <UIcon v-else-if="status === 'connecting'" name="i-lucide-wifi-sync" class="size-5" />
    <UIcon v-else name="i-lucide-wifi-off" class="size-5" />
    <span class="font-bold capitalize">{{ statusConfig[status].label }}</span>
  </div>
</template>
