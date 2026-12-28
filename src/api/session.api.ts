import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import { routineKeys } from './routine.api';

export type WorkoutSessionStatus = 'COMPLETED' | 'IN_PROGRESS' | 'ABANDONED';

export interface WorkoutSessionSetPayload {
  routine_exercise_id: number;
  set_number: number;
  reps_performed: number;
  weight_kg: number;
  completed: boolean;
}

export interface CreateWorkoutSessionPayload {
  assignment_id?: number;
  routine_day_id: number;
  session_date: string;
  start_time: string;
  end_time: string;
  status: WorkoutSessionStatus;
  perceived_exertion?: number;
  notes?: string;
  sets: WorkoutSessionSetPayload[];
}

export interface WorkoutSessionSetResponse extends WorkoutSessionSetPayload {
  id?: number;
}

export interface WorkoutSessionResponse {
  id: number;
  assignment_id: number | null;
  routine_day_id: number;
  session_date: string;
  start_time: string;
  end_time: string;
  status: WorkoutSessionStatus;
  perceived_exertion: number | null;
  notes: string | null;
  sets?: WorkoutSessionSetResponse[];
}

export interface SessionHistoryExercise {
  id: number;
  name: string;
  muscle_group: string | null;
}

export interface WorkoutSessionHistorySet {
  id: number;
  set_number: number;
  reps_performed: number;
  weight_kg: number;
  completed: boolean;
  routine_exercise?: {
    id?: number;
    exercise?: SessionHistoryExercise | null;
  } | null;
}

export interface WorkoutSessionHistory {
  id: number;
  session_date: string;
  start_time: string | null;
  end_time: string | null;
  perceived_exertion: number | null;
  status: WorkoutSessionStatus;
  notes: string | null;
  routine_name: string | null;
  day_name: string | null;
  total_volume_kg: number;
  duration_minutes: number | null;
  completed_sets_count: number;
  total_sets_count: number;
  trainer_reviewed_at: string | null;
  trainer_feedback: string | null;
  set_record: WorkoutSessionHistorySet[];
}

export const sessionKeys = {
  all: ['sessions'] as const,
  byClient: (clientId: number) => ['sessions', clientId] as const,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function unwrap(payload: unknown): unknown {
  if (isRecord(payload) && !Array.isArray(payload) && 'data' in payload) {
    return payload.data;
  }
  return payload;
}

function toSafeNumber(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === 'string') {
    const parsed = Number(value.replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function normalizeHistorySet(raw: unknown): WorkoutSessionHistorySet | null {
  if (!isRecord(raw)) return null;
  const routineExercise = isRecord(raw.routine_exercise) ? raw.routine_exercise : null;
  const exercise =
    routineExercise && isRecord(routineExercise.exercise) ? routineExercise.exercise : null;

  return {
    id: toSafeNumber(raw.id),
    set_number: toSafeNumber(raw.set_number),
    reps_performed: toSafeNumber(raw.reps_performed),
    weight_kg: toSafeNumber(raw.weight_kg),
    completed: Boolean(raw.completed),
    routine_exercise: routineExercise
      ? {
          id: typeof routineExercise.id === 'number' ? routineExercise.id : undefined,
          exercise: exercise
            ? {
                id: toSafeNumber(exercise.id),
                name: typeof exercise.name === 'string' ? exercise.name : 'Ejercicio',
                muscle_group:
                  typeof exercise.muscle_group === 'string' ? exercise.muscle_group : null,
              }
            : null,
        }
      : null,
  };
}

function normalizeSessionHistory(raw: unknown): WorkoutSessionHistory | null {
  if (!isRecord(raw)) return null;
  const rawSets = Array.isArray(raw.set_record) ? raw.set_record : [];
  const sets = rawSets
    .map(normalizeHistorySet)
    .filter((item): item is WorkoutSessionHistorySet => item !== null);

  return {
    id: toSafeNumber(raw.id),
    session_date: typeof raw.session_date === 'string' ? raw.session_date : '',
    start_time: typeof raw.start_time === 'string' ? raw.start_time : null,
    end_time: typeof raw.end_time === 'string' ? raw.end_time : null,
    perceived_exertion:
      raw.perceived_exertion !== null && raw.perceived_exertion !== undefined
        ? toSafeNumber(raw.perceived_exertion)
        : null,
    status:
      raw.status === 'IN_PROGRESS' || raw.status === 'ABANDONED' ? raw.status : 'COMPLETED',
    notes: typeof raw.notes === 'string' ? raw.notes : null,
    routine_name: typeof raw.routine_name === 'string' ? raw.routine_name : null,
    day_name: typeof raw.day_name === 'string' ? raw.day_name : null,
    total_volume_kg: toSafeNumber(raw.total_volume_kg),
    duration_minutes:
      raw.duration_minutes !== null && raw.duration_minutes !== undefined
        ? toSafeNumber(raw.duration_minutes)
        : null,
    completed_sets_count: toSafeNumber(raw.completed_sets_count),
    total_sets_count: toSafeNumber(raw.total_sets_count),
    trainer_reviewed_at:
      typeof raw.trainer_reviewed_at === 'string' && raw.trainer_reviewed_at.trim().length > 0
        ? raw.trainer_reviewed_at.trim()
        : null,
    trainer_feedback:
      typeof raw.trainer_feedback === 'string' && raw.trainer_feedback.trim().length > 0
        ? raw.trainer_feedback.trim()
        : null,
    set_record: sets,
  };
}

export async function createWorkoutSession(
  payload: CreateWorkoutSessionPayload,
): Promise<WorkoutSessionResponse> {
  const res = await apiClient.post<unknown>('/api/sessions', payload);
  return unwrap(res.data) as WorkoutSessionResponse;
}

export async function getClientSessions(clientId: number): Promise<WorkoutSessionHistory[]> {
  const res = await apiClient.get<unknown>(`/api/sessions/client/${clientId}`);
  const data = unwrap(res.data);
  if (!Array.isArray(data)) return [];
  return data
    .map(normalizeSessionHistory)
    .filter((item): item is WorkoutSessionHistory => item !== null);
}

export function useCreateWorkoutSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createWorkoutSession,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: sessionKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
      void queryClient.invalidateQueries({ queryKey: routineKeys.mine });
      void queryClient.invalidateQueries({ queryKey: ['progress'] });
    },
  });
}
