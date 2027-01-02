export type ThemeMode = 'light' | 'dark';

export type ThemePaletteId =
  | 'emerald'
  | 'volcano'
  | 'cobalt'
  | 'amethyst'
  | 'crimson';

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

export interface ThemePaletteDefinition {
  id: ThemePaletteId;
  name: string;
  description: string;
  swatchLight: string;
  swatchDark: string;
  light: ThemeColors;
  dark: ThemeColors;
}

const SHARED_STATES = {
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
} as const;

export const THEME_PALETTES: Record<ThemePaletteId, ThemePaletteDefinition> = {
  emerald: {
    id: 'emerald',
    name: 'Esmeralda',
    description: 'Verde fresco sobre superficies cálidas y carbón',
    swatchLight: '#10B981',
    swatchDark: '#22C55E',
    light: {
      background: '#F4F7F5',
      card: '#FFFFFF',
      border: '#DCE5DF',
      textPrimary: '#111A15',
      textSecondary: '#54665C',
      accent: '#10B981',
      accentForeground: '#FFFFFF',
      ...SHARED_STATES,
    },
    dark: {
      background: '#0B110E',
      card: '#131D18',
      border: '#22342B',
      textPrimary: '#F1F7F4',
      textSecondary: '#8FA99B',
      accent: '#22C55E',
      accentForeground: '#FFFFFF',
      ...SHARED_STATES,
    },
  },
  volcano: {
    id: 'volcano',
    name: 'Volcán',
    description: 'Naranja energético sobre arena suave y obsidiana',
    swatchLight: '#EA580C',
    swatchDark: '#FB923C',
    light: {
      background: '#F6F5F2',
      card: '#FFFFFF',
      border: '#E7E5E0',
      textPrimary: '#141413',
      textSecondary: '#6B6963',
      accent: '#EA580C',
      accentForeground: '#FFFFFF',
      ...SHARED_STATES,
    },
    dark: {
      background: '#0D0F14',
      card: '#151923',
      border: '#252C3D',
      textPrimary: '#F5F4F1',
      textSecondary: '#9B9DA6',
      accent: '#FB923C',
      accentForeground: '#FFFFFF',
      ...SHARED_STATES,
    },
  },
  cobalt: {
    id: 'cobalt',
    name: 'Cobalto',
    description: 'Índigo preciso sobre gris frío y pizarra profunda',
    swatchLight: '#4F46E5',
    swatchDark: '#818CF8',
    light: {
      background: '#F4F5F8',
      card: '#FFFFFF',
      border: '#DFE3EC',
      textPrimary: '#111625',
      textSecondary: '#5B6478',
      accent: '#4F46E5',
      accentForeground: '#FFFFFF',
      ...SHARED_STATES,
    },
    dark: {
      background: '#0A0F1D',
      card: '#121A2E',
      border: '#222F4D',
      textPrimary: '#F2F5FC',
      textSecondary: '#92A0BF',
      accent: '#818CF8',
      accentForeground: '#FFFFFF',
      ...SHARED_STATES,
    },
  },
  amethyst: {
    id: 'amethyst',
    name: 'Amatista',
    description: 'Violeta moderno sobre neutro suave y grafito',
    swatchLight: '#7C3AED',
    swatchDark: '#A78BFA',
    light: {
      background: '#F6F4F9',
      card: '#FFFFFF',
      border: '#E4DFED',
      textPrimary: '#161221',
      textSecondary: '#655D75',
      accent: '#7C3AED',
      accentForeground: '#FFFFFF',
      ...SHARED_STATES,
    },
    dark: {
      background: '#0E0C16',
      card: '#171426',
      border: '#2B2542',
      textPrimary: '#F6F4FB',
      textSecondary: '#A299B8',
      accent: '#A78BFA',
      accentForeground: '#FFFFFF',
      ...SHARED_STATES,
    },
  },
  crimson: {
    id: 'crimson',
    name: 'Carmesí',
    description: 'Rojo intenso sobre piedra clara y negro cálido',
    swatchLight: '#DC2626',
    swatchDark: '#F87171',
    light: {
      background: '#F7F5F4',
      card: '#FFFFFF',
      border: '#E8E1DF',
      textPrimary: '#1A1414',
      textSecondary: '#6E615E',
      accent: '#DC2626',
      accentForeground: '#FFFFFF',
      ...SHARED_STATES,
    },
    dark: {
      background: '#110C0C',
      card: '#1C1414',
      border: '#332424',
      textPrimary: '#FAF5F5',
      textSecondary: '#AD9B9B',
      accent: '#F87171',
      accentForeground: '#FFFFFF',
      ...SHARED_STATES,
    },
  },
};

