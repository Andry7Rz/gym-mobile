import type { Exercise } from '../../api/exercise.api';
import type { Routine, RoutineDifficulty, RoutineGoal, RoutineOrigin } from '../../api/routine.api';
import { muscleGroupLabel, normalize } from './exercise.utils';

export const DAY_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as const;
export const DAY_NAMES = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
] as const;

/** 1 = Lunes ... 7 = Domingo */
export function todayDow(): number {
  const d = new Date().getDay();
  return d === 0 ? 7 : d;
}

/** True si el nombre del día es vacío o solo repite un día de la semana (p. ej. "Lunes" o "Lunes (copia)"). */
export function isGenericDayName(name: string): boolean {
  const base = normalize(name.replace(/\s*\(copia\)\s*$/i, ''));
  return base === '' || DAY_NAMES.some((n) => normalize(n) === base);
}

export function dayName(dow: number): string {
  return DAY_NAMES[dow - 1] ?? `Día ${dow}`;
}

export const GOAL_OPTIONS: { key: RoutineGoal; label: string }[] = [
  { key: 'HYPERTROPHY', label: 'Hipertrofia' },
  { key: 'STRENGTH', label: 'Fuerza' },
  { key: 'FAT_LOSS', label: 'Pérdida de grasa' },
  { key: 'HEALTH', label: 'Salud' },
];

export function goalLabel(goal: RoutineGoal | string): string {
  return GOAL_OPTIONS.find((g) => g.key === goal)?.label ?? String(goal);
}

export const DIFFICULTY_OPTIONS: { key: RoutineDifficulty; label: string }[] = [
  { key: 'BEGINNER', label: 'Principiante' },
  { key: 'INTERMEDIATE', label: 'Intermedia' },
  { key: 'ADVANCED', label: 'Avanzada' },
];

export function difficultyLabel(level?: string | null): string | null {
  if (!level || !level.trim()) return null;
  const normalized = level.trim().toUpperCase();
  const match = DIFFICULTY_OPTIONS.find((d) => d.key === normalized);
  if (match) return match.label;
  if (normalized === 'PRINCIPIANTE') return 'Principiante';
  if (normalized === 'INTERMEDIO' || normalized === 'INTERMEDIA') return 'Intermedia';
  if (normalized === 'AVANZADO' || normalized === 'AVANZADA') return 'Avanzada';
  return level.trim();
}

export interface OriginMeta {
  label: string;
  color: string;
  secondary: string;
}

export const ORIGIN_META: Record<RoutineOrigin, OriginMeta> = {
  TRAINER: { label: 'Coach', color: '#0D9488', secondary: '#D97706' },
  AI: { label: 'Arquitecto IA', color: '#7C3AED', secondary: '#8B5CF6' },
  CLIENT: { label: 'Plan Personal', color: '#10B981', secondary: '#059669' },
};

export function originBadgeLabel(routine: Pick<Routine, 'origin' | 'trainer'>): string {
  if (routine.origin === 'TRAINER') {
    const t = routine.trainer;
    const name = t ? `${t.first_name} ${t.last_name}`.trim() : '';
    return name ? `Coach · ${name}` : 'Coach';
  }
  return ORIGIN_META[routine.origin].label;
}

export function alpha(hex: string, a: number): string {
  const v = Math.round(Math.max(0, Math.min(1, a)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${v}`;
}

export function muscleLabelOf(
  ex: Pick<Exercise, 'muscle_group' | 'primary_muscle'> | null | undefined,
): string {
  if (!ex) return 'Otro';
  const group = (ex.muscle_group ?? '').trim().toUpperCase();
  if (group === 'ARMS') {
    return normalize(ex.primary_muscle).includes('tricep') ? 'Tríceps' : 'Bíceps';
  }
  if (group === 'QUADRICEPS') return 'Cuádriceps';
  if (group === 'HAMSTRINGS') return 'Femoral';
  return muscleGroupLabel(group) || 'Otro';
}

export interface VolumeItem {
  sets: number;
  rest_seconds: number;
  exercise?: Exercise | null;
}

export function totalSets(items: { sets: number }[]): number {
  return items.reduce((acc, i) => acc + i.sets, 0);
}

export function estimateMinutes(items: { sets: number; rest_seconds: number }[]): number {
  const seconds = items.reduce((acc, i) => acc + i.sets * (45 + i.rest_seconds), 0);
  return Math.round(seconds / 60);
}

export function muscleBalance(items: VolumeItem[]): { label: string; sets: number }[] {
  const map = new Map<string, number>();
  for (const i of items) {
    const label = muscleLabelOf(i.exercise);
    map.set(label, (map.get(label) ?? 0) + i.sets);
  }
  return Array.from(map.entries())
    .map(([label, sets]) => ({ label, sets }))
    .sort((a, b) => b.sets - a.sets);
}

export type VolumeLevel = { label: 'Ligero' | 'Óptimo' | 'Alto'; ratio: number; tone: string };

export function volumeLevel(sets: number): VolumeLevel {
  const ratio = Math.min(1, sets / 30);
  if (sets < 10) return { label: 'Ligero', ratio, tone: '#F59E0B' };
  if (sets <= 20) return { label: 'Óptimo', ratio, tone: '#22C55E' };
  return { label: 'Alto', ratio, tone: '#EF4444' };
}

export function routineStats(routine: Routine) {
  const all = routine.days.flatMap((d) => d.exercises);
  return {
    daysPerWeek: routine.days.length,
    exercises: all.length,
    sets: totalSets(all),
  };
}

export const REST_PRESETS = [45, 60, 90, 120, 180];
export const REPS_PRESETS = ['5', '6-8', '8-12', '12-15', '45s'];
export const RPE_PRESETS = [7, 8, 9, 10];
