<script lang="ts" setup>
import { ref, onMounted, onUnmounted, watch, computed } from 'vue';
import { gameSyncService, type GameState } from '~/services/gameSync';
import type { GameType, OperatorAction } from '~/types';

// ─────────────────────────────────────────────
// 1. STATE & REFS
// ─────────────────────────────────────────────
const projectorState = ref<GameState | null>(null);

// Indicator States (Visual Feedback)
const showBigMistake = ref(false);
const showBigCorrect = ref(false);
const flashMistake = ref(false);
const flashCorrect = ref(false);
const isSwitchControl_MG = ref(false);

// Timer References (untuk cleanup)
let strikeResetTimer: ReturnType<typeof setTimeout> | null = null;
let flashTimeout: ReturnType<typeof setTimeout> | null = null;
let unsubscribeState: (() => void) | undefined;
let unsubscribeAction: (() => void) | undefined;
let confettiInterval: ReturnType<typeof setInterval> | null = null;

// ─────────────────────────────────────────────
// 2. HELPER FUNCTIONS (Visual & Audio)
// ─────────────────────────────────────────────
const triggerFlash = (type: 'correct' | 'mistake') => {
  if (flashTimeout) clearTimeout(flashTimeout);

  if (type === 'correct') {
    flashCorrect.value = true;
    flashMistake.value = false;
  } else {
    flashMistake.value = true;
    flashCorrect.value = false;
  }

  flashTimeout = setTimeout(() => {
    flashCorrect.value = false;
    flashMistake.value = false;
  }, 2500);
};

const playMistake = () => {
  showBigCorrect.value = false;
  showBigMistake.value = true;
  triggerFlash('mistake');
};

const playCorrect = () => {
  showBigMistake.value = false;
  showBigCorrect.value = true;
  triggerFlash('correct');
};

const resetIndicators = () => {
  showBigMistake.value = false;
  showBigCorrect.value = false;
  if (flashTimeout) clearTimeout(flashTimeout);
  flashMistake.value = false;
  flashCorrect.value = false;
};

const handleOperatorAction = (action: OperatorAction) => {
  switch (action.type){
    case 'PLAY_AUDIO_BUZZER':
      playMusic('buzzer.wav')
      break;
    case 'PLAY_AUDIO_REVEAL':
      playMusic('good-answer.mp3')
      break;
    case 'PLAY_AUDIO_REVEAL2':
      playMusic('fm-answer-reveal.mp3')
      break;
    case 'PLAY_AUDIO_CORRECT':
      playMusic('good-answer.mp3')
      break;
    case 'PLAY_AUDIO_INCORRECT':
      playMusic('wrong.mp3')
      break;
    default:
      console.warn('Unknown action type:', action.type);
  }
}

// ─────────────────────────────────────────────
// 3. WATCHER LOGIC (Core Game Logic)
// ─────────────────────────────────────────────
watch(projectorState, (newVal, oldVal) => {
  if (!newVal || !oldVal) return;

  // ── A. CORRECT ANSWER / POINTS AWARDED ──
  if (oldVal.giftedPoints === null && newVal.giftedPoints !== null && newVal.buzzerLocked) {
    playCorrect();
  }

  // ── B. QUESTION CHANGED ──
  if (newVal.currentQuestionId !== oldVal.currentQuestionId) {
    resetIndicators();
    if (strikeResetTimer) {
      clearTimeout(strikeResetTimer);
      strikeResetTimer = null;
    }
  }

  // ── C. PHASE CHANGE: WINNER CELEBRATION ──
  if (oldVal.phase !== 'winner' && newVal.phase === 'winner') {
    console.log('🏆 Game Over - Winner Phase');
    // Trigger confetti animation
    // startConfetti();
    // Optional: play victory sound
    // new Audio('/sounds/victory.mp3').play();
  }

  // ── D. STRIKE LOGIC (Mistake + Control Switch) ──
  const strikeAIncreased = newVal.teamAStrikes > (oldVal.teamAStrikes ?? 0);
  const strikeBIncreased = newVal.teamBStrikes > (oldVal.teamBStrikes ?? 0);

  if (strikeAIncreased || strikeBIncreased) {
    if (!newVal.muteStrike) playMistake();

    const strikingTeam = strikeAIncreased ? 'A' : 'B';
    const opponent = strikingTeam === 'A' ? 'B' : 'A';
    const opponentStrikes = opponent === 'A' ? newVal.teamAStrikes : newVal.teamBStrikes;

    const isSwitchControl =
      oldVal.activeTeam === strikingTeam &&
      newVal.activeTeam === opponent &&
      opponentStrikes === 0;

    const isControlNullified =
      oldVal.activeTeam === strikingTeam &&
      newVal.activeTeam === null &&
      opponentStrikes > 0;

    isSwitchControl_MG.value = isSwitchControl;

    if (isSwitchControl) {
      console.log(`🔄 Control switched: ${strikingTeam} ➡️ ${opponent}`);
    }

    if (isControlNullified) {
      console.log(`⚠️ Control nullified: Both teams struck (Steal Mode)`);
    }

    if (strikeResetTimer) clearTimeout(strikeResetTimer);

    strikeResetTimer = setTimeout(() => {
      const current = projectorState.value;
      const bothHaveStrikes = (current?.teamAStrikes ?? 0) > 0 && (current?.teamBStrikes ?? 0) > 0;

      if (!bothHaveStrikes || current?.currentQuestionType === 'main_game') {
        resetIndicators();
      }
      strikeResetTimer = null;
    }, 2500);
  }
}, { deep: false, immediate: false });

// ─────────────────────────────────────────────
// 4. LIFECYCLE HOOKS
// ─────────────────────────────────────────────
onMounted(() => {
  projectorState.value = gameSyncService.getCurrentState();

  unsubscribeState = gameSyncService.subscribeState((state: GameState) => {
    console.log('📺 Projector state update:', {
      teamAName: state.teamAName,
      activeTeam: state.activeTeam,
      strikes: `A:${state.teamAStrikes} B:${state.teamBStrikes}`,
      timestamp: new Date().toLocaleTimeString()
    });
    projectorState.value = state;
  });

  unsubscribeAction = gameSyncService.subscribeAction((action: OperatorAction) => {
    console.log('📺 Projector action update:', action);
    handleOperatorAction(action)
  })
});

onUnmounted(() => {
  if (unsubscribeState) unsubscribeState();
  if (unsubscribeAction) unsubscribeAction();
  if (strikeResetTimer) clearTimeout(strikeResetTimer);
  if (flashTimeout) clearTimeout(flashTimeout);
  if (confettiInterval) clearInterval(confettiInterval);
});

// ─────────────────────────────────────────────
// 5. WINNER PHASE HELPERS
// ─────────────────────────────────────────────
const winner = computed((): 'A' | 'B' | 'TIE' => {
  if (!projectorState.value) return 'TIE';
  if (projectorState.value.teamAScore > projectorState.value.teamBScore) return 'A';
  if (projectorState.value.teamBScore > projectorState.value.teamAScore) return 'B';
  return 'TIE';
});

const winnerName = computed(() => {
  if (!projectorState.value) return '';
  const w = winner.value;
  if (w === 'TIE') return 'SERI!';
  return w === 'A' ? projectorState.value.teamAName : projectorState.value.teamBName;
});

