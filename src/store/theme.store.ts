import { useMemo } from 'react';
import { vars } from 'nativewind';
import {
  getThemeColors,
  getThemeCssVars,
  ThemeColors,
  ThemeMode,
  ThemePaletteId,
} from '../theme/colors';
import { useFontScaleMultiplier, useSettingsStore } from './settings.store';

export interface ThemeStoreFacade {
  mode: ThemeMode;
  palette: ThemePaletteId;
  highContrast: boolean;
  isHydrated: boolean;
  setMode: (mode: ThemeMode) => void;
  setPalette: (palette: ThemePaletteId) => void;
  toggleMode: () => void;
  hydrateTheme: () => Promise<void>;
}

/**
 * Facade 100% compatible con todas las pantallas existentes que leen `useThemeStore`,
 * delegando el estado persistido al nuevo `useSettingsStore`.
 */
export function useThemeStore<T>(selector: (state: ThemeStoreFacade) => T): T {
  return useSettingsStore((s) =>
    selector({
      mode: s.themeMode,
      palette: s.themePalette,
      highContrast: s.highContrast,
      isHydrated: s.isHydrated,
      setMode: s.setThemeMode,
      setPalette: s.setThemePalette,
      toggleMode: s.toggleThemeMode,
      hydrateTheme: s.hydrateSettings,
    }),
  );
}

export function useThemeColors(): ThemeColors {
  const mode = useSettingsStore((state) => state.themeMode);
  const palette = useSettingsStore((state) => state.themePalette);
  const highContrast = useSettingsStore((state) => state.highContrast);

  return useMemo(
    () => getThemeColors(mode, palette, highContrast),
    [mode, palette, highContrast],
  );
}

export function useThemeVars() {
  const palette = useSettingsStore((state) => state.themePalette);
  const highContrast = useSettingsStore((state) => state.highContrast);

  return useMemo(
    () => vars(getThemeCssVars(palette, highContrast)),
    [palette, highContrast],
  );
}

export function useFontScale(): number {
  return useFontScaleMultiplier();
}
