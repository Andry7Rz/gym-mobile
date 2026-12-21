export type ThemeMode = 'light' | 'dark';

export interface ThemeColors {
  background: string;
  card: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  accentForeground: string;
  success: string;
  warning: string;
  danger: string;
}

export const lightColors: ThemeColors = {
  background: '#F8FAFC',
  card: '#FFFFFF',
  border: '#E2E8F0',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  accent: '#2563EB',
  accentForeground: '#FFFFFF',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
};

export const darkColors: ThemeColors = {
  background: '#0A0C10',
  card: '#131720',
  border: '#222836',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  accent: '#22C55E',
  accentForeground: '#0A0C10',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
};

export const themes: Record<ThemeMode, ThemeColors> = {
  light: lightColors,
  dark: darkColors,
};

export function getThemeColors(mode: ThemeMode): ThemeColors {
  return themes[mode];
}

/** Referencia por defecto (Tema Claro principal). */
export const colors = lightColors;

export type ColorName = keyof ThemeColors;
