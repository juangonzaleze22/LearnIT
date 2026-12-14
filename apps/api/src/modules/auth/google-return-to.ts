export function sanitizeReturnTo(value: string | undefined): string {
  if (!value) {
    return '/app';
  }

  const trimmed = value.trim();
  const isAppPath =
    trimmed === '/app' ||
    trimmed.startsWith('/app/') ||
    trimmed.startsWith('/app?') ||
    trimmed.startsWith('/app#');

  if (
    !isAppPath ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    /[\r\n]/.test(trimmed)
  ) {
    return '/app';
  }

  return trimmed;
}
