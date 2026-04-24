<script setup lang="ts">
defineProps<{
  active: boolean
  size?: 'sm' | 'md' | 'lg'
}>()

const sizeClasses = {
  sm: 'w-[1.5cqw] h-[1.5cqw] text-[1.2cqw]',
  md: 'w-[2cqw] h-[2cqw] text-[1.5cqw]',
  lg: 'w-[3cqw] h-[3cqw] text-[2.5cqw]',
}
</script>

<template>
  <div
    class="flex items-center justify-center rounded-sm transition-all duration-300 border-[0.1cqw]"
    :class="[
      sizeClasses[size || 'md'],
      active
        ? 'bg-red-600 shadow-[0_0_10px_rgba(220,38,38,0.8)] border-red-300'
        : 'bg-transparent border-white/20'
    ]"
  >
    <span
      v-if="active"
      class="font-bebas text-white leading-none pt-[0.2cqw] [text-shadow:1px_1px_2px_#000]"
    >
      X
    </span>
  </div>
</template>
