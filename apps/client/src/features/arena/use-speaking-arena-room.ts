import { useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '@/features/auth/auth-provider';
import {
  copyArenaLink,
  shareArenaLink,
  shareUrlForRoom,
} from '@/features/arena/arena-share';
import { hapticTap } from '@/features/arena/arena-haptics';
import { playArenaSound } from '@/features/arena/arena-sound';
import { useArenaRoomEffects } from '@/features/arena/use-arena-room-effects';
import { useCountdown } from '@/features/arena/use-countdown';
import { useSpeakingArenaSocket } from '@/features/arena/use-speaking-arena-socket';

export function useSpeakingArenaRoom(code: string) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const arena = useSpeakingArenaSocket(code);
  const reducedMotion = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const room = arena.snapshot?.room;
  const players = arena.snapshot?.players ?? [];
  const you = players.find((player) => player.userId === user?.id);
  const isHost = Boolean(you?.isHost);
  const readyCount = players.filter((player) => player.ready && player.connected).length;
  const connectedCount = players.filter((player) => player.connected).length;
  const shareUrl = room ? shareUrlForRoom(room.code) : '';
  const feedbackError = actionError ?? arena.error?.message ?? null;
  const countdownRemaining = useCountdown(
    arena.phase === 'COUNTDOWN' ? arena.countdownEndsAt : null,
  );
  const countdownSeconds = Math.max(0, Math.ceil(countdownRemaining / 1000));

  useArenaRoomEffects(arena, user?.id, countdownSeconds, 'speaking');

  async function copyLink() {
    if (!shareUrl) {
      return;
    }

    if (await copyArenaLink(shareUrl)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } else {
      setActionError('No pudimos copiar el link. Compártelo manualmente.');
    }
  }

  async function shareLink() {
    if (!shareUrl || !room) {
      return;
    }

    if (!(await shareArenaLink(shareUrl, room.code))) {
      await copyLink();
    }
  }

  async function handleReady() {
    hapticTap();
    const ack = await arena.ready(!you?.ready);

    if (!ack.ok) {
      setActionError(ack.message ?? 'No pudimos actualizar tu estado.');
    }
  }

  async function handleStart() {
    const ack = await arena.start();

    if (!ack.ok) {
      setActionError(ack.message ?? 'No pudimos iniciar la partida.');
    }
  }

  async function handleLeave() {
    await arena.leave();
    navigate('/app/arena');
  }

  async function handleRematch() {
    const ack = await arena.rematch();

    if (!ack.ok) {
      setActionError(ack.message ?? 'No pudimos iniciar la revancha.');
    }
  }

  function handleSubmit(audio: Blob) {
    if (!arena.round) {
      return;
    }

    playArenaSound('answer');
    hapticTap();
    return arena.submitAudio(arena.round.id, audio);
  }

  function handleTick(seconds: number) {
    if (seconds <= 5 && seconds > 0) {
      playArenaSound('urgentTick');
    } else if (seconds === 10) {
      playArenaSound('tick');
    }
  }

  return {
    arena,
    user,
    reducedMotion,
    room,
    players,
    you,
    isHost,
    readyCount,
    connectedCount,
    feedbackError,
    countdownSeconds,
    copied,
    copyLink,
    shareLink,
    handleReady,
    handleStart,
    handleLeave,
    handleRematch,
    handleSubmit,
    handleTick,
  };
}

export type SpeakingArenaRoomState = ReturnType<typeof useSpeakingArenaRoom>;
