import {
  formatKg,
  formatShortDate,
  formatWeightNumber,
  parseSafeDate,
} from '../progress/progress.utils';

export interface GroupedExerciseSets {
  key: string;
  exerciseName: string;
  summary: string;
  setsCount: number;
}

export interface GenericSetRecordLike {
  id: number;
  routine_exercise_id?: number;
  set_number: number;
  reps_performed: number;
  weight_kg: number | null;
  completed: boolean;
  routine_exercise?: {
    id?: number;
    exercise_id?: number;
    exercise?: {
      id?: number;
      name?: string;
      muscle_group?: string | null;
    } | null;
  } | null;
}

export function formatLastSessionLabel(isoDate: string | null | undefined): string {
  if (!isoDate) return 'Sin sesiones aún';
  const parsed = parseSafeDate(isoDate);
  if (!parsed) return 'Sin sesiones aún';

  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const sessionMidnight = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate(),
  ).getTime();

  const diffDays = Math.round((todayMidnight - sessionMidnight) / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 'Último entreno: hoy';
  if (diffDays === 1) return 'Último entreno: ayer';
  if (diffDays < 30) return `Hace ${diffDays} días`;
  return `Último entreno: ${formatShortDate(isoDate)}`;
}

export function formatSessionMetricsLine(params: {
  duration_minutes: number | null;
  total_volume_kg: number;
  perceived_exertion: number | null;
  completed_sets_count?: number;
}): string {
  const parts: string[] = [];

  if (params.duration_minutes !== null && params.duration_minutes > 0) {
    parts.push(`${Math.round(params.duration_minutes)} min`);
  }
  if (params.total_volume_kg > 0) {
    parts.push(formatKg(params.total_volume_kg));
  } else if (params.completed_sets_count && params.completed_sets_count > 0) {
    parts.push(`${params.completed_sets_count} series`);
  }
  if (params.perceived_exertion !== null) {
    parts.push(`RPE ${params.perceived_exertion}`);
  }

  return parts.length > 0 ? parts.join(' · ') : 'Sesión registrada';
}

export function formatSessionContext(
  dayName: string | null | undefined,
  routineName: string | null | undefined,
): string {
  const cleanDay = dayName?.trim() || '';
  const cleanRoutine = routineName?.trim() || '';
  if (cleanDay && cleanRoutine) return `${cleanDay} · ${cleanRoutine}`;
  return cleanDay || cleanRoutine || 'Sesión de entrenamiento';
}

export function groupSessionSets(records: readonly GenericSetRecordLike[]): GroupedExerciseSets[] {
  if (!records.length) return [];

  const hasCompleted = records.some((item) => item.completed);
  const relevant = hasCompleted ? records.filter((item) => item.completed) : [...records];

  const buckets = new Map<
    string,
    { exerciseName: string; sets: GenericSetRecordLike[] }
  >();

  for (const record of relevant) {
    const exerciseName = record.routine_exercise?.exercise?.name?.trim() || 'Ejercicio';
    const reId = record.routine_exercise_id ?? record.routine_exercise?.id;
    const key = reId ? `re-${reId}` : `ex-${exerciseName.toLowerCase()}`;

    const existing = buckets.get(key);
    if (existing) {
      existing.sets.push(record);
    } else {
      buckets.set(key, { exerciseName, sets: [record] });
    }
  }

  return Array.from(buckets.entries()).map(([key, bucket]) => {
    const ordered = [...bucket.sets].sort((a, b) => a.set_number - b.set_number);
    const formattedSets = ordered.map((s) => {
      if (s.weight_kg !== null && s.weight_kg > 0) {
        return `${formatWeightNumber(s.weight_kg)} kg × ${s.reps_performed}`;
      }
      return `${s.reps_performed} reps`;
    });

    return {
      key,
      exerciseName: bucket.exerciseName,
      summary: formattedSets.join(', '),
      setsCount: ordered.length,
    };
  });
}

export function toIsoDateOnly(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
