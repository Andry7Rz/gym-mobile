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

/**
 * Paleta global: Obsidiana & Naranja
 * - Claro: superficie cálida/neutra (sin blanco clínico) + tarjetas blancas nítidas + texto carbón + acento naranja energético.
 * - Oscuro: atmósfera profunda de alto contraste (base oscura de Richard) + tarjetas elevadas + acento naranja vibrante.
 */
export const lightColors: ThemeColors = {
  background: '#F6F5F2',
  card: '#FFFFFF',
  border: '#E7E5E0',
  textPrimary: '#141413',
  textSecondary: '#6B6963',
  accent: '#EA580C',
  accentForeground: '#FFFFFF',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
};

export const darkColors: ThemeColors = {
  background: '#0A1224',
  card: '#111C36',
  border: '#1F2F52',
  textPrimary: '#F4F6FB',
  textSecondary: '#94A3C0',
  accent: '#F97316',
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
