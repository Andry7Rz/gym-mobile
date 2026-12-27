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
  background: '#EEF4FF',
  card: '#FFFFFF',
  border: '#D3E1FB',
  textPrimary: '#0F172A',
  textSecondary: '#5A6B88',
  accent: '#2563EB',
  accentForeground: '#FFFFFF',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
};

export const darkColors: ThemeColors = {
  background: '#0A1224',
  card: '#111C36',
  border: '#1F2F52',
  textPrimary: '#F1F5FF',
  textSecondary: '#93A4C3',
  accent: '#3B82F6',
  accentForeground: '#FFFFFF',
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
