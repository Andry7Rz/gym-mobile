import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import type { Exercise } from './exercise.api';

export type RoutineOrigin = 'TRAINER' | 'AI' | 'CLIENT';
export type RoutineGoal = 'HYPERTROPHY' | 'STRENGTH' | 'FAT_LOSS' | 'HEALTH';

export interface RoutineTrainer {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
}

export interface RoutineExercise {
  id: number;
  exercise_id: number;
  order_index: number;
  sets: number;
  reps_range: string;
  rest_seconds: number;
  target_rpe: number | null;
  notes: string | null;
  exercise: Exercise;
}

export interface RoutineDay {
  id: number;
  day_number: number;
  /** 1 = Lunes ... 7 = Domingo */
  day_of_week: number;
  name: string;
  exercises: RoutineExercise[];
}

export interface Routine {
  id: number;
  name: string;
  description: string | null;
  goal: RoutineGoal;
  origin: RoutineOrigin;
  is_active: boolean;
  assignment_id: number | null;
  trainer: RoutineTrainer | null;
  days: RoutineDay[];
}

export interface RoutineExercisePayload {
  exercise_id: number;
  order_index: number;
  sets: number;
  reps_range: string;
  rest_seconds: number;
  target_rpe?: number | null;
  notes?: string | null;
}

export interface RoutineDayPayload {
  day_number: number;
  day_of_week: number;
  name: string;
  exercises: RoutineExercisePayload[];
}

export interface CreateRoutinePayload {
  name: string;
  description: string;
  goal: RoutineGoal;
  origin: RoutineOrigin;
  activate: boolean;
  days: RoutineDayPayload[];
}

export type UpdateRoutinePayload = Omit<CreateRoutinePayload, 'activate'>;

export interface CloneRoutinePayload {
  name?: string;
  activate?: boolean;
}

export interface GenerateRoutinePayload {
  days_of_week: number[];
  session_duration_minutes: number;
  goal: string;
  equipment: string;
  focus_area?: string;
  notes?: string;
}

export interface GeneratedRoutineExercise {
  exercise_id: number;
  order_index?: number;
  sets?: number;
  reps_range?: string;
  rest_seconds?: number;
  target_rpe?: number | null;
  notes?: string | null;
  exercise?: Exercise;
}

export interface GeneratedRoutineDay {
  day_number?: number;
  day_of_week: number;
  name: string;
  exercises: GeneratedRoutineExercise[];
}

export interface GeneratedRoutine {
  name: string;
  description?: string | null;
  goal?: RoutineGoal;
  origin?: RoutineOrigin;
  days: GeneratedRoutineDay[];
}

export interface GenerateRoutineResponse {
  message: string;
  source: string;
  ai_history_id: number | null;
  routine: GeneratedRoutine;
}

export const routineKeys = {
  mine: ['my-routines'] as const,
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

export async function getMyRoutines(): Promise<Routine[]> {
  const res = await apiClient.get<unknown>('/api/routines/my-routines');
  const data = unwrap(res.data);
  return Array.isArray(data) ? (data as Routine[]) : [];
}

export async function createRoutine(payload: CreateRoutinePayload): Promise<Routine> {
  const res = await apiClient.post<unknown>('/api/routines', payload);
  return unwrap(res.data) as Routine;
}

export async function updateRoutine(id: number, payload: UpdateRoutinePayload): Promise<Routine> {
  const res = await apiClient.put<unknown>(`/api/routines/${id}`, payload);
  return unwrap(res.data) as Routine;
}

export async function deleteRoutine(id: number): Promise<void> {
  await apiClient.delete(`/api/routines/${id}`);
}

export async function activateRoutine(id: number): Promise<void> {
  await apiClient.patch(`/api/routines/${id}/activate`);
}

export async function cloneRoutine(id: number, payload: CloneRoutinePayload = {}): Promise<Routine> {
  const res = await apiClient.post<unknown>(`/api/routines/${id}/clone`, payload);
  return unwrap(res.data) as Routine;
}

export async function generateRoutine(
  payload: GenerateRoutinePayload,
): Promise<GenerateRoutineResponse> {
  const res = await apiClient.post<GenerateRoutineResponse>('/api/ai/generate-routine', payload, {
    timeout: 45000,
  });
  return res.data;
}

export function useMyRoutines() {
  return useQuery({
    queryKey: routineKeys.mine,
    queryFn: getMyRoutines,
    staleTime: 60 * 1000,
    retry: 1,
  });
}

function useInvalidateRoutines() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: routineKeys.mine });
    void qc.invalidateQueries({ queryKey: ['trainer-routines'] });
  };
}

export function useCreateRoutine() {
  const invalidate = useInvalidateRoutines();
  return useMutation({ mutationFn: createRoutine, onSuccess: invalidate });
}

export function useUpdateRoutine() {
  const invalidate = useInvalidateRoutines();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateRoutinePayload }) =>
      updateRoutine(id, payload),
    onSuccess: invalidate,
  });
}

export function useDeleteRoutine() {
  const invalidate = useInvalidateRoutines();
  return useMutation({ mutationFn: deleteRoutine, onSuccess: invalidate });
}

export function useActivateRoutine() {
  const invalidate = useInvalidateRoutines();
  return useMutation({ mutationFn: activateRoutine, onSuccess: invalidate });
}

export function useCloneRoutine() {
  const invalidate = useInvalidateRoutines();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload?: CloneRoutinePayload }) =>
      cloneRoutine(id, payload),
    onSuccess: invalidate,
  });
}

export function useGenerateRoutine() {
  return useMutation({ mutationFn: generateRoutine });
}
