export const MUSCLE_FILTERS = [
  { key: 'ALL', label: 'Todos', aliases: [] as string[] },
  { key: 'CHEST', label: 'Pecho', aliases: ['chest', 'pecho'] },
  { key: 'BACK', label: 'Espalda', aliases: ['back', 'espalda'] },
  { key: 'LEGS', label: 'Piernas', aliases: ['legs', 'leg', 'piernas', 'pierna'] },
  { key: 'SHOULDERS', label: 'Hombros', aliases: ['shoulders', 'shoulder', 'hombros', 'hombro'] },
  { key: 'BICEPS', label: 'Bíceps', aliases: ['biceps', 'bíceps'] },
  { key: 'TRICEPS', label: 'Tríceps', aliases: ['triceps', 'tríceps'] },
  { key: 'CORE', label: 'Core', aliases: ['core', 'abs', 'abdomen', 'abdominales'] },
] as const;

export type MuscleFilterKey = (typeof MUSCLE_FILTERS)[number]['key'];

function norm(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function normalize(value: string | null | undefined): string {
  return norm(value);
}

type MuscleInfo = { muscle_group?: string | null; primary_muscle?: string | null };

export function matchesMuscleFilter(exercise: MuscleInfo, key: MuscleFilterKey): boolean {
  if (key === 'ALL') return true;
  const group = (exercise.muscle_group ?? '').trim().toUpperCase();
  const primary = norm(exercise.primary_muscle);

  switch (key) {
    case 'CHEST':
      return group === 'CHEST';
    case 'BACK':
      return group === 'BACK';
    case 'LEGS':
      return group === 'QUADRICEPS' || group === 'HAMSTRINGS';
    case 'SHOULDERS':
      return group === 'SHOULDERS';
    case 'BICEPS':
      return (
        group === 'ARMS' &&
        !primary.includes('tricep') &&
        (primary.includes('bicep') || primary.includes('braquial'))
      );
    case 'TRICEPS':
      return group === 'ARMS' && primary.includes('tricep');
    case 'CORE':
      return group === 'CORE';
    default:
      return false;
  }
}

const MUSCLE_GROUP_LABELS: Record<string, string> = {
  CHEST: 'Pecho',
  BACK: 'Espalda',
  QUADRICEPS: 'Cuádriceps',
  HAMSTRINGS: 'Femoral y Glúteos',
  SHOULDERS: 'Hombros',
  ARMS: 'Brazos',
  CORE: 'Core',
};

export function muscleGroupLabel(group: string | null | undefined): string {
  if (!group) return '';
  return MUSCLE_GROUP_LABELS[group.trim().toUpperCase()] ?? formatEnum(group);
}

export type DifficultyInfo = { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' };

export function difficultyInfo(
  difficulty: string | null | undefined,
  fallback?: string | null,
): DifficultyInfo | null {
  const raw = difficulty?.trim() ? difficulty : fallback;
  if (!raw || !raw.trim()) return null;
  difficulty = raw;
  const d = norm(difficulty);
  if (['beginner', 'principiante', 'easy', 'facil', 'low'].includes(d)) {
    return { label: 'Principiante', tone: 'success' };
  }
  if (['intermediate', 'intermedia', 'intermedio', 'medium'].includes(d)) {
    return { label: 'Intermedia', tone: 'warning' };
  }
  if (['advanced', 'avanzada', 'avanzado', 'hard', 'high'].includes(d)) {
    return { label: 'Avanzada', tone: 'danger' };
  }
  return { label: difficulty, tone: 'neutral' };
}

export function formatEnum(value: string | null | undefined): string {
  if (!value) return '—';
  const s = value.replace(/_/g, ' ').toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function parseInstructions(instructions: string | null | undefined): string[] {
  if (!instructions) return [];
  return instructions
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:paso\s*)?\d+\s*[.)\-:]\s*/i, '').replace(/^\s*[-•*]\s*/, '').trim())
    .filter((line) => line.length > 0);
}
