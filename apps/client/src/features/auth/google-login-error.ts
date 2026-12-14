const googleErrorMessage: Record<string, string> = {
  cancelled: 'Cancelaste el inicio de sesión con Google.',
  invalid_state: 'La sesión de Google expiró. Inténtalo de nuevo.',
  unavailable: 'El inicio de sesión con Google no está disponible por ahora.',
  failed: 'No pudimos iniciar sesión con Google. Inténtalo de nuevo.',
};

export function googleLoginError(code: string | null): string | null {
  if (!code) {
    return null;
  }

  return googleErrorMessage[code] ?? googleErrorMessage.failed;
}
