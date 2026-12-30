import { isAxiosError } from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, extractApiErrorMessage } from './client';
import { MY_PROFILE_QUERY_KEY } from './profile.api';
import { cloneRoutine, type CloneRoutinePayload, type Routine } from './routine.api';

export type TrainerRelationshipStatus = 'ACTIVE' | 'PENDING' | null;

export interface TrainerDirectoryItem {
  trainer_id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  avatar_id: string | null;
  specialty: string | null;
  bio: string | null;
  experience_years: number | null;
  status: string | null;
  active_clients_count: number;
  relationship_status: TrainerRelationshipStatus;
}

export interface TrainerPublicProfile extends TrainerDirectoryItem {
  email: string | null;
  phone: string | null;
}

export interface TrainerLinkRecord {
  id?: number;
  trainer_id?: number;
  client_id?: number;
  status?: string;
  created_at?: string;
}

export interface RequestTrainerResponse {
  message: string;
  link: TrainerLinkRecord | null;
}

export interface UnlinkTrainerResponse {
  message: string;
  action: 'CANCELLED' | 'UNLINKED';
}

export interface SpecialtyOption {
  value: string;
  label: string;
}

export const SPECIALTY_OPTIONS: readonly SpecialtyOption[] = [
  { value: '', label: 'Todos' },
  { value: 'HYPERTROPHY', label: 'Hipertrofia' },
  { value: 'STRENGTH', label: 'Fuerza' },
  { value: 'FAT_LOSS', label: 'Pérdida de grasa' },
  { value: 'HEALTH', label: 'Salud' },
] as const;

const SPECIALTY_LABELS: Record<string, string> = {
  HYPERTROPHY: 'Hipertrofia',
  STRENGTH: 'Fuerza',
  FAT_LOSS: 'Pérdida de grasa',
  WEIGHT_LOSS: 'Pérdida de grasa',
  HEALTH: 'Salud',
  ENDURANCE: 'Resistencia',
  FUNCTIONAL: 'Funcional',
  POWERLIFTING: 'Powerlifting',
  CALISTHENICS: 'Calistenia',
  MOBILITY: 'Movilidad',
  REHABILITATION: 'Rehabilitación',
  PERFORMANCE: 'Rendimiento',
  GENERAL: 'Entrenamiento general',
};

export function translateSpecialty(specialty?: string | null): string {
  if (!specialty || !specialty.trim()) {
    return 'Entrenamiento general';
  }
  const normalized = specialty.trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (SPECIALTY_LABELS[normalized]) {
    return SPECIALTY_LABELS[normalized];
  }
  const readable = specialty.trim().replace(/_/g, ' ').toLowerCase();
  return readable.charAt(0).toUpperCase() + readable.slice(1);
}

export function translateTrainerStatus(status?: string | null): {
  label: string;
  available: boolean;
} {
  const normalized = (status ?? '').trim().toUpperCase();
  if (normalized === 'AVAILABLE') {
    return { label: 'Disponible', available: true };
  }
  if (normalized === 'BUSY' || normalized === 'LIMITED') {
    return { label: 'Cupo limitado', available: false };
  }
  if (normalized === 'UNAVAILABLE' || normalized === 'INACTIVE') {
    return { label: 'No disponible', available: false };
  }
  return { label: 'Disponible', available: true };
}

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

function toNullableNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function toNullableString(value: unknown): string | null {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  return null;
}

function normalizeRelationshipStatus(value: unknown): TrainerRelationshipStatus {
  if (value === 'ACTIVE' || value === 'PENDING') {
    return value;
  }
  return null;
}

function normalizeTrainerDirectoryItem(raw: unknown): TrainerDirectoryItem | null {
  if (!isRecord(raw)) return null;

  const trainerId = toNumber(raw.trainer_id ?? raw.id, 0);
  if (trainerId <= 0) return null;

  const firstName = typeof raw.first_name === 'string' ? raw.first_name.trim() : '';
  const lastName = typeof raw.last_name === 'string' ? raw.last_name.trim() : '';
  const fullNameRaw = typeof raw.full_name === 'string' ? raw.full_name.trim() : '';
  const fullName = fullNameRaw || `${firstName} ${lastName}`.trim() || 'Entrenador';

  return {
    trainer_id: trainerId,
    first_name: firstName,
    last_name: lastName,
    full_name: fullName,
    avatar_id: toNullableString(raw.avatar_id),
    specialty: toNullableString(raw.specialty),
    bio: toNullableString(raw.bio),
    experience_years: toNullableNumber(raw.experience_years),
    status: toNullableString(raw.status),
    active_clients_count: toNumber(raw.active_clients_count, 0),
    relationship_status: normalizeRelationshipStatus(raw.relationship_status),
  };
}

