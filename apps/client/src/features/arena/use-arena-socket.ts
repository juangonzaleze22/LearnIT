import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

import { getAccessToken, refreshSession } from '@/features/auth/session';
import { apiBaseUrl } from '@/lib/api';

import type {
  ArenaAck,
  ArenaErrorPayload,
  AnswerPayload,
  MatchOverPayload,
  PublicRound,
  RoomSnapshot,
  RoundResults,
} from './game-types';

export function arenaSocketUrl(): string {
  const configured = import.meta.env.VITE_SOCKET_URL?.trim();

  if (configured) {
    return configured.replace(/\/$/, '');
  }

  if (/^https?:\/\//i.test(apiBaseUrl)) {
    return apiBaseUrl.replace(/\/api\/?$/, '');
  }

  return window.location.origin;
}

export function arenaNamespaceUrl(): string {
  return `${arenaSocketUrl()}/arena`;
}

type AnswerState = 'idle' | 'sending' | 'sent';

interface ArenaSocketState {
  connected: boolean;
  snapshot: RoomSnapshot | null;
  round: PublicRound | null;
  results: RoundResults | null;
  countdownEndsAt: number | null;
  over: MatchOverPayload | null;
  error: ArenaErrorPayload | null;
  kicked: string | null;
  progress: { answered: number; total: number } | null;
  answerState: AnswerState;
}

function createInitialState(): ArenaSocketState {
  return {
    connected: false,
    snapshot: null,
    round: null,
    results: null,
    countdownEndsAt: null,
    over: null,
    error: null,
    kicked: null,
    progress: null,
    answerState: 'idle',
  };
}

function localizeRound(round: PublicRound): PublicRound {
  const offset = round.serverNow - Date.now();

  return {
    ...round,
    startedAt: round.startedAt - offset,
    endsAt: round.endsAt - offset,
    serverNow: Date.now(),
  };
}

