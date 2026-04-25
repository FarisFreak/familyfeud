export type GameType =
  | null
	| 'top_survey'
	| 'main_game';

export type GamePhase =
  | 'idle'
  | 'playing'
  | 'winner'

export type GameMode = 'selector' | 'projector' | 'operator'

export type Team = 'A' | 'B'

export interface Answer {
  id: string;
	text: string;
	points: number;
	revealed?: boolean;
}

export interface Question {
	id: string;
	type: GameType;
	question: string;
	answers: Answer[];
 	multiplier?: number;
}

export interface GameState {
	phase?: GamePhase;

	currentQuestionId: string | null;
	currentQuestionIndex: number;
  currentQuestionType: GameType;
  questionOwner: Team | null;

	activeTeam: Team | null;
	playingTeam: Team | null;
  teamAName: string;
  teamAScore: number;
  teamAStrikes: number;
  teamBName: string;
  teamBScore: number;
  teamBStrikes: number;

  buzzerLocked: boolean;
  buzzerPressed: Team | null;

  accumulatedPoints: number;
  giftedPoints: Team | null;

  currentMultiplier: number;
  isQuestionVisible: boolean;
  questions?: Question[];

  muteStrike: boolean;

  debug: boolean;
}

export interface BuzzerEvent {
  event: 'BUZZ' | 'BUZZ_ACTIVE' | 'RESET';
  team?: Team;
  ts?: number;
  locked?: boolean;
}

export interface OperatorAction {
  type:
  | 'START_GAME'
  | 'BUZZ_RESET'
  | 'ANSWER_CORRECT'
  | 'ANSWER_WRONG'
  | 'SKIP_QUESTION'
  | 'ADD_STRIKE'
  | 'REVEAL_ANSWER'
  | 'CONFIRM_AWARD'      // Award points to team
  | 'NEXT_QUESTION'
  | 'PLAY'
  | 'PASS'
  | 'STEAL_SUCCESS'
  | 'STEAL_FAIL'
  | 'UPDATE_TEAM_NAME'
  | 'TOGGLE_QUESTION_VISIBILITY'
  | 'RESET_GAME'
  | 'PLAY_AUDIO_BUZZER'
  | 'PLAY_AUDIO_REVEAL'
  | 'PLAY_AUDIO_REVEAL2'
  | 'PLAY_AUDIO_CORRECT'
  | 'PLAY_AUDIO_INCORRECT'
  | 'PLAY_TITLE'
  | 'PLAY_GUEST';
  payload?: any;
  audioOp?: 'PLAY' | 'STOP'
  audioFadeOut?: boolean;
}
