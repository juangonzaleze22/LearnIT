import type { CefrLevel } from '@prisma/client';

export type ArenaPhase = 'LOBBY' | 'COUNTDOWN' | 'ROUND' | 'RESULTS' | 'FINISHED';

export type ArenaRoomStatus = 'WAITING' | 'LIVE' | 'CLOSED';

export type ArenaGameMode = 'QUIZ' | 'SPEAK_REPEAT';

export type GameFormat =
  | 'TEXT_MCQ'
  | 'AUDIO_MCQ'
  | 'IMAGE_MCQ'
  | 'TRUE_FALSE'
  | 'WORD_ORDER'
  | 'MATCH_PAIRS';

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

export interface RoundDefinition {
  id: string;
  index: number;
  questionId: string;
  format: GameFormat;
  difficulty: number;
  content: PublicQuestionContent;
  correctAnswer: CorrectAnswer;
  explanation: string;
  audioText: string | null;
  durationMs: number;
  basePoints: number;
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

export interface RoundAnswerRecord {
  userId: string;
  answer: AnswerPayload;
  receivedAt: number;
  responseMs: number;
  correct: boolean;
  points: number;
  speedBonus: number;
  streakBonus: number;
  streakBefore: number;
  bestStreakBefore: number;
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

export interface CreateRoomInput {
  level: CefrLevel;
  isPublic?: boolean;
  maxPlayers?: number;
  roundCount?: number;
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

export interface ArenaBroadcaster {
  toRoom: (code: string, event: string, payload: unknown) => void;
  toUser: (userId: string, event: string, payload: unknown) => void;
}

export class ArenaException extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ArenaException';
  }
}
