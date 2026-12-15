import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

import { getAccessToken, refreshSession } from '@/features/auth/session';

import type {
  ArenaAck,
  ArenaErrorPayload,
  MatchOverPayload,
  PublicRound,
  SpeakingAssessment,
  SpeakingProgress,
  SpeakingRoomSnapshot,
  SpeakingRoundResults,
  SpeakingRoundSummary,
  SpeakingSummaryPayload,
} from './game-types';
import { arenaSocketUrl } from './use-arena-socket';

export function speakingArenaNamespaceUrl(): string {
  return `${arenaSocketUrl()}/arena-speaking`;
}

type SubmitState = 'idle' | 'sending' | 'sent';

interface SpeakingSocketState {
  connected: boolean;
  snapshot: SpeakingRoomSnapshot | null;
  round: PublicRound | null;
  results: SpeakingRoundResults | null;
  myAssessment: SpeakingAssessment | null;
  assessmentRoundId: string | null;
  summary: SpeakingRoundSummary[];
  countdownEndsAt: number | null;
  over: MatchOverPayload | null;
  error: ArenaErrorPayload | null;
  kicked: string | null;
  progress: SpeakingProgress | null;
  submitState: SubmitState;
}

function createInitialState(): SpeakingSocketState {
  return {
    connected: false,
    snapshot: null,
    round: null,
    results: null,
    myAssessment: null,
    assessmentRoundId: null,
    summary: [],
    countdownEndsAt: null,
    over: null,
    error: null,
    kicked: null,
    progress: null,
    submitState: 'idle',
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

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : '');
    };
    reader.onerror = () => reject(new Error('No pudimos leer la grabación.'));
    reader.readAsDataURL(blob);
  });
}

