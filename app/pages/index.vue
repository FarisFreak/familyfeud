<script setup lang="ts">
const { mode, setMode } = useGameSync();
</script>

<template>
  <!-- SELECTOR SCREEN -->
  <div
    v-if="mode === 'selector'"
    class="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 text-white"
  >
    <div class="text-center space-y-8">
      <!-- Title -->
      <div>
        <h1 class="text-4xl font-bold tracking-wide">
          Family 100 System
        </h1>
        <p class="text-slate-400 mt-2">
          Pilih mode yang ingin digunakan
        </p>
      </div>

      <!-- Buttons -->
      <div class="flex flex-col gap-4 w-64 mx-auto">
        <UButton
          size="xl"
          block
          color="primary"
          variant="solid"
          @click="setMode('projector')"
          class="text-lg font-semibold"
          icon="i-lucide-presentation"
          label="Projector"
        />

        <UButton
          size="xl"
          block
          color="warning"
          variant="solid"
          @click="setMode('operator')"
          class="text-lg font-semibold"
          icon="i-lucide-joystick"
          label="Operator"
        />

        <UButton
          size="lg"
          block
          color="neutral"
          variant="outline"
          to="/maker"
          target="_blank"
          icon="i-lucide-file-cog"
          label="Quiz Maker"
        />
      </div>
    </div>
  </div>

  <!-- OPERATOR -->
  <OperatorView v-else-if="mode === 'operator'" />

  <!-- PROJECTOR -->
  <ProjectorView v-else-if="mode === 'projector'" />
</template>
