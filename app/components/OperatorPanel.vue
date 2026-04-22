<script lang="ts" setup>
import type { Answer, Question } from '~/types';
import { useFileDialog } from '@vueuse/core'

const fileName = ref<string>('');

const { files, open, reset, onCancel, onChange } = useFileDialog({
  accept: '.json,application/json',
  multiple: false,
  reset: true
})

onChange(async (files) => {
  const file = files?.[0];
  if (!file) return;

  try {
    // 1. Read file content
    const content = await file.text();

    // 2. Parse JSON
    const parsed: Question[] = JSON.parse(content);

    // 3. Validasi struktur dasar
    if (!Array.isArray(parsed)) {
      throw new Error('Format JSON harus berupa array');
    }

    // 4. Validasi setiap question memiliki field wajib
    const invalidQuestions = parsed.filter((q, idx) => {
      return !q.id || !q.type || !q.question || !Array.isArray(q.answers);
    });

    if (invalidQuestions.length > 0) {
      throw new Error(`Ada ${invalidQuestions.length} pertanyaan dengan format tidak valid`);
    }

    // 5. Validasi answers dalam setiap question
    for (const q of parsed) {
      const invalidAnswers = q.answers.filter((a, idx) => {
        return !a.id || typeof a.text !== 'string' || typeof a.points !== 'number';
      });
      if (invalidAnswers.length > 0) {
        throw new Error(`Question "${q.id}" memiliki jawaban dengan format tidak valid`);
      }
    }

    fileName.value = file.name;
    // 6. Load ke game state
    loadQuestionJson(parsed);

    console.log(getQuestions())

    // 7. Feedback sukses
    alert(`✅ Berhasil memuat ${parsed.length} pertanyaan!`);

  } catch (error: any) {
    console.error('Load question error:', error);
    alert(`❌ Gagal memuat file: ${error.message || 'Format file tidak valid'}`);
  } finally {
    // Reset file input agar bisa pilih file yang sama lagi
    reset();
  }
})

const {
  gameState,

  resetBuzzer,
  updateTeamName,
  updateTeamScore,
  manualSync,
  homeScreen,
  winnerScreen,
  playScreen,

  handleBuzz,

  revealAnswer,

  addStrike,
  reduceStrike,
  resetStrike,

  confirmAwardTopSurvey,
  confirmAward,

  selectRound,
  prevRound,
  nextRound,

  getQuestions,
  getCurrentQuestion,
  toggleVisibilityQuestion,
  loadQuestionJson
} = useGameMode();

const teamAName = computed({
  get: () => gameState.value.teamAName,
  set: (value: string) => {
    updateTeamName('A', value);
  }
});

const teamAScore = computed({
  get: () => gameState.value.teamAScore,
  set: (value: number) => {
    updateTeamScore('A', value)
  }
})

const teamBName = computed({
  get: () => gameState.value.teamBName,
  set: (value: string) => {
    updateTeamName('B', value);
  }
});

const teamBScore = computed({
  get: () => gameState.value.teamBScore,
  set: (value: number) => {
    updateTeamScore('B', value)
  }
})

// ✅ SESUDAH (reactive - akses gameState langsung):
const questionOptions = computed(() => {
  // ✅ Akses gameState.value.questions untuk tracking reactivity
  const questions = gameState.value.questions;

  // Handle jika questions belum loaded
  if (!questions || !Array.isArray(questions)) return [];

  return questions.map(q => ({
    label: q.id,
    value: q.id
  }));
});

const questionValue = computed({
  get: () => questionOptions.value.find(q => q.value === gameState.value.currentQuestionId)?.value ?? undefined,
  set: (value) => { if (value) selectRound(value); }
})

onMounted(() => {
  manualSync();
})

// Helper
const getPingColor = (ms: number) => {
  if (ms < 1) return 'text-gray-400 bg-gray-900/40';
  if (ms < 50) return 'text-green-400 bg-green-900/40';
  if (ms < 150) return 'text-yellow-400 bg-yellow-900/40';
  return 'text-red-400 bg-red-900/40';
};

//----

const socket_connected = ref<boolean>(false);

const ping = ref<number>(0);

</script>

