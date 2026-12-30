import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import type { Exercise } from './exercise.api';

export type RoutineOrigin = 'TRAINER' | 'AI' | 'CLIENT';
export type RoutineGoal = 'HYPERTROPHY' | 'STRENGTH' | 'FAT_LOSS' | 'HEALTH';
export type RoutineDifficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export interface RoutineTrainer {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
}

export interface RoutineExercise {
  id: number;
  routine_day_id?: number;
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
  routine_id?: number;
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
  difficulty_level?: string | null;
  origin: RoutineOrigin;
  is_active: boolean;
  is_public?: boolean;
  saves_count?: number;
  assignment_id: number | null;
  trainer: RoutineTrainer | null;
  days: RoutineDay[];
}

export interface PublicRoutineAuthor {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  avatar_id: string | null;
  role_code: string;
  specialty: string | null;
}

export interface PublicRoutineItem {
  id: number;
  name: string;
  description: string | null;
  goal: RoutineGoal;
  difficulty_level: string | null;
  origin: RoutineOrigin;
  is_public: boolean;
  saves_count: number;
  days_count: number;
  exercises_count: number;
  author: PublicRoutineAuthor | null;
  days: RoutineDay[];
}

export interface PublicRoutinesFilters {
  search?: string;
  goal?: RoutineGoal | '';
  difficulty?: RoutineDifficulty | '';
  days?: number | null;
}

export interface ToggleRoutineVisibilityResponse {
  message: string;
  routine: {
    id: number;
    name: string;
    is_public: boolean;
    saves_count: number;
  };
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
  is_public?: boolean;
  days: RoutineDayPayload[];
}

export type UpdateRoutinePayload = Omit<CreateRoutinePayload, 'activate'>;

export interface CloneRoutinePayload {
  name?: string;
  activate?: boolean;
}

export type CloneRoutineVariables =
  | { routineId: number; name?: string; activate?: boolean }
  | { id: number; payload?: CloneRoutinePayload };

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
  publicAll: ['public-routines'] as const,
  publicList: (filters: PublicRoutinesFilters) => ['public-routines', filters] as const,
  detail: (id: number) => ['public-routine-detail', id] as const,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function toNullableString(value: unknown): string | null {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  return null;
}

function normalizeGoal(value: unknown): RoutineGoal {
  if (value === 'STRENGTH' || value === 'FAT_LOSS' || value === 'HEALTH' || value === 'HYPERTROPHY') {
    return value;
  }
  return 'HYPERTROPHY';
}

function normalizeOrigin(value: unknown): RoutineOrigin {
  if (value === 'TRAINER' || value === 'AI' || value === 'CLIENT') {
    return value;
  }
  return 'TRAINER';
}

function normalizeAuthor(raw: unknown): PublicRoutineAuthor | null {
  if (!isRecord(raw)) return null;
  const id = toNumber(raw.id, 0);
  if (id <= 0) return null;

  const firstName = typeof raw.first_name === 'string' ? raw.first_name.trim() : '';
  const lastName = typeof raw.last_name === 'string' ? raw.last_name.trim() : '';
  const fullNameRaw = typeof raw.full_name === 'string' ? raw.full_name.trim() : '';
  const fullName = fullNameRaw || `${firstName} ${lastName}`.trim() || 'Coach GymLab';
  const roleCode = typeof raw.role_code === 'string' && raw.role_code.trim().length > 0
    ? raw.role_code.trim().toUpperCase()
    : 'TRN';

  return {
    id,
    first_name: firstName,
    last_name: lastName,
    full_name: fullName,
    avatar_id: toNullableString(raw.avatar_id),
    role_code: roleCode,
    specialty: toNullableString(raw.specialty),
  };
}

function normalizePublicRoutineItem(raw: unknown): PublicRoutineItem | null {
  if (!isRecord(raw)) return null;
  const id = toNumber(raw.id, 0);
  if (id <= 0) return null;

  const rawDays = Array.isArray(raw.days) ? raw.days : [];
  const days: RoutineDay[] = rawDays.filter(isRecord).map((day, idx) => ({
    id: toNumber(day.id, idx + 1),
    routine_id: day.routine_id !== undefined ? toNumber(day.routine_id, id) : undefined,
    day_number: toNumber(day.day_number, idx + 1),
    day_of_week: toNumber(day.day_of_week, (idx % 7) + 1),
    name: typeof day.name === 'string' && day.name.trim().length > 0 ? day.name.trim() : `Día ${idx + 1}`,
    exercises: Array.isArray(day.exercises) ? (day.exercises as RoutineExercise[]) : [],
  }));

  const computedExercises = days.reduce((acc, d) => acc + d.exercises.length, 0);
  const author = normalizeAuthor(raw.author ?? raw.trainer);

  return {
    id,
    name: typeof raw.name === 'string' && raw.name.trim().length > 0 ? raw.name.trim() : 'Plan de entrenamiento',
    description: toNullableString(raw.description),
    goal: normalizeGoal(raw.goal),
    difficulty_level: toNullableString(raw.difficulty_level),
    origin: normalizeOrigin(raw.origin),
    is_public: raw.is_public === undefined ? true : Boolean(raw.is_public),
    saves_count: toNumber(raw.saves_count, 0),
    days_count: toNumber(raw.days_count, days.length),
    exercises_count: toNumber(raw.exercises_count, computedExercises),
    author,
    days,
  };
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

export async function getPublicRoutines(
  filters: PublicRoutinesFilters = {},
): Promise<PublicRoutineItem[]> {
  const params: Record<string, string | number> = {};
  const trimmedSearch = filters.search?.trim() ?? '';
  if (trimmedSearch.length > 0) {
    params.search = trimmedSearch;
  }
  if (filters.goal) {
    params.goal = filters.goal;
  }
  if (filters.difficulty) {
    params.difficulty = filters.difficulty;
  }
  if (typeof filters.days === 'number' && Number.isFinite(filters.days) && filters.days > 0) {
    params.days = filters.days;
  }

  const res = await apiClient.get<unknown>('/api/routines/public', { params });
  const raw = res.data;
  const list = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.routines)
      ? raw.routines
      : isRecord(raw) && Array.isArray(raw.data)
        ? raw.data
        : [];

  return list
    .map(normalizePublicRoutineItem)
    .filter((item): item is PublicRoutineItem => item !== null);
}

