import { randomInt } from 'node:crypto';

import type { CefrLevel } from '@prisma/client';

import type { RoundAudio } from '../arena/arena.types';
import type { SpeakingAssessment } from './speaking-arena.engine';
import type {
  SpeakingRoomSummary,
  SpeakingRoundDefinition,
  SpeakingRoundResults,
  SpeakingRoundSummary,
} from './speaking-arena.types';

export type SpeakingPhase = SpeakingRoomSummary['phase'];

export interface SpeakingPlayerState {
  userId: string;
  displayName: string;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  socketId: string | null;
  score: number;
  correctAnswers: number;
  streak: number;
  bestStreak: number;
  totalResponseMs: number;
  placement: number | null;
  leaguePoints: number;
  joinedAt: number;
}

export interface SpeakingAttemptFinal {
  answered: boolean;
  correct: boolean;
  failed: boolean;
  points: number;
  responseMs: number;
  quality: number;
  accuracy: number;
}

export interface SpeakingAttemptState {
  userId: string;
  responseMs: number;
  receivedAt: number;
  status: 'pending' | 'done' | 'failed';
  evaluated: boolean;
  assessment: SpeakingAssessment | null;
  final: SpeakingAttemptFinal | null;
}

export interface SpeakingRoomState {
  id: string;
  code: string;
  hostId: string;
  hostName: string;
  level: CefrLevel;
  isPublic: boolean;
  maxPlayers: number;
  roundCount: number;
  status: 'WAITING' | 'LIVE' | 'CLOSED';
  phase: SpeakingPhase;
  players: Map<string, SpeakingPlayerState>;
  matchId: string | null;
  matchIndex: number;
  plan: SpeakingRoundDefinition[];
  roundIndex: number;
  roundStartedAt: number;
  roundEndsAt: number;
  roundClosed: boolean;
  finalizedRoundId: string | null;
  attempts: Map<string, SpeakingAttemptState>;
  lastResults: SpeakingRoundResults | null;
  lastAssessments: Map<string, SpeakingAssessment | null>;
  lastRoundAudio: RoundAudio | null;
  summaries: Map<string, SpeakingRoundSummary[]>;
  countdownEndsAt: number | null;
  timer: NodeJS.Timeout | null;
  resultsTimer: NodeJS.Timeout | null;
  graceTimer: NodeJS.Timeout | null;
  createdAt: number;
  updatedAt: number;
}

export type SpeakingRoomInit = Pick<
  SpeakingRoomState,
  | 'id'
  | 'code'
  | 'hostId'
  | 'hostName'
  | 'level'
  | 'isPublic'
  | 'maxPlayers'
  | 'roundCount'
  | 'createdAt'
> & { matchIndex?: number };

export const MIN_SPEAKING_PLAYERS = 2;

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function randomSpeakingCode(length = 6): string {
  let code = '';
  for (let index = 0; index < length; index += 1) {
    code += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)];
  }
  return code;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function emptyAttemptResult(round: SpeakingRoundDefinition): SpeakingAttemptFinal {
  return {
    answered: false,
    correct: false,
    failed: false,
    points: 0,
    responseMs: round.durationMs,
    quality: 0,
    accuracy: 0,
  };
}

export function createSpeakingRoomState(init: SpeakingRoomInit): SpeakingRoomState {
  return {
    id: init.id,
    code: init.code,
    hostId: init.hostId,
    hostName: init.hostName,
    level: init.level,
    isPublic: init.isPublic,
    maxPlayers: init.maxPlayers,
    roundCount: init.roundCount,
    status: 'WAITING',
    phase: 'LOBBY',
    players: new Map(),
    matchId: null,
    matchIndex: init.matchIndex ?? 0,
    plan: [],
    roundIndex: -1,
    roundStartedAt: 0,
    roundEndsAt: 0,
    roundClosed: false,
    finalizedRoundId: null,
    attempts: new Map(),
    lastResults: null,
    lastAssessments: new Map(),
    lastRoundAudio: null,
    summaries: new Map(),
    countdownEndsAt: null,
    timer: null,
    resultsTimer: null,
    graceTimer: null,
    createdAt: init.createdAt,
    updatedAt: Date.now(),
  };
}
