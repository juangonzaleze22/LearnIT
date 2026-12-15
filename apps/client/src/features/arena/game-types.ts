import type { CefrLevel } from '@/features/auth/auth.types';

export type ArenaPhase = 'LOBBY' | 'COUNTDOWN' | 'ROUND' | 'RESULTS' | 'FINISHED';

export type ArenaRoomStatus = 'WAITING' | 'LIVE' | 'CLOSED';

export type ArenaGameMode = 'QUIZ' | 'SPEAK_REPEAT';

export type GameFormat =
  | 'TEXT_MCQ'
  | 'AUDIO_MCQ'
  | 'IMAGE_MCQ'
  | 'TRUE_FALSE'
  | 'WORD_ORDER'
  | 'MATCH_PAIRS'
  | 'SPEAK_REPEAT';

export interface QuestionOption {
  id: string;
  text: string;
  image?: string;
}

export interface QuestionWord {
  id: string;
  text: string;
}

export interface PublicQuestionContent {
  question?: string;
  options?: QuestionOption[];
  words?: QuestionWord[];
  statement?: string;
  topic?: string;
  topicEs?: string;
  contextSpeaker?: string;
  contextEn?: string;
  contextEs?: string;
  speaker?: string;
  targetEn?: string;
  translationEs?: string;
}

export type CorrectAnswer =
  | { optionId: string }
  | { value: boolean }
  | { order: string[] };

export type AnswerPayload = CorrectAnswer;

export interface RoundAudio {
  audioBase64: string;
  mimeType: string;
  sampleRate: number;
  durationSeconds: number;
}

export interface PublicRound {
  id: string;
  index: number;
  totalRounds: number;
  format: GameFormat;
  content: PublicQuestionContent;
  durationMs: number;
  startedAt: number;
  endsAt: number;
  audio?: RoundAudio;
  fallbackText?: string;
  serverNow: number;
}

export interface RoundPlayerResult {
  userId: string;
  displayName: string;
  correct: boolean;
  points: number;
  responseMs: number;
  answer: AnswerPayload | null;
}

export interface RoundResults {
  roundId: string;
  index: number;
  totalRounds: number;
  format: GameFormat;
  content: PublicQuestionContent;
  correctAnswer: CorrectAnswer;
  explanation: string;
  players: RoundPlayerResult[];
  serverNow: number;
}

export interface PublicStanding {
  userId: string;
  displayName: string;
  score: number;
  correctAnswers: number;
  streak: number;
  bestStreak: number;
  placement?: number;
  leaguePoints?: number;
}

export interface PublicPlayer {
  userId: string;
  displayName: string;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  score: number;
  correctAnswers: number;
  streak: number;
  answered: boolean;
  placement?: number;
}

export interface RoomSummary {
  code: string;
  hostId: string;
  hostName: string;
  level: CefrLevel;
  mode: ArenaGameMode;
  isPublic: boolean;
  maxPlayers: number;
  roundCount: number;
  status: ArenaRoomStatus;
  phase: ArenaPhase;
  playerCount: number;
  createdAt: number;
}

export interface RoomSnapshot {
  room: RoomSummary;
  you: PublicPlayer | null;
  players: PublicPlayer[];
  phase: ArenaPhase;
  countdownEndsAt: number | null;
  round: PublicRound | null;
  results: RoundResults | null;
  standings: PublicStanding[];
  matchIndex: number;
  serverNow: number;
}

export interface MatchOverPayload {
  roomCode: string;
  standings: PublicStanding[];
  totalRounds: number;
  finishedAt: number;
  serverNow: number;
}

export interface ArenaErrorPayload {
  code: string;
  message: string;
}

export interface CreateRoomResult extends RoomSummary {
  sharePath: string;
}

export interface OpenRoomEntry {
  code: string;
  hostName: string;
  level: CefrLevel;
  mode: ArenaGameMode;
  isPublic: boolean;
  maxPlayers: number;
  roundCount: number;
  playerCount: number;
  createdAt: number;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  totalPoints: number;
  gamesPlayed: number;
  wins: number;
  isYou: boolean;
}

export interface LeaderboardResult {
  scope: 'all' | 'week';
  entries: LeaderboardEntry[];
  you: LeaderboardEntry | null;
}

export interface ArenaHistoryEntry {
  matchId: string;
  roomCode: string;
  level: CefrLevel;
  finishedAt: string;
  score: number;
  correctAnswers: number;
  placement: number | null;
  leaguePoints: number;
}

export interface ArenaAck {
  ok: boolean;
  code?: string;
  message?: string;
  responseMs?: number;
}

export interface SpeakingWordResult {
  word: string;
  heard: string | null;
  correct: boolean;
}

export interface SpeakingAssessment {
  status: 'ok' | 'no_speech' | 'failed';
  transcript: string;
  isCorrect: boolean;
  score: number;
  wordScore: number;
  similarityScore: number;
  words: SpeakingWordResult[];
  extraWords: string[];
  missedWords: string[];
  message?: string;
}

export interface SpeakingPlayerResult {
  userId: string;
  displayName: string;
  answered: boolean;
  correct: boolean;
  failed: boolean;
  points: number;
  responseMs: number;
  quality: number;
  accuracy: number;
}

export interface SpeakingRoundResults {
  roundId: string;
  index: number;
  totalRounds: number;
  format: 'SPEAK_REPEAT';
  content: PublicQuestionContent;
  audio?: RoundAudio;
  players: SpeakingPlayerResult[];
  serverNow: number;
}

export interface SpeakingRoundSummary {
  roundId: string;
  roundIndex: number;
  promptId: string;
  targetEn: string;
  translationEs: string;
  quality: number;
  accuracy: number;
  correct: boolean;
  failed: boolean;
  answered: boolean;
  points: number;
  missedWords: string[];
  transcript: string;
}

export interface SpeakingSummaryPayload {
  roomCode: string;
  rounds: SpeakingRoundSummary[];
  serverNow: number;
}

export interface SpeakingRoomSnapshot {
  room: RoomSummary;
  you: PublicPlayer | null;
  players: PublicPlayer[];
  phase: ArenaPhase;
  countdownEndsAt: number | null;
  round: PublicRound | null;
  results: SpeakingRoundResults | null;
  myAssessment: SpeakingAssessment | null;
  assessmentRoundId: string | null;
  summary: SpeakingRoundSummary[];
  standings: PublicStanding[];
  matchIndex: number;
  serverNow: number;
}

export interface SpeakingProgress {
  answered: number;
  evaluated: number;
  total: number;
}
