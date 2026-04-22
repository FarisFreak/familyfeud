<script lang="ts" setup>
import logo from '@/assets/images/logo.svg';

interface Answer {
    answer: string;
    points: number;
    reveal: boolean;
}

interface BaseTeam {
    name: string;
    point: number;
    buzz: boolean;
    mistake: 0 | 1 | 2 | 3;
}
interface Team {
    first: BaseTeam;
    second: BaseTeam;
}

let question_visible = ref<boolean>(true);

let subtotalPoint = ref<number>(0);

let question = ref<string>("Barang yang selalu dibawa ketika berpergian");

let answers = ref<Answer[]>([
    {
        answer: 'Dompet',
        points: 100,
        reveal: false
    },
    {
        answer: 'HP',
        points: 90,
        reveal: false
    },
    {
        answer: 'Kunci',
        points: 80,
        reveal: false
    },
    {
        answer: 'Kacamata',
        points: 70,
        reveal: false
    },
    {
        answer: 'Obat-obatan',
        points: 60,
        reveal: false
    },
    {
        answer: 'Charger',
        points: 50,
        reveal: false
    },
    {
        answer: 'Buku',
        points: 40,
        reveal: false
    },
    {
        answer: 'Amusement Park',
        points: 30,
        reveal: false
    }
]);

const teams = ref<Team>({
    first: {
        name: 'RT 009',
        point: 0,
        buzz: false,
        mistake: 0
    },
    second: {
        name: 'RT 010',
        point: 0,
        buzz: false,
        mistake: 0
    }
});

const revealAnswer = (index: number) => {
    answers.value[index].reveal = !answers.value[index].reveal;
}

const toggleQuestion = () => {
  console.log('Before toggle:', question_visible.value)
  question_visible.value = !question_visible.value
  setTimeout(() => {
    console.log('After toggle:', question_visible.value)
  }, 1000)
}

const toggleSubtotalPoint = () => {
    subtotalPoint.value = Math.floor(Math.random() * 1000)
    teams.value.first.point = Math.floor(Math.random() * 1000)
    teams.value.second.point = Math.floor(Math.random() * 1000)
}

const bigMistakeCount = ref<number>(0);
const showBigMistake = ref<boolean>(false);

const playMistake = (teamKey: 'first' | 'second') => {
    const team = teams.value[teamKey];
    if (team.mistake < 3) {
        team.mistake++;
    }
    bigMistakeCount.value = team.mistake;
    showBigMistake.value = true;
    setTimeout(() => {
        showBigMistake.value = false;
    }, 1500);
}


</script>