export function useSpeakingArenaSocket(code: string | undefined) {
  const socketRef = useRef<Socket | null>(null);
  const authRetriedRef = useRef(false);
  const submitInFlightRef = useRef<string | null>(null);
  const [state, setState] = useState<SpeakingSocketState>(createInitialState);

  const emitAck = useCallback(
    (event: string, body: Record<string, unknown>, timeoutMs = 8_000) =>
      new Promise<ArenaAck>((resolve) => {
        const socket = socketRef.current;

        if (!socket || !socket.connected) {
          resolve({ ok: false, code: 'OFFLINE', message: 'Sin conexión al servidor.' });
          return;
        }

        socket.timeout(timeoutMs).emit(event, body, (timeoutError: unknown, ack: ArenaAck) => {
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

  const applySnapshot = useCallback((snapshot: SpeakingRoomSnapshot) => {
    setState((current) => {
      const next: SpeakingSocketState = {
        ...current,
        snapshot,
        countdownEndsAt:
          snapshot.countdownEndsAt === null
            ? null
            : Date.now() + (snapshot.countdownEndsAt - snapshot.serverNow),
      };

      if (snapshot.assessmentRoundId !== null) {
        next.myAssessment = snapshot.myAssessment;
        next.assessmentRoundId = snapshot.assessmentRoundId;
      }

      if (snapshot.phase === 'ROUND' && snapshot.round) {
        const round = localizeRound(snapshot.round);
        const isNewRound = current.round?.id !== round.id;

        if (isNewRound) {
          next.progress = null;
          next.myAssessment = null;
          next.assessmentRoundId = null;
        }

        next.round = round;
        next.results = null;
        next.over = null;
        next.submitState = snapshot.you?.answered ? 'sent' : 'idle';
      } else {
        next.round = null;

        if (snapshot.phase === 'RESULTS' && snapshot.results) {
          next.results = snapshot.results;
          next.over = null;
          next.submitState = 'idle';
        }

        if (snapshot.phase === 'LOBBY') {
          next.results = null;
          next.over = null;
          next.summary = [];
          next.myAssessment = null;
          next.assessmentRoundId = null;
          next.submitState = 'idle';
        }

        if (snapshot.phase === 'FINISHED') {
          if (snapshot.summary.length > 0) {
            next.summary = snapshot.summary;
          }
          next.submitState = 'idle';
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
    const socket = io(speakingArenaNamespaceUrl(), {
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
            message: error.message || 'No pudimos conectar con Arena Speaking.',
          },
        }));
      })();
    };

    const onRoomState = (snapshot: SpeakingRoomSnapshot) => {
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
      submitInFlightRef.current = null;
      setState((current) => ({
        ...current,
        round,
        results: null,
        over: null,
        myAssessment: null,
        assessmentRoundId: null,
        submitState: 'idle',
        progress: null,
        countdownEndsAt: null,
        snapshot: current.snapshot
          ? { ...current.snapshot, phase: 'ROUND', round }
          : current.snapshot,
      }));
    };

    const onRoundEnd = (results: SpeakingRoundResults) => {
      submitInFlightRef.current = null;
      setState((current) => ({
        ...current,
        round: null,
        results,
        submitState: 'idle',
        progress: null,
        myAssessment:
          current.assessmentRoundId === results.roundId ? current.myAssessment : null,
        assessmentRoundId:
          current.assessmentRoundId === results.roundId
            ? current.assessmentRoundId
            : null,
        snapshot: current.snapshot
          ? { ...current.snapshot, phase: 'RESULTS', results }
          : current.snapshot,
      }));
    };

    const onAssessment = (payload: {
      roundId: string;
      assessment: SpeakingAssessment | null;
    }) => {
      setState((current) => ({
        ...current,
        myAssessment: payload.assessment,
        assessmentRoundId: payload.roundId,
      }));
    };

    const onProgress = (payload: SpeakingProgress) => {
      setState((current) => ({ ...current, progress: payload }));
    };

    const onSummary = (payload: SpeakingSummaryPayload) => {
      setState((current) => ({
        ...current,
        summary: payload.rounds,
      }));
    };

    const onGameOver = (payload: MatchOverPayload) => {
      submitInFlightRef.current = null;
      setState((current) => ({
        ...current,
        over: payload,
        round: null,
        results: null,
        submitState: 'idle',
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
    socket.on('speaking:assessment', onAssessment);
    socket.on('game:answer_progress', onProgress);
    socket.on('speaking:summary', onSummary);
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
      socket.off('speaking:assessment', onAssessment);
      socket.off('game:answer_progress', onProgress);
      socket.off('speaking:summary', onSummary);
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

  const submitAudio = useCallback(
    async (roundId: string, audio: Blob) => {
      if (submitInFlightRef.current === roundId) {
        return { ok: false, code: 'IN_FLIGHT', message: 'Ya estamos evaluando tu audio.' };
      }

      submitInFlightRef.current = roundId;
      setState((current) => ({ ...current, submitState: 'sending' }));

      let audioBase64 = '';

      try {
        audioBase64 = await blobToBase64(audio);
      } catch {
        submitInFlightRef.current = null;
        setState((current) => ({
          ...current,
          submitState: 'idle',
          error: { code: 'AUDIO_READ', message: 'No pudimos leer la grabación.' },
        }));
        return { ok: false, code: 'AUDIO_READ', message: 'No pudimos leer la grabación.' };
      }

      const ack = await emitAck(
        'speaking:submit',
        {
          roundId,
          audioBase64,
          mimeType: 'audio/wav',
        },
        20_000,
      );

      if (submitInFlightRef.current === roundId) {
        submitInFlightRef.current = null;
      }

      setState((current) => {
        if (current.round?.id !== roundId) {
          return current;
        }

        return {
          ...current,
          submitState: ack.ok ? 'sent' : 'idle',
          error:
            ack.ok === false && ack.message
              ? { code: ack.code ?? 'ERROR', message: ack.message }
              : current.error,
        };
      });

      return ack;
    },
    [emitAck],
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
    submitAudio,
    clearError,
    socketUrl: speakingArenaNamespaceUrl(),
    code: code ?? null,
  };
}
