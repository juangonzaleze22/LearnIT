export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

export const GEMINI_RETRY_ATTEMPTS = 3;

export function retryDelayMs(attempt: number): number {
  return 800 * attempt + Math.floor(Math.random() * 300);
}