const startConfetti = () => {
  // Simple confetti effect using DOM manipulation
  const container = document.createElement('div');
  container.className = 'confetti-container fixed inset-0 pointer-events-none z-[9999] overflow-hidden';
  document.body.appendChild(container);

  const colors = ['#fbbf24', '#f59e0b', '#3b82f6', '#60a5fa', '#22c55e', '#ef4444'];

  for (let i = 0; i < 100; i++) {
    const confetti = document.createElement('div');
    confetti.className = 'confetti-piece absolute w-[0.5cqw] h-[1cqw] rounded-sm';
    confetti.style.left = `${Math.random() * 100}%`;
    confetti.style.top = '-10px';
    confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)] as string;
    confetti.style.animation = `confetti-fall ${2 + Math.random() * 3}s linear forwards`;
    confetti.style.animationDelay = `${Math.random() * 2}s`;
    confetti.style.transform = `rotate(${Math.random() * 360}deg)`;
    container.appendChild(confetti);
  }

  // Cleanup after animation
  setTimeout(() => {
    if (container.parentNode) {
      container.parentNode.removeChild(container);
    }
  }, 5000);
};

// ─────────────────────────────────────────────
// 6. TEMPLATE HELPERS
// ─────────────────────────────────────────────
const currentQuestion = computed(() => {
  if (!projectorState.value?.currentQuestionId) return null;
  return projectorState.value.questions?.find(q => q.id === projectorState.value!.currentQuestionId);
});

const playMusic = (track: string, volume: number = 1) => {
  const audio = new Audio(`/${track}`);
  audio.volume = volume;
  audio.play().catch(err => console.error('Play failed:', err));
};
</script>

