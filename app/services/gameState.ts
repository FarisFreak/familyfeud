import { QUESTIONS } from "~/data/question";
import type { Answer, GameState, Question, Team } from "~/types";

export const createInitialState = (): GameState => ({
  phase: 'idle',
  currentQuestionId: null,
  currentQuestionIndex: -1,
  currentQuestionType: null,
  questionOwner: null,
  activeTeam: null,
  playingTeam: null,

  teamAName: "Team A",
  teamAScore: 0,
  teamAStrikes: 0,
  teamBName: "Team B",
  teamBScore: 0,
  teamBStrikes: 0,

  buzzerLocked: false,
  buzzerPressed: null,
  accumulatedPoints: 0,
  giftedPoints: null,
  currentMultiplier: 0,
  isQuestionVisible: false,

  muteStrike: false,

  debug: false
})

export class GameStateManager {
  private state: GameState;
  private listeners: Array<(state: GameState) => void> = [];
  private questions: Array<Question> = [];

  constructor(initialState?: GameState) {
    this.state = initialState || createInitialState();
  }

  getState(): GameState {
    return { ...this.state };
  }

  subscribe(listener: (state: GameState) => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    }
  }

  manualSync() {
    this.notify();
  }

  private notify() {
    this.listeners.forEach(listener => listener(this.getState()));
  }

  getCurrentQuestion(): Question | null {
    if (!this.state.currentQuestionId) return null;
    return this.questions.find(q => q.id === this.state.currentQuestionId) || null;
  }

  loadQuestion() {
    this.questions = QUESTIONS;
  }

  loadQuestionJson(questions: Question[]) {
    this.questions = questions;
    this.notify();
  }

  getQuestions(): Question[] {
    return this.questions;
  }

  getCurrentAnswers(): Answer[] | undefined {
    if (!this.state.currentQuestionId) return [];
    return this.questions.find(q => q.id === this.state.currentQuestionId)?.answers;
  }

  resetAnswers() {
    this.questions = this.questions.map(q => {
      if (q.id === this.state.currentQuestionId) {
        return {
          ...q,
          answers: q.answers.map(a =>
            a.revealed ? { ...a, revealed: false } : a
          )
        };
      }
      return q;
    });
  }

  startGame() {
    this.loadQuestion();

    if (this.questions.length === 0) return;

    const firstQ = this.questions[0];
    if (!firstQ) return;

    this.state = {
      ...this.state,
      phase: 'playing',
      currentQuestionId: firstQ.id,
      currentQuestionIndex: 0,
      buzzerLocked: false,
      buzzerPressed: null,
      giftedPoints: null,
      accumulatedPoints: 0,
      currentMultiplier: firstQ.multiplier ?? 1,
      activeTeam: null,
      playingTeam: null
    }

    this.notify();
  }

  updateTeamName(team: Team, name: string) {
    if (name.length === 0) return;

    if (team === 'A')
      this.state = { ...this.state, teamAName: name };
    if (team === 'B')
      this.state = { ...this.state, teamBName: name };

    this.notify();
  }

  updateTeamScore(team: Team, score: number) {
    if (team === 'A')
      this.state = { ...this.state, teamAScore: score }
    if (team === 'B')
      this.state = { ...this.state, teamBScore: score }

    this.notify();
  }

  toggleVisibilityQuestion() {
    this.state = { ...this.state, isQuestionVisible: !this.state.isQuestionVisible }

    this.notify();
  }

  handleBuzz(team: Team, force: boolean = false, muteStrike: boolean = false) {
    if (this.state.buzzerLocked && !force) return;

    this.state = {
      ...this.state,
      buzzerPressed: team,
      buzzerLocked: true,
      activeTeam: team,
      playingTeam: team,
      questionOwner: team,
      muteStrike: muteStrike
    }

    this.notify();
  }

  resetBuzzer() {
    this.state = {
      ...this.state,
      buzzerLocked: false,
      buzzerPressed: null,
      activeTeam: null,
      playingTeam: null,
      questionOwner: null
    }

    this.notify();
  }

  revealAnswer(answerId: string) {
    const question = this.getCurrentQuestion();
    if (!question) return;

    const answer = question.answers.find(a => a.id === answerId);
    if (!answer) return;

    // ✅ 1. Tentukan arah perubahan: true = sedang reveal, false = sedang unreveal
    const isRevealing = !answer.revealed;

    // ✅ 2. Update state questions (langsung pakai isRevealing)
    this.questions = this.questions.map(q => {
      if (q.id === question.id) {
        return {
          ...q,
          answers: q.answers.map(a =>
            a.id === answerId ? { ...a, revealed: isRevealing } : a
          )
        };
      }
      return q;
    });

    if (!this.state.giftedPoints) {
      // ✅ 3. Hitung perubahan poin: + jika reveal, - jika unreveal
      const pointsChange = isRevealing ? answer.points : -answer.points;

      this.state = {
        ...this.state,
        accumulatedPoints: this.state.accumulatedPoints + pointsChange * (question.multiplier ?? 1)
      };
    }

    this.notify();
  }

  addStrike(team: Team, isTopSurvey: boolean = false, mute: boolean = false) {
    // ─────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────
    const getOpponent = (t: Team): Team => t === 'A' ? 'B' : 'A';
    const getStrikes = (t: Team): number => t === 'A' ? this.state.teamAStrikes : this.state.teamBStrikes;

    // Helper: Tentukan kontrol setelah strike (Reusable untuk Top Survey & Main Game)
    const determineControl = (strikingTeam: Team): 'A' | 'B' | null => {
      const opponent = getOpponent(strikingTeam);
      const opponentStrikes = getStrikes(opponent);

      // ✅ RULE: Switch ke lawan HANYA jika lawan masih 0 strike.
      // Jika lawan sudah punya strike (1+), return null (Steal Mode / Game Over).
      return opponentStrikes === 0 ? opponent : null;
    };

    this.state = {
      ...this.state,
      muteStrike: mute
    }

    // ─────────────────────────────────────────────
    // Logic: TOP SURVEY MODE
    // ─────────────────────────────────────────────
    if (isTopSurvey) {
      const newControl = determineControl(team);

      if (team === 'A' && this.state.teamAStrikes < 3) {
        this.state = {
          ...this.state,
          teamAStrikes: this.state.teamAStrikes + 1,
          buzzerPressed: newControl,
          activeTeam: newControl,
          playingTeam: newControl
        };
      }
      if (team === 'B' && this.state.teamBStrikes < 3) {
        this.state = {
          ...this.state,
          teamBStrikes: this.state.teamBStrikes + 1,
          buzzerPressed: newControl,
          activeTeam: newControl,
          playingTeam: newControl
        };
      }
    }

    // ─────────────────────────────────────────────
    // Logic: MAIN GAME MODE (FIXED)
    // ─────────────────────────────────────────────
    else {
      if (this.state.accumulatedPoints === 0) {
        const newControl = determineControl(team);

        this.state = {
          ...this.state,
          questionOwner: newControl,
          buzzerPressed: newControl,
          activeTeam: newControl,
          playingTeam: newControl,
        }
      }
      else {
        if (team === 'A' && this.state.teamAStrikes < 3) {
          const newStrikes = this.state.teamAStrikes + 1;
          const opponent: Team = 'B';
          const opponentStrikes = this.state.teamBStrikes;

          if (newStrikes === 3) {
            // ✅ FIX: Logic kontrol setelah strike 3x
            let newControl: Team | null;

            if (opponentStrikes === 0) {
              // Normal steal attempt: pindah ke lawan
              newControl = opponent;
            } else {
              // ✅ Steal mode, lawan juga sudah strike: kembali ke question owner
              newControl = this.state.questionOwner;
            }

            this.state = {
              ...this.state,
              teamAStrikes: newStrikes,
              buzzerPressed: newControl,
              activeTeam: newControl,
              playingTeam: newControl
            };
          } else if (opponentStrikes === 3 && newStrikes === 1) {
            this.state = {
              ...this.state,
              teamAStrikes: newStrikes,
              buzzerPressed: this.state.questionOwner,
              activeTeam: this.state.questionOwner,
              playingTeam: this.state.questionOwner
            };
          } else {
            // Strike < 3: Hanya tambah angka, kontrol tidak berubah
            this.state = { ...this.state, teamAStrikes: newStrikes };
          }
        }

        if (team === 'B' && this.state.teamBStrikes < 3) {
          const newStrikes = this.state.teamBStrikes + 1;
          const opponent: Team = 'A';
          const opponentStrikes = this.state.teamAStrikes;

          if (newStrikes === 3) {
            // ✅ FIX: Logic kontrol setelah strike 3x
            let newControl: Team | null;

            if (opponentStrikes === 0) {
              // Normal steal attempt: pindah ke lawan
              newControl = opponent;
            } else {
              // ✅ Steal mode, lawan juga sudah strike: kembali ke question owner
              newControl = this.state.questionOwner;
            }

            this.state = {
              ...this.state,
              teamBStrikes: newStrikes,
              buzzerPressed: newControl,
              activeTeam: newControl,
              playingTeam: newControl
            };
          } else if (opponentStrikes === 3 && newStrikes === 1) {
            this.state = {
              ...this.state,
              teamBStrikes: newStrikes,
              buzzerPressed: this.state.questionOwner,
              activeTeam: this.state.questionOwner,
              playingTeam: this.state.questionOwner
            };
          } else {
            // Strike < 3: Hanya tambah angka, kontrol tidak berubah
            this.state = { ...this.state, teamBStrikes: newStrikes };
          }
        }
      }
    }

    this.notify();
  }

  reduceStrike(team: Team) {
    if (team === 'A' && this.state.teamAStrikes > 0)
      this.state = {
        ...this.state,
        teamAStrikes: this.state.teamAStrikes - 1
      }
    if (team === 'B' && this.state.teamBStrikes > 0)
      this.state = {
        ...this.state,
        teamBStrikes: this.state.teamBStrikes - 1
      }

    this.notify();
  }

  resetStrike(team: Team) {
    if (team === 'A')
      this.state = {
        ...this.state,
        teamAStrikes: 0
      }
    if (team === 'B')
      this.state = {
        ...this.state,
        teamBStrikes: 0
      }

    this.notify();
  }

  confirmAward() {
    if (!this.state.playingTeam && this.state.giftedPoints) return;

    if (this.state.playingTeam === 'A')
      this.state = {
        ...this.state,
        teamAScore: this.state.teamAScore + this.state.accumulatedPoints,
        giftedPoints: this.state.playingTeam
      }

    if (this.state.playingTeam === 'B')
      this.state = {
        ...this.state,
        teamBScore: this.state.teamBScore + this.state.accumulatedPoints,
        giftedPoints: this.state.playingTeam
      }

    this.notify();
  }

  confirmAwardTopSurvey(team: Team) {
    if (!this.state.playingTeam && this.state.giftedPoints) return;

    if (team === 'A')
      this.state = {
        ...this.state,
        teamAScore: this.state.teamAScore + this.state.accumulatedPoints,
        giftedPoints: this.state.playingTeam,
        accumulatedPoints: 0
      }

    if (team === 'B')
      this.state = {
        ...this.state,
        teamBScore: this.state.teamBScore + this.state.accumulatedPoints,
        giftedPoints: this.state.playingTeam,
        accumulatedPoints: 0
      }

    this.notify();
  }

  nextRound() {
    const nextIdx = this.state.currentQuestionIndex + 1;

    this.resetAnswers();

    if (nextIdx >= this.questions.length) {
      this.state = {
        ...this.state,
        phase: 'winner'
      };

      this.notify();
      return;
    }

    const question = this.questions[nextIdx];
    if (!question) return;

    this.state = {
      ...this.state,
      phase: 'playing',
      currentQuestionIndex: nextIdx,
      currentQuestionId: question.id,
      currentQuestionType: question.type,
      buzzerLocked: false,
      buzzerPressed: null,
      teamAStrikes: 0,
      teamBStrikes: 0,
      accumulatedPoints: question.type === 'top_survey' ? (question.answers[0]?.points as number) * (question.multiplier ?? 1) : 0,
      giftedPoints: null,
      currentMultiplier: question.multiplier ?? 1,
      playingTeam: null,
      activeTeam: null,
      isQuestionVisible: false
    }

    this.notify();
  }

  prevRound() {
    const prevIdx = this.state.currentQuestionIndex - 1;

    this.resetAnswers();

    if (prevIdx < 0) return;

    const question = this.questions[prevIdx];
    if (!question) return;

    this.state = {
      ...this.state,
      phase: 'playing',
      currentQuestionIndex: prevIdx,
      currentQuestionId: question.id,
      currentQuestionType: question.type,
      buzzerLocked: false,
      buzzerPressed: null,
      teamAStrikes: 0,
      teamBStrikes: 0,
      accumulatedPoints: question.type === 'top_survey' ? (question.answers[0]?.points as number) * (question.multiplier ?? 1) : 0,
      giftedPoints: null,
      currentMultiplier: question.multiplier ?? 1,
      playingTeam: null,
      activeTeam: null,
      isQuestionVisible: false
    }

    this.notify();
  }

  selectRound(questionId: string) {
    const question = this.questions.find(q => q.id === questionId);
    if (!question) return;

    this.resetAnswers();

    this.state = {
      ...this.state,
      phase: 'playing',
      currentQuestionId: question.id,
      currentQuestionIndex: this.questions.findIndex(q => q.id === questionId),
      currentQuestionType: question.type,
      buzzerLocked: false,
      buzzerPressed: null,
      teamAStrikes: 0,
      teamBStrikes: 0,
      accumulatedPoints: question.type === 'top_survey' ? (question.answers[0]?.points as number) * (question.multiplier ?? 1) : 0,
      giftedPoints: null,
      currentMultiplier: question.multiplier ?? 1,
      playingTeam: null,
      activeTeam: null,
      isQuestionVisible: false
    }

    this.notify();
  }

  homeScreen() {
    this.state = {
      ...this.state,
      phase: 'idle'
    }

    this.notify();
  }

  winnerScreen() {
    this.state = {
      ...this.state,
      phase: 'winner'
    }

    this.notify();
  }

  playScreen() {
    this.state = {
      ...this.state,
      phase: 'playing'
    }

    this.notify();
  }

  resetGame() {
    this.questions = [];
    this.state = createInitialState();

    this.loadQuestion();

    this.notify();
  }

  toggleDebug() {
    this.state = {
      ...this.state,
      debug: !this.state.debug
    }

    this.notify();
  }
}