function normalizeTrainerPublicProfile(raw: unknown): TrainerPublicProfile {
  const root =
    isRecord(raw) && isRecord(raw.trainer)
      ? raw.trainer
      : isRecord(raw) && isRecord(raw.data)
        ? raw.data
        : raw;

  const base = normalizeTrainerDirectoryItem(root);
  if (!base || !isRecord(root)) {
    throw new Error('No se pudo cargar el perfil del entrenador.');
  }

  return {
    ...base,
    email: toNullableString(root.email),
    phone: toNullableString(root.phone),
  };
}

export async function getTrainersDirectory(
  search: string,
  specialty: string,
): Promise<TrainerDirectoryItem[]> {
  const params: Record<string, string> = {};
  const trimmedSearch = search.trim();
  const trimmedSpecialty = specialty.trim();

  if (trimmedSearch.length > 0) {
    params.search = trimmedSearch;
  }
  if (trimmedSpecialty.length > 0) {
    params.specialty = trimmedSpecialty;
  }

  const { data } = await apiClient.get<unknown>('/api/trainers', { params });

  const list = Array.isArray(data)
    ? data
    : isRecord(data) && Array.isArray(data.trainers)
      ? data.trainers
      : isRecord(data) && Array.isArray(data.data)
        ? data.data
        : [];

  return list
    .map(normalizeTrainerDirectoryItem)
    .filter((item): item is TrainerDirectoryItem => item !== null);
}

export async function getTrainerPublicProfile(
  trainerId: number | string,
): Promise<TrainerPublicProfile> {
  const { data } = await apiClient.get<unknown>(`/api/trainers/${trainerId}`);
  return normalizeTrainerPublicProfile(data);
}

export async function requestTrainerByCode(
  inviteCode: string,
): Promise<RequestTrainerResponse> {
  const { data } = await apiClient.post<unknown>('/api/trainer-client/request', {
    invite_code: inviteCode.trim(),
  });

  if (isRecord(data)) {
    return {
      message:
        typeof data.message === 'string' && data.message.trim().length > 0
          ? data.message
          : 'Solicitud enviada al entrenador.',
      link: isRecord(data.link) ? (data.link as TrainerLinkRecord) : null,
    };
  }

  return {
    message: 'Solicitud enviada al entrenador.',
    link: null,
  };
}

export async function requestTrainerById(
  trainerId: number | string,
): Promise<RequestTrainerResponse> {
  const { data } = await apiClient.post<unknown>(`/api/trainers/${trainerId}/request`);

  if (isRecord(data)) {
    return {
      message:
        typeof data.message === 'string' && data.message.trim().length > 0
          ? data.message
          : 'Solicitud enviada al entrenador.',
      link: isRecord(data.link) ? (data.link as TrainerLinkRecord) : null,
    };
  }

  return {
    message: 'Solicitud enviada al entrenador.',
    link: null,
  };
}

export async function unlinkTrainer(
  trainerId: number | string,
): Promise<UnlinkTrainerResponse> {
  const { data } = await apiClient.delete<unknown>(`/api/trainers/${trainerId}/link`);

  if (isRecord(data)) {
    const action = data.action === 'CANCELLED' ? 'CANCELLED' : 'UNLINKED';
    return {
      message:
        typeof data.message === 'string' && data.message.trim().length > 0
          ? data.message
          : action === 'CANCELLED'
            ? 'Solicitud cancelada.'
            : 'Entrenador desvinculado.',
      action,
    };
  }

  return {
    message: 'Vinculación actualizada.',
    action: 'UNLINKED',
  };
}

function invalidateCoachEcosystemQueries(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: MY_PROFILE_QUERY_KEY });
  void queryClient.invalidateQueries({ queryKey: ['trainers'] });
  void queryClient.invalidateQueries({ queryKey: ['trainer'] });
  void queryClient.invalidateQueries({ queryKey: ['conversations'] });
}