<template>
  <!-- Loading State -->
  <div v-if="!projectorState"
    class="flex items-center justify-center h-screen w-screen bg-[#020617] text-white text-xl font-bold">
    Loading...
  </div>

  <template v-if="projectorState?.phase === 'idle'">
    <!-- 🔹 HOME SCREEN / IDLE PHASE -->
    <transition name="screen-fade" mode="out-in">
      <section v-if="projectorState?.phase === 'idle'"
        class="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#020617]">

        <!-- Animated Background Glow -->
        <div class="absolute inset-0 overflow-hidden pointer-events-none">
          <div
            class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[100vw] h-[100vh] bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.15)_0%,transparent_70%)] animate-pulse-slow">
          </div>
          <div
            class="absolute top-1/4 left-1/4 w-[40vw] h-[40vw] bg-yellow-500/5 rounded-full blur-[100px] animate-float-slow">
          </div>
          <div
            class="absolute bottom-1/4 right-1/4 w-[40vw] h-[40vw] bg-blue-500/5 rounded-full blur-[100px] animate-float-slow-reverse">
          </div>
        </div>

        <!-- Logo & Game Title -->
        <div class="relative z-10 flex flex-col items-center mb-[4cqw]">
          <div class="relative mb-[2cqw] animate-logo-float">
            <div class="absolute inset-0 bg-yellow-400/30 rounded-full blur-[30px] animate-pulse-glow"></div>
            <div
              class="relative w-[20cqw] h-[20cqw] flex items-center justify-center border-[0.4cqw] border-yellow-400 bg-gradient-to-br from-blue-800 via-blue-900 to-black rounded-full shadow-[0_0_50px_rgba(250,204,21,0.5),inset_0_0_30px_rgba(0,0,0,0.8)]">
              <span class="font-bebas text-yellow-300 text-[8cqw] [text-shadow:0_0_20px_rgba(250,204,21,1)]">FF</span>
            </div>
          </div>

          <h1
            class="font-bebas text-[5cqw] text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-yellow-400 to-yellow-600 uppercase tracking-widest leading-none drop-shadow-[0_5px_10px_rgba(0,0,0,0.9)] filter drop-shadow-[0_0_30px_rgba(250,204,21,0.6)] animate-title-glow">
            FAMILY FEUD
          </h1>
        </div>

        <!-- Teams Score Cards -->
        <div class="relative z-10 grid grid-cols-2 gap-[4cqw] w-full max-w-[80cqw] px-[4cqw]">

          <!-- Team A Card -->
          <div
            class="team-card group relative flex flex-col items-center p-[1cqw] border-[0.3cqw] border-yellow-400/50 bg-gradient-to-b from-blue-800/80 to-blue-950/90 rounded-[1.5cqw] shadow-[0_0_30px_rgba(59,130,246,0.3)] hover:shadow-[0_0_50px_rgba(250,204,21,0.5)] transition-all duration-500 animate-card-slide-left">
            <div
              class="absolute top-0 left-0 w-[2cqw] h-[2cqw] border-t-[0.2cqw] border-l-[0.2cqw] border-yellow-400 rounded-tl-[1cqw]">
            </div>
            <div
              class="absolute bottom-0 right-0 w-[2cqw] h-[2cqw] border-b-[0.2cqw] border-r-[0.2cqw] border-yellow-400 rounded-br-[1cqw]">
            </div>

            <div class="w-full text-center py-[0.3cqw] mb-[0.5cqw] border-b-[0.2cqw] border-yellow-400/30">
              <span
                class="font-oswald font-bold text-[2cqw] text-yellow-300 uppercase tracking-wider [text-shadow:2px_2px_4px_#000]">
                {{ projectorState.teamAName }}
              </span>
            </div>

            <div class="relative w-full flex items-center justify-center">
              <div class="absolute inset-0 bg-yellow-400/10 rounded-[1cqw] blur-[10px]"></div>
              <span
                class="relative font-bebas text-yellow-400 text-[6cqw] leading-none [text-shadow:0_0_20px_rgba(250,204,21,1),3px_5px_0px_#000]">
                {{ projectorState.teamAScore }}
              </span>
            </div>

            <div class="mt-[0.5cqw] flex items-center gap-[0.3cqw]">
              <div class="w-[0.5cqw] h-[0.5cqw] rounded-full bg-green-400 animate-ping-slow"></div>
              <span class="font-oswald text-[0.8cqw] text-green-300 uppercase">Ready</span>
            </div>
          </div>

          <!-- Team B Card -->
          <div
            class="team-card group relative flex flex-col items-center p-[1cqw] border-[0.3cqw] border-yellow-400/50 bg-gradient-to-b from-blue-800/80 to-blue-950/90 rounded-[1.5cqw] shadow-[0_0_30px_rgba(59,130,246,0.3)] hover:shadow-[0_0_50px_rgba(250,204,21,0.5)] transition-all duration-500 animate-card-slide-right">
            <div
              class="absolute top-0 right-0 w-[2cqw] h-[2cqw] border-t-[0.2cqw] border-r-[0.2cqw] border-yellow-400 rounded-tr-[1cqw]">
            </div>
            <div
              class="absolute bottom-0 left-0 w-[2cqw] h-[2cqw] border-b-[0.2cqw] border-l-[0.2cqw] border-yellow-400 rounded-bl-[1cqw]">
            </div>

            <div class="w-full text-center py-[0.3cqw] mb-[0.5cqw] border-b-[0.2cqw] border-yellow-400/30">
              <span
                class="font-oswald font-bold text-[2cqw] text-yellow-300 uppercase tracking-wider [text-shadow:2px_2px_4px_#000]">
                {{ projectorState.teamBName }}
              </span>
            </div>

            <div class="relative w-full flex items-center justify-center">
              <div class="absolute inset-0 bg-yellow-400/10 rounded-[1cqw] blur-[10px]"></div>
              <span
                class="relative font-bebas text-yellow-400 text-[6cqw] leading-none [text-shadow:0_0_20px_rgba(250,204,21,1),3px_5px_0px_#000]">
                {{ projectorState.teamBScore }}
              </span>
            </div>

            <div class="mt-[0.5cqw] flex items-center gap-[0.3cqw]">
              <div class="w-[0.5cqw] h-[0.5cqw] rounded-full bg-green-400 animate-ping-slow"></div>
              <span class="font-oswald text-[0.8cqw] text-green-300 uppercase">Ready</span>
            </div>
          </div>
        </div>

        <!-- Waiting Indicator -->
        <div class="relative z-10 mt-[4cqw] flex flex-col items-center animate-fade-in" style="animation-delay: 0.6s">
          <div class="flex items-center gap-[0.5cqw]">
            <div class="w-[0.4cqw] h-[0.4cqw] rounded-full bg-yellow-400 animate-bounce-dot"
              style="animation-delay: 0s"></div>
            <div class="w-[0.4cqw] h-[0.4cqw] rounded-full bg-yellow-400 animate-bounce-dot"
              style="animation-delay: 0.2s"></div>
            <div class="w-[0.4cqw] h-[0.4cqw] rounded-full bg-yellow-400 animate-bounce-dot"
              style="animation-delay: 0.4s"></div>
          </div>
          <span class="font-oswald text-[1.2cqw] text-blue-300 uppercase tracking-[0.2em] mt-[0.3cqw]">
            Waiting for game to start...
          </span>
        </div>

      </section>
    </transition>
  </template>

  <template v-else-if="projectorState?.phase === 'winner'">
    <!-- 🏆 WINNER PHASE -->
    <transition name="screen-fade" mode="out-in">
      <section class="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#020617] overflow-hidden">

        <!-- Celebration Background Effects -->
        <div class="absolute inset-0 overflow-hidden pointer-events-none">
          <!-- Golden radial burst -->
          <div
            class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150vw] h-[150vh] bg-[radial-gradient(circle_at_center,rgba(250,204,21,0.2)_0%,rgba(59,130,246,0.1)_30%,transparent_70%)] animate-pulse-slow">
          </div>
          <!-- Floating particles -->
          <div v-for="i in 20" :key="`particle-${i}`"
            class="absolute w-[1cqw] h-[1cqw] rounded-full bg-yellow-400/30 animate-float-particle" :style="{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${3 + Math.random() * 4}s`
            }"></div>
        </div>

        <!-- Trophy Icon -->
        <div class="relative z-10 mb-[2cqw] animate-trophy-bounce">
          <div class="absolute inset-0 bg-yellow-400/40 rounded-full blur-[40px] animate-pulse-glow"></div>
          <Icon name="i-lucide-trophy"
            class="w-[15cqw] h-[15cqw] text-yellow-400 drop-shadow-[0_0_30px_rgba(250,204,21,1)]" />
        </div>

        <!-- Winner Announcement -->
        <div class="relative z-10 text-center mb-[3cqw] animate-fade-in-up">
          <h1
            class="font-bebas text-[9cqw] text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-yellow-400 to-yellow-600 uppercase tracking-widest leading-none drop-shadow-[0_5px_15px_rgba(0,0,0,0.9)] filter drop-shadow-[0_0_40px_rgba(250,204,21,0.8)] animate-winner-glow">
            {{ winnerName }}
          </h1>
          <p class="font-oswald text-[2cqw] text-yellow-300 uppercase tracking-[0.2em] mt-[0.5cqw] animate-fade-in"
            style="animation-delay: 0.4s">
            {{ winner === 'TIE' ? 'SERI!' : 'MENANG!' }}
          </p>
        </div>

        <!-- Final Scores -->
        <div class="relative z-10 grid grid-cols-2 gap-[3cqw] w-full max-w-[70cqw] px-[4cqw] mb-[4cqw]">

          <!-- Team A Final Score -->
          <div
            class="winner-card relative flex flex-col items-center p-[1cqw] border-[0.3cqw] rounded-[1.5cqw] transition-all duration-500 animate-card-pop"
            :class="winner === 'A'
              ? 'border-yellow-400 bg-gradient-to-b from-yellow-500/20 to-yellow-900/30 shadow-[0_0_50px_rgba(250,204,21,0.6)] scale-105'
              : 'border-blue-400/50 bg-gradient-to-b from-blue-800/40 to-blue-950/50 shadow-[0_0_20px_rgba(59,130,246,0.3)]'">

            <div class="w-full text-center py-[0.3cqw] mb-[0.5cqw] border-b-[0.2cqw] border-yellow-400/30">
              <span class="font-oswald font-bold text-[2cqw] uppercase tracking-wider"
                :class="winner === 'A' ? 'text-yellow-300 [text-shadow:2px_2px_4px_#000]' : 'text-blue-300'">
                {{ projectorState.teamAName }}
              </span>
            </div>

            <div class="relative w-full flex items-center justify-center">
              <span class="font-bebas text-[7cqw] leading-none" :class="winner === 'A'
                ? 'text-yellow-400 [text-shadow:0_0_30px_rgba(250,204,21,1),4px_6px_0px_#000]'
                : 'text-blue-300 [text-shadow:2px_4px_0px_#000]'">
                {{ projectorState.teamAScore }}
              </span>
            </div>

            <!-- Winner Badge -->
            <div v-if="winner === 'A'"
              class="absolute -top-[1cqw] -right-[1cqw] w-[3cqw] h-[3cqw] flex items-center justify-center bg-yellow-400 rounded-full border-[0.2cqw] border-yellow-200 shadow-[0_0_20px_rgba(250,204,21,1)] animate-ping-slow">
              <Icon name="i-lucide-crown" class="w-[2cqw] h-[2cqw] text-yellow-900" />
            </div>
          </div>

          <!-- Team B Final Score -->
          <div
            class="winner-card relative flex flex-col items-center p-[1cqw] border-[0.3cqw] rounded-[1.5cqw] transition-all duration-500 animate-card-pop"
            :class="winner === 'B'
              ? 'border-yellow-400 bg-gradient-to-b from-yellow-500/20 to-yellow-900/30 shadow-[0_0_50px_rgba(250,204,21,0.6)] scale-105'
              : 'border-blue-400/50 bg-gradient-to-b from-blue-800/40 to-blue-950/50 shadow-[0_0_20px_rgba(59,130,246,0.3)]'"
            style="animation-delay: 0.2s">

            <div class="w-full text-center py-[0.3cqw] mb-[0.5cqw] border-b-[0.2cqw] border-yellow-400/30">
              <span class="font-oswald font-bold text-[2cqw] uppercase tracking-wider"
                :class="winner === 'B' ? 'text-yellow-300 [text-shadow:2px_2px_4px_#000]' : 'text-blue-300'">
                {{ projectorState.teamBName }}
              </span>
            </div>

            <div class="relative w-full flex items-center justify-center">
              <span class="font-bebas text-[7cqw] leading-none" :class="winner === 'B'
                ? 'text-yellow-400 [text-shadow:0_0_30px_rgba(250,204,21,1),4px_6px_0px_#000]'
                : 'text-blue-300 [text-shadow:2px_4px_0px_#000]'">
                {{ projectorState.teamBScore }}
              </span>
            </div>

            <!-- Winner Badge -->
            <div v-if="winner === 'B'"
              class="absolute -top-[1cqw] -right-[1cqw] w-[3cqw] h-[3cqw] flex items-center justify-center bg-yellow-400 rounded-full border-[0.2cqw] border-yellow-200 shadow-[0_0_20px_rgba(250,204,21,1)] animate-ping-slow">
              <Icon name="i-lucide-crown" class="w-[2cqw] h-[2cqw] text-yellow-900" />
            </div>
          </div>
        </div>

      </section>
    </transition>
  </template>

  <!-- Main Game Container (Playing Phase) -->
  <div v-else-if="projectorState?.phase === 'playing'"
    class="relative flex flex-col items-center h-screen w-screen overflow-hidden bg-[#020617]">

    <!-- ✨ BACKGROUND EFFECTS (Flash/Indicators) -->
    <div class="absolute inset-0 z-0 pointer-events-none overflow-hidden">
      <div
        class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90vw] h-[90vh] bg-blue-700/30 rounded-full blur-[100px] transition-opacity duration-700"
        :class="(flashMistake || flashCorrect) ? 'opacity-0' : 'opacity-100'"></div>

      <div class="absolute inset-0 transition-opacity duration-300 transform-gpu"
        :class="flashCorrect ? 'opacity-100 animate-pulse-green' : 'opacity-0'">
        <div
          class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120vw] h-[120vh] bg-[radial-gradient(circle_at_center,rgba(34,197,94,0.3)_0%,transparent_60%)]">
        </div>
        <div
          class="absolute top-[-20%] left-1/2 -translate-x-1/2 w-[80vw] h-[60vh] bg-green-500/40 blur-[100px] rounded-[100%]">
        </div>
        <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(20,83,45,0.8)_100%)]">
        </div>
      </div>

      <div class="absolute inset-0 transition-opacity duration-150 transform-gpu"
        :class="flashMistake ? 'opacity-100 animate-flash-red' : 'opacity-0'">
        <div
          class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120vw] h-[120vh] bg-[radial-gradient(circle_at_center,rgba(239,68,68,0.3)_0%,transparent_60%)]">
        </div>
        <div
          class="absolute top-[-20%] left-1/2 -translate-x-1/2 w-[80vw] h-[60vh] bg-red-600/50 blur-[100px] rounded-[100%]">
        </div>
        <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(127,29,29,0.9)_100%)]">
        </div>
      </div>

      <div class="absolute inset-0 marquee-bulbs transition-opacity duration-500"
        :class="(flashMistake || flashCorrect) ? 'opacity-20' : 'opacity-40'"></div>
      <div
        class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(2,6,23,0.95)_100%)] transition-opacity duration-500"
        :class="(flashMistake || flashCorrect) ? 'opacity-50' : 'opacity-100'"></div>
    </div>

    <!-- ❌ BIG MISTAKE OVERLAY (Main Game Only) -->
    <transition v-if="projectorState.currentQuestionType === 'main_game'" name="mistake-splash">
      <div v-if="showBigMistake"
        class="absolute inset-0 z-50 flex items-center justify-center gap-[1cqw] bg-black/60 backdrop-blur-sm">

        <template v-if="projectorState.activeTeam === 'A'">
          <div v-for="n in (!isSwitchControl_MG ? projectorState.teamAStrikes : projectorState.teamBStrikes)"
            :key="`mistake-${!isSwitchControl_MG ? 'a' : 'b'}-${n}`"
            class="flex items-center justify-center gap-[4cqw] px-[6cqw] py-[4cqw] border-[0.5cqw] border-red-600 bg-red-950/90 rounded-[2cqw] shadow-[0_0_100px_rgba(220,38,38,1)]">
            <span
              class="font-bebas text-red-500 font-extrabold text-[30cqw] leading-none [text-shadow:0_0_30px_#000,0_0_50px_rgba(220,38,38,1)] scale-[1.2] pt-[2cqw]">X</span>
          </div>
        </template>

        <template v-else-if="projectorState.activeTeam === 'B'">
          <div v-for="n in (!isSwitchControl_MG ? projectorState.teamBStrikes : projectorState.teamAStrikes)"
            :key="`mistake-${!isSwitchControl_MG ? 'b' : 'a'}-${n}`"
            class="flex items-center justify-center gap-[4cqw] px-[6cqw] py-[4cqw] border-[0.5cqw] border-red-600 bg-red-950/90 rounded-[2cqw] shadow-[0_0_100px_rgba(220,38,38,1)]">
            <span
              class="font-bebas text-red-500 font-extrabold text-[30cqw] leading-none [text-shadow:0_0_30px_#000,0_0_50px_rgba(220,38,38,1)] scale-[1.2] pt-[2cqw]">X</span>
          </div>
        </template>

      </div>
    </transition>

    <!-- 🎮 UI CONTENT -->
    <div class="relative z-10 flex flex-col items-center h-full w-full">

      <!-- HEADER (Hidden/Optional) -->
      <section name="header" class="flex-none flex items-start justify-center w-full min-h-[8cqw] py-[1cqw] z-10"
        hidden>
      </section>

      <!-- 🔹 MAIN GAME LAYOUT -->
      <section v-if="projectorState.currentQuestionType === 'main_game'"
        class="flex-1 flex flex-col gap-[0.5cqw] items-center justify-center w-full min-h-0">

        <div class="w-full overflow-hidden flex justify-center pb-[0.2cqw]"
          :class="projectorState.isQuestionVisible ? 'max-h-[6cqw] opacity-100' : 'max-h-0 opacity-0'"
          style="transition: max-height 0.5s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease;">
          <transition name="question" appear>
            <div v-if="projectorState.isQuestionVisible"
              class="relative w-fit min-w-[50cqw] max-w-[70cqw] mx-auto flex items-center justify-center">
              <div
                class="question-bg border-[0.2cqw] border-blue-400 bg-gradient-to-b from-blue-800 to-blue-950 rounded-full shadow-[0_0_15px_rgba(59,130,246,0.6),inset_0_0_20px_rgba(0,0,0,1)] overflow-hidden">
              </div>
              <div
                class="question-text relative z-10 px-[3cqw] py-[0.8cqw] flex items-center justify-center w-full min-h-[3.5cqw]">
                <p
                  class="font-oswald text-[2.2cqw] text-center text-yellow-300 font-bold tracking-wide uppercase leading-tight [text-shadow:2px_2px_4px_#000]">
                  {{ currentQuestion?.question }}
                </p>
              </div>
            </div>
          </transition>
        </div>

        <div class="flex flex-col gap-[0.5cqw] items-center justify-center w-full px-[14cqw]">
          <div
            class="font-bebas text-[2.8cqw] md:text-[3.5cqw] leading-none pt-[0.7cqw] pb-[0.2cqw] border-[0.3cqw] border-yellow-400 bg-blue-900 w-[9cqw] rounded-xl text-center text-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.5),inset_0_0_10px_rgba(250,204,21,0.3)] z-20 translate-y-[0.8cqw] mb-[-0.8cqw]">
            {{ projectorState.accumulatedPoints }}
          </div>

          <div
            class="relative p-[0.8cqw] rounded-[2cqw] bg-gradient-to-b from-yellow-300 via-yellow-500 to-yellow-600 shadow-[0_0_25px_rgba(0,0,0,0.8),inset_0_0_10px_rgba(255,255,255,0.5)] w-full">
            <div name="answers"
              class="bg-blue-950 rounded-[1.2cqw] grid grid-rows-4 grid-flow-col auto-rows-fr gap-[0.6cqw] p-[0.6cqw] w-full border-t-[0.2cqw] border-l-[0.2cqw] border-blue-800 border-b-[0.2cqw] border-r-[0.2cqw] border-blue-900 shadow-[inset_0_0_40px_rgba(0,0,0,0.5)]"
              :class="{ 'grid-cols-2': (currentQuestion?.answers.length ?? 0) > 4 }">

              <div v-for="(answer, index) in currentQuestion?.answers" :key="answer.id"
                class="flip-card w-full h-full aspect-[9/1]" :class="{ revealed: answer.revealed }">
                <div
                  class="rounded-md overflow-visible h-full border-t-[0.1cqw] border-l-[0.1cqw] border-blue-300/80 border-b-[0.1cqw] border-r-[0.1cqw] border-blue-900/90 shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                  <div class="flip-inner rounded-md shadow-[inset_0_0_12px_rgba(0,0,0,0.8)] h-full">
                    <div
                      class="flip-front bg-gradient-to-b from-blue-500 via-blue-600 to-blue-800 flex items-center justify-center h-full">
                      <div
                        class="relative w-[4.5cqw] h-[3cqw] flex items-center justify-center rounded-[50%] bg-gradient-to-b from-blue-700 to-blue-900 shadow-[inset_0_2px_5px_rgba(0,0,0,0.8),0_2px_3px_rgba(255,255,255,0.3)] border-[0.2cqw] border-blue-300">
                        <span
                          class="font-bebas text-white text-[2.4cqw] pt-[0.3cqw] [text-shadow:2px_2px_0px_rgba(0,0,0,0.8)]">{{
                            index + 1 }}</span>
                      </div>
                    </div>
                    <div
                      class="flip-back bg-gradient-to-b from-cyan-400 via-blue-500 to-blue-700 flex items-center justify-between w-full h-full divide-x-[0.2cqw] divide-blue-800">
                      <div
                        class="flex-1 flex items-center justify-start h-full pl-[1cqw] bg-gradient-to-b from-blue-600 via-blue-700 to-blue-800">
                        <span
                          class="font-oswald text-white font-bold text-[2.2cqw] tracking-wide uppercase [text-shadow:2px_2px_3px_#000] pt-[0.2cqw]">{{
                            answer.text }}</span>
                      </div>
                      <div
                        class="w-[5.5cqw] flex items-center justify-center h-full bg-gradient-to-b from-blue-500 to-blue-700">
                        <span
                          class="font-bebas text-yellow-400 text-[2.8cqw] [text-shadow:2px_2px_3px_#000] pt-[0.4cqw]">{{
                            answer.points }}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 🔹 TOP SURVEY LAYOUT -->
      <section v-if="projectorState.currentQuestionType === 'top_survey'"
        class="flex-1 flex flex-col gap-[2cqw] items-center justify-center w-full min-h-0">

        <div class="w-full shrink-0 overflow-hidden flex justify-center pb-[0.2cqw]"
          :class="projectorState.isQuestionVisible ? 'max-h-[12cqw] opacity-100' : 'max-h-0 opacity-0'"
          style="transition: max-height 0.5s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease;">
          <transition name="question" appear>
            <div v-if="projectorState.isQuestionVisible"
              class="relative w-fit min-w-[50cqw] max-w-[70cqw] mx-auto flex items-center justify-center">
              <div
                class="question-bg border-[0.2cqw] border-blue-400 bg-gradient-to-b from-blue-800 to-blue-950 rounded-full shadow-[0_0_15px_rgba(59,130,246,0.6),inset_0_0_20px_rgba(0,0,0,1)] overflow-hidden">
              </div>
              <div
                class="question-text relative z-10 px-[3cqw] py-[0.8cqw] flex items-center justify-center w-full min-h-[3.5cqw]">
                <p
                  class="font-oswald text-[2.2cqw] text-center text-yellow-300 font-bold tracking-wide uppercase leading-tight [text-shadow:2px_2px_4px_#000]">
                  {{ currentQuestion?.question }}
                </p>
              </div>
            </div>
          </transition>
        </div>

        <div class="flex flex-col shrink-0 items-center justify-center z-10 mt-[4cqw]">
          <div class="flex items-center justify-center w-[20cqw] h-[20cqw] shrink-0 aspect-square mb-[2cqw] relative">
            <div
              class="absolute inset-0 border-[0.4cqw] border-yellow-400 bg-gradient-to-b from-blue-700 via-blue-900 to-black rounded-full shadow-[0_0_50px_rgba(250,204,21,0.6),inset_0_0_40px_rgba(0,0,0,0.9)] overflow-hidden">
              <div
                class="absolute inset-x-0 top-0 h-[40%] bg-gradient-to-b from-white/30 to-transparent pointer-events-none rounded-t-full">
              </div>
              <div
                class="absolute inset-0 rounded-full shadow-[inset_0_0_20px_rgba(250,204,21,0.4)] pointer-events-none">
              </div>
            </div>

            <transition name="mistake-splash" mode="out-in">
              <div v-if="showBigMistake" key="mistake"
                class="relative z-10 flex items-center justify-center w-full h-full">
                <Icon name="i-lucide-x"
                  class="w-[18cqw] h-[18cqw] object-contain drop-shadow-[0_0_20px_rgba(220,38,38,1)]"
                  style="filter: brightness(0) saturate(100%) invert(29%) sepia(96%) saturate(1693%) hue-rotate(346deg) brightness(94%) contrast(97%);" />
              </div>
              <div v-else-if="showBigCorrect" key="correct"
                class="relative z-10 flex items-center justify-center w-full h-full">
                <Icon name="i-lucide-check"
                  class="w-[18cqw] h-[18cqw] object-contain drop-shadow-[0_0_20px_rgba(34,197,94,1)]"
                  style="filter: brightness(0) saturate(100%) invert(62%) sepia(98%) saturate(377%) hue-rotate(82deg) brightness(97%) contrast(86%);" />
              </div>
              <div v-else key="score" class="relative z-10 flex items-center justify-center w-full h-full">
                <span
                  class="font-bebas text-yellow-300 font-extrabold text-[12cqw] leading-none tracking-wider [text-shadow:3px_5px_10px_#000,0_0_30px_rgba(250,204,21,1)]">
                  {{ projectorState.accumulatedPoints }}
                </span>
              </div>
            </transition>
          </div>

          <h1
            class="font-bebas text-[7cqw] text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-yellow-400 to-yellow-600 uppercase tracking-widest leading-none drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)] filter drop-shadow-[0_0_15px_rgba(250,204,21,0.5)] transition-transform duration-300 ease-in-out origin-center"
            :class="projectorState.isQuestionVisible ? 'scale-[0.8]' : 'scale-100'">
            TOP SURVEY
          </h1>
        </div>
      </section>

      <!-- 🔹 FOOTER: TEAMS (Main Game) -->
      <section v-if="projectorState.currentQuestionType === 'main_game'"
        class="flex-none flex items-end justify-between w-full pb-[0.5cqw] pt-[1cqw] px-[10cqw]">

        <div name="team1" class="flex flex-col items-center w-[12cqw] transition-transform duration-300"
          :class="projectorState.activeTeam === 'A' ? 'scale-105 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]' : projectorState.teamAStrikes > 0 ? 'opacity-50 grayscale' : ''">
          <div class="flex items-center justify-center gap-[0.5cqw] w-full mb-[0.2cqw]">
            <!-- ✅ FIX: Steal mode - Tim A active, Tim B sudah out (3 strikes) -->
            <!-- Tim A hanya punya 1 kesempatan di steal mode → max 1 indicator -->
            <template v-if="projectorState.questionOwner === 'B' && projectorState.teamBStrikes >= 3">
              <div v-for="n in 1" :key="`strike-a-steal-${n}`"
                class="w-[2cqw] h-[2cqw] flex items-center justify-center rounded-sm transition-all duration-300"
                :class="projectorState.teamAStrikes >= n ? 'bg-red-600 shadow-[0_0_10px_rgba(220,38,38,0.8)] border-[0.1cqw] border-red-300' : 'bg-transparent border-[0.1cqw] border-white/20'">
                <span v-if="projectorState.teamAStrikes >= n"
                  class="font-bebas text-white text-[1.5cqw] leading-none pt-[0.2cqw] [text-shadow:1px_1px_2px_#000]">X</span>
              </div>
            </template>

            <!-- Normal play atau inactive: tampilkan 3 indicators -->
            <template v-else>
              <div v-for="n in 3" :key="`strike-a-${n}`"
                class="w-[2cqw] h-[2cqw] flex items-center justify-center rounded-sm transition-all duration-300"
                :class="projectorState.teamAStrikes >= n ? 'bg-red-600 shadow-[0_0_10px_rgba(220,38,38,0.8)] border-[0.1cqw] border-red-300' : 'bg-transparent border-[0.1cqw] border-white/20'">
                <span v-if="projectorState.teamAStrikes >= n"
                  class="font-bebas text-white text-[1.5cqw] leading-none pt-[0.2cqw] [text-shadow:1px_1px_2px_#000]">X</span>
              </div>
            </template>

          </div>
          <div
            class="w-full text-center py-[0.1cqw] border-t-[0.3cqw] border-x-[0.3cqw] rounded-t-lg transition-colors duration-300"
            :class="projectorState.activeTeam === 'A' ? 'bg-gradient-to-b from-yellow-300 to-yellow-500 border-yellow-200 shadow-[0_0_20px_rgba(250,204,21,0.6)]' : projectorState.teamAStrikes >= 3 ? 'bg-gradient-to-b from-gray-500 to-gray-700 border-gray-400 shadow-none' : 'bg-gradient-to-b from-blue-500 to-blue-800 border-blue-300 shadow-[0_0_10px_rgba(0,0,0,0.3)]'">
            <span class="font-oswald font-bold tracking-wider uppercase transition-all duration-300"
              :class="projectorState.activeTeam === 'A' ? 'text-black text-[1.6cqw] [text-shadow:none]' : 'text-white text-[1.4cqw] [text-shadow:2px_2px_3px_#000]'">{{
                projectorState.teamAName }}</span>
          </div>
          <div
            class="w-full h-[4cqw] border-[0.3cqw] rounded-lg rounded-t-none flex items-center justify-center relative overflow-hidden transition-all duration-300"
            :class="projectorState.activeTeam === 'A' ? 'bg-blue-900 border-yellow-300 shadow-[0_0_25px_rgba(250,204,21,0.6)]' : projectorState.teamAStrikes >= 3 ? 'bg-gray-900 border-gray-500 shadow-none' : 'bg-blue-950 border-blue-300 shadow-[0_0_15px_rgba(0,0,0,0.5)]'">
            <div class="absolute inset-0 pointer-events-none"
              :class="projectorState.activeTeam === 'A' ? 'bg-[radial-gradient(circle,rgba(250,204,21,0.2)_0%,transparent_70%)] animate-pulse' : 'bg-[linear-gradient(180deg,rgba(255,255,255,0.1)_0%,transparent_50%,rgba(0,0,0,0.3)_100%)]'">
            </div>
            <span class="font-bebas leading-none transition-all duration-300 pt-[0.5cqw]"
              :class="projectorState.activeTeam === 'A' ? 'text-yellow-400 text-[4cqw] [text-shadow:0_0_20px_rgba(250,204,21,1)]' : projectorState.teamAStrikes >= 3 ? 'text-gray-400 text-[3.5cqw]' : 'text-yellow-400 text-[3.5cqw] [text-shadow:0_0_10px_rgba(250,204,21,0.8)]'">{{
                projectorState.teamAScore }}</span>
          </div>
        </div>

        <div name="team2" class="flex flex-col items-center w-[12cqw] transition-transform duration-300"
          :class="projectorState.activeTeam === 'B' ? 'scale-105 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]' : projectorState.teamBStrikes > 0 ? 'opacity-50 grayscale' : ''">
          <div class="flex items-center justify-center gap-[0.5cqw] w-full mb-[0.2cqw]">
            <!-- ✅ FIX: Steal mode - Tim B active, Tim A sudah out (3 strikes) -->
            <!-- Tim B hanya punya 1 kesempatan di steal mode → max 1 indicator -->
            <template v-if="projectorState.questionOwner === 'A' && projectorState.teamAStrikes >= 3">
              <div v-for="n in 1" :key="`strike-b-steal-${n}`"
                class="w-[2cqw] h-[2cqw] flex items-center justify-center rounded-sm transition-all duration-300"
                :class="projectorState.teamBStrikes >= n ? 'bg-red-600 shadow-[0_0_10px_rgba(220,38,38,0.8)] border-[0.1cqw] border-red-300' : 'bg-transparent border-[0.1cqw] border-white/20'">
                <span v-if="projectorState.teamBStrikes >= n"
                  class="font-bebas text-white text-[1.5cqw] leading-none pt-[0.2cqw] [text-shadow:1px_1px_2px_#000]">X</span>
              </div>
            </template>

            <!-- Normal play atau inactive: tampilkan 3 indicators -->
            <template v-else>
              <div v-for="n in 3" :key="`strike-b-${n}`"
                class="w-[2cqw] h-[2cqw] flex items-center justify-center rounded-sm transition-all duration-300"
                :class="projectorState.teamBStrikes >= n ? 'bg-red-600 shadow-[0_0_10px_rgba(220,38,38,0.8)] border-[0.1cqw] border-red-300' : 'bg-transparent border-[0.1cqw] border-white/20'">
                <span v-if="projectorState.teamBStrikes >= n"
                  class="font-bebas text-white text-[1.5cqw] leading-none pt-[0.2cqw] [text-shadow:1px_1px_2px_#000]">X</span>
              </div>
            </template>

          </div>
          <div
            class="w-full text-center py-[0.1cqw] border-t-[0.3cqw] border-x-[0.3cqw] rounded-t-lg transition-colors duration-300"
            :class="projectorState.activeTeam === 'B' ? 'bg-gradient-to-b from-yellow-300 to-yellow-500 border-yellow-200 shadow-[0_0_20px_rgba(250,204,21,0.6)]' : projectorState.teamBStrikes >= 3 ? 'bg-gradient-to-b from-gray-500 to-gray-700 border-gray-400 shadow-none' : 'bg-gradient-to-b from-blue-500 to-blue-800 border-blue-300 shadow-[0_0_10px_rgba(0,0,0,0.3)]'">
            <span class="font-oswald font-bold tracking-wider uppercase transition-all duration-300"
              :class="projectorState.activeTeam === 'B' ? 'text-black text-[1.6cqw] [text-shadow:none]' : 'text-white text-[1.4cqw] [text-shadow:2px_2px_3px_#000]'">{{
                projectorState.teamBName }}</span>
          </div>
          <div
            class="w-full h-[4cqw] border-[0.3cqw] rounded-lg rounded-t-none flex items-center justify-center relative overflow-hidden transition-all duration-300"
            :class="projectorState.activeTeam === 'B' ? 'bg-blue-900 border-yellow-300 shadow-[0_0_25px_rgba(250,204,21,0.6)]' : projectorState.teamBStrikes >= 3 ? 'bg-gray-900 border-gray-500 shadow-none' : 'bg-blue-950 border-blue-300 shadow-[0_0_15px_rgba(0,0,0,0.5)]'">
            <div class="absolute inset-0 pointer-events-none"
              :class="projectorState.activeTeam === 'B' ? 'bg-[radial-gradient(circle,rgba(250,204,21,0.2)_0%,transparent_70%)] animate-pulse' : 'bg-[linear-gradient(180deg,rgba(255,255,255,0.1)_0%,transparent_50%,rgba(0,0,0,0.3)_100%)]'">
            </div>
            <span class="font-bebas leading-none transition-all duration-300 pt-[0.5cqw]"
              :class="projectorState.activeTeam === 'B' ? 'text-yellow-400 text-[4cqw] [text-shadow:0_0_20px_rgba(250,204,21,1)]' : projectorState.teamBStrikes >= 3 ? 'text-gray-400 text-[3.5cqw]' : 'text-yellow-400 text-[3.5cqw] [text-shadow:0_0_10px_rgba(250,204,21,0.8)]'">{{
                projectorState.teamBScore }}</span>
          </div>
        </div>
      </section>

      <!-- 🔹 FOOTER: TEAMS (Top Survey) -->
      <section v-if="projectorState.currentQuestionType === 'top_survey'"
        class="flex-none flex items-end justify-between w-full pb-[0.5cqw] pt-[1cqw] px-[10cqw]">

        <div name="team1" class="flex flex-col items-center w-[12cqw] transition-transform duration-300"
          :class="projectorState.activeTeam === 'A' ? 'scale-105 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]' : projectorState.teamAStrikes > 0 ? 'opacity-50 grayscale' : ''">
          <div
            class="w-full text-center py-[0.1cqw] border-t-[0.3cqw] border-x-[0.3cqw] rounded-t-lg transition-colors duration-300"
            :class="projectorState.activeTeam === 'A' ? 'bg-gradient-to-b from-yellow-300 to-yellow-500 border-yellow-200 shadow-[0_0_20px_rgba(250,204,21,0.6)]' : projectorState.teamAStrikes >= 3 ? 'bg-gradient-to-b from-gray-500 to-gray-700 border-gray-400 shadow-none' : 'bg-gradient-to-b from-blue-500 to-blue-800 border-blue-300 shadow-[0_0_10px_rgba(0,0,0,0.3)]'">
            <span class="font-oswald font-bold tracking-wider uppercase transition-all duration-300"
              :class="projectorState.activeTeam === 'A' ? 'text-black text-[1.6cqw] [text-shadow:none]' : 'text-white text-[1.4cqw] [text-shadow:2px_2px_3px_#000]'">{{
                projectorState.teamAName }}</span>
          </div>
          <div
            class="w-full h-[4cqw] border-[0.3cqw] rounded-lg rounded-t-none flex items-center justify-center relative overflow-hidden transition-all duration-300"
            :class="projectorState.activeTeam === 'A' ? 'bg-blue-900 border-yellow-300 shadow-[0_0_25px_rgba(250,204,21,0.6)]' : projectorState.teamAStrikes > 0 ? 'bg-gray-900 border-gray-500 shadow-none' : 'bg-blue-950 border-blue-300 shadow-[0_0_15px_rgba(0,0,0,0.5)]'">
            <div class="absolute inset-0 pointer-events-none"
              :class="projectorState.activeTeam === 'A' ? 'bg-[radial-gradient(circle,rgba(250,204,21,0.2)_0%,transparent_70%)] animate-pulse' : 'bg-[linear-gradient(180deg,rgba(255,255,255,0.1)_0%,transparent_50%,rgba(0,0,0,0.3)_100%)]'">
            </div>
            <span class="font-bebas leading-none transition-all duration-300 pt-[0.5cqw]"
              :class="projectorState.activeTeam === 'A' ? 'text-yellow-400 text-[4cqw] [text-shadow:0_0_20px_rgba(250,204,21,1)]' : projectorState.teamAStrikes > 0 ? 'text-gray-400 text-[3.5cqw]' : 'text-yellow-400 text-[3.5cqw] [text-shadow:0_0_10px_rgba(250,204,21,0.8)]'">{{
                projectorState.teamAScore }}</span>
          </div>
        </div>

        <div name="team2" class="flex flex-col items-center w-[12cqw] transition-transform duration-300"
          :class="projectorState.activeTeam === 'B' ? 'scale-105 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]' : projectorState.teamBStrikes > 0 ? 'opacity-50 grayscale' : ''">
          <div
            class="w-full text-center py-[0.1cqw] border-t-[0.3cqw] border-x-[0.3cqw] rounded-t-lg transition-colors duration-300"
            :class="projectorState.activeTeam === 'B' ? 'bg-gradient-to-b from-yellow-300 to-yellow-500 border-yellow-200 shadow-[0_0_20px_rgba(250,204,21,0.6)]' : projectorState.teamBStrikes >= 3 ? 'bg-gradient-to-b from-gray-500 to-gray-700 border-gray-400 shadow-none' : 'bg-gradient-to-b from-blue-500 to-blue-800 border-blue-300 shadow-[0_0_10px_rgba(0,0,0,0.3)]'">
            <span class="font-oswald font-bold tracking-wider uppercase transition-all duration-300"
              :class="projectorState.activeTeam === 'B' ? 'text-black text-[1.6cqw] [text-shadow:none]' : 'text-white text-[1.4cqw] [text-shadow:2px_2px_3px_#000]'">{{
                projectorState.teamBName }}</span>
          </div>
          <div
            class="w-full h-[4cqw] border-[0.3cqw] rounded-lg rounded-t-none flex items-center justify-center relative overflow-hidden transition-all duration-300"
            :class="projectorState.activeTeam === 'B' ? 'bg-blue-900 border-yellow-300 shadow-[0_0_25px_rgba(250,204,21,0.6)]' : projectorState.teamBStrikes > 0 ? 'bg-gray-900 border-gray-500 shadow-none' : 'bg-blue-950 border-blue-300 shadow-[0_0_15px_rgba(0,0,0,0.5)]'">
            <div class="absolute inset-0 pointer-events-none"
              :class="projectorState.activeTeam === 'B' ? 'bg-[radial-gradient(circle,rgba(250,204,21,0.2)_0%,transparent_70%)] animate-pulse' : 'bg-[linear-gradient(180deg,rgba(255,255,255,0.1)_0%,transparent_50%,rgba(0,0,0,0.3)_100%)]'">
            </div>
            <span class="font-bebas leading-none transition-all duration-300 pt-[0.5cqw]"
              :class="projectorState.activeTeam === 'B' ? 'text-yellow-400 text-[4cqw] [text-shadow:0_0_20px_rgba(250,204,21,1)]' : projectorState.teamBStrikes > 0 ? 'text-gray-400 text-[3.5cqw]' : 'text-yellow-400 text-[3.5cqw] [text-shadow:0_0_10px_rgba(250,204,21,0.8)]'">{{
                projectorState.teamBScore }}</span>
          </div>
        </div>
      </section>

    </div>
  </div>

  <!-- Debug Panel (Development Only) -->
  <div v-if="projectorState && projectorState.debug"
    class="fixed bottom-0 right-0 p-2 bg-black/80 text-white text-xs z-[100] max-h-[30vh] overflow-auto">
    <pre>{{ projectorState }}</pre>
  </div>
