<script lang="ts" setup>
import logo from '@/assets/images/logo.svg';

interface BaseTeam {
    name: string;
    point: number;
    buzz: boolean;
    failed: boolean;
}
interface Team {
    first: BaseTeam;
    second: BaseTeam;
}

let question_visible = ref<boolean>(true);

let question = ref<string>("Barang yang selalu dibawa ketika berpergian");
let score = ref<number>(20);

const teams = ref<Team>({
    first: {
        name: 'RT 009',
        point: 0,
        buzz: false,
        failed: false
    },
    second: {
        name: 'RT 010',
        point: 0,
        buzz: false,
        failed: false
    }
});

const toggleQuestion = () => {
  question_visible.value = !question_visible.value
}

// Indicator States
const showBigMistake = ref<boolean>(false);
const showBigCorrect = ref<boolean>(false);

const flashMistake = ref<boolean>(false);
const flashCorrect = ref<boolean>(false);
let flashTimeout: any = null;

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
}

const playMistake = (teamKey: 'first' | 'second') => {
    teams.value[teamKey].failed = true;
    teams.value[teamKey].buzz = false;
    showBigCorrect.value = false;
    showBigMistake.value = true;
    triggerFlash('mistake');
}

const playCorrect = () => {
    showBigMistake.value = false;
    showBigCorrect.value = true;
    triggerFlash('correct');
}

const resetIndicators = () => {
    teams.value.first.failed = false;
    teams.value.second.failed = false;
    showBigMistake.value = false;
    showBigCorrect.value = false;
    if (flashTimeout) clearTimeout(flashTimeout);
    flashMistake.value = false;
    flashCorrect.value = false;
}

</script>

