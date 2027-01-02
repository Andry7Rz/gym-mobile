import * as Haptics from 'expo-haptics';
import { useSettingsStore } from '../store/settings.store';

export type HapticKind =
  | 'selection'
  | 'light'
  | 'medium'
  | 'heavy'
  | 'success'
  | 'warning'
  | 'error';

/**
 * Dispara feedback háptico únicamente si el usuario tiene activada la preferencia `hapticsEnabled`.
 */
export function triggerHaptic(kind: HapticKind = 'selection'): void {
  if (!useSettingsStore.getState().hapticsEnabled) {
    return;
  }

  switch (kind) {
    case 'selection':
      Haptics.selectionAsync().catch(() => undefined);
      break;
    case 'light':
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
      break;
    case 'medium':
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
      break;
    case 'heavy':
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => undefined);
      break;
    case 'success':
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
      break;
    case 'warning':
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
        () => undefined,
      );
      break;
    case 'error':
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => undefined,
      );
      break;
  }
}
