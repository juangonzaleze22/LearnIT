export function isConnectionError(error: unknown): boolean {
  if (!error) {
    return false;
  }

  if (typeof error === 'object' && error !== null && 'status' in error) {
    if ((error as { status?: unknown }).status === 0) {
      return true;
    }
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true;
  }

  return error instanceof TypeError;
}

export function errorDescription(
  error: unknown,
  fallback = 'Algo salió mal. Inténtalo de nuevo.',
): string {
  return isConnectionError(error)
    ? 'Revisa tu conexión e inténtalo de nuevo.'
    : fallback;
}
