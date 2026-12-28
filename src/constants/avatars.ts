import {
  Activity,
  Crown,
  Dumbbell,
  Flame,
  Leaf,
  LucideIcon,
  Mountain,
  Shield,
  Sparkles,
  Waves,
  Zap,
} from 'lucide-react-native';

export type AvatarId =
  | 'avatar_ember'
  | 'avatar_bolt'
  | 'avatar_peak'
  | 'avatar_pulse'
  | 'avatar_iron'
  | 'avatar_zen'
  | 'avatar_spark'
  | 'avatar_titan'
  | 'avatar_wave'
  | 'avatar_crown';

export interface AvatarPreset {
  id: AvatarId;
  label: string;
  icon: LucideIcon;
  bgLight: string;
  bgDark: string;
  fgLight: string;
  fgDark: string;
  ringLight: string;
  ringDark: string;
}

export const AVATAR_CATALOG: readonly AvatarPreset[] = [
  {
    id: 'avatar_ember',
    label: 'Brasa',
    icon: Flame,
    bgLight: '#FFF1E8',
    bgDark: '#3A1D12',
    fgLight: '#EA580C',
    fgDark: '#FB923C',
    ringLight: '#FDBA74',
    ringDark: '#9A3412',
  },
  {
    id: 'avatar_bolt',
    label: 'Rayo',
    icon: Zap,
    bgLight: '#FEF6E0',
    bgDark: '#36270B',
    fgLight: '#D97706',
    fgDark: '#FBBF24',
    ringLight: '#FCD34D',
    ringDark: '#92400E',
  },
  {
    id: 'avatar_peak',
    label: 'Cima',
    icon: Mountain,
    bgLight: '#EEF2F6',
    bgDark: '#1A2742',
    fgLight: '#334155',
    fgDark: '#CBD5E1',
    ringLight: '#CBD5E1',
    ringDark: '#3B507A',
  },
  {
    id: 'avatar_pulse',
    label: 'Pulso',
    icon: Activity,
    bgLight: '#FCECEF',
    bgDark: '#381520',
    fgLight: '#E11D48',
    fgDark: '#FB7185',
    ringLight: '#FDA4AF',
    ringDark: '#9F1239',
  },
  {
    id: 'avatar_iron',
    label: 'Hierro',
    icon: Dumbbell,
    bgLight: '#F1EFEA',
    bgDark: '#23283A',
    fgLight: '#292524',
    fgDark: '#E2E8F0',
    ringLight: '#D6D3CD',
    ringDark: '#475569',
  },
  {
    id: 'avatar_zen',
    label: 'Zen',
    icon: Leaf,
    bgLight: '#E9F7EF',
    bgDark: '#102D22',
    fgLight: '#15803D',
    fgDark: '#4ADE80',
    ringLight: '#86EFAC',
    ringDark: '#166534',
  },
  {
    id: 'avatar_spark',
    label: 'Chispa',
    icon: Sparkles,
    bgLight: '#F3EEFC',
    bgDark: '#251B3E',
    fgLight: '#7C3AED',
    fgDark: '#A78BFA',
    ringLight: '#C4B5FD',
    ringDark: '#5B21B6',
  },
  {
    id: 'avatar_titan',
    label: 'Titán',
    icon: Shield,
    bgLight: '#EAF3F5',
    bgDark: '#112A34',
    fgLight: '#0F766E',
    fgDark: '#2DD4BF',
    ringLight: '#99F6E4',
    ringDark: '#115E59',
  },
  {
    id: 'avatar_wave',
    label: 'Ola',
    icon: Waves,
    bgLight: '#EAF5FA',
    bgDark: '#10283B',
    fgLight: '#0369A1',
    fgDark: '#38BDF8',
    ringLight: '#7DD3FC',
    ringDark: '#075985',
  },
  {
    id: 'avatar_crown',
    label: 'Corona',
    icon: Crown,
    bgLight: '#FAF1E4',
    bgDark: '#332412',
    fgLight: '#B45309',
    fgDark: '#F59E0B',
    ringLight: '#FDE68A',
    ringDark: '#78350F',
  },
] as const;

export function getAvatarById(avatarId?: string | null): AvatarPreset | null {
  if (!avatarId) return null;
  return AVATAR_CATALOG.find((item) => item.id === avatarId) ?? null;
}
