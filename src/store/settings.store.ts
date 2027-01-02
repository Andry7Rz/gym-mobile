import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import {
  DEFAULT_THEME_PALETTE,
  isValidThemePalette,
  ThemeMode,
  ThemePaletteId,
} from '../theme/colors';

export type WeightUnit = 'kg' | 'lb';
export type DefaultRestSeconds = 60 | 90 | 120;
export type FontScaleMode = 'normal' | 'large';

const SETTINGS_STORAGE_KEY = 'gymlab_user_settings_v1';
const LEGACY_THEME_MODE_KEY = 'app_theme_mode';

export interface PersistedUserSettings {
  themePalette: ThemePaletteId;
  themeMode: ThemeMode;
  weightUnit: WeightUnit;
  defaultRestSeconds: DefaultRestSeconds;
  hapticsEnabled: boolean;
  keepScreenAwake: boolean;
  fontScale: FontScaleMode;
  reduceMotion: boolean;
  highContrast: boolean;
}

const DEFAULT_SETTINGS: PersistedUserSettings = {
  themePalette: DEFAULT_THEME_PALETTE,
  themeMode: 'light',
  weightUnit: 'kg',
  defaultRestSeconds: 90,
  hapticsEnabled: true,
  keepScreenAwake: true,
  fontScale: 'normal',
  reduceMotion: false,
  highContrast: false,
};

interface SettingsState extends PersistedUserSettings {
  isHydrated: boolean;
  setThemePalette: (themePalette: ThemePaletteId) => void;
  setThemeMode: (themeMode: ThemeMode) => void;
  toggleThemeMode: () => void;
  setWeightUnit: (weightUnit: WeightUnit) => void;
  setDefaultRestSeconds: (defaultRestSeconds: DefaultRestSeconds) => void;
  setHapticsEnabled: (hapticsEnabled: boolean) => void;
  setKeepScreenAwake: (keepScreenAwake: boolean) => void;
  setFontScale: (fontScale: FontScaleMode) => void;
  setReduceMotion: (reduceMotion: boolean) => void;
  setHighContrast: (highContrast: boolean) => void;
  hydrateSettings: () => Promise<void>;
}

function extractPersisted(state: SettingsState): PersistedUserSettings {
  return {
    themePalette: state.themePalette,
    themeMode: state.themeMode,
    weightUnit: state.weightUnit,
    defaultRestSeconds: state.defaultRestSeconds,
    hapticsEnabled: state.hapticsEnabled,
    keepScreenAwake: state.keepScreenAwake,
    fontScale: state.fontScale,
    reduceMotion: state.reduceMotion,
    highContrast: state.highContrast,
  };
}

function persistSettings(state: SettingsState): void {
  const payload = extractPersisted(state);
  AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload)).catch(
    () => undefined,
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...DEFAULT_SETTINGS,
  isHydrated: false,

  setThemePalette: (themePalette) => {
    set({ themePalette });
    persistSettings(get());
  },

  setThemeMode: (themeMode) => {
    set({ themeMode });
    persistSettings(get());
  },

  toggleThemeMode: () => {
    const next: ThemeMode = get().themeMode === 'light' ? 'dark' : 'light';
    get().setThemeMode(next);
  },

  setWeightUnit: (weightUnit) => {
    set({ weightUnit });
    persistSettings(get());
  },

  setDefaultRestSeconds: (defaultRestSeconds) => {
    set({ defaultRestSeconds });
    persistSettings(get());
  },

  setHapticsEnabled: (hapticsEnabled) => {
    set({ hapticsEnabled });
    persistSettings(get());
  },

  setKeepScreenAwake: (keepScreenAwake) => {
    set({ keepScreenAwake });
    persistSettings(get());
  },

  setFontScale: (fontScale) => {
    set({ fontScale });
    persistSettings(get());
  },

  setReduceMotion: (reduceMotion) => {
    set({ reduceMotion });
    persistSettings(get());
  },

  setHighContrast: (highContrast) => {
    set({ highContrast });
    persistSettings(get());
  },

  hydrateSettings: async () => {
    try {
      const raw = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isRecord(parsed)) {
          const next: PersistedUserSettings = {
            themePalette: isValidThemePalette(parsed.themePalette)
              ? parsed.themePalette
              : DEFAULT_SETTINGS.themePalette,
            themeMode:
              parsed.themeMode === 'light' || parsed.themeMode === 'dark'
                ? parsed.themeMode
                : DEFAULT_SETTINGS.themeMode,
            weightUnit:
              parsed.weightUnit === 'kg' || parsed.weightUnit === 'lb'
                ? parsed.weightUnit
                : DEFAULT_SETTINGS.weightUnit,
            defaultRestSeconds:
              parsed.defaultRestSeconds === 60 ||
              parsed.defaultRestSeconds === 90 ||
              parsed.defaultRestSeconds === 120
                ? parsed.defaultRestSeconds
                : DEFAULT_SETTINGS.defaultRestSeconds,
            hapticsEnabled:
              typeof parsed.hapticsEnabled === 'boolean'
                ? parsed.hapticsEnabled
                : DEFAULT_SETTINGS.hapticsEnabled,
            keepScreenAwake:
              typeof parsed.keepScreenAwake === 'boolean'
                ? parsed.keepScreenAwake
                : DEFAULT_SETTINGS.keepScreenAwake,
            fontScale:
              parsed.fontScale === 'normal' || parsed.fontScale === 'large'
                ? parsed.fontScale
                : DEFAULT_SETTINGS.fontScale,
            reduceMotion:
              typeof parsed.reduceMotion === 'boolean'
                ? parsed.reduceMotion
                : DEFAULT_SETTINGS.reduceMotion,
            highContrast:
              typeof parsed.highContrast === 'boolean'
                ? parsed.highContrast
                : DEFAULT_SETTINGS.highContrast,
          };
          set({ ...next, isHydrated: true });
          return;
        }
      }

      // Migrar modo anterior guardado en SecureStore si existe
      const legacyMode = await SecureStore.getItemAsync(LEGACY_THEME_MODE_KEY).catch(
        () => null,
      );
      if (legacyMode === 'light' || legacyMode === 'dark') {
        set({ ...DEFAULT_SETTINGS, themeMode: legacyMode, isHydrated: true });
        persistSettings(get());
        return;
      }
    } catch {
      // Ignorar errores de lectura y usar valores por defecto
    }
    set({ ...DEFAULT_SETTINGS, isHydrated: true });
  },
}));

export function useFontScaleMultiplier(): number {
  const fontScale = useSettingsStore((state) => state.fontScale);
  return fontScale === 'large' ? 1.14 : 1;
}