export function useTrainersDirectory(search: string, specialty: string) {
  return useQuery({
    queryKey: ['trainers', search, specialty] as const,
    queryFn: () => getTrainersDirectory(search, specialty),
  });
}

export function useTrainerPublicProfile(trainerId: number | string | null | undefined) {
  const numericId = trainerId !== null && trainerId !== undefined ? Number(trainerId) : NaN;
  const isValid = Number.isFinite(numericId) && numericId > 0;

  return useQuery({
    queryKey: ['trainer', isValid ? numericId : trainerId] as const,
    queryFn: () => getTrainerPublicProfile(numericId),
    enabled: isValid,
  });
}

export function formatTrainerCodeError(error: unknown): string {
  if (isAxiosError(error)) {
    const status = error.response?.status;
    const data: unknown = error.response?.data;
    const hasBackendMessage =
      isRecord(data) &&
      ((typeof data.error === 'string' && data.error.trim().length > 0) ||
        (typeof data.message === 'string' && data.message.trim().length > 0));

    if (hasBackendMessage) {
      return extractApiErrorMessage(error);
    }
    if (status === 404) {
      return 'Código inválido. Verifica el código con tu entrenador.';
    }
    if (status === 409) {
      return 'Ya tienes una solicitud pendiente o una vinculación activa.';
    }
  }
  return extractApiErrorMessage(error);
}

export function useRequestByCode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (inviteCode: string) => requestTrainerByCode(inviteCode),
    onSuccess: () => {
      invalidateCoachEcosystemQueries(queryClient);
    },
  });
}

export function useRequestTrainerById() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (trainerId: number | string) => requestTrainerById(trainerId),
    onSuccess: () => {
      invalidateCoachEcosystemQueries(queryClient);
    },
  });
}

export function useUnlinkTrainer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (trainerId: number | string) => unlinkTrainer(trainerId),
    onSuccess: () => {
      invalidateCoachEcosystemQueries(queryClient);
    },
  });
}

// ============================================================================
// Rol TRN — Gestión de alumnos, rutinas del entrenador y asignaciones
// ============================================================================

export type TrainerClientStatus = 'ACTIVE' | 'PENDING';
export type UpdateClientStatusAction = 'ACTIVE' | 'REJECTED';

export interface TrainerClientActiveRoutine {
  assignment_id: number;
  routine_id: number;
  routine_name: string;
  start_date: string | null;
  end_date: string | null;
}

export interface TrainerClientItem {
  client_id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  avatar_id: string | null;
  email: string;
  status: TrainerClientStatus;
  goal: string | null;
  fitness_level: string | null;
  assigned_at: string | null;
  trainer_notes: string | null;
  last_session_date: string | null;
  has_active_routine: boolean;
  active_routine: TrainerClientActiveRoutine | null;
}

export interface TrainerRoutine extends Routine {
  assigned_clients_count: number;
  is_public: boolean;
  saves_count: number;
}

export type TrainerAlertReason = 'HIGH_RPE' | 'INACTIVE' | 'NO_ROUTINE';

export interface TrainerActivitySummary {
  pending_reviews_count: number;
  active_clients_count: number;
  inactive_clients_count: number;
  high_rpe_count: number;
  clients_without_routine_count: number;
}

export interface TrainerAlert {
  client_id: number;
  full_name: string;
  avatar_id: string | null;
  reason: TrainerAlertReason;
  detail: string;
}

export interface TrainerActivitySetExercise {
  id: number;
  name: string;
  muscle_group: string | null;
}

export interface TrainerActivitySetRoutineExercise {
  id: number;
  exercise_id: number;
  exercise: TrainerActivitySetExercise;
}

export interface TrainerActivitySetRecord {
  id: number;
  routine_exercise_id: number;
  set_number: number;
  reps_performed: number;
  weight_kg: number | null;
  completed: boolean;
  routine_exercise: TrainerActivitySetRoutineExercise | null;
}

export interface TrainerActivitySessionClient {
  id: number;
  full_name: string;
  avatar_id: string | null;
}

export interface TrainerActivitySession {
  id: number;
  client: TrainerActivitySessionClient;
  routine_name: string | null;
  day_name: string | null;
  session_date: string;
  duration_minutes: number | null;
  total_volume_kg: number;
  completed_sets_count: number;
  perceived_exertion: number | null;
  notes: string | null;
  trainer_reviewed_at: string | null;
  trainer_feedback: string | null;
  set_record: TrainerActivitySetRecord[];
}

