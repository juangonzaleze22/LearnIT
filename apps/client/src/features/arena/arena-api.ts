import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authorizedRequest } from '@/features/auth/session';

import type {
  ArenaHistoryEntry,
  CreateRoomResult,
  LeaderboardResult,
  OpenRoomEntry,
  RoomSummary,
} from './game-types';

const arenaKey = ['arena'] as const;

export function useOpenRooms() {
  return useQuery({
    queryKey: [...arenaKey, 'rooms'],
    queryFn: () => authorizedRequest<OpenRoomEntry[]>('/arena/rooms'),
    refetchInterval: 8_000,
  });
}

export function useArenaRoomPreview(code: string | undefined) {
  return useQuery({
    queryKey: [...arenaKey, 'room', code],
    queryFn: () => authorizedRequest<RoomSummary>(`/arena/rooms/${code}`),
    enabled: Boolean(code),
    retry: false,
  });
}

export function useArenaLeaderboard(scope: 'all' | 'week') {
  return useQuery({
    queryKey: [...arenaKey, 'leaderboard', scope],
    queryFn: () =>
      authorizedRequest<LeaderboardResult>(`/arena/leaderboard?scope=${scope}`),
  });
}

export function useArenaHistory() {
  return useQuery({
    queryKey: [...arenaKey, 'history'],
    queryFn: () => authorizedRequest<ArenaHistoryEntry[]>('/arena/history'),
  });
}

export function useCreateArenaRoom() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: {
      level: string;
      isPublic: boolean;
      maxPlayers: number;
      roundCount: number;
    }) =>
      authorizedRequest<CreateRoomResult>('/arena/rooms', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: [...arenaKey, 'rooms'] });
    },
  });
}