<template>
    <div class="relative flex flex-col items-center h-screen w-screen overflow-hidden bg-[#020617]">

        <!-- STUDIO BACKGROUND -->
        <div class="absolute inset-0 z-0 pointer-events-none overflow-hidden">
            <!-- Base Blue Light -->
            <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90vw] h-[90vh] bg-blue-700/30 rounded-full blur-[100px] transition-opacity duration-700"
                 :class="(flashMistake || flashCorrect) ? 'opacity-0' : 'opacity-100'"></div>

            <!-- Correct Indicator Background Glow -->
            <div class="absolute inset-0 transition-opacity duration-300 transform-gpu"
                 :class="flashCorrect ? 'opacity-100 animate-pulse-green' : 'opacity-0'">
                 <!-- Massive soft green center glow -->
                 <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120vw] h-[120vh] bg-[radial-gradient(circle_at_center,rgba(34,197,94,0.3)_0%,transparent_60%)]"></div>
                 <!-- Green Spotlight from Top -->
                 <div class="absolute top-[-20%] left-1/2 -translate-x-1/2 w-[80vw] h-[60vh] bg-green-500/40 blur-[100px] rounded-[100%]"></div>
                 <!-- Vignette dark green -->
                 <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(20,83,45,0.8)_100%)]"></div>
            </div>

            <!-- Mistake Indicator Background Glow -->
            <div class="absolute inset-0 transition-opacity duration-150 transform-gpu"
                 :class="flashMistake ? 'opacity-100 animate-flash-red' : 'opacity-0'">
                 <!-- Massive soft red center glow -->
                 <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120vw] h-[120vh] bg-[radial-gradient(circle_at_center,rgba(239,68,68,0.3)_0%,transparent_60%)]"></div>
                 <!-- Red Spotlight from Top -->
                 <div class="absolute top-[-20%] left-1/2 -translate-x-1/2 w-[80vw] h-[60vh] bg-red-600/50 blur-[100px] rounded-[100%]"></div>
                 <!-- Vignette dark red -->
                 <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(127,29,29,0.9)_100%)]"></div>
            </div>

            <!-- Foreground Vignette and Details -->
            <div class="absolute inset-0 marquee-bulbs transition-opacity duration-500"
                 :class="(flashMistake || flashCorrect) ? 'opacity-20' : 'opacity-40'"></div>
            <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(2,6,23,0.95)_100%)] transition-opacity duration-500"
                 :class="(flashMistake || flashCorrect) ? 'opacity-50' : 'opacity-100'"></div>
        </div>

        <!-- UI Content Bracket -->
        <div class="relative z-10 flex flex-col items-center h-full w-full">
            <section name="header" class="flex-none flex items-start justify-center w-full min-h-[8cqw] py-[1cqw] z-10">
                <img :src="logo" alt="Logo" class="w-[8cqw] h-[8cqw] cursor-pointer hover:scale-105 transition-transform" @click="toggleQuestion"/>

                <img
                    name="trigger1"
                    :src="logo"
                    class="w-[8cqw] h-[8cqw] logo-colored ml-[2cqw] cursor-pointer hover:scale-105 transition-transform"
                    @click="teams.first.buzz = !teams.first.buzz"
                />

                <img
                    name="trigger2"
                    :src="logo"
                    class="w-[8cqw] h-[8cqw] logo-colored ml-[2cqw] cursor-pointer hover:scale-105 transition-transform"
                    @click="teams.second.buzz = !teams.second.buzz"
                />

                <!-- Dummy Game Indicators buttons -->
                <div class="flex gap-[1cqw] ml-[4cqw] items-center">
                    <button @click="playCorrect" class="font-bebas bg-green-600 border border-green-400 text-white px-[1cqw] py-[0.5cqw] rounded-lg text-[1.5cqw] shadow hover:bg-green-500">BENAR (V)</button>
                    <button @click="playMistake('first')" class="font-bebas bg-red-600 text-white px-[1cqw] py-[0.5cqw] rounded-lg text-[1.5cqw] shadow hover:bg-red-500">X (T1)</button>
                    <button @click="playMistake('second')" class="font-bebas bg-red-600 text-white px-[1cqw] py-[0.5cqw] rounded-lg text-[1.5cqw] shadow hover:bg-red-500">X (T2)</button>
                    <button @click="resetIndicators" class="font-bebas bg-blue-600 border border-blue-400 text-white px-[1cqw] py-[0.5cqw] rounded-lg text-[1.5cqw] shadow hover:bg-blue-500">RESET</button>
                </div>
            </section>

            <!-- Main Content Area: Simplified Top Survey Layout -->
            <section name="content" class="flex-1 flex flex-col gap-[2cqw] items-center justify-center w-full min-h-0">

                <!-- Toggleable Question from quiz.vue -->
                <div class="w-full shrink-0 overflow-hidden flex justify-center pb-[0.2cqw]"
                    :class="question_visible ? 'max-h-[12cqw] opacity-100' : 'max-h-0 opacity-0'"
                    style="transition: max-height 0.5s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease;">

                    <!-- Animasi Visual Tetap Pakai Vue Transition -->
                    <transition name="question" appear>
                        <div class="relative w-fit min-w-[50cqw] max-w-[70cqw] mx-auto flex items-center justify-center" v-if="question_visible">
                            <div class="question-bg border-[0.2cqw] border-blue-400 bg-gradient-to-b from-blue-800 to-blue-950 rounded-full shadow-[0_0_15px_rgba(59,130,246,0.6),inset_0_0_20px_rgba(0,0,0,1)] overflow-hidden">
                                <!-- Glossy shine -->
                                <div class="absolute inset-x-0 top-0 h-[40%] bg-gradient-to-b from-white/20 to-transparent pointer-events-none rounded-t-full"></div>
                            </div>
                            <div class="question-text relative z-10 px-[3cqw] py-[0.8cqw] flex items-center justify-center w-full min-h-[3.5cqw]">
                                <p class="font-oswald text-[2.2cqw] text-center text-yellow-300 font-bold tracking-wide uppercase leading-tight [text-shadow:2px_2px_4px_#000]">
                                {{ question }}
                                </p>
                            </div>
                        </div>
                    </transition>
                </div>

                <!-- Round Title Centerpiece & Persistent Score Circle -->
                <div class="flex flex-col shrink-0 items-center justify-center z-10 mt-[4cqw]">

                    <!-- Permanent Center Score Circle -->
                    <div class="flex items-center justify-center w-[20cqw] h-[20cqw] shrink-0 aspect-square mb-[2cqw] relative">
                        <!-- Background Circle with Glossy 3D Effect -->
                        <div class="absolute inset-0 border-[0.4cqw] border-yellow-400 bg-gradient-to-b from-blue-700 via-blue-900 to-black rounded-full shadow-[0_0_50px_rgba(250,204,21,0.6),inset_0_0_40px_rgba(0,0,0,0.9)] overflow-hidden">
                            <div class="absolute inset-x-0 top-0 h-[40%] bg-gradient-to-b from-white/30 to-transparent pointer-events-none rounded-t-full"></div>
                            <div class="absolute inset-0 rounded-full shadow-[inset_0_0_20px_rgba(250,204,21,0.4)] pointer-events-none"></div>
                        </div>

                        <!-- Inside The Circle Content -->
                        <transition name="mistake-splash" mode="out-in">

                            <!-- MISTAKE / CROSS -->
                            <div v-if="showBigMistake" key="mistake" class="relative z-10 flex items-center justify-center w-full h-full">
                              <Icon name="i-lucide-x" class="w-[18cqw] h-[18cqw] object-contain drop-shadow-[0_0_20px_rgba(220,38,38,1)]"
                                    style="filter: brightness(0) saturate(100%) invert(29%) sepia(96%) saturate(1693%) hue-rotate(346deg) brightness(94%) contrast(97%);" />
                            </div>

                            <!-- CORRECT / CHECK -->
                            <div v-else-if="showBigCorrect" key="correct" class="relative z-10 flex items-center justify-center w-full h-full">
                              <Icon name="i-lucide-check" class="w-[18cqw] h-[18cqw] object-contain drop-shadow-[0_0_20px_rgba(34,197,94,1)]"
                                    style="filter: brightness(0) saturate(100%) invert(62%) sepia(98%) saturate(377%) hue-rotate(82deg) brightness(97%) contrast(86%);"/>
                            </div>

                            <!-- DEFAULT SCORE -->
                            <div v-else key="score" class="relative z-10 flex items-center justify-center w-full h-full">
                                <span class="font-bebas text-yellow-300 font-extrabold text-[12cqw] leading-none tracking-wider [text-shadow:3px_5px_10px_#000,0_0_30px_rgba(250,204,21,1)]">
                                {{ score }}
                                </span>
                            </div>

                        </transition>
                    </div>

                    <h1
                        class="font-bebas text-[7cqw] text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-yellow-400 to-yellow-600 uppercase tracking-widest leading-none drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)] filter drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]
                        transition-transform duration-300 ease-in-out origin-center"
                        :class="question_visible ? 'scale-[0.8]' : 'scale-100'"
                    >
                        TOP SURVEY
                    </h1>
                </div>

            </section>

            <!-- Identical Teams Footer -->
            <section name="footer" class="flex-none flex items-end justify-between w-full pb-[0.5cqw] pt-[1cqw] px-[10cqw]">
                <!-- Team 1 -->
                <div name="team1" class="flex flex-col items-center w-[12cqw] transition-transform duration-300"
                     :class="teams.first.buzz ? 'scale-105 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]' : teams.first.failed ? 'opacity-50 grayscale' : ''">

                    <div class="w-full text-center py-[0.1cqw] border-t-[0.3cqw] border-x-[0.3cqw] rounded-t-lg transition-colors duration-300"
                         :class="teams.first.buzz ? 'bg-gradient-to-b from-yellow-300 to-yellow-500 border-yellow-200 shadow-[0_0_20px_rgba(250,204,21,0.6)]' : teams.first.failed ? 'bg-gradient-to-b from-gray-500 to-gray-700 border-gray-400 shadow-none' : 'bg-gradient-to-b from-blue-500 to-blue-800 border-blue-300 shadow-[0_0_10px_rgba(0,0,0,0.3)]'">
                        <span class="font-oswald font-bold tracking-wider uppercase transition-all duration-300"
                              :class="teams.first.buzz ? 'text-black text-[1.6cqw] [text-shadow:none]' : 'text-white text-[1.4cqw] [text-shadow:2px_2px_3px_#000]'">{{ teams.first.name }}</span>
                    </div>
                    <div class="w-full h-[4cqw] border-[0.3cqw] rounded-lg rounded-t-none flex items-center justify-center relative overflow-hidden transition-all duration-300"
                         :class="teams.first.buzz ? 'bg-blue-900 border-yellow-300 shadow-[0_0_25px_rgba(250,204,21,0.6)]' : teams.first.failed ? 'bg-gray-900 border-gray-500 shadow-none' : 'bg-blue-950 border-blue-300 shadow-[0_0_15px_rgba(0,0,0,0.5)]'">
                        <div class="absolute inset-0 pointer-events-none"
                             :class="teams.first.buzz ? 'bg-[radial-gradient(circle,rgba(250,204,21,0.2)_0%,transparent_70%)] animate-pulse' : 'bg-[linear-gradient(180deg,rgba(255,255,255,0.1)_0%,transparent_50%,rgba(0,0,0,0.3)_100%)]'"></div>
                        <span class="font-bebas leading-none transition-all duration-300 pt-[0.5cqw]"
                              :class="teams.first.buzz ? 'text-yellow-400 text-[4cqw] [text-shadow:0_0_20px_rgba(250,204,21,1)]' : teams.first.failed ? 'text-gray-400 text-[3.5cqw]' : 'text-yellow-400 text-[3.5cqw] [text-shadow:0_0_10px_rgba(250,204,21,0.8)]'">{{ teams.first.point }}</span>
                    </div>
                </div>

                <!-- Team 2 -->
                <div name="team2" class="flex flex-col items-center w-[12cqw] transition-transform duration-300"
                     :class="teams.second.buzz ? 'scale-105 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]' : teams.second.failed ? 'opacity-50 grayscale' : ''">

                    <div class="w-full text-center py-[0.1cqw] border-t-[0.3cqw] border-x-[0.3cqw] rounded-t-lg transition-colors duration-300"
                         :class="teams.second.buzz ? 'bg-gradient-to-b from-yellow-300 to-yellow-500 border-yellow-200 shadow-[0_0_20px_rgba(250,204,21,0.6)]' : teams.second.failed ? 'bg-gradient-to-b from-gray-500 to-gray-700 border-gray-400 shadow-none' : 'bg-gradient-to-b from-blue-500 to-blue-800 border-blue-300 shadow-[0_0_10px_rgba(0,0,0,0.3)]'">
                        <span class="font-oswald font-bold tracking-wider uppercase transition-all duration-300"
                              :class="teams.second.buzz ? 'text-black text-[1.6cqw] [text-shadow:none]' : 'text-white text-[1.4cqw] [text-shadow:2px_2px_3px_#000]'">{{ teams.second.name }}</span>
                    </div>
                    <div class="w-full h-[4cqw] border-[0.3cqw] rounded-lg rounded-t-none flex items-center justify-center relative overflow-hidden transition-all duration-300"
                         :class="teams.second.buzz ? 'bg-blue-900 border-yellow-300 shadow-[0_0_25px_rgba(250,204,21,0.6)]' : teams.second.failed ? 'bg-gray-900 border-gray-500 shadow-none' : 'bg-blue-950 border-blue-300 shadow-[0_0_15px_rgba(0,0,0,0.5)]'">
                        <div class="absolute inset-0 pointer-events-none"
                             :class="teams.second.buzz ? 'bg-[radial-gradient(circle,rgba(250,204,21,0.2)_0%,transparent_70%)] animate-pulse' : 'bg-[linear-gradient(180deg,rgba(255,255,255,0.1)_0%,transparent_50%,rgba(0,0,0,0.3)_100%)]'"></div>
                        <span class="font-bebas leading-none transition-all duration-300 pt-[0.5cqw]"
                              :class="teams.second.buzz ? 'text-yellow-400 text-[4cqw] [text-shadow:0_0_20px_rgba(250,204,21,1)]' : teams.second.failed ? 'text-gray-400 text-[3.5cqw]' : 'text-yellow-400 text-[3.5cqw] [text-shadow:0_0_10px_rgba(250,204,21,0.8)]'">{{ teams.second.point }}</span>
                    </div>
                </div>
            </section>
        </div>
    </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Oswald:wght@500;700&display=swap');