</template>

<style scoped>
/* ─────────────────────────────────────────────
   FONTS & BASE STYLES
   ───────────────────────────────────────────── */
@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Oswald:wght@500;700&display=swap');

.font-bebas {
  font-family: 'Bebas Neue', display;
  letter-spacing: 0.05em;
}

.font-oswald {
  font-family: 'Oswald', sans-serif;
}

.marquee-bulbs {
  background-image:
    radial-gradient(circle at center, rgba(255, 230, 150, 0.8) 0%, rgba(255, 200, 50, 0.3) 10%, transparent 25%),
    radial-gradient(circle at center, rgba(150, 200, 255, 0.6) 0%, rgba(50, 100, 255, 0.2) 10%, transparent 25%);
  background-size: 8vw 8vw;
  background-position: 0 0, 4vw 4vw;
  opacity: 0.4;
  animation: pulseBulbs 6s ease-in-out infinite alternate;
  transform: scale(1.1) perspective(1000px) rotateX(15deg);
  transform-origin: center top;
}

@keyframes pulseBulbs {
  0% {
    opacity: 0.2;
    filter: brightness(0.8);
  }

  100% {
    opacity: 0.5;
    filter: brightness(1.3) hue-rotate(10deg);
  }
}

/* ─────────────────────────────────────────────
   FLIP CARD ANIMATION
   ───────────────────────────────────────────── */
