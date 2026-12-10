import { useQuery } from '@tanstack/react-query';

import { apiBaseUrl } from '@/lib/api';

export interface HealthResponse {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  environment: string;
  timestamp: string;
  checks: {
    database: {
      status: 'up' | 'down';
      latencyMs: number | null;
    };
  };
}

async function getHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(`${apiBaseUrl}/health`, {
    signal,
    headers: { Accept: 'application/json' },
  });

  const body = (await response.json()) as HealthResponse;

  if (!response.ok && response.status !== 503) {
    throw new Error(`Health check failed with status ${response.status}`);
  }

  return body;
}

export function useHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => getHealth(signal),
    retry: 1,
    refetchInterval: 30_000,
  });
}