.font-bebas {
  font-family: 'Bebas Neue', display;
  letter-spacing: 0.05em;
}

.font-oswald {
  font-family: 'Oswald', sans-serif;
}

.logo-colored {
  filter: brightness(0) saturate(100%) invert(41%) sepia(96%) saturate(436%) hue-rotate(176deg) brightness(95%) contrast(96%);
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

.mistake-splash-enter-active {
  animation: mistakePop 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.mistake-splash-leave-active {
  animation: mistakePop 0.3s ease-in reverse;
}

@keyframes mistakePop {
  0% { transform: scale(0.5); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

/* =========================
   BASE STATE (Normal)
   ========================= */
.question-bg {
  position: absolute;
  inset: 0;
  transform: scaleX(1);
  opacity: 1;
  transform-origin: center;
  transition: transform 0.5s cubic-bezier(0.4, 0, 0.2, 1),
              opacity 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}

.question-text {
  position: relative;
  z-index: 10;
  transform: translateY(0);
  opacity: 1;
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1),
              opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* =========================
   ENTER (BG muncul → Text muncul)
   ========================= */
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

/* =========================
   LEAVE (Text hilang → BG menutup)
   ========================= */
.question-leave-active {
  animation: testFade 0.5s ease;
}

@keyframes testFade {
  from { opacity: 1; }
  to { opacity: 0; }
}

@keyframes flashRed {
    0%, 100% { opacity: 0.9; }
    50% { opacity: 0.5; }
}
.animate-flash-red {
    animation: flashRed 0.3s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

@keyframes pulseGreen {
    0%, 100% { transform: scale(1); opacity: 1; }
    50% { transform: scale(1.02); opacity: 0.8; }
}
.animate-pulse-green {
    animation: pulseGreen 1.5s ease-in-out infinite;
}
</style>