<template>
  <div class="min-h-screen bg-gray-800">
    <UContainer>
      <div class="flex flex-col gap-5 py-5">
        <div class="base-container text-white" hidden>
          <div>title</div>
          <div>connection</div>
        </div>

        <!-- STATUS -->
        <div class="base-container bg-gray-600 text-white p-4 rounded-lg" hidden>
          <div class="flex flex-col items-center justify-center">
            <span>Screen</span>
            <span>-</span>
          </div>
          <div class="flex flex-col items-center justify-center">
            <span>Active Team</span>
            <span class="uppercase">Team A</span>
          </div>
          <div class="flex flex-col items-center justify-center">
            <span>Strikes</span>
            <span>0/3</span>
          </div>
          <div class="flex flex-col items-center justify-center">
            <span>Bank Point</span>
            <span>0</span>
          </div>
        </div>

        <!-- TEAM CONTROL-->
        <div class="grid grid-cols-3 gap-4">
          <div class="flex flex-col gap-2 bg-gray-600 text-white p-4 rounded-lg">
            <div class="grid grid-cols-2 gap-2">
              <UInput v-model="teamAName" size="xl" />
              <UInputNumber v-model="teamAScore" size="xl" />
            </div>
            <USeparator />
            <div v-if="gameState.currentQuestionType === 'main_game'" class="grid grid-cols-4 gap-2 place-items-center">
              <UIcon name="i-lucide-x" class="size-10" :class="{ 'text-red-500': gameState.teamAStrikes >= 1 }" />
              <UIcon name="i-lucide-x" class="size-10" :class="{ 'text-red-500': gameState.teamAStrikes >= 2 }" />
              <UIcon name="i-lucide-x" class="size-10" :class="{ 'text-red-500': gameState.teamAStrikes >= 3 }" />
              <div class="w-full h-full grid grid-cols-2 gap-2">
                <UButton @click="reduceStrike('A')" size="xs" variant="subtle" icon="i-lucide-minus"
                  class="w-full h-full justify-center" />
                <UButton @click="addStrike('A', false, true)" size="xs" variant="subtle" icon="i-lucide-plus"
                  class="w-full h-full justify-center" />
              </div>
              <UButton @click="addStrike('A')" size="lg" color="error" class="col-span-3 w-full justify-center"
                label="Get Strike"
                :disabled="gameState.giftedPoints !== null || gameState.teamAStrikes >= 3 || gameState.playingTeam !== 'A' || gameState.activeTeam !== 'A'" />
              <UButton @click="resetStrike('A')" size="lg" color="warning" class="w-full justify-center"
                label="Reset" />
              <USeparator class="col-span-4" />
              <UButton @click="confirmAward" size="xl" color="success" class="col-span-4 w-full justify-center"
                label="Get Points"
                :disabled="
                  gameState.giftedPoints !== null ||
                  (gameState.teamAStrikes >= 3 && gameState.teamBStrikes === 0) ||
                  gameState.playingTeam !== 'A' ||
                  gameState.activeTeam !== 'A'
                " />
            </div>
            <div v-if="gameState.currentQuestionType === 'top_survey'" class="grid grid-cols-2 h-full gap-2">
              <UButton @click="confirmAwardTopSurvey('A')" size="xl" color="primary" icon="i-lucide-check"
                class="w-full h-full justify-center"
                :disabled="gameState.activeTeam !== 'A' || gameState.giftedPoints === 'A' || gameState.teamAStrikes !== 0" />
              <UButton @click="addStrike('A', true)" size="xl" color="error" icon="i-lucide-x"
                class="w-full h-full justify-center"
                :disabled="gameState.activeTeam !== 'A' || gameState.giftedPoints === 'A' || gameState.teamAStrikes !== 0" />
              <UButton @click="resetStrike('A')" size="sm" color="info" class="w-full justify-center col-span-2"
                label="Reset Strike" />
            </div>
            <UIcon name="i-lucide-lightbulb" class="size-full -scale-1"
              :class="[gameState.activeTeam === 'A' ? 'animate-light-on text-amber-400 scale-100' : 'scale-75']" />
          </div>

          <div class="flex flex-col gap-4">
            <div class="grid grid-cols-5 gap-2 bg-gray-600 text-white p-4 rounded-lg">
              <!-- <div class="col-span-5">
                <UFileUpload
                  v-model="file_upload"
                  label="Upload question set here"
                  layout="list"
                  position="inside"
                />
              </div> -->
              <div class="col-span-5 flex justify-between items-center align-middle">
                <span class="text-white/50">{{ fileName.length > 0 ? fileName : '(Default)' }}</span>
                <UButton @click="open()" size="xs" color="info" label="Load Question Set" />
              </div>
              <USeparator class="col-span-5" />
              <UButton @click="prevRound" icon="i-lucide-chevron-left" class="col-span-1 w-full justify-center"
                :disabled="gameState.currentQuestionIndex < 1" />
              <UFieldGroup class="col-span-3">
                <USelect class="w-full" v-model="questionValue" :items="questionOptions" value-attribute="value"
                  option-attribute="label" />
                <UButton @click="playScreen" icon="i-lucide-play" :disabled="gameState.phase === 'playing' || !gameState.currentQuestionId"/>
              </UFieldGroup>

              <UButton @click="nextRound" icon="i-lucide-chevron-right" class="col-span-1 w-full justify-center"
                :disabled="gameState.currentQuestionIndex === getQuestions().length - 1" />
              <div class="col-span-4 w-full flex flex-col gap-2">
                <UButton @click="homeScreen" size="xs" color="info" class="w-full justify-center" label="Home Screen" />
                <UButton @click="winnerScreen" size="xs" color="info" class="w-full justify-center"
                  label="Winner Screen" />
              </div>
              <UButton @click="manualSync" size="xs" color="info" class="w-full h-full justify-center" label="Sync" />
              <USeparator class="col-span-5" />
              <div class="col-span-5 flex gap-5">
                <div class="flex-1 flex flex-col gap-2">
                  <span class="text-xs text-center">Title Music</span>
                  <div class="flex gap-2">
                    <UButton icon="i-lucide-play" size="xs" class="flex-1 w-full justify-center" />
                    <UButton icon="i-lucide-pause" color="error" size="xs" class="flex-1 w-full justify-center"
                      disabled />
                  </div>
                </div>
                <div class="flex-1 flex flex-col gap-2">
                  <span class="text-xs text-center">Guest Music</span>
                  <div class="flex gap-2">
                    <UButton icon="i-lucide-play" size="xs" class="flex-1 w-full justify-center" />
                    <UButton icon="i-lucide-pause" color="error" size="xs" class="flex-1 w-full justify-center"
                      disabled />
                  </div>
                </div>
              </div>
            </div>
            <div class="flex flex-col gap-2 bg-gray-600 text-white p-4 rounded-lg">
              <span class="font-bold text-2xl text-center">{{ (getCurrentQuestion()?.id ?? '-') + " (" +
                (getCurrentQuestion()?.type ?? '-') + ")" }}</span>
              <USeparator />
              <div class="flex flex-col gap-2 bg-green-500 p-4 rounded-lg">
                <div class="flex items-center justify-center align-center gap-2">
                  <span class="font-bold text-center">{{ gameState.currentQuestionType === 'main_game' ? 'Bank' : '' }}
                    Points</span>
                  <span>(x{{ gameState.currentMultiplier }})</span>
                </div>
                <span class="font-bold text-5xl text-center">{{ gameState.accumulatedPoints }}</span>
              </div>
            </div>
          </div>

          <div class="flex flex-col gap-2 bg-gray-600 text-white p-4 rounded-lg">
            <div class="grid grid-cols-2 gap-2">
              <UInput v-model="teamBName" size="xl" />
              <UInputNumber v-model="teamBScore" size="xl" />
            </div>
            <USeparator />
            <div v-if="gameState.currentQuestionType === 'main_game'" class="grid grid-cols-4 gap-2 place-items-center">
              <UIcon name="i-lucide-x" class="size-10" :class="{ 'text-red-500': gameState.teamBStrikes >= 1 }" />
              <UIcon name="i-lucide-x" class="size-10" :class="{ 'text-red-500': gameState.teamBStrikes >= 2 }" />
              <UIcon name="i-lucide-x" class="size-10" :class="{ 'text-red-500': gameState.teamBStrikes >= 3 }" />
              <div class="w-full h-full grid grid-cols-2 gap-2">
                <UButton @click="reduceStrike('B')" size="xs" variant="subtle" icon="i-lucide-minus"
                  class="w-full h-full justify-center" />
                <UButton @click="addStrike('B', false, true)" size="xs" variant="subtle" icon="i-lucide-plus"
                  class="w-full h-full justify-center" />
              </div>
              <UButton @click="addStrike('B')" size="lg" color="error" class="col-span-3 w-full justify-center"
                label="Get Strike"
                :disabled="gameState.giftedPoints !== null || gameState.teamBStrikes >= 3 || gameState.playingTeam !== 'B' || gameState.activeTeam !== 'B'" />
              <UButton @click="resetStrike('B')" size="lg" color="warning" class="w-full justify-center"
                label="Reset" />
              <USeparator class="col-span-4" />
              <UButton @click="confirmAward" size="xl" color="success" class="col-span-4 w-full justify-center"
                label="Get Points"
                :disabled="
                  gameState.giftedPoints !== null ||
                  (gameState.teamBStrikes >= 3 && gameState.teamAStrikes === 0) ||
                  gameState.playingTeam !== 'B' ||
                  gameState.activeTeam !== 'B'
                " />
            </div>
            <div v-if="gameState.currentQuestionType === 'top_survey'" class="grid grid-cols-2 h-full gap-2">
              <UButton @click="confirmAwardTopSurvey('B')" size="xl" color="primary" icon="i-lucide-check"
                class="w-full h-full justify-center"
                :disabled="gameState.activeTeam !== 'B' || gameState.giftedPoints === 'B' || gameState.teamBStrikes !== 0" />
              <UButton @click="addStrike('B', true)" size="xl" color="error" icon="i-lucide-x"
                class="w-full h-full justify-center"
                :disabled="gameState.activeTeam !== 'B' || gameState.giftedPoints === 'B' || gameState.teamBStrikes !== 0" />
              <UButton @click="resetStrike('B')" size="sm" color="info" class="w-full justify-center col-span-2"
                label="Reset Strike" />
            </div>
            <UIcon name="i-lucide-lightbulb" class="size-full -scale-1"
              :class="[gameState.activeTeam === 'B' ? 'animate-light-on text-amber-400 scale-100' : 'scale-75']" />
          </div>

        </div>

        <div class="grid grid-cols-3 gap-4">
          <div v-if="gameState.currentQuestionType === 'main_game'"
            class="col-span-2 flex flex-col gap-2 bg-gray-600 text-white p-4 rounded-lg">
            <div class="flex flex-col gap-2 bg-gray-400/50 text-white p-4 rounded-lg">
              <div class="flex justify-between">
                <span class="text-sm">Question :</span>
                <UButton @click="toggleVisibilityQuestion" size="xs" variant="subtle" icon="i-lucide-eye" />
              </div>
              <span class="text-lg text-amber-300">{{ (getCurrentQuestion() as Question).question }}</span>
            </div>
            <div name="answer" class="grid grid-rows-3 grid-flow-col auto-rows-fr gap-2">
              <UButton v-for="answer in (getCurrentQuestion()?.answers as Answer[])" :key="answer.id"
                @click="revealAnswer(answer.id)" :variant="answer.revealed ? 'solid' : 'soft'" size="xl"
                class="flex justify-between uppercase" :class="{ 'bg-gray-500 text-white': !answer.revealed }">
                <span class="text-lg font-bold">{{ answer.text }}</span>
                <span class="text-lg font-bold">{{ answer.points }}</span>
              </UButton>
              <!-- <div v-for="answer in (getCurrentQuestion()?.answers as Answer[])" :key="answer.id" class="flex justify-between text-white text-lg font-bold p-3 rounded-lg uppercase" :class="[ answer.revealed ? 'bg-green-500' : 'bg-gray-500' ]">
                <span>{{ answer.text }}</span>
                <span>{{ answer.points }}</span>
              </div> -->
            </div>
          </div>

          <div v-if="gameState.currentQuestionType === 'top_survey'"
            class="col-span-2 flex flex-col gap-2 bg-gray-600 text-white p-4 rounded-lg">
            <div class="flex flex-col gap-2 bg-gray-400/50 text-white p-4 rounded-lg">
              <div class="flex justify-between">
                <span class="text-sm">Question :</span>
                <UButton @click="toggleVisibilityQuestion" size="xs" variant="subtle" icon="i-lucide-eye" />
              </div>
              <span class="text-lg text-amber-300">{{ (getCurrentQuestion() as Question).question }}</span>
            </div>
            <div name="answer" class="flex gap-2 h-full w-full">
              <div v-if="(getCurrentQuestion() as Question).answers[0]"
                class="flex-1 flex justify-between items-center bg-green-900/50 font-bold text-lg w-full h-full p-3 rounded-lg uppercase">
                <span>{{ (getCurrentQuestion() as Question).answers[0]?.text }}</span>
                <span>{{ (getCurrentQuestion() as Question).answers[0]?.points }}</span>
              </div>
              <div v-if="(getCurrentQuestion()?.answers as Answer[]).length > 1" class="flex-1 flex flex-col gap-1">
                <div v-for="answer in (getCurrentQuestion()?.answers as Answer[]).slice(1)" :key="answer.id"
                  class="flex justify-between bg-gray-500 text-white text-xs font-bold p-2 rounded-lg uppercase">
                  <span>{{ answer.text }}</span>
                  <span>{{ answer.points }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="flex flex-col gap-4 bg-gray-600 text-white p-4 rounded-lg">
            <div class="flex justify-between gap-2">
              <div class="flex items-center gap-2 px-4 py-2 rounded-lg"
                :class="[socket_connected ? 'bg-green-900/50 text-green-300' : 'bg-red-900/50 text-red-300']">
                <UIcon :name="socket_connected ? 'i-lucide-wifi' : 'i-lucide-wifi-off'" class="size-5" />
                <span class="font-bold">{{ socket_connected ? 'Connected' : 'Disconnected' }}</span>
              </div>
              <div class="flex items-center gap-2 px-4 py-2 rounded-lg" :class="getPingColor(ping)">
                <span>{{ ping }}ms</span>
              </div>
            </div>
            <UButton @click="resetBuzzer" size="xl" color="success" class="col-span-3 w-full justify-center"
              label="Reset Buzzer" />
            <div class="flex h-full">
              <div class="flex-1 flex flex-col h-full gap-4">
                <UButton @click="handleBuzz('A')" size="xl" color="success" class="w-full h-full justify-center"
                  :label="teamAName + ' Buzzer'" />
                <UButton @click="handleBuzz('A', true)" size="xl" color="success" class="w-full justify-center"
                  :label="teamAName + ' Buzzer'" />
              </div>
              <div class="flex-none h-full">
                <USeparator orientation="vertical" class="h-full px-2" />
              </div>
              <div class="flex-1 flex flex-col h-full gap-4">
                <UButton @click="handleBuzz('B')" size="xl" color="success" class="w-full h-full justify-center"
                  :label="teamBName + ' Buzzer'" />
                <UButton @click="handleBuzz('B', true)" size="xl" color="success" class="w-full justify-center"
                  :label="teamBName + ' Buzzer'" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </UContainer>
  </div>
</template>

<style scoped>
@reference "tailwindcss";

.base-container {
  @apply flex justify-between items-center
}

/* Tambahkan di <style scoped> */
.animate-light-on {
  /* Jalankan sekali, lalu berhenti di frame terakhir (tetap menyala) */
  animation: lightTurnOn 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}

@keyframes lightTurnOn {
  0% {
    opacity: 0;
    transform: scale(0.85);
    filter: drop-shadow(0 0 0px rgba(250, 204, 21, 0));
  }

  25% {
    opacity: 0.6;
    transform: scale(0.95);
    filter: drop-shadow(0 0 8px rgba(250, 204, 21, 0.5));
  }

  45% {
    opacity: 0.3;
    /* Efek flicker/redup sebentar */
    transform: scale(0.95);
    filter: drop-shadow(0 0 2px rgba(250, 204, 21, 0.2));
  }

  70% {
    opacity: 0.9;
    transform: scale(1);
    filter: drop-shadow(0 0 12px rgba(250, 204, 21, 0.7));
  }

  100% {
    opacity: 1;
    transform: scale(1);
    filter: drop-shadow(0 0 16px rgba(250, 204, 21, 0.9));
  }
}
</style>
