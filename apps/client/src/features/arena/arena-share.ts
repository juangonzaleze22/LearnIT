export function shareUrlForRoom(code: string): string {
  const configured = import.meta.env.VITE_PUBLIC_APP_URL?.trim();

  if (configured) {
    return `${configured.replace(/\/$/, '')}/app/arena/room/${code}`;
  }

  return `${window.location.origin}/app/arena/room/${code}`;
}