export function useArenaSocket(code: string | undefined) {
  const socketRef = useRef<Socket | null>(null);
  const authRetriedRef = useRef(false);
  const answerInFlightRef = useRef<string | null>(null);
  const [state, setState] = useState<ArenaSocketState>(createInitialState);

  const emitAck = useCallback(
    (event: string, body: Record<string, unknown>) =>
      new Promise<ArenaAck>((resolve) => {
        const socket = socketRef.current;

        if (!socket || !socket.connected) {
          resolve({ ok: false, code: 'OFFLINE', message: 'Sin conexión al servidor.' });
          return;
        }

        socket.timeout(8_000).emit(event, body, (timeoutError: unknown, ack: ArenaAck) => {
          if (timeoutError) {
            resolve({
              ok: false,
              code: 'TIMEOUT',
              message: 'El servidor tardó en responder.',
            });
            return;
          }

          resolve(ack ?? { ok: false, code: 'EMPTY', message: 'Sin respuesta.' });
        });
      }),
    [],
  );

  const applySnapshot = useCallback((snapshot: RoomSnapshot) => {
    setState((current) => {
      const next: ArenaSocketState = {
        ...current,
        snapshot,
        countdownEndsAt:
          snapshot.countdownEndsAt === null
            ? null
            : Date.now() + (snapshot.countdownEndsAt - snapshot.serverNow),
      };

      if (snapshot.phase === 'ROUND' && snapshot.round) {
        next.round = localizeRound(snapshot.round);
        next.results = null;
        next.over = null;
      } else {
        answerInFlightRef.current = null;
        next.round = null;

        if (snapshot.phase === 'RESULTS' && snapshot.results) {
          next.results = snapshot.results;
        }

        if (snapshot.phase === 'LOBBY') {
          next.results = null;
          next.over = null;
          next.answerState = 'idle';
        }
      }

      return next;
    });
  }, []);

  useEffect(() => {
    if (!code) {
      return;
    }

    const normalized = code.trim().toUpperCase();
    const socket = io(arenaNamespaceUrl(), {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      autoConnect: false,
      auth: (callback) => {
        void (async () => {
          let token = getAccessToken();

          if (!token) {
            token = (await refreshSession())?.accessToken ?? null;
          }

          callback({ token: token ?? '' });
        })();
      },
    });

    socketRef.current = socket;

    const joinRoom = () => {
      socket.emit('room:join', { code: normalized }, (ack: ArenaAck) => {
        if (ack && ack.ok === false && ack.message) {
          setState((current) => ({
            ...current,
            error: { code: ack.code ?? 'JOIN_FAILED', message: ack.message ?? '' },
          }));
        }
      });
    };

    const onConnect = () => {
      authRetriedRef.current = false;
      setState((current) => ({ ...current, connected: true, error: null }));
      joinRoom();
    };

    const onDisconnect = () => {
      setState((current) => ({ ...current, connected: false }));
    };

    const onConnectError = (error: Error) => {
      void (async () => {
        if (!authRetriedRef.current) {
          authRetriedRef.current = true;
          await refreshSession();
          socket.connect();
          return;
        }

        setState((current) => ({
          ...current,
          error: {
            code: 'CONNECTION_ERROR',
            message: error.message || 'No pudimos conectar con la arena.',
          },
        }));
      })();
    };

    const onRoomState = (snapshot: RoomSnapshot) => {
      applySnapshot(snapshot);
    };

    const onCountdown = (payload: { endsAt: number | null; serverNow: number }) => {
      setState((current) => ({
        ...current,
        countdownEndsAt:
          payload.endsAt === null
            ? null
            : Date.now() + (payload.endsAt - payload.serverNow),
      }));
    };

    const onRound = (incoming: PublicRound) => {
      const round = localizeRound(incoming);
      answerInFlightRef.current = null;
      setState((current) => ({
        ...current,
        round,
        results: null,
        over: null,
        answerState: 'idle',
        progress: null,
        countdownEndsAt: null,
        snapshot: current.snapshot
          ? { ...current.snapshot, phase: 'ROUND', round }
          : current.snapshot,
      }));
    };

    const onRoundEnd = (results: RoundResults) => {
      answerInFlightRef.current = null;
      setState((current) => ({
        ...current,
        round: null,
        results,
        answerState: 'idle',
        progress: null,
        snapshot: current.snapshot
          ? { ...current.snapshot, phase: 'RESULTS', results }
          : current.snapshot,
      }));
    };

    const onProgress = (payload: { answered: number; total: number }) => {
      setState((current) => ({ ...current, progress: payload }));
    };

    const onGameOver = (payload: MatchOverPayload) => {
      answerInFlightRef.current = null;
      setState((current) => ({
        ...current,
        over: payload,
        round: null,
        results: null,
        answerState: 'idle',
        snapshot: current.snapshot
          ? { ...current.snapshot, phase: 'FINISHED', standings: payload.standings }
          : current.snapshot,
      }));
    };

    const onKicked = (payload: { message?: string }) => {
      setState((current) => ({
        ...current,
        kicked: payload.message ?? 'El anfitrión te sacó de la sala.',
      }));
    };

    const onCancelled = (payload: ArenaErrorPayload) => {
      setState((current) => ({ ...current, error: payload }));
    };

    const onError = (payload: ArenaErrorPayload) => {
      if (payload.code === 'AUTH_INVALID' || payload.code === 'AUTH_REQUIRED') {
        void (async () => {
          await refreshSession();
          if (socketRef.current === socket) {
            socket.connect();
          }
        })();
        return;
      }

      setState((current) => ({ ...current, error: payload }));
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('room:state', onRoomState);
    socket.on('game:countdown', onCountdown);
    socket.on('game:round', onRound);
    socket.on('game:round_end', onRoundEnd);
    socket.on('game:answer_progress', onProgress);
    socket.on('game:over', onGameOver);
    socket.on('game:cancelled', onCancelled);
    socket.on('room:kicked', onKicked);
    socket.on('arena:error', onError);

    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('room:state', onRoomState);
      socket.off('game:countdown', onCountdown);
      socket.off('game:round', onRound);
      socket.off('game:round_end', onRoundEnd);
      socket.off('game:answer_progress', onProgress);
      socket.off('game:over', onGameOver);
      socket.off('game:cancelled', onCancelled);
      socket.off('room:kicked', onKicked);
      socket.off('arena:error', onError);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [code, applySnapshot]);

  const ready = useCallback(
    async (value: boolean) => {
      const ack = await emitAck('room:ready', { code, ready: value });
      if (ack.ok === false && ack.message) {
        setState((current) => ({
          ...current,
          error: { code: ack.code ?? 'ERROR', message: ack.message ?? '' },
        }));
      }
      return ack;
    },
    [code, emitAck],
  );

  const start = useCallback(async () => emitAck('room:start', { code }), [code, emitAck]);

  const rematch = useCallback(
    async () => emitAck('room:rematch', { code }),
    [code, emitAck],
  );

  const leave = useCallback(async () => {
    const ack = await emitAck('room:leave', { code });
    socketRef.current?.disconnect();
    return ack;
  }, [code, emitAck]);

  const kick = useCallback(
    async (userId: string) => emitAck('room:kick', { code, userId }),
    [code, emitAck],
  );

  const answer = useCallback(
    async (answerPayload: AnswerPayload) => {
      const round = state.round;

      if (!round || answerInFlightRef.current === round.id) {
        return;
      }

      const roundId = round.id;
      answerInFlightRef.current = roundId;
      setState((current) => ({ ...current, answerState: 'sending' }));
      const ack = await emitAck('game:answer', {
        roundId,
        answer: answerPayload,
      });

      if (answerInFlightRef.current === roundId) {
        answerInFlightRef.current = null;
      }

      setState((current) => {
        if (current.round?.id !== roundId) {
          return current;
        }

        return {
          ...current,
          answerState: ack.ok ? 'sent' : 'idle',
          error:
            ack.ok === false && ack.message
              ? { code: ack.code ?? 'ERROR', message: ack.message }
              : current.error,
        };
      });

      return ack;
    },
    [emitAck, state.round],
  );

  const clearError = useCallback(() => {
    setState((current) => ({ ...current, error: null }));
  }, []);

  return {
    ...state,
    phase: state.snapshot?.phase ?? 'LOBBY',
    ready,
    start,
    rematch,
    leave,
    kick,
    answer,
    clearError,
    socketUrl: arenaNamespaceUrl(),
    code: code ?? null,
  };
}
