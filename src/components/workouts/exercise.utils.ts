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

export function matchesMuscleFilter(group: string | null | undefined, key: MuscleFilterKey): boolean {
  if (key === 'ALL') return true;
  const filter = MUSCLE_FILTERS.find((f) => f.key === key);
  if (!filter) return false;
  const g = norm(group);
  return g === key.toLowerCase() || filter.aliases.some((a) => norm(a) === g);
}

export function muscleGroupLabel(group: string | null | undefined): string {
  const g = norm(group);
  const found = MUSCLE_FILTERS.find(
    (f) => f.key !== 'ALL' && (f.key.toLowerCase() === g || f.aliases.some((a) => norm(a) === g)),
  );
  return found ? found.label : group ?? '';
}

export type DifficultyInfo = { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' };

export function difficultyInfo(difficulty: string | null | undefined): DifficultyInfo | null {
  if (!difficulty) return null;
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