export interface TrainerActivityResponse {
  summary: TrainerActivitySummary;
  alerts: TrainerAlert[];
  recent_sessions: TrainerActivitySession[];
}

export interface ReviewSessionPayload {
  sessionId: number;
  feedback?: string | null;
  send_to_chat?: boolean;
}

export interface ReviewSessionResponse {
  message: string;
  session: Record<string, unknown> | null;
  chat_message: Record<string, unknown> | null;
}

export interface UpdateClientNotesPayload {
  clientId: number;
  trainer_notes: string | null;
}

export interface UpdateClientNotesResponse {
  message: string;
  trainer_notes: string | null;
}

export interface UpdateClientStatusPayload {
  clientId: number | string;
  status: UpdateClientStatusAction;
}

export interface UpdateClientStatusResponse {
  message: string;
  status?: string;
}

export interface AssignRoutineToClientPayload {
  routine_id: number;
  client_id: number;
  start_date: string;
  end_date: string;
}

export interface AssignRoutineToClientResponse {
  message: string;
  assignment: Record<string, unknown> | null;
}

const CLIENT_GOAL_LABELS: Record<string, string> = {
  HYPERTROPHY: 'Hipertrofia',
  STRENGTH: 'Fuerza',
  FAT_LOSS: 'Pérdida de grasa',
  WEIGHT_LOSS: 'Pérdida de grasa',
  HEALTH: 'Salud',
  ENDURANCE: 'Resistencia',
};

const CLIENT_LEVEL_LABELS: Record<string, string> = {
  BEGINNER: 'Principiante',
  INTERMEDIATE: 'Intermedio',
  ADVANCED: 'Avanzado',
};

export function translateClientGoal(goal?: string | null): string {
  if (!goal || !goal.trim()) return 'Objetivo general';
  const key = goal.trim().toUpperCase().replace(/[\s-]+/g, '_');
  return CLIENT_GOAL_LABELS[key] ?? goal.trim();
}

export function translateClientLevel(level?: string | null): string {
  if (!level || !level.trim()) return 'Sin nivel';
  const key = level.trim().toUpperCase().replace(/[\s-]+/g, '_');
  return CLIENT_LEVEL_LABELS[key] ?? level.trim();
}

function normalizeActiveRoutine(raw: unknown): TrainerClientActiveRoutine | null {
  if (!isRecord(raw)) return null;
  const routineId = toNumber(raw.routine_id, 0);
  const assignmentId = toNumber(raw.assignment_id, 0);
  const routineName = typeof raw.routine_name === 'string' ? raw.routine_name.trim() : '';
  if (routineId <= 0 && !routineName) return null;

  return {
    assignment_id: assignmentId,
    routine_id: routineId,
    routine_name: routineName || 'Rutina activa',
    start_date: toNullableString(raw.start_date),
    end_date: toNullableString(raw.end_date),
  };
}

function normalizeTrainerClientItem(raw: unknown): TrainerClientItem | null {
  if (!isRecord(raw)) return null;

  const clientId = toNumber(raw.client_id ?? raw.id, 0);
  if (clientId <= 0) return null;

  const firstName = typeof raw.first_name === 'string' ? raw.first_name.trim() : '';
  const lastName = typeof raw.last_name === 'string' ? raw.last_name.trim() : '';
  const fullNameRaw = typeof raw.full_name === 'string' ? raw.full_name.trim() : '';
  const fullName = fullNameRaw || `${firstName} ${lastName}`.trim() || 'Alumno';
  const status: TrainerClientStatus = raw.status === 'PENDING' ? 'PENDING' : 'ACTIVE';
  const activeRoutine = normalizeActiveRoutine(raw.active_routine);

  return {
    client_id: clientId,
    first_name: firstName,
    last_name: lastName,
    full_name: fullName,
    avatar_id: toNullableString(raw.avatar_id),
    email: typeof raw.email === 'string' ? raw.email.trim() : '',
    status,
    goal: toNullableString(raw.goal ?? raw.primary_goal),
    fitness_level: toNullableString(raw.fitness_level ?? raw.experience_level),
    assigned_at: toNullableString(raw.assigned_at),
    trainer_notes: toNullableString(raw.trainer_notes),
    last_session_date: toNullableString(raw.last_session_date),
    has_active_routine: Boolean(raw.has_active_routine ?? activeRoutine),
    active_routine: activeRoutine,
  };
}

