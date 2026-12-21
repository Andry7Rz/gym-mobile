import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { getThemeColors, ThemeColors, ThemeMode } from '../theme/colors';

const THEME_STORAGE_KEY = 'app_theme_mode';

interface ThemeState {
  mode: ThemeMode;
  isHydrated: boolean;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  hydrateTheme: () => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: 'light',
  isHydrated: false,

  setMode: (mode: ThemeMode) => {
    set({ mode });
    SecureStore.setItemAsync(THEME_STORAGE_KEY, mode).catch(() => undefined);
  },

  toggleMode: () => {
    const next: ThemeMode = get().mode === 'light' ? 'dark' : 'light';
    get().setMode(next);
  },

  hydrateTheme: async () => {
    try {
      const saved = await SecureStore.getItemAsync(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        set({ mode: saved, isHydrated: true });
        return;
      }
    } catch {
      // Ignorar errores de almacenamiento y mantener tema claro por defecto.
    }
    set({ mode: 'light', isHydrated: true });
  },
}));

export function useThemeColors(): ThemeColors {
  const mode = useThemeStore((state) => state.mode);
  return getThemeColors(mode);
}