<template>
    <div class="relative flex flex-col items-center h-screen w-screen overflow-hidden bg-[#020617]">

        <!-- STUDIO BACKGROUND (Redesigned) -->
        <div class="absolute inset-0 z-0 pointer-events-none overflow-hidden">
            <!-- Center Radial Glow -->
            <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90vw] h-[90vh] bg-blue-700/30 rounded-full blur-[100px]"></div>

            <!-- Marquee Bulbs Grid -->
            <div class="absolute inset-0 marquee-bulbs"></div>

            <!-- Studio Dark Edge Vignette -->
            <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(2,6,23,0.95)_100%)]"></div>
        </div>

        <!-- UI Content Base Wrapper -->
        <div class="relative z-10 flex flex-col items-center h-full w-full">

            <!-- Mistake Splash Overlay -->
            <transition name="mistake-splash">
            <div v-if="showBigMistake" class="absolute inset-0 z-50 flex items-center justify-center gap-[1cqw] bg-black/60 backdrop-blur-sm">
                <div v-for="n in bigMistakeCount" :key="n" class="flex items-center justify-center gap-[4cqw] px-[6cqw] py-[4cqw] border-[0.5cqw] border-red-600 bg-red-950/90 rounded-[2cqw] shadow-[0_0_100px_rgba(220,38,38,1)]">
                    <span class="font-bebas text-red-500 font-extrabold text-[30cqw] leading-none [text-shadow:0_0_30px_#000,0_0_50px_rgba(220,38,38,1)] scale-[1.2] pt-[2cqw]">X</span>
                </div>
            </div>
        </transition>

        <section name="header" class="flex-none flex items-start justify-center w-full min-h-[8cqw] py-[1cqw] z-10">
            <img :src="logo" alt="Logo" class="w-[8cqw] h-[8cqw] cursor-pointer hover:scale-105 transition-transform" @click="toggleQuestion"/>
            <img
                name="trigger1"
                :src="logo"
                class="w-[8cqw] h-[8cqw] logo-colored ml-[2cqw] cursor-pointer hover:scale-105 transition-transform"
                @click="teams.first.buzz = !teams.first.buzz"
            />
            <img name="trigger2" :src="logo" class="w-[8cqw] h-[8cqw] ml-[2cqw] cursor-pointer hover:scale-105 transition-transform" @click="toggleSubtotalPoint" />

            <!-- Dummy mistake buttons -->
            <div class="flex gap-[1cqw] ml-[4cqw] items-center">
                <button @click="playMistake('first')" class="font-bebas bg-red-600 text-white px-[1.5cqw] py-[0.5cqw] rounded-lg text-[1.5cqw] shadow hover:bg-red-500">X (Team 1)</button>
                <button @click="playMistake('second')" class="font-bebas bg-red-600 text-white px-[1.5cqw] py-[0.5cqw] rounded-lg text-[1.5cqw] shadow hover:bg-red-500">X (Team 2)</button>
                <button @click="teams.first.mistake = 0; teams.second.mistake = 0;" class="font-bebas bg-blue-600 border border-blue-400 text-white px-[1cqw] py-[0.5cqw] rounded-lg text-[1.5cqw] shadow hover:bg-blue-500">Reset X</button>
            </div>
        </section>
        <section name="content" class="flex-1 flex flex-col gap-[0.5cqw] items-center justify-center w-full min-h-0">
            <!-- Wrapper Pengatur Layout Push -->
            <div class="w-full overflow-hidden flex justify-center pb-[0.2cqw]"
                :class="question_visible ? 'max-h-[6cqw] opacity-100' : 'max-h-0 opacity-0'"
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

            <div class="flex flex-col gap-[0.5cqw] items-center justify-center w-full px-[14cqw]">
                <div class="font-bebas text-[2.8cqw] md:text-[3.5cqw] leading-none pt-[0.7cqw] pb-[0.2cqw] border-[0.3cqw] border-yellow-400 bg-blue-900 w-[9cqw] rounded-xl text-center text-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.5),inset_0_0_10px_rgba(250,204,21,0.3)] z-20 translate-y-[0.8cqw] mb-[-0.8cqw]">{{subtotalPoint}}</div>

                <div class="relative p-[0.8cqw] rounded-[2cqw] bg-gradient-to-b from-yellow-300 via-yellow-500 to-yellow-600
                            shadow-[0_0_25px_rgba(0,0,0,0.8),inset_0_0_10px_rgba(255,255,255,0.5)] w-full">
                    <div name="answers"
                        class="bg-blue-950
                        rounded-[1.2cqw]
                        grid grid-rows-4 grid-flow-col auto-rows-fr
                        gap-[0.6cqw] p-[0.6cqw] w-full
                        border-t-[0.2cqw] border-l-[0.2cqw] border-blue-800
                        border-b-[0.2cqw] border-r-[0.2cqw] border-blue-900
                        shadow-[inset_0_0_40px_rgba(0,0,0,0.5)]"
                        :class="{ 'grid-cols-2': answers.length > 4 }">
                        <!-- <div v-for="n in 7" :key="n" class="bg-blue-100 rounded flex items-center justify-center align-center border-3">
                            <div class="flex w-full h-full font-bold text-[2cqw] leading-normal divide-x-[0.2cqw]">
                                <div class="flex-10 flex items-center px-5 py-4 truncate">ANSWER</div>
                                <div class="flex-2 flex items-center justify-center px-3 py-4">{{ (n * 10) - 10 }}</div>
                            </div>
                        </div> -->

                        <!-- <div v-for="(answer, index) in answers" :key="index" class="flex items-center justify-between flip-card w-full h-full
                                    bg-linear-to-b
                                    rounded-md overflow-hidden
                                    border-t-[3px] border-l-[3px] border-white/80
                                    border-b-[3px] border-r-[3px] border-gray-900/90
                                    shadow-[inset_0_0_12px_rgba(0,0,0,0.7)]
                                    ":class="answer.reveal ? 'from-cyan-400 via-blue-600 to-blue-900' : 'from-blue-200 via-blue-400 to-cyan-700'">

                            <div v-if="!answer.reveal" class="flex-1 flex items-center justify-center h-full py-3">
                                <div class="relative w-[3cqw] h-[3cqw] flex items-center justify-center rounded-full bg-linear-to-b from-blue-500 to-blue-700 shadow-[0_4px_8px_rgba(0,0,0,0.4)] border border-white/15 whitespace-nowrap">
                                    <span class="text-white font-black text-[2cqw] [text-shadow:2px_2px_0px_rgba(0,0,0,0.8)]">
                                        {{ index + 1 }}
                                    </span>
                                </div>
                            </div>
                            <div v-else class="flex-1 flex items-center justify-between w-full h-full divide-x-[0.2cqw] divide-red-500">
                                <div class="flex-1 flex items-center justify-center h-full border-gray-900/60 pr-4">
                                    <span class="text-white font-black text-[2cqw] tracking-tight uppercase [text-shadow:3px_3px_0px_#000] py-3">
                                    {{ answer.answer }}
                                    </span>
                                </div>

                                <div class="w-[6cqw] flex items-center justify-center h-full bg-linear-to-b from-blue-300 via-blue-500 to-blue-800">
                                    <span class="text-white font-black text-[2cqw] [text-shadow:3px_3px_0px_#000] py-3">
                                    {{ answer.points }}
                                    </span>
                                </div>
                            </div>

                        </div> -->

                        <div
                            v-for="(answer, index) in answers"
                            :key="index"
                            class="flip-card w-full h-full aspect-[9/1]"
                            :class="{ revealed: answer.reveal }"
                            @click="revealAnswer(index)"
                            >
                            <div class="rounded-md overflow-visible h-full border-t-[0.1cqw] border-l-[0.1cqw] border-blue-300/80
                                    border-b-[0.1cqw] border-r-[0.1cqw] border-blue-900/90 shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                                <div class="flip-inner
                                    rounded-md

                                    shadow-[inset_0_0_12px_rgba(0,0,0,0.8)] h-full">

                                    <!-- FRONT -->
                                    <div class="flip-front
                                        bg-gradient-to-b from-blue-500 via-blue-600 to-blue-800
                                        flex items-center justify-center h-full">

                                        <div class="relative w-[4.5cqw] h-[3cqw] flex items-center justify-center rounded-[50%]
                                            bg-gradient-to-b from-blue-700 to-blue-900
                                            shadow-[inset_0_2px_5px_rgba(0,0,0,0.8),0_2px_3px_rgba(255,255,255,0.3)]
                                            border-[0.2cqw] border-blue-300">

                                            <span class="font-bebas text-white text-[2.4cqw] pt-[0.3cqw]
                                                [text-shadow:2px_2px_0px_rgba(0,0,0,0.8)]">
                                                {{ index + 1 }}
                                            </span>
                                        </div>
                                    </div>

                                    <!-- BACK -->
                                    <div class="flip-back
                                        bg-gradient-to-b from-cyan-400 via-blue-500 to-blue-700
                                        flex items-center justify-between w-full h-full divide-x-[0.2cqw] divide-blue-800">

                                        <!-- Text -->
                                        <div class="flex-1 flex items-center justify-start h-full pl-[1cqw] bg-gradient-to-b from-blue-600 via-blue-700 to-blue-800">
                                            <span class="font-oswald text-white font-bold text-[2.2cqw] tracking-wide uppercase
                                                [text-shadow:2px_2px_3px_#000] pt-[0.2cqw]">
                                                {{ answer.answer }}
                                            </span>
                                        </div>

                                        <!-- Points -->
                                        <div class="w-[5.5cqw] flex items-center justify-center h-full
                                            bg-gradient-to-b from-blue-500 to-blue-700">

                                            <span class="font-bebas text-yellow-400 text-[2.8cqw]
                                                [text-shadow:2px_2px_3px_#000] pt-[0.4cqw]">
                                                {{ answer.points }}
                                            </span>
                                        </div>

                                    </div>

                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
        <section name="footer" class="flex-none flex items-end justify-between w-full pb-[0.5cqw] pt-[1cqw] px-[10cqw]">
            <!-- Team 1 -->
            <div name="team1" class="flex flex-col items-center w-[12cqw] transition-transform duration-300"
                 :class="{ 'scale-105 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]': teams.first.buzz }">

                <!-- Mistake indicators -->
                <div class="flex items-center justify-center gap-[0.5cqw] w-full mb-[0.2cqw]">
                    <div v-for="n in 3" :key="n" class="w-[2cqw] h-[2cqw] flex items-center justify-center rounded-sm transition-all duration-300"
                         :class="teams.first.mistake >= n ? 'bg-red-600 shadow-[0_0_10px_rgba(220,38,38,0.8)] border-[0.1cqw] border-red-300' : 'bg-transparent border-[0.1cqw] border-white/20'">
                        <span v-if="teams.first.mistake >= n" class="font-bebas text-white text-[1.5cqw] leading-none pt-[0.2cqw] [text-shadow:1px_1px_2px_#000]">X</span>
                    </div>
                </div>

                <div class="w-full text-center py-[0.1cqw] border-t-[0.3cqw] border-x-[0.3cqw] rounded-t-lg transition-colors duration-300"
                     :class="teams.first.buzz ? 'bg-gradient-to-b from-yellow-300 to-yellow-500 border-yellow-200 shadow-[0_0_20px_rgba(250,204,21,0.6)]' : 'bg-gradient-to-b from-blue-500 to-blue-800 border-blue-300 shadow-[0_0_10px_rgba(0,0,0,0.3)]'">
                    <span class="font-oswald font-bold tracking-wider uppercase transition-all duration-300"
                          :class="teams.first.buzz ? 'text-black text-[1.6cqw] [text-shadow:none]' : 'text-white text-[1.4cqw] [text-shadow:2px_2px_3px_#000]'">{{ teams.first.name }}</span>
                </div>
                <div class="w-full h-[4cqw] border-[0.3cqw] rounded-lg rounded-t-none flex items-center justify-center relative overflow-hidden transition-all duration-300"
                     :class="teams.first.buzz ? 'bg-blue-900 border-yellow-300 shadow-[0_0_25px_rgba(250,204,21,0.6)]' : 'bg-blue-950 border-blue-300 shadow-[0_0_15px_rgba(0,0,0,0.5)]'">

                    <div class="absolute inset-0 pointer-events-none"
                         :class="teams.first.buzz ? 'bg-[radial-gradient(circle,rgba(250,204,21,0.2)_0%,transparent_70%)] animate-pulse' : 'bg-[linear-gradient(180deg,rgba(255,255,255,0.1)_0%,transparent_50%,rgba(0,0,0,0.3)_100%)]'"></div>

                    <span class="font-bebas text-yellow-400 leading-none transition-all duration-300 pt-[0.5cqw]"
                          :class="teams.first.buzz ? 'text-[4cqw] [text-shadow:0_0_20px_rgba(250,204,21,1)]' : 'text-[3.5cqw] [text-shadow:0_0_10px_rgba(250,204,21,0.8)]'">{{ teams.first.point }}</span>
                </div>
            </div>

            <!-- Team 2 -->
            <div name="team2" class="flex flex-col items-center w-[12cqw] transition-transform duration-300"
                 :class="{ 'scale-105 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]': teams.second.buzz }">

                <!-- Mistake indicators -->
                <div class="flex items-center justify-center gap-[0.5cqw] w-full mb-[0.2cqw]">
                    <div v-for="n in 3" :key="n" class="w-[2cqw] h-[2cqw] flex items-center justify-center rounded-sm transition-all duration-300"
                         :class="teams.second.mistake >= n ? 'bg-red-600 shadow-[0_0_10px_rgba(220,38,38,0.8)] border-[0.1cqw] border-red-300' : 'bg-transparent border-[0.1cqw] border-white/20'">
                        <span v-if="teams.second.mistake >= n" class="font-bebas text-white text-[1.5cqw] leading-none pt-[0.2cqw] [text-shadow:1px_1px_2px_#000]">X</span>
                    </div>
                </div>

                <div class="w-full text-center py-[0.1cqw] border-t-[0.3cqw] border-x-[0.3cqw] rounded-t-lg transition-colors duration-300"
                     :class="teams.second.buzz ? 'bg-gradient-to-b from-yellow-300 to-yellow-500 border-yellow-200 shadow-[0_0_20px_rgba(250,204,21,0.6)]' : 'bg-gradient-to-b from-blue-500 to-blue-800 border-blue-300 shadow-[0_0_10px_rgba(0,0,0,0.3)]'">
                    <span class="font-oswald font-bold tracking-wider uppercase transition-all duration-300"
                          :class="teams.second.buzz ? 'text-black text-[1.6cqw] [text-shadow:none]' : 'text-white text-[1.4cqw] [text-shadow:2px_2px_3px_#000]'">{{ teams.second.name }}</span>
                </div>
                <div class="w-full h-[4cqw] border-[0.3cqw] rounded-lg rounded-t-none flex items-center justify-center relative overflow-hidden transition-all duration-300"
                     :class="teams.second.buzz ? 'bg-blue-900 border-yellow-300 shadow-[0_0_25px_rgba(250,204,21,0.6)]' : 'bg-blue-950 border-blue-300 shadow-[0_0_15px_rgba(0,0,0,0.5)]'">

                    <div class="absolute inset-0 pointer-events-none"
                         :class="teams.second.buzz ? 'bg-[radial-gradient(circle,rgba(250,204,21,0.2)_0%,transparent_70%)] animate-pulse' : 'bg-[linear-gradient(180deg,rgba(255,255,255,0.1)_0%,transparent_50%,rgba(0,0,0,0.3)_100%)]'"></div>

                    <span class="font-bebas text-yellow-400 leading-none transition-all duration-300 pt-[0.5cqw]"
                          :class="teams.second.buzz ? 'text-[4cqw] [text-shadow:0_0_20px_rgba(250,204,21,1)]' : 'text-[3.5cqw] [text-shadow:0_0_10px_rgba(250,204,21,0.8)]'">{{ teams.second.point }}</span>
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

.marquee-bulbs {
  background-image:
    radial-gradient(circle at center, rgba(255, 230, 150, 0.8) 0%, rgba(255, 200, 50, 0.3) 10%, transparent 25%),
    radial-gradient(circle at center, rgba(150, 200, 255, 0.6) 0%, rgba(50, 100, 255, 0.2) 10%, transparent 25%);
  background-size: 8vw 8vw;
  background-position: 0 0, 4vw 4vw; /* Offset for a diamond grid pattern */
  opacity: 0.4;
  animation: pulseBulbs 6s ease-in-out infinite alternate;
  /* Optional CSS transform for a slight 3D perspective effect common in game shows */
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

.logo-colored {
  filter: brightness(0) saturate(100%) invert(41%) sepia(96%) saturate(436%) hue-rotate(176deg) brightness(95%) contrast(96%);
  /* Ubah filter di atas untuk ganti warna */
}

.flip-card {
  perspective: 1000px;
}

.flip-inner {
  position: relative;
  width: 100%;
  height: 100%;
  transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  transform-style: preserve-3d;
  transform-origin: center center; /* 🔥 Engsel di TEPI ATAS */
  will-change: transform;
}

.flip-front,
.flip-back {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  border-radius: inherit; /* Ikuti rounded parent */
}

/* Depan: posisi normal */
.flip-front {
  transform: rotateX(0deg);
  z-index: 2;
}

/* Belakang: sudah diputar 180° siap di balik */
.flip-back {
  transform: rotateX(180deg);
  z-index: 1;
}

/* Saat revealed: putar ke bawah dari atas */
.flip-card.revealed .flip-inner {
  transform: rotateX(-180deg);
}

/* ------------------ */

/* =========================
   BASE STATE (Normal)
   ========================= */
.question-bg {
  position: absolute;
  inset: 0;
  transform: scaleX(1);
  opacity: 1;
  transform-origin: center;
  /* Transisi eksplisit lebih stabil daripada 'all' */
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

/* Text muncul sedikit setelah BG terbuka */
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
</style>
