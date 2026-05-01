<script lang="ts" setup>
import { computed, onMounted } from 'vue'
import { useMagicKeys, whenever } from '@vueuse/core'

// Sub-components
import TeamControlPanel from './controls/TeamControlPanel.vue'
import CenterControlPanel from './controls/CenterControlPanel.vue'
import GameBoardPanel from './controls/GameBoardPanel.vue'
import BuzzerPanel from './controls/BuzzerPanel.vue'
import type Webamp from 'webamp'

// ─────────────────────────────────────────────
// INIT COMPOSABLES
// ─────────────────────────────────────────────
const gameSync = useGameSync()
const { gameState, setMode, ...gameActions } = gameSync
const webampRef = useTemplateRef('child')
const { ctrl, shift, alt, m } = useMagicKeys()

const isWebampReady = ref<boolean>(false)
const toggleWebamp = ref<boolean>(false)

let webamp: Webamp

// Set mode untuk operator
setMode('operator')

const wsManager = useWebSocketManager({
  onBuzzer: (team) => operatorActions.onBuzz(team),
  onReset: () => operatorActions.onResetBuzzer(),
})

const questionLoader = useQuestionLoader((questions) => {
  gameActions.loadQuestionJson?.(questions)
  // Optional: show toast/notification here
})

const operatorActions = useOperatorActions({
  gameSync,
  wsManager,
})

// ─────────────────────────────────────────────
// TEAM BINDINGS (v-model helpers)
// ─────────────────────────────────────────────
const createTeamBinding = <K extends keyof GameState>(
  key: K,
  team: 'A' | 'B',
  updateFn: (t: 'A' | 'B', v: any) => void
) => computed({
  get: () => gameState.value?.[key],
  set: (value: any) => updateFn(team, value)
})

const teamAName = createTeamBinding('teamAName', 'A', gameActions.updateTeamName)
const teamAScore = createTeamBinding('teamAScore', 'A', gameActions.updateTeamScore)
const teamBName = createTeamBinding('teamBName', 'B', gameActions.updateTeamName)
const teamBScore = createTeamBinding('teamBScore', 'B', gameActions.updateTeamScore)

// ─────────────────────────────────────────────
// LIFECYCLE
// ─────────────────────────────────────────────
onMounted(async () => {
  gameActions.manualSync?.()
  wsManager.connect()

  const { default: Webamp } = await import('webamp')

  if (!Webamp.browserIsSupported()) {
    alert("Webamp not supported")
    return
  }
  webamp = new Webamp({
    initialTracks: [
      {
        metaData: { artist: "AKW", title: "Title" },
        url: "/title.mp3",
      },
      {
        metaData: { artist: "AKW", title: "Entrance" },
        url: "/entrance.mp3",
      },
      {
        metaData: { artist: "AKW", title: "Entrance 2" },
        url: "/entrance-2.mp3",
      },
    ],
  })
  await webamp.renderWhenReady(webampRef.value!)
  webamp.onClose(() => toggleWebamp.value = false)
  webamp.close();

  isWebampReady.value = true;
})

watchEffect(() => {
  if (alt?.value && m?.value && isWebampReady.value) {
    toggleWebamp.value = !toggleWebamp.value

    if (toggleWebamp.value)
      webamp.reopen()
    else
      webamp.close()

    console.log('SHORTCUT PRESSED', !toggleWebamp.value ? 'MINIMIZE_WINAMP' : 'OPEN_WINAMP')
  }
})
</script>

<template>
  <div ref="child" hidden></div>
  <div class="min-h-screen bg-gray-800">
    <UContainer>
      <div class="flex flex-col gap-5 py-5">

        <!-- TEAM CONTROLS ROW -->
        <div class="grid grid-cols-3 gap-4">

          <!-- Team A -->
          <TeamControlPanel
            team="A"
            :name="teamAName!"
            :score="teamAScore!"
            :strikes="gameState?.teamAStrikes ?? 0"
            :is-active="gameState?.activeTeam === 'A'"
            :is-playing="gameState?.playingTeam === 'A'"
            :question-type="gameState?.currentQuestionType ?? 'main_game'"
            :gifted-points="gameState?.giftedPoints ?? null"
            :opponent-strikes="gameState?.teamBStrikes ?? 0"
            :question-owner="gameState?.questionOwner"
            :bank-points="gameState?.accumulatedPoints ?? 0"
            :actions="operatorActions"
            @update-name="(val) => teamAName = val"
            @update-score="(val) => teamAScore = val"
          />

          <!-- Center Controls -->
          <CenterControlPanel
            :game-state="gameState!"
            :file-name="questionLoader.fileName.value"
            :questions="gameActions.getQuestions?.() ?? []"
            @open-file="questionLoader.open"
            @prev-round="operatorActions.onPrevRound"
            @next-round="operatorActions.onNextRound"
            @select-round="operatorActions.onSelectRound"
            @play-screen="gameActions.playScreen"
            @home-screen="gameActions.homeScreen"
            @winner-screen="gameActions.winnerScreen"
            @manual-sync="gameActions.manualSync"
            @reset-game="gameActions.resetGame"
            @operate-audio="operatorActions.onOperateAudio"
          />

          <!-- Team B -->
          <TeamControlPanel
            team="B"
            :name="teamBName!"
            :score="teamBScore!"
            :strikes="gameState?.teamBStrikes ?? 0"
            :is-active="gameState?.activeTeam === 'B'"
            :is-playing="gameState?.playingTeam === 'B'"
            :question-type="gameState?.currentQuestionType ?? 'main_game'"
            :gifted-points="gameState?.giftedPoints ?? null"
            :opponent-strikes="gameState?.teamAStrikes ?? 0"
            :question-owner="gameState?.questionOwner"
            :bank-points="gameState?.accumulatedPoints ?? 0"
            :actions="operatorActions"
            @update-name="(val) => teamBName = val"
            @update-score="(val) => teamBScore = val"
          />
        </div>

        <!-- GAME BOARD + BUZZER ROW -->
        <div class="grid grid-cols-3 gap-4">

          <!-- Game Board (Question + Answers) -->
          <GameBoardPanel
            :question="gameActions.getCurrentQuestion?.()"
            :question-type="gameState?.currentQuestionType ?? 'main_game'"
            @reveal-answer="operatorActions.onRevealAnswer"
            @toggle-visibility="gameActions.toggleVisibilityQuestion"
          />

          <!-- Buzzer & Connection Panel -->
          <BuzzerPanel
            :ws-status="wsManager.status.value"
            :ping="wsManager.ping.value"
            :active-team="gameState?.buzzerPressed!"
            :team-a-name="teamAName!"
            :team-b-name="teamBName!"
            @reconnect="wsManager.reconnect"
            @buzz="operatorActions.onBuzz"
            @reset-buzzer="operatorActions.onResetBuzzer"
            @toggle-debug="gameActions.toggleDebug"
            @switch-buzz="operatorActions.onSwitchBuzz"
          />
        </div>

      </div>
    </UContainer>
  </div>
</template>