export async function getMyClients(): Promise<TrainerClientItem[]> {
  const { data } = await apiClient.get<unknown>('/api/trainers/me/clients');

  const list = Array.isArray(data)
    ? data
    : isRecord(data) && Array.isArray(data.clients)
      ? data.clients
      : isRecord(data) && Array.isArray(data.data)
        ? data.data
        : [];

  return list
    .map(normalizeTrainerClientItem)
    .filter((item): item is TrainerClientItem => item !== null);
}

export async function updateClientStatus(
  payload: UpdateClientStatusPayload,
): Promise<UpdateClientStatusResponse> {
  const { data } = await apiClient.patch<unknown>(
    `/api/trainers/me/clients/${payload.clientId}/status`,
    { status: payload.status },
  );

  if (isRecord(data)) {
    return {
      message:
        typeof data.message === 'string' && data.message.trim().length > 0
          ? data.message
          : payload.status === 'ACTIVE'
            ? 'Solicitud aceptada.'
            : 'Solicitud rechazada.',
      status: typeof data.status === 'string' ? data.status : payload.status,
    };
  }

  return {
    message: payload.status === 'ACTIVE' ? 'Solicitud aceptada.' : 'Solicitud rechazada.',
    status: payload.status,
  };
}

export async function removeTrainerClient(
  userId: number | string,
): Promise<{ message: string }> {
  const { data } = await apiClient.delete<unknown>(`/api/trainers/me/clients/${userId}`);

  if (isRecord(data) && typeof data.message === 'string' && data.message.trim().length > 0) {
    return { message: data.message };
  }

  return { message: 'Alumno desvinculado correctamente.' };
}

export async function getTrainerRoutines(): Promise<TrainerRoutine[]> {
  const { data } = await apiClient.get<unknown>('/api/routines');

  const list = Array.isArray(data)
    ? data
    : isRecord(data) && Array.isArray(data.routines)
      ? data.routines
      : isRecord(data) && Array.isArray(data.data)
        ? data.data
        : [];

  return list.filter(isRecord).map((item) => {
    const rawDays = Array.isArray(item.days) ? item.days : [];
    const normalizedDays = rawDays.filter(isRecord).map((day, idx) => ({
      id: toNumber(day.id, idx + 1),
      day_number: toNumber(day.day_number, idx + 1),
      day_of_week: toNumber(day.day_of_week, (idx % 7) + 1),
      name: typeof day.name === 'string' && day.name.trim().length > 0 ? day.name : `Día ${idx + 1}`,
      exercises: Array.isArray(day.exercises) ? (day.exercises as Routine['days'][number]['exercises']) : [],
    }));

    const goalVal = typeof item.goal === 'string' ? item.goal : 'HYPERTROPHY';
    const goal: Routine['goal'] =
      goalVal === 'STRENGTH' || goalVal === 'FAT_LOSS' || goalVal === 'HEALTH'
        ? goalVal
        : 'HYPERTROPHY';
    const originVal = typeof item.origin === 'string' ? item.origin : 'TRAINER';
    const origin: Routine['origin'] =
      originVal === 'AI' || originVal === 'CLIENT' ? originVal : 'TRAINER';

    return {
      id: toNumber(item.id, 0),
      name: typeof item.name === 'string' ? item.name : 'Rutina',
      description: toNullableString(item.description),
      goal,
      origin,
      is_active: Boolean(item.is_active),
      is_public: Boolean(item.is_public),
      saves_count: toNumber(item.saves_count, 0),
      assignment_id: toNullableNumber(item.assignment_id),
      trainer: isRecord(item.trainer) ? (item.trainer as unknown as Routine['trainer']) : null,
      days: normalizedDays,
      assigned_clients_count: toNumber(item.assigned_clients_count, 0),
    };
  });
}

function normalizeAlertReason(value: unknown): TrainerAlertReason {
  if (value === 'HIGH_RPE' || value === 'INACTIVE' || value === 'NO_ROUTINE') {
    return value;
  }
  return 'INACTIVE';
}