export async function getPublicRoutineById(id: number): Promise<PublicRoutineItem> {
  const res = await apiClient.get<unknown>(`/api/routines/${id}`);
  const raw = res.data;
  const candidate =
    isRecord(raw) && isRecord(raw.routine)
      ? raw.routine
      : isRecord(raw) && isRecord(raw.data)
        ? raw.data
        : raw;

  const normalized = normalizePublicRoutineItem(candidate);
  if (!normalized) {
    throw new Error('No se pudo cargar el detalle de la rutina.');
  }
  return normalized;
}

export async function toggleRoutineVisibility(
  routineId: number,
  isPublic: boolean,
): Promise<ToggleRoutineVisibilityResponse> {
  const res = await apiClient.patch<unknown>(`/api/routines/${routineId}/visibility`, {
    is_public: isPublic,
  });
  const raw = res.data;
  const routineRaw =
    isRecord(raw) && isRecord(raw.routine)
      ? raw.routine
      : isRecord(raw) && isRecord(raw.data)
        ? raw.data
        : null;

  return {
    message:
      isRecord(raw) && typeof raw.message === 'string' && raw.message.trim().length > 0
        ? raw.message
        : isPublic
          ? 'Rutina publicada en la Biblioteca de Coaches.'
          : 'Rutina ocultada de la Biblioteca de Coaches.',
    routine: {
      id: routineRaw ? toNumber(routineRaw.id, routineId) : routineId,
      name: routineRaw && typeof routineRaw.name === 'string' ? routineRaw.name : '',
      is_public: routineRaw && routineRaw.is_public !== undefined ? Boolean(routineRaw.is_public) : isPublic,
      saves_count: routineRaw ? toNumber(routineRaw.saves_count, 0) : 0,
    },
  };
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
  const raw = res.data;
  if (isRecord(raw) && isRecord(raw.routine)) {
    return raw.routine as unknown as Routine;
  }
  return unwrap(raw) as Routine;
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

export function usePublicRoutines(filters: PublicRoutinesFilters = {}) {
  return useQuery({
    queryKey: routineKeys.publicList(filters),
    queryFn: () => getPublicRoutines(filters),
    staleTime: 60 * 1000,
    retry: 1,
  });
}

export function usePublicRoutineDetail(id: number) {
  const queryClient = useQueryClient();
  const isValid = Number.isFinite(id) && id > 0;

  let cached: PublicRoutineItem | null = null;
  if (isValid) {
    const cachedLists = queryClient.getQueriesData<PublicRoutineItem[]>({
      queryKey: routineKeys.publicAll,
    });
    for (const [, list] of cachedLists) {
      if (!Array.isArray(list)) continue;
      const match = list.find((item) => item.id === id);
      if (match) {
        cached = match;
        break;
      }
    }
  }

  const fallbackQuery = useQuery({
    queryKey: routineKeys.detail(id),
    queryFn: () => getPublicRoutineById(id),
    enabled: isValid && cached === null,
    staleTime: 60 * 1000,
    retry: 1,
  });

  return {
    data: cached ?? fallbackQuery.data ?? null,
    isLoading: cached === null && fallbackQuery.isLoading,
    isError: cached === null && fallbackQuery.isError,
    error: fallbackQuery.error,
    refetch: fallbackQuery.refetch,
  };
}

function useInvalidateRoutines() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: routineKeys.mine });
    void qc.invalidateQueries({ queryKey: ['trainer-routines'] });
    void qc.invalidateQueries({ queryKey: routineKeys.publicAll });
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

export function useToggleRoutineVisibility() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ routineId, isPublic }: { routineId: number; isPublic: boolean }) =>
      toggleRoutineVisibility(routineId, isPublic),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['trainer-routines'] });
      void qc.invalidateQueries({ queryKey: routineKeys.publicAll });
    },
  });
}

export function useCloneRoutine() {
  const invalidate = useInvalidateRoutines();
  return useMutation({
    mutationFn: (vars: CloneRoutineVariables) => {
      if ('routineId' in vars) {
        const payload: CloneRoutinePayload = {};
        if (vars.name !== undefined) payload.name = vars.name;
        if (vars.activate !== undefined) payload.activate = vars.activate;
        return cloneRoutine(vars.routineId, payload);
      }
      return cloneRoutine(vars.id, vars.payload);
    },
    onSuccess: invalidate,
  });
}

export function useGenerateRoutine() {
  return useMutation({ mutationFn: generateRoutine });
}
