export function shareUrlForRoom(code: string): string {
  const configured = import.meta.env.VITE_PUBLIC_APP_URL?.trim();

  if (configured) {
    return `${configured.replace(/\/$/, '')}/app/arena/room/${code}`;
  }

  return `${window.location.origin}/app/arena/room/${code}`;
}

export async function copyArenaLink(url: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}

export async function shareArenaLink(url: string, code: string): Promise<boolean> {
  if (!navigator.share) {
    return false;
  }

  try {
    await navigator.share({
      title: `Arena LearnIt · ${code}`,
      text: `Únete a mi partida de inglés en LearnIt: ${code}`,
      url,
    });
    return true;
  } catch {
    return true;
  }
}