.flip-card {
  perspective: 1000px;
}

.flip-inner {
  position: relative;
  width: 100%;
  height: 100%;
  transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  transform-style: preserve-3d;
  transform-origin: center center;
  will-change: transform;
}

.flip-front,
.flip-back {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  border-radius: inherit;
}

.flip-front {
  transform: rotateX(0deg);
  z-index: 2;
}

.flip-back {
  transform: rotateX(180deg);
  z-index: 1;
}

.flip-card.revealed .flip-inner {
  transform: rotateX(-180deg);
}

/* ─────────────────────────────────────────────
   TRANSITIONS & ANIMATIONS
   ───────────────────────────────────────────── */
.screen-fade-enter-active,
.screen-fade-leave-active {
  transition: opacity 0.5s ease, transform 0.5s ease;
}

.screen-fade-enter-from {
  opacity: 0;
  transform: scale(0.98);
}

.screen-fade-leave-to {
  opacity: 0;
  transform: scale(1.02);
}

.mistake-splash-enter-active {
  animation: mistakePop 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.mistake-splash-leave-active {
  animation: mistakePop 0.3s ease-in reverse;
}

@keyframes mistakePop {
  0% {
    transform: scale(0.5);
    opacity: 0;
  }

  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.question-bg {
  position: absolute;
  inset: 0;
  transform: scaleX(1);
  opacity: 1;
  transform-origin: center;
  transition: transform 0.5s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}

.question-text {
  position: relative;
  z-index: 10;
  transform: translateY(0);
  opacity: 1;
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.question-enter-from .question-bg {
  transform: scaleX(0);
  opacity: 0;
}

.question-enter-from .question-text {
  transform: translateY(10px);
  opacity: 0;
}

.question-enter-active .question-text {
  transition-delay: 0.35s;
}

.question-leave-active {
  animation: testFade 0.5s ease;
}

@keyframes testFade {
  from {
    opacity: 1;
  }

  to {
    opacity: 0;
  }
}

@keyframes flashRed {

  0%,
  100% {
    opacity: 0.9;
  }

  50% {
    opacity: 0.5;
  }
}

.animate-flash-red {
  animation: flashRed 0.3s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

@keyframes pulseGreen {

  0%,
  100% {
    transform: scale(1);
    opacity: 1;
  }

  50% {
    transform: scale(1.02);
    opacity: 0.8;
  }
}

.animate-pulse-green {
  animation: pulseGreen 1.5s ease-in-out infinite;
}

/* ─────────────────────────────────────────────
   HOME SCREEN ANIMATIONS
   ───────────────────────────────────────────── */
@keyframes pulse-slow {

  0%,
  100% {
    opacity: 0.15;
    transform: translate(-50%, -50%) scale(1);
  }

  50% {
    opacity: 0.25;
    transform: translate(-50%, -50%) scale(1.05);
  }
}

.animate-pulse-slow {
  animation: pulse-slow 4s ease-in-out infinite;
}

@keyframes float-slow {

  0%,
  100% {
    transform: translate(0, 0);
  }

  50% {
    transform: translate(5%, 5%);
  }
}

.animate-float-slow {
  animation: float-slow 8s ease-in-out infinite;
}

.animate-float-slow-reverse {
  animation: float-slow 10s ease-in-out infinite reverse;
}

@keyframes logo-float {

  0%,
  100% {
    transform: translateY(0);
  }

  50% {
    transform: translateY(-1%);
  }
}

.animate-logo-float {
  animation: logo-float 3s ease-in-out infinite;
}

@keyframes pulse-glow {

  0%,
  100% {
    opacity: 0.3;
    transform: scale(1);
  }

  50% {
    opacity: 0.5;
    transform: scale(1.1);
  }
}

.animate-pulse-glow {
  animation: pulse-glow 2s ease-in-out infinite;
}

@keyframes title-glow {

  0%,
  100% {
    filter: drop-shadow(0 0 30px rgba(250, 204, 21, 0.6));
  }

  50% {
    filter: drop-shadow(0 0 50px rgba(250, 204, 21, 0.9));
  }
}

.animate-title-glow {
  animation: title-glow 3s ease-in-out infinite;
}

@keyframes fade-in-up {
  from {
    opacity: 0;
    transform: translateY(20px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fade-in-up {
  animation: fade-in-up 0.6s ease-out forwards;
  opacity: 0;
}

@keyframes card-slide-left {
  from {
    opacity: 0;
    transform: translateX(-30px);
  }

  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.animate-card-slide-left {
  animation: card-slide-left 0.5s ease-out forwards;
  animation-delay: 0.2s;
  opacity: 0;
}

@keyframes card-slide-right {
  from {
    opacity: 0;
    transform: translateX(30px);
  }

  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.animate-card-slide-right {
  animation: card-slide-right 0.5s ease-out forwards;
  animation-delay: 0.2s;
  opacity: 0;
}

@keyframes ping-slow {
  0% {
    transform: scale(1);
    opacity: 1;
  }

  70% {
    transform: scale(2);
    opacity: 0;
  }

  100% {
    transform: scale(1);
    opacity: 0;
  }
}

.animate-ping-slow {
  animation: ping-slow 2s cubic-bezier(0, 0, 0.2, 1) infinite;
}

@keyframes bounce-dot {

  0%,
  100% {
    transform: translateY(0);
  }

  50% {
    transform: translateY(-5px);
  }
}

.animate-bounce-dot {
  animation: bounce-dot 0.6s ease-in-out infinite;
}

@keyframes fade-in {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

.animate-fade-in {
  animation: fade-in 0.4s ease-out forwards;
  opacity: 0;
}

.team-card:hover {
  border-color: rgba(250, 204, 21, 0.9);
  transform: translateY(-2px);
}

.team-card:hover .font-bebas {
  text-shadow: 0 0 30px rgba(250, 204, 21, 1), 3px 5px 0px #000;
}

/* ─────────────────────────────────────────────
   WINNER PHASE ANIMATIONS
   ───────────────────────────────────────────── */
@keyframes trophy-bounce {

  0%,
  100% {
    transform: translateY(0) scale(1);
  }

  50% {
    transform: translateY(-3%) scale(1.05);
  }
}

.animate-trophy-bounce {
  animation: trophy-bounce 2s ease-in-out infinite;
}

@keyframes winner-glow {

  0%,
  100% {
    filter: drop-shadow(0 0 40px rgba(250, 204, 21, 0.8));
  }

  50% {
    filter: drop-shadow(0 0 70px rgba(250, 204, 21, 1));
  }
}

.animate-winner-glow {
  animation: winner-glow 2.5s ease-in-out infinite;
}

@keyframes card-pop {
  0% {
    opacity: 0;
    transform: scale(0.9) translateY(20px);
  }

  60% {
    transform: scale(1.05);
  }

  100% {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.animate-card-pop {
  animation: card-pop 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
  opacity: 0;
}

@keyframes float-particle {

  0%,
  100% {
    transform: translateY(0) rotate(0deg);
    opacity: 0.3;
  }

  50% {
    transform: translateY(-20px) rotate(180deg);
    opacity: 0.6;
  }
}

.animate-float-particle {
  animation: float-particle linear infinite;
}

@keyframes confetti-fall {
  0% {
    transform: translateY(-10px) rotate(0deg);
    opacity: 1;
  }

  100% {
    transform: translateY(100vh) rotate(720deg);
    opacity: 0;
  }
}

@keyframes spin-slow {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

.animate-spin-slow {
  animation: spin-slow 8s linear infinite;
}

.animate-spin-slow-reverse {
  animation: spin-slow 8s linear infinite reverse;
}

.winner-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 0 60px rgba(250, 204, 21, 0.8);
}
</style>
