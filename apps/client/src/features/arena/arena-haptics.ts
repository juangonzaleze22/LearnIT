import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

import { isNativePlatform } from '@/features/auth/platform';

function vibrate(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(pattern);
  }
}

function impact(style: ImpactStyle): void {
  if (isNativePlatform) {
    void Haptics.impact({ style }).catch(() => undefined);
    return;
  }

  vibrate(8);
}

export function hapticTap(): void {
  impact(ImpactStyle.Light);
}

export function hapticSuccess(): void {
  if (isNativePlatform) {
    void Haptics.notification({ type: NotificationType.Success }).catch(() => undefined);
    return;
  }

  vibrate([12, 40, 18]);
}

export function hapticError(): void {
  if (isNativePlatform) {
    void Haptics.notification({ type: NotificationType.Error }).catch(() => undefined);
    return;
  }

  vibrate([30, 40, 30]);
}

export function hapticWin(): void {
  if (isNativePlatform) {
    void Haptics.notification({ type: NotificationType.Success }).catch(() => undefined);
    return;
  }

  vibrate([20, 60, 20, 60, 40]);
}