export const THEME_PALETTE_LIST: readonly ThemePaletteDefinition[] = [
  THEME_PALETTES.emerald,
  THEME_PALETTES.volcano,
  THEME_PALETTES.cobalt,
  THEME_PALETTES.amethyst,
  THEME_PALETTES.crimson,
] as const;

export const DEFAULT_THEME_PALETTE: ThemePaletteId = 'volcano';

export function isValidThemePalette(value: unknown): value is ThemePaletteId {
  return (
    value === 'emerald' ||
    value === 'volcano' ||
    value === 'cobalt' ||
    value === 'amethyst' ||
    value === 'crimson'
  );
}

function applyHighContrast(base: ThemeColors, mode: ThemeMode): ThemeColors {
  if (mode === 'dark') {
    return {
      ...base,
      border: '#52607A',
      textPrimary: '#FFFFFF',
      textSecondary: '#CBD5E1',
    };
  }
  return {
    ...base,
    border: '#94A3B8',
    textPrimary: '#020617',
    textSecondary: '#334155',
  };
}

export function getThemeColors(
  mode: ThemeMode,
  palette: ThemePaletteId = DEFAULT_THEME_PALETTE,
  highContrast = false,
): ThemeColors {
  const def = THEME_PALETTES[palette] ?? THEME_PALETTES[DEFAULT_THEME_PALETTE];
  const base = def[mode];
  return highContrast ? applyHighContrast(base, mode) : base;
}

export function hexToRgbTriplet(hex: string): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return '0 0 0';
  }
  return `${r} ${g} ${b}`;
}

export function getThemeCssVars(
  palette: ThemePaletteId = DEFAULT_THEME_PALETTE,
  highContrast = false,
): Record<string, string> {
  const light = getThemeColors('light', palette, highContrast);
  const dark = getThemeColors('dark', palette, highContrast);

  return {
    '--color-background': hexToRgbTriplet(light.background),
    '--color-card': hexToRgbTriplet(light.card),
    '--color-border': hexToRgbTriplet(light.border),
    '--color-primary': hexToRgbTriplet(light.textPrimary),
    '--color-secondary': hexToRgbTriplet(light.textSecondary),
    '--color-accent': hexToRgbTriplet(light.accent),
    '--color-dark-background': hexToRgbTriplet(dark.background),
    '--color-dark-card': hexToRgbTriplet(dark.card),
    '--color-dark-border': hexToRgbTriplet(dark.border),
    '--color-dark-primary': hexToRgbTriplet(dark.textPrimary),
    '--color-dark-secondary': hexToRgbTriplet(dark.textSecondary),
    '--color-dark-accent': hexToRgbTriplet(dark.accent),
  };
}

/** Compatibilidad con código existente. */
export const lightColors: ThemeColors = THEME_PALETTES[DEFAULT_THEME_PALETTE].light;
export const darkColors: ThemeColors = THEME_PALETTES[DEFAULT_THEME_PALETTE].dark;
export const themes: Record<ThemeMode, ThemeColors> = {
  light: lightColors,
  dark: darkColors,
};
export const colors = lightColors;
export type ColorName = keyof ThemeColors;