function normalizeActivitySetRecord(raw: unknown): TrainerActivitySetRecord | null {
  if (!isRecord(raw)) return null;
  const id = toNumber(raw.id, 0);
  if (id <= 0) return null;

  let routineExercise: TrainerActivitySetRoutineExercise | null = null;
  if (isRecord(raw.routine_exercise)) {
    const re = raw.routine_exercise;
    const rawEx = isRecord(re.exercise) ? re.exercise : null;
    if (rawEx) {
      routineExercise = {
        id: toNumber(re.id, 0),
        exercise_id: toNumber(re.exercise_id, 0),
        exercise: {
          id: toNumber(rawEx.id, 0),
          name:
            typeof rawEx.name === 'string' && rawEx.name.trim().length > 0
              ? rawEx.name.trim()
              : 'Ejercicio',
          muscle_group: toNullableString(rawEx.muscle_group),
        },
      };
    }
  }

  return {
    id,
    routine_exercise_id: toNumber(raw.routine_exercise_id, 0),
    set_number: toNumber(raw.set_number, 1),
    reps_performed: toNumber(raw.reps_performed, 0),
    weight_kg: toNullableNumber(raw.weight_kg),
    completed: Boolean(raw.completed),
    routine_exercise: routineExercise,
  };
}

function normalizeActivitySession(raw: unknown): TrainerActivitySession | null {
  if (!isRecord(raw)) return null;
  const id = toNumber(raw.id, 0);
  if (id <= 0) return null;

  const rawClient = isRecord(raw.client) ? raw.client : {};
  const clientId = toNumber(rawClient.id, 0);
  const clientName =
    typeof rawClient.full_name === 'string' && rawClient.full_name.trim().length > 0
      ? rawClient.full_name.trim()
      : 'Alumno';

  const rawSetRecords = Array.isArray(raw.set_record) ? raw.set_record : [];
  const setRecords = rawSetRecords
    .map(normalizeActivitySetRecord)
    .filter((item): item is TrainerActivitySetRecord => item !== null);

  return {
    id,
    client: {
      id: clientId,
      full_name: clientName,
      avatar_id: toNullableString(rawClient.avatar_id),
    },
    routine_name: toNullableString(raw.routine_name),
    day_name: toNullableString(raw.day_name),
    session_date: typeof raw.session_date === 'string' ? raw.session_date : '',
    duration_minutes: toNullableNumber(raw.duration_minutes),
    total_volume_kg: toNumber(raw.total_volume_kg, 0),
    completed_sets_count: toNumber(raw.completed_sets_count, 0),
    perceived_exertion: toNullableNumber(raw.perceived_exertion),
    notes: toNullableString(raw.notes),
    trainer_reviewed_at: toNullableString(raw.trainer_reviewed_at),
    trainer_feedback: toNullableString(raw.trainer_feedback),
    set_record: setRecords,
  };
}

export async function getTrainerActivity(): Promise<TrainerActivityResponse> {
  const { data } = await apiClient.get<unknown>('/api/trainers/me/activity');
  const root = isRecord(data) && isRecord(data.data) ? data.data : data;

  const rawSummary = isRecord(root) && isRecord(root.summary) ? root.summary : {};
  const rawAlerts = isRecord(root) && Array.isArray(root.alerts) ? root.alerts : [];
  const rawSessions =
    isRecord(root) && Array.isArray(root.recent_sessions) ? root.recent_sessions : [];

  const alerts: TrainerAlert[] = rawAlerts.filter(isRecord).map((item) => ({
    client_id: toNumber(item.client_id, 0),
    full_name:
      typeof item.full_name === 'string' && item.full_name.trim().length > 0
        ? item.full_name.trim()
        : 'Alumno',
    avatar_id: toNullableString(item.avatar_id),
    reason: normalizeAlertReason(item.reason),
    detail: typeof item.detail === 'string' ? item.detail.trim() : '',
  })).filter((item) => item.client_id > 0);

  const recent_sessions = rawSessions
    .map(normalizeActivitySession)
    .filter((item): item is TrainerActivitySession => item !== null);

  return {
    summary: {
      pending_reviews_count: toNumber(rawSummary.pending_reviews_count, 0),
      active_clients_count: toNumber(rawSummary.active_clients_count, 0),
      inactive_clients_count: toNumber(rawSummary.inactive_clients_count, 0),
      high_rpe_count: toNumber(rawSummary.high_rpe_count, 0),
      clients_without_routine_count: toNumber(rawSummary.clients_without_routine_count, 0),
    },
    alerts,
    recent_sessions,
  };
}

