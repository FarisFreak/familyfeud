<script setup lang="ts">
import { computed } from 'vue'
import type { Team, GameState } from '~/types'

const props = defineProps<{
  team: Team
  name: string
  score: number
  strikes: number
  isActive: boolean
  isPlaying: boolean
  questionType: 'main_game' | 'top_survey'
  giftedPoints: string | null
  maxStrikes?: number
  opponentStrikes: number
  questionOwner: Team | null | undefined
  bankPoints: number
  actions: ReturnType<typeof useOperatorActions>
  onUpdateName: (val: string) => void
  onUpdateScore: (val: number) => void
}>()

const isEliminated = computed(() =>
  props.strikes >= 3 && props.opponentStrikes === 0 && !props.giftedPoints
)

const canGetStrike = computed(() =>
  props.giftedPoints === null &&
  !isEliminated.value &&
  props.isPlaying &&
  props.isActive
)
const canAward = computed(() =>
  props.giftedPoints === null &&
  props.isPlaying &&
  props.isActive &&
  props.bankPoints > 0 &&
  !isEliminated.value
)

// Strike display helpers
const strikeIcons = computed(() =>
  Array.from({ length: props.maxStrikes ?? 3 }, (_, i) => i < props.strikes)
)
</script>

<template>
  <div class="flex flex-col gap-2 bg-gray-600 text-white p-4 rounded-lg">
    <!-- Team Info Inputs -->
    <div class="grid grid-cols-2 gap-2">
      <UInput :model-value="name" @update:model-value="onUpdateName" size="xl" placeholder="Team Name" />
      <UInputNumber :model-value="score" @update:model-value="onUpdateScore" size="xl" />
    </div>
    <USeparator />

    <!-- Main Game Controls -->
    <template v-if="questionType === 'main_game'">
      <div class="grid grid-cols-4 gap-2 place-items-center">
        <template v-if="bankPoints > 0">
          <!-- Strike Indicators -->
          <UIcon
            v-for="(active, i) in strikeIcons"
            :key="i"
            name="i-lucide-x"
            class="size-10"
            :class="{ 'text-red-500': active }"
          />

          <!-- Strike Adjust -->
          <div class="w-full h-full grid grid-cols-2 gap-2">
            <UButton
              @click="actions.onReduceStrike(team)"
              size="xs"
              variant="subtle"
              icon="i-lucide-minus"
              class="w-full h-full justify-center"
            />
            <UButton
              @click="actions.onAddStrike(team, false, true)"
              size="xs"
              variant="subtle"
              icon="i-lucide-plus"
              class="w-full h-full justify-center"
            />
          </div>

          <!-- Add Strike Button -->
          <UButton
            @click="actions.onAddStrike(team)"
            size="lg"
            color="error"
            class="col-span-3 w-full justify-center"
            label="Get Strike"
            :disabled="!canGetStrike"
          />

          <!-- Reset Strike -->
          <UButton
            @click="actions.onResetStrike(team)"
            size="lg"
            color="warning"
            class="w-full justify-center"
            label="Reset"
          />
        </template>
        <UButton v-else @click="actions.onAddStrike(team)" color="error" size="xl" class="col-span-4 w-full justify-center" label="Strike" :disabled="!canGetStrike" />

        <USeparator class="col-span-4" />

        <!-- Award Points -->
        <UButton
          @click="actions.onConfirmAward"
          size="xl"
          color="success"
          class="col-span-4 w-full justify-center"
          label="Get Points"
          :disabled="!canAward"
        />
      </div>
    </template>

    <!-- Top Survey Controls -->
    <template v-else-if="questionType === 'top_survey'">
      <div class="grid grid-cols-2 h-full gap-2">
        <UButton
          @click="actions.onConfirmAwardTopSurvey(team)"
          size="xl"
          color="primary"
          icon="i-lucide-check"
          class="w-full h-full justify-center"
          :disabled="!isActive || giftedPoints === team || strikes !== 0"
        />
        <UButton
          @click="actions.onAddStrike(team, true)"
          size="xl"
          color="error"
          icon="i-lucide-x"
          class="w-full h-full justify-center"
          :disabled="!isActive || giftedPoints === team || strikes !== 0"
        />
        <UButton
          @click="actions.onResetStrike(team)"
          size="sm"
          color="info"
          class="w-full justify-center col-span-2"
          label="Reset Strike"
        />
      </div>
    </template>

    <!-- Active Indicator Light -->
    <UIcon
      name="i-lucide-lightbulb"
      class="size-full -scale-1 transition-all duration-300"
      :class="[isActive ? 'animate-light-on text-amber-400 scale-100' : 'scale-75 opacity-50']"
    />
  </div>
</template>

<style scoped>
.animate-light-on {
  animation: lightTurnOn 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}
@keyframes lightTurnOn {
  0% { opacity: 0; transform: scale(0.85); filter: drop-shadow(0 0 0px rgba(250, 204, 21, 0)); }
  25% { opacity: 0.6; transform: scale(0.95); filter: drop-shadow(0 0 8px rgba(250, 204, 21, 0.5)); }
  45% { opacity: 0.3; transform: scale(0.95); filter: drop-shadow(0 0 2px rgba(250, 204, 21, 0.2)); }
  70% { opacity: 0.9; transform: scale(1); filter: drop-shadow(0 0 12px rgba(250, 204, 21, 0.7)); }
  100% { opacity: 1; transform: scale(1); filter: drop-shadow(0 0 16px rgba(250, 204, 21, 0.9)); }
}
</style>
