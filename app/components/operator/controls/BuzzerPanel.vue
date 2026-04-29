<script setup lang="ts">
import type { Team } from '~/types';
import ConnectionBadge from '../ui/ConnectionBadge.vue';
import PingIndicator from '../ui/PingIndicator.vue';

const props = defineProps<{
  wsStatus: 'connected' | 'connecting' | 'disconnected'
  ping: number | null
  activeTeam?: Team | null
  teamAName: string
  teamBName: string
  onReconnect: () => void
  onBuzz: (team: 'A' | 'B', force?: boolean) => void
  onResetBuzzer: () => void
  onToggleDebug: () => void
  onSwitchBuzz: (team?: 'A' | 'B' | null) => void
}>()
</script>

<template>
  <div class="flex flex-col gap-4 bg-gray-600 text-white p-4 rounded-lg">

    <!-- Connection Status -->
    <div class="flex justify-between gap-2">
      <ConnectionBadge :status="wsStatus" @click="onReconnect" class="cursor-pointer" />
      <PingIndicator :ping="ping" @click="onToggleDebug" class="cursor-pointer" />
    </div>

    <UButton
      @click="onSwitchBuzz(activeTeam!)"
      size="lg"
      color="info"
      class="w-full justify-center"
      label="Switch Buzzer"
      :disabled="!activeTeam"
    />
    <!-- Reset Buzzer -->
    <UButton
      @click="onResetBuzzer"
      size="xl"
      color="success"
      class="w-full justify-center"
      label="Reset Buzzer"
    />

    <!-- Team Buzzer Buttons -->
    <div class="flex h-full">
      <!-- Team A -->
      <div class="flex-1 flex flex-col h-full gap-4">
        <UButton
          @click="() => onBuzz('A')"
          size="xl"
          color="success"
          class="w-full h-full justify-center"
          :label="teamAName + ' Buzzer'"
        />
        <UButton
          @click="() => onBuzz('A', true)"
          size="xl"
          color="success"
          class="w-full justify-center"
          :label="teamAName + ' Force'"
        />
      </div>

      <div class="flex-none h-full">
        <USeparator orientation="vertical" class="h-full px-2" />
      </div>

      <!-- Team B -->
      <div class="flex-1 flex flex-col h-full gap-4">
        <UButton
          @click="() => onBuzz('B')"
          size="xl"
          color="success"
          class="w-full h-full justify-center"
          :label="teamBName + ' Buzzer'"
        />
        <UButton
          @click="() => onBuzz('B', true)"
          size="xl"
          color="success"
          class="w-full justify-center"
          :label="teamBName + ' Force'"
        />
      </div>
    </div>
  </div>
</template>
