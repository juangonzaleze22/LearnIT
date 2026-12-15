import type { CefrLevel } from '@prisma/client';

import type {
  ArenaBroadcaster,
  ArenaErrorPayload,
  ArenaGameMode,
  ArenaHistoryEntry,
  ArenaRoomStatus,
  LeaderboardEntry,
  LeaderboardResult,
  PublicPlayer,
  PublicStanding,
  RoundAudio,
} from '../arena/arena.types';
import type { SpeakingAssessment } from './speaking-arena.engine';

export type SpeakingRoundFormat = 'SPEAK_REPEAT';

export interface SpeakingPromptContent {
  topic: string;
  topicEs: string;
  contextSpeaker: string;
  contextEn: string;
  contextEs: string;
  speaker: string;
  targetEn: string;
  translationEs: string;
}

export interface SpeakingRoundDefinition {
  id: string;
  index: number;
  promptId: string;
  format: SpeakingRoundFormat;
  difficulty: number;
  content: SpeakingPromptContent;
  durationMs: number;
  basePoints: number;
  audioText: string;
}

export interface PublicSpeakingRound {
  id: string;
  index: number;
  totalRounds: number;
  format: SpeakingRoundFormat;
  content: SpeakingPromptContent;
  durationMs: number;
  startedAt: number;
  endsAt: number;
  audio?: RoundAudio;
  fallbackText?: string;
  serverNow: number;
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
  format: SpeakingRoundFormat;
  content: SpeakingPromptContent;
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

export interface SpeakingRoomSummary {
  code: string;
  hostId: string;
  hostName: string;
  level: CefrLevel;
  mode: ArenaGameMode;
  isPublic: boolean;
  maxPlayers: number;
  roundCount: number;
  status: ArenaRoomStatus;
  phase: 'LOBBY' | 'COUNTDOWN' | 'ROUND' | 'RESULTS' | 'FINISHED';
  playerCount: number;
  createdAt: number;
}

export interface SpeakingRoomSnapshot {
  room: SpeakingRoomSummary;
  you: PublicPlayer | null;
  players: PublicPlayer[];
  phase: SpeakingRoomSummary['phase'];
  countdownEndsAt: number | null;
  round: PublicSpeakingRound | null;
  results: SpeakingRoundResults | null;
  myAssessment: SpeakingAssessment | null;
  assessmentRoundId: string | null;
  summary: SpeakingRoundSummary[];
  standings: PublicStanding[];
  matchIndex: number;
  serverNow: number;
}

export interface SpeakingMatchOverPayload {
  roomCode: string;
  standings: PublicStanding[];
  totalRounds: number;
  finishedAt: number;
  serverNow: number;
}

export interface CreateSpeakingRoomInput {
  level: CefrLevel;
  isPublic?: boolean;
  maxPlayers?: number;
  roundCount?: number;
}

export interface SpeakingAckError extends ArenaErrorPayload {
  ok?: false;
}

export type {
  ArenaBroadcaster,
  ArenaErrorPayload,
  ArenaHistoryEntry,
  LeaderboardEntry,
  LeaderboardResult,
  RoundAudio,
};
