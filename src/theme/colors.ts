export const colors = {
  background: '#0A0C10',
  card: '#131720',
  border: '#222836',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  accent: '#22C55E',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
} as const;

export type ColorName = keyof typeof colors;
