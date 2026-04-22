<script setup lang="ts">

const { mode, setMode } = useGameMode();
</script>

<template>
  <div v-if="mode === 'selector'" class="flex">
    <UButton @click="setMode('projector')" label="Projector"/>
    <UButton @click="setMode('operator')" label="Operator"/>
    <UButton to="/tools" target="_blank">Button</UButton>
  </div>
  <OperatorPanel v-else-if="mode === 'operator'" />
  <ProjectorScreen v-else-if="mode === 'projector'" />
</template>
