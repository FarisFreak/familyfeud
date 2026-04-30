<script setup lang="ts">
import { computed } from 'vue'
import type { GameState } from '~/services/gameSync'
import FlashOverlay from '../ui/FlashOverlay.vue'
import BigMistakeOverlay from '../ui/BigMistakeOverlay.vue'
import MainGameBoard from '../boards/MainGameBoard.vue'
import TopSurveyBoard from '../boards/TopSurveyBoard.vue'
import TeamFooter from '../ui/TeamFooter.vue'
import type { Question } from '~/types'

const props = defineProps<{
  state: GameState
  currentQuestion: Question | null | undefined
  // Visual feedback props
  showBigMistake: boolean
  showBigCorrect: boolean
  flashMistake: boolean
  flashCorrect: boolean
  isSwitchControl_MG: boolean
}>()

const isMainGame = computed(() => props.state.currentQuestionType === 'main_game')
</script>

<template>
  <div class="relative flex flex-col items-center h-screen w-screen overflow-hidden bg-[#0A0F2C]">

    <!-- Background Effects -->
    <FlashOverlay
      :flash-correct="flashCorrect"
      :flash-mistake="flashMistake"
      :show-background="true"
    />

    <!-- Big Mistake Overlay (Main Game Only) -->
    <BigMistakeOverlay
      :show="showBigMistake"
      :active-team="state.activeTeam"
      :team-a-strikes="state.teamAStrikes"
      :team-b-strikes="state.teamBStrikes"
      :is-switch-control="isSwitchControl_MG"
      :question-type="state.currentQuestionType!"
    />

    <!-- Content -->
    <div class="relative z-10 flex flex-col items-center h-full w-full">

      <!-- Game Board -->
      <MainGameBoard
        v-if="isMainGame"
        :state="state"
        :current-question="currentQuestion"
      />
      <TopSurveyBoard
        v-else-if="state.currentQuestionType === 'top_survey'"
        :state="state"
        :current-question="currentQuestion"
        :show-big-mistake="showBigMistake"
        :show-big-correct="showBigCorrect"
      />

      <!-- Team Footers -->
      <section
        class="flex-none flex items-end justify-between w-full pb-[0.5cqw] pt-[1cqw] px-[10cqw]"
      >
        <TeamFooter
          team-id="A"
          :name="state.teamAName"
          :score="state.teamAScore"
          :strikes="state.teamAStrikes"
          :is-active="state.activeTeam === 'A'"
          :is-eliminated="state.teamAStrikes >= 3"
          :question-owner="state.questionOwner"
          :opponent-strikes="state.teamBStrikes"
          :question-type="state.currentQuestionType!"
          :bank-points="state.accumulatedPoints"
        />
        <TeamFooter
          team-id="B"
          :name="state.teamBName"
          :score="state.teamBScore"
          :strikes="state.teamBStrikes"
          :is-active="state.activeTeam === 'B'"
          :is-eliminated="state.teamBStrikes >= 3"
          :question-owner="state.questionOwner"
          :opponent-strikes="state.teamAStrikes"
          :question-type="state.currentQuestionType!"
          :bank-points="state.accumulatedPoints"
        />
      </section>
    </div>
  </div>
</template>
