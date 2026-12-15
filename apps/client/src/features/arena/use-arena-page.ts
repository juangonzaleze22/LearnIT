import { useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '@/features/auth/auth-provider';
import type { CefrLevel } from '@/features/auth/auth.types';
import {
  useCreateArenaRoom,
  useCreateSpeakingRoom,
  useOpenRooms,
} from '@/features/arena/arena-api';
import type { ArenaGameMode } from '@/features/arena/game-types';

export function useArenaPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const rooms = useOpenRooms();
  const createQuizRoom = useCreateArenaRoom();
  const createSpeakingRoom = useCreateSpeakingRoom();
  const reducedMotion = useReducedMotion();
  const [mode, setMode] = useState<ArenaGameMode>('QUIZ');
  const [level, setLevel] = useState<CefrLevel>(user?.estimatedCefr ?? 'A2');
  const [isPublic, setIsPublic] = useState(true);
  const [maxPlayers, setMaxPlayers] = useState(8);
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const isSpeaking = mode === 'SPEAK_REPEAT';
  const creating = createQuizRoom.isPending || createSpeakingRoom.isPending;
  const createError = isSpeaking ? createSpeakingRoom.error : createQuizRoom.error;
  const playerOptions = isSpeaking ? [2, 3, 4] : [2, 3, 4, 5, 6, 7, 8];

  function handleModeChange(nextMode: ArenaGameMode) {
    setMode(nextMode);

    if (nextMode === 'SPEAK_REPEAT' && maxPlayers > 4) {
      setMaxPlayers(4);
    }
  }

  async function handleCreate() {
    try {
      const payload = {
        level,
        isPublic,
        maxPlayers: isSpeaking ? Math.min(maxPlayers, 4) : maxPlayers,
        roundCount: 10,
      };
      const room = isSpeaking
        ? await createSpeakingRoom.mutateAsync(payload)
        : await createQuizRoom.mutateAsync(payload);
      navigate(`/app/arena/room/${room.code}`);
    } catch {
      // The mutation error is surfaced below.
    }
  }

  function handleJoin(event?: React.FormEvent) {
    event?.preventDefault();

    if (joinCode.length !== 6) {
      setJoinError('Escribe el código completo de 6 caracteres.');
      return;
    }

    setJoinError(null);
    navigate(`/app/arena/room/${joinCode}`);
  }

  return {
    user,
    rooms,
    reducedMotion,
    mode,
    level,
    setLevel,
    isPublic,
    setIsPublic,
    maxPlayers,
    setMaxPlayers,
    joinCode,
    setJoinCode,
    joinError,
    isSpeaking,
    creating,
    createError,
    playerOptions,
    handleModeChange,
    handleCreate,
    handleJoin,
  };
}

export type ArenaPageState = ReturnType<typeof useArenaPage>;