export async function reviewSession(
  payload: ReviewSessionPayload,
): Promise<ReviewSessionResponse> {
  const { sessionId, feedback, send_to_chat } = payload;
  const body: { feedback?: string | null; send_to_chat?: boolean } = {};
  if (feedback !== undefined) {
    body.feedback = feedback;
  }
  if (send_to_chat !== undefined) {
    body.send_to_chat = send_to_chat;
  }

  const { data } = await apiClient.patch<unknown>(
    `/api/sessions/${sessionId}/review`,
    body,
  );

  if (isRecord(data)) {
    return {
      message:
        typeof data.message === 'string' && data.message.trim().length > 0
          ? data.message
          : 'Sesión revisada correctamente.',
      session: isRecord(data.session) ? data.session : null,
      chat_message: isRecord(data.chat_message) ? data.chat_message : null,
    };
  }

  return {
    message: 'Sesión revisada correctamente.',
    session: null,
    chat_message: null,
  };
}

export async function updateClientNotes(
  payload: UpdateClientNotesPayload,
): Promise<UpdateClientNotesResponse> {
  const trimmed = payload.trainer_notes?.trim() ?? '';
  const value = trimmed.length > 0 ? trimmed.slice(0, 1000) : null;

  const { data } = await apiClient.patch<unknown>(
    `/api/trainers/me/clients/${payload.clientId}/notes`,
    { trainer_notes: value },
  );

  if (isRecord(data)) {
    return {
      message:
        typeof data.message === 'string' && data.message.trim().length > 0
          ? data.message
          : 'Notas guardadas correctamente.',
      trainer_notes: toNullableString(data.trainer_notes ?? value),
    };
  }

  return {
    message: 'Notas guardadas correctamente.',
    trainer_notes: value,
  };
}

export async function assignRoutineToClient(
  payload: AssignRoutineToClientPayload,
): Promise<AssignRoutineToClientResponse> {
  const { data } = await apiClient.post<unknown>('/api/assignments', payload);

  if (isRecord(data)) {
    return {
      message:
        typeof data.message === 'string' && data.message.trim().length > 0
          ? data.message
          : 'Rutina asignada correctamente.',
      assignment: isRecord(data.assignment)
        ? data.assignment
        : isRecord(data.data)
          ? data.data
          : null,
    };
  }

  return {
    message: 'Rutina asignada correctamente.',
    assignment: null,
  };
}

export function useMyClients() {
  return useQuery({
    queryKey: ['trainer-clients'] as const,
    queryFn: getMyClients,
  });
}

export function useUpdateClientStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateClientStatus,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['trainer-clients'] });
      void queryClient.invalidateQueries({ queryKey: ['trainer-activity'] });
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useRemoveTrainerClient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: number | string) => removeTrainerClient(userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['trainer-clients'] });
      void queryClient.invalidateQueries({ queryKey: ['trainer-activity'] });
      void queryClient.invalidateQueries({ queryKey: ['trainer-routines'] });
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useTrainerRoutines() {
  return useQuery({
    queryKey: ['trainer-routines'] as const,
    queryFn: getTrainerRoutines,
  });
}

export function useAssignRoutineToClient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: assignRoutineToClient,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['trainer-clients'] });
      void queryClient.invalidateQueries({ queryKey: ['trainer-routines'] });
      void queryClient.invalidateQueries({ queryKey: ['trainer-activity'] });
    },
  });
}

export function useTrainerActivity() {
  return useQuery({
    queryKey: ['trainer-activity'] as const,
    queryFn: getTrainerActivity,
  });
}

export function useReviewSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: reviewSession,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['trainer-activity'] });
      void queryClient.invalidateQueries({ queryKey: ['sessions'] });
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useUpdateClientNotes() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateClientNotes,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['trainer-clients'] });
    },
  });
}

export function useCloneRoutine() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload?: CloneRoutinePayload }) =>
      cloneRoutine(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['trainer-routines'] });
      void queryClient.invalidateQueries({ queryKey: ['my-routines'] });
      void queryClient.invalidateQueries({ queryKey: ['public-routines'] });
    },
  });
}
