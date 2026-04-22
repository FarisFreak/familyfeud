<script lang="ts" setup>
import { gameSyncService } from '~/services/gameSync';

const { gameState, resetBuzzer, updateTeamName, manualSync } = useGameMode();
const teamAName = computed({
  get: () => gameState.value.teamAName,
  set: (value: string) => {
    // Update ke manager → trigger notify → broadcast ke projector
    updateTeamName('A', value);
  }
});

</script>

<template>
  <UInput v-model="teamAName" size="xl" />
  <UButton @click="resetBuzzer" label="Reset Buzzer"/>
  <UButton @click="manualSync" label="Sync"/>
</template>
