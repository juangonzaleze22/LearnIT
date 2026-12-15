import { randomInt } from 'node:crypto';

import type { CefrLevel } from '@prisma/client';

import type { SynthesizedSpeech } from '../voice/voice.types';
import type {
  RoundAnswerRecord,
  RoundAudio,
  RoundDefinition,
  RoundResults,
  RoomSnapshot,
} from './arena.types';

export type ArenaRoomPhase = RoomSnapshot['phase'];

export interface ArenaPlayerState {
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

export interface ArenaRoomState {
  id: string;
  code: string;
  hostId: string;
  hostName: string;
  level: CefrLevel;
  isPublic: boolean;
  maxPlayers: number;
  roundCount: number;
  status: 'WAITING' | 'LIVE' | 'CLOSED';
  phase: ArenaRoomPhase;
  players: Map<string, ArenaPlayerState>;
  matchId: string | null;
  matchIndex: number;
  plan: RoundDefinition[];
  roundIndex: number;
  roundStartedAt: number;
  roundEndsAt: number;
  answers: Map<string, RoundAnswerRecord>;
  lastResults: RoundResults | null;
  countdownEndsAt: number | null;
  timer: NodeJS.Timeout | null;
  createdAt: number;
  updatedAt: number;
  audioCache: Map<string, SynthesizedSpeech | null>;
  audioPromises: Map<string, Promise<SynthesizedSpeech | null>>;
}

export type ArenaRoomInit = Pick<
  ArenaRoomState,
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

export const MIN_ARENA_PLAYERS = 2;
export const ARENA_AUDIO_WAIT_MS = 5_000;

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function randomArenaCode(length = 6): string {
  let code = '';
  for (let index = 0; index < length; index += 1) {
    code += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)];
  }
  return code;
}

export function clampArenaValue(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function toRoundAudio(speech: SynthesizedSpeech): RoundAudio {
  return {
    audioBase64: speech.audioBase64,
    mimeType: speech.mimeType,
    sampleRate: speech.sampleRate,
    durationSeconds: speech.durationSeconds,
  };
}

export function createArenaRoomState(init: ArenaRoomInit): ArenaRoomState {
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
    answers: new Map(),
    lastResults: null,
    countdownEndsAt: null,
    timer: null,
    createdAt: init.createdAt,
    updatedAt: Date.now(),
    audioCache: new Map(),
    audioPromises: new Map(),
  };
}
