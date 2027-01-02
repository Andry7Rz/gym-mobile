import { isAxiosError } from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import { translateSpecialty } from './trainer.api';
import type { Exercise } from './exercise.api';
import { exerciseKeys } from './exercise.queries';
import {
  normalizeSupportReport,
  SupportReportItem,
  SupportReportStatus,
} from './support.api';
import { RoleCode } from '../types/auth.types';

// ─── Enums exactos del backend ───────────────────────────────────────────────

export type ProfileStatus = 'ACTIVE' | 'INACTIVE' | 'DELETED';

export type TrainerAvailabilityStatus = 'AVAILABLE' | 'BUSY';

export type RelationshipStatus = 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'REJECTED';

export type AdminTrainerSpecialty =
  | 'HYPERTROPHY'
  | 'STRENGTH'
  | 'FAT_LOSS'
  | 'HEALTH_AND_REHABILITATION'
  | 'GENERAL_CONDITIONING';

export type AdminCachePrefix = 'analytics' | 'exercises' | 'all';

// ─── Helpers de traducción y formato ─────────────────────────────────────────

export const ADMIN_SPECIALTY_OPTIONS: readonly {
  value: AdminTrainerSpecialty;
  label: string;
}[] = [
  { value: 'HYPERTROPHY', label: 'Hipertrofia' },
  { value: 'STRENGTH', label: 'Fuerza' },
  { value: 'FAT_LOSS', label: 'Pérdida de grasa' },
  { value: 'HEALTH_AND_REHABILITATION', label: 'Salud y rehabilitación' },
  { value: 'GENERAL_CONDITIONING', label: 'Acondicionamiento general' },
] as const;

const ADMIN_SPECIALTY_MAP: Record<AdminTrainerSpecialty, string> = {
  HYPERTROPHY: 'Hipertrofia',
  STRENGTH: 'Fuerza',
  FAT_LOSS: 'Pérdida de grasa',
  HEALTH_AND_REHABILITATION: 'Salud y rehabilitación',
  GENERAL_CONDITIONING: 'Acondicionamiento general',
};

export function translateAdminSpecialty(specialty?: string | null): string {
  if (!specialty || !specialty.trim()) return 'Acondicionamiento general';
  const key = specialty.trim().toUpperCase() as AdminTrainerSpecialty;
  if (key in ADMIN_SPECIALTY_MAP) {
    return ADMIN_SPECIALTY_MAP[key];
  }
  return translateSpecialty(specialty);
}

export function translateRoleLabel(role?: RoleCode | string | null): string {
  switch (role) {
    case 'ADM':
      return 'Admin';
    case 'TRN':
      return 'Coach';
    case 'CLI':
      return 'Cliente';
    default:
      return role ?? 'Usuario';
  }
}

export function translateProfileStatus(status?: ProfileStatus | string | null): {
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'neutral';
} {
  switch ((status ?? '').toUpperCase()) {
    case 'ACTIVE':
      return { label: 'Activo', tone: 'success' };
    case 'INACTIVE':
      return { label: 'Inactivo', tone: 'warning' };
    case 'DELETED':
      return { label: 'Eliminado', tone: 'danger' };
    default:
      return { label: status ?? 'Desconocido', tone: 'neutral' };
  }
}

export function translateRelationshipStatus(status?: RelationshipStatus | string | null): {
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'neutral';
} {
  switch ((status ?? '').toUpperCase()) {
    case 'ACTIVE':
      return { label: 'Activo', tone: 'success' };
    case 'PENDING':
      return { label: 'Pendiente', tone: 'warning' };
    case 'INACTIVE':
      return { label: 'Inactivo', tone: 'neutral' };
    case 'REJECTED':
      return { label: 'Rechazado', tone: 'danger' };
    default:
      return { label: status ?? 'Desconocido', tone: 'neutral' };
  }
}

export function formatRelativeDate(iso?: string | null): string {
  if (!iso) return 'Sin fecha';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Sin fecha';

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);

  if (diffMin < 1) return 'Hace un momento';
  if (diffMin < 60) return `Hace ${diffMin} min`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Ayer';
  if (diffDays < 7) return `Hace ${diffDays} días`;

  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  });
}

// ─── Tipos de respuestas y payloads ──────────────────────────────────────────

export interface AdminDashboardKpis {
  total_users: number;
  clients_count: number;
  trainers_count: number;
  admins_count: number;
  new_users_7d: number;
  new_users_30d: number;
  total_sessions: number;
  sessions_7d: number;
  active_links_count: number;
  pending_links_count: number;
  total_exercises: number;
  public_routines_count: number;
  ai_requests_7d: number;
}

export interface AdminDashboardAlerts {
  exercises_without_video: number;
  exercises_without_difficulty: number;
  inactive_trainers_count: number;
  suspended_users_count: number;
  open_reports_count?: number;
}

export interface AdminRecentUser {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  role_code: RoleCode;
  avatar_id: string | null;
  profile_status?: ProfileStatus;
  created_at: string | null;
}

export interface AdminSystemHealth {
  database: {
    ok: boolean;
    latency_ms: number | null;
  };
  redis: {
    ok: boolean;
    configured: boolean;
  };
  gemini: {
    configured: boolean;
  };
}

export interface AdminDashboardData {
  kpis: AdminDashboardKpis;
  alerts: AdminDashboardAlerts;
  recent_users: AdminRecentUser[];
  system_health: AdminSystemHealth;
}

export interface ClearAdminCachePayload {
  prefix?: AdminCachePrefix;
}

export interface ClearAdminCacheResponse {
  message: string;
  cleared_keys: number;
}

export interface AdminUserTrainerProfile {
  specialty: AdminTrainerSpecialty | string | null;
  bio: string | null;
  experience_years: number | null;
  status: TrainerAvailabilityStatus | string | null;
  invite_code: string | null;
}

export interface AdminUserClientProfile {
  goal?: string | null;
  primary_goal?: string | null;
  fitness_level?: string | null;
  experience_level?: string | null;
  height_cm?: number | null;
  weight_kg?: number | null;
}

export interface AdminUserItem {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  role_code: RoleCode;
  avatar_id: string | null;
  profile_status: ProfileStatus;
  created_at: string | null;
  last_login: string | null;
  trainer_profile: AdminUserTrainerProfile | null;
  client_profile: AdminUserClientProfile | null;
}

export interface AdminUsersQueryParams {
  search?: string;
  role?: RoleCode | '';
  status?: ProfileStatus | '';
  page?: number;
  limit?: number;
}

export interface AdminUsersResponse {
  users: AdminUserItem[];
  total: number;
  page: number;
  total_pages: number;
}

export interface CreateAdminUserPayload {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  role_code: RoleCode;
  specialty?: AdminTrainerSpecialty;
}

export interface UpdateAdminUserPayload {
  first_name?: string;
  last_name?: string;
  role_code?: RoleCode;
  profile_status?: ProfileStatus;
  new_password?: string;
}

export interface AdminUserMutationResponse {
  message?: string;
  user: AdminUserItem;
}

export interface AdminTrainerItem {
  trainer_id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  avatar_id: string | null;
  profile_status: ProfileStatus;
  specialty: AdminTrainerSpecialty | string | null;
  bio: string | null;
  experience_years: number | null;
  status: TrainerAvailabilityStatus;
  invite_code: string | null;
  active_clients_count: number;
  pending_clients_count: number;
  public_routines_count: number;
  total_public_saves: number;
  reviewed_sessions_count: number;
}

export interface AdminTrainersResponse {
  trainers: AdminTrainerItem[];
  total: number;
}

export interface UpdateAdminTrainerPayload {
  status?: TrainerAvailabilityStatus;
  specialty?: AdminTrainerSpecialty;
  experience_years?: number;
  bio?: string;
}

export interface RegenerateTrainerCodeResponse {
  message?: string;
  invite_code: string;
}

export interface AdminLinkParty {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  avatar_id: string | null;
  specialty?: string | null;
}

export interface AdminLinkItem {
  trainer_id: number;
  client_id: number;
  status: RelationshipStatus;
  assigned_at: string | null;
  trainer: AdminLinkParty;
  client: AdminLinkParty;
}

export interface AdminLinksQueryParams {
  status?: RelationshipStatus | '';
}

export interface AdminLinksResponse {
  links: AdminLinkItem[];
  total: number;
}

export interface UpsertAdminLinkPayload {
  trainer_id: number;
  client_id: number;
  status?: RelationshipStatus;
}

export interface DeleteAdminLinkResponse {
  message?: string;
  action?: string;
  status?: RelationshipStatus;
}

// ─── Ejercicios (CRUD admin) ─────────────────────────────────────────────────

export type ExerciseMuscleGroup =
  | 'CHEST'
  | 'BACK'
  | 'QUADRICEPS'
  | 'HAMSTRINGS'
  | 'SHOULDERS'
  | 'ARMS'
  | 'CORE';

export type ExerciseDifficultyEnum = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export const EXERCISE_MUSCLE_OPTIONS: readonly {
  value: ExerciseMuscleGroup;
  label: string;
}[] = [
  { value: 'CHEST', label: 'Pecho' },
  { value: 'BACK', label: 'Espalda' },
  { value: 'QUADRICEPS', label: 'Cuádriceps' },
  { value: 'HAMSTRINGS', label: 'Femoral y glúteos' },
  { value: 'SHOULDERS', label: 'Hombros' },
  { value: 'ARMS', label: 'Brazos' },
  { value: 'CORE', label: 'Core' },
] as const;

export const EXERCISE_DIFFICULTY_OPTIONS: readonly {
  value: ExerciseDifficultyEnum;
  label: string;
}[] = [
  { value: 'BEGINNER', label: 'Principiante' },
  { value: 'INTERMEDIATE', label: 'Intermedio' },
  { value: 'ADVANCED', label: 'Avanzado' },
] as const;

const EQUIPMENT_LABELS: Record<string, string> = {
  BARBELL: 'Barra',
  DUMBBELL: 'Mancuernas',
  DUMBBELLS: 'Mancuernas',
  MACHINE: 'Máquina',
  CABLE: 'Polea',
  BODYWEIGHT: 'Peso corporal',
  BODY_WEIGHT: 'Peso corporal',
  KETTLEBELL: 'Pesa rusa',
  BAND: 'Banda elástica',
  RESISTANCE_BAND: 'Banda elástica',
  SMITH_MACHINE: 'Máquina Smith',
  EZ_BAR: 'Barra Z',
  BENCH: 'Banco',
  NONE: 'Sin equipo',
};

function humanizeEnum(value: string): string {
  const s = value.replace(/_/g, ' ').toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function translateMuscleGroupLabel(group?: string | null): string {
  if (!group || !group.trim()) return 'Sin grupo';
  const key = group.trim().toUpperCase();
  const match = EXERCISE_MUSCLE_OPTIONS.find((opt) => opt.value === key);
  return match ? match.label : humanizeEnum(group.trim());
}

export function translateEquipmentLabel(equipment?: string | null): string {
  if (!equipment || !equipment.trim()) return 'Sin equipo';
  const key = equipment.trim().toUpperCase().replace(/[\s-]+/g, '_');
  return EQUIPMENT_LABELS[key] ?? humanizeEnum(equipment.trim());
}

export function normalizeDifficultyEnum(
  raw?: string | null,
): ExerciseDifficultyEnum | null {
  const v = (raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
  if (['beginner', 'principiante', 'easy', 'facil', 'low'].includes(v)) return 'BEGINNER';
  if (['intermediate', 'intermedia', 'intermedio', 'medium'].includes(v)) {
    return 'INTERMEDIATE';
  }
  if (['advanced', 'avanzada', 'avanzado', 'hard', 'high'].includes(v)) return 'ADVANCED';
  return null;
}

export function translateDifficultyLabel(raw?: string | null): string | null {
  const normalized = normalizeDifficultyEnum(raw);
  if (!normalized) return null;
  return EXERCISE_DIFFICULTY_OPTIONS.find((o) => o.value === normalized)?.label ?? null;
}

export interface ExerciseFormPayload {
  name: string;
  muscle_group: ExerciseMuscleGroup;
  primary_muscle?: string | null;
  equipment: string;
  difficulty: ExerciseDifficultyEnum;
  video_url?: string | null;
  description?: string | null;
  instructions?: string | null;
}

// ─── Rutinas (moderación) y uso de IA ────────────────────────────────────────

export type AdminRoutineOrigin = 'TRAINER' | 'AI' | 'CLIENT';

export interface AdminRoutinesQueryParams {
  search?: string;
  origin?: AdminRoutineOrigin | '';
  is_public?: boolean | '';
}

export interface AdminRoutineAuthor {
  id: number;
  full_name: string;
  role_code: RoleCode;
  avatar_id: string | null;
}

export interface AdminRoutineItem {
  id: number;
  name: string;
  goal: string | null;
  difficulty_level: string | null;
  origin: string | null;
  is_public: boolean;
  saves_count: number;
  days_count: number;
  exercises_count: number;
  assigned_clients_count: number;
  author: AdminRoutineAuthor | null;
}

export interface AdminRoutinesResponse {
  routines: AdminRoutineItem[];
  total: number;
}

export interface AdminAiUsageSummary {
  total_requests: number;
  requests_7d: number;
  chat_count: number;
  routine_gen_count: number;
  unique_users_count: number;
}

export interface AdminAiTopUser {
  user_id: number;
  full_name: string;
  role_code: RoleCode;
  requests_count: number;
}

export interface AdminAiLogItem {
  id: number | string;
  user_id: number | null;
  user_name: string | null;
  role_code: RoleCode | null;
  request_type: string | null;
  prompt_preview: string | null;
  response_preview: string | null;
  created_at: string | null;
}

export interface AdminAiUsageResponse {
  summary: AdminAiUsageSummary;
  top_users: AdminAiTopUser[];
  recent_logs: AdminAiLogItem[];
}

// ─── Traducciones y fechas extra ─────────────────────────────────────────────

const GOAL_LABELS: Record<string, string> = {
  HYPERTROPHY: 'Hipertrofia',
  STRENGTH: 'Fuerza',
  FAT_LOSS: 'Pérdida de grasa',
  HEALTH: 'Salud',
};

const LEVEL_LABELS: Record<string, string> = {
  BEGINNER: 'Principiante',
  INTERMEDIATE: 'Intermedio',
  ADVANCED: 'Avanzado',
};

export function translateGoalLabel(goal?: string | null): string {
  if (!goal) return 'Sin definir';
  return GOAL_LABELS[goal.trim().toUpperCase()] ?? humanizeEnum(goal.trim());
}

export function translateLevelLabel(level?: string | null): string {
  if (!level) return 'Sin definir';
  return LEVEL_LABELS[level.trim().toUpperCase()] ?? humanizeEnum(level.trim());
}

export function formatShortDate(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// ─── Normalizadores defensivos ───────────────────────────────────────────────

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function asNullableNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNullableString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function normalizeRoleCode(value: unknown): RoleCode {
  if (value === 'ADM' || value === 'TRN' || value === 'CLI') return value;
  return 'CLI';
}

function normalizeProfileStatus(value: unknown): ProfileStatus {
  if (value === 'ACTIVE' || value === 'INACTIVE' || value === 'DELETED') return value;
  return 'ACTIVE';
}

function normalizeTrainerStatus(value: unknown): TrainerAvailabilityStatus {
  if (typeof value === 'string' && value.trim().toUpperCase() === 'BUSY') {
    return 'BUSY';
  }
  return 'AVAILABLE';
}

function normalizeRelationshipStatus(value: unknown): RelationshipStatus {
  if (
    value === 'ACTIVE' ||
    value === 'INACTIVE' ||
    value === 'PENDING' ||
    value === 'REJECTED'
  ) {
    return value;
  }
  return 'INACTIVE';
}

function normalizeFullName(
  fullName: unknown,
  firstName: string,
  lastName: string,
): string {
  if (typeof fullName === 'string' && fullName.trim().length > 0) {
    return fullName.trim();
  }
  return `${firstName} ${lastName}`.trim() || 'Sin nombre';
}

function normalizeLinkParty(raw: unknown, fallbackId: number): AdminLinkParty {
  if (!isRecord(raw)) {
    return {
      id: fallbackId,
      first_name: '',
      last_name: '',
      full_name: `Usuario #${fallbackId}`,
      email: '',
      avatar_id: null,
      specialty: null,
    };
  }
  const firstName = asString(raw.first_name);
  const lastName = asString(raw.last_name);
  return {
    id: asNumber(raw.id ?? raw.trainer_id ?? raw.client_id, fallbackId),
    first_name: firstName,
    last_name: lastName,
    full_name: normalizeFullName(raw.full_name, firstName, lastName),
    email: asString(raw.email),
    avatar_id: asNullableString(raw.avatar_id),
    specialty: asNullableString(raw.specialty),
  };
}

function normalizeAdminLink(raw: unknown): AdminLinkItem | null {
  if (!isRecord(raw)) return null;
  const trainerRec = isRecord(raw.trainer) ? raw.trainer : null;
  const clientRec = isRecord(raw.client) ? raw.client : null;
  const trainerId = asNumber(raw.trainer_id ?? trainerRec?.id ?? trainerRec?.trainer_id, 0);
  const clientId = asNumber(raw.client_id ?? clientRec?.id ?? clientRec?.client_id, 0);
  if (!trainerId || !clientId) return null;

  return {
    trainer_id: trainerId,
    client_id: clientId,
    status: normalizeRelationshipStatus(raw.status),
    assigned_at: asNullableString(raw.assigned_at ?? raw.created_at),
    trainer: normalizeLinkParty(trainerRec, trainerId),
    client: normalizeLinkParty(clientRec, clientId),
  };
}

// ─── Query keys ──────────────────────────────────────────────────────────────

export const adminKeys = {
  all: ['admin'] as const,
  dashboard: () => [...adminKeys.all, 'dashboard'] as const,
  users: (params?: AdminUsersQueryParams) =>
    [...adminKeys.all, 'users', params ?? {}] as const,
  usersAll: () => [...adminKeys.all, 'users'] as const,
  trainers: () => [...adminKeys.all, 'trainers'] as const,
  links: (params?: AdminLinksQueryParams) =>
    [...adminKeys.all, 'links', params ?? {}] as const,
  linksAll: () => [...adminKeys.all, 'links'] as const,
  routines: (params?: AdminRoutinesQueryParams) =>
    [...adminKeys.all, 'routines', params ?? {}] as const,
  routinesAll: () => [...adminKeys.all, 'routines'] as const,
  aiUsage: () => [...adminKeys.all, 'ai-usage'] as const,
  reports: (status?: SupportReportStatus | '') =>
    [...adminKeys.all, 'reports', status || 'ALL'] as const,
  reportsAll: () => [...adminKeys.all, 'reports'] as const,
};

// ─── Funciones HTTP ──────────────────────────────────────────────────────────

export async function getAdminDashboard(): Promise<AdminDashboardData> {
  const { data } = await apiClient.get<AdminDashboardData>('/api/admin/dashboard');
  return data;
}

export async function clearAdminCache(
  payload: ClearAdminCachePayload = { prefix: 'all' },
): Promise<ClearAdminCacheResponse> {
  const { data } = await apiClient.post<ClearAdminCacheResponse>(
    '/api/admin/cache/clear',
    payload,
  );
  return data;
}

export async function getAdminUsers(
  params: AdminUsersQueryParams = {},
): Promise<AdminUsersResponse> {
  const queryParams: Record<string, string | number> = {
    page: params.page ?? 1,
    limit: params.limit ?? 20,
  };
  if (params.search && params.search.trim().length > 0) {
    queryParams.search = params.search.trim();
  }
  if (params.role) {
    queryParams.role = params.role;
  }
  if (params.status) {
    queryParams.status = params.status;
  }

  const { data } = await apiClient.get<unknown>('/api/admin/users', {
    params: queryParams,
  });

  const root = isRecord(data) ? data : {};
  const rawUsers = Array.isArray(root.users) ? root.users : [];
  const users: AdminUserItem[] = rawUsers
    .filter(isRecord)
    .map((u) => {
      const firstName = asString(u.first_name);
      const lastName = asString(u.last_name);
      return {
        id: asNumber(u.id),
        first_name: firstName,
        last_name: lastName,
        full_name: normalizeFullName(u.full_name, firstName, lastName),
        email: asString(u.email),
        role_code: normalizeRoleCode(u.role_code),
        avatar_id: asNullableString(u.avatar_id),
        profile_status: normalizeProfileStatus(u.profile_status),
        created_at: asNullableString(u.created_at),
        last_login: asNullableString(u.last_login),
        trainer_profile: isRecord(u.trainer_profile)
          ? {
              specialty: asNullableString(u.trainer_profile.specialty),
              bio: asNullableString(u.trainer_profile.bio),
              experience_years: asNullableNumber(u.trainer_profile.experience_years),
              status: asNullableString(u.trainer_profile.status),
              invite_code: asNullableString(u.trainer_profile.invite_code),
            }
          : null,
        client_profile: isRecord(u.client_profile)
          ? {
              goal: asNullableString(u.client_profile.goal),
              primary_goal: asNullableString(u.client_profile.primary_goal),
              fitness_level: asNullableString(u.client_profile.fitness_level),
              experience_level: asNullableString(u.client_profile.experience_level),
              height_cm: asNullableNumber(u.client_profile.height_cm),
              weight_kg: asNullableNumber(u.client_profile.weight_kg),
            }
          : null,
      };
    });

  const total = asNumber(root.total, users.length);
  const page = asNumber(root.page, params.page ?? 1);
  const totalPages = Math.max(1, asNumber(root.total_pages, 1));

  return { users, total, page, total_pages: totalPages };
}

export async function createAdminUser(
  payload: CreateAdminUserPayload,
): Promise<AdminUserMutationResponse> {
  const { data } = await apiClient.post<AdminUserMutationResponse>(
    '/api/admin/users',
    payload,
  );
  return data;
}

export async function updateAdminUser(
  id: number,
  payload: UpdateAdminUserPayload,
): Promise<AdminUserMutationResponse> {
  const { data } = await apiClient.patch<AdminUserMutationResponse>(
    `/api/admin/users/${id}`,
    payload,
  );
  return data;
}

export async function getAdminTrainers(): Promise<AdminTrainersResponse> {
  const { data } = await apiClient.get<unknown>('/api/admin/trainers');
  const root = isRecord(data) ? data : {};
  const rawList = Array.isArray(root.trainers)
    ? root.trainers
    : Array.isArray(data)
      ? data
      : [];

  const trainers: AdminTrainerItem[] = rawList
    .filter(isRecord)
    .map((t) => {
      const firstName = asString(t.first_name);
      const lastName = asString(t.last_name);
      return {
        trainer_id: asNumber(t.trainer_id ?? t.id),
        first_name: firstName,
        last_name: lastName,
        full_name: normalizeFullName(t.full_name, firstName, lastName),
        email: asString(t.email),
        avatar_id: asNullableString(t.avatar_id),
        profile_status: normalizeProfileStatus(t.profile_status),
        specialty: asNullableString(t.specialty),
        bio: asNullableString(t.bio),
        experience_years: asNullableNumber(t.experience_years),
        status: normalizeTrainerStatus(t.status),
        invite_code: asNullableString(t.invite_code),
        active_clients_count: asNumber(t.active_clients_count),
        pending_clients_count: asNumber(t.pending_clients_count),
        public_routines_count: asNumber(t.public_routines_count),
        total_public_saves: asNumber(t.total_public_saves),
        reviewed_sessions_count: asNumber(t.reviewed_sessions_count),
      };
    });

  return {
    trainers,
    total: asNumber(root.total, trainers.length),
  };
}

export async function updateAdminTrainer(
  trainerId: number,
  payload: UpdateAdminTrainerPayload,
): Promise<{ message?: string; trainer?: AdminTrainerItem }> {
  const { data } = await apiClient.patch<{ message?: string; trainer?: AdminTrainerItem }>(
    `/api/admin/trainers/${trainerId}`,
    payload,
  );
  return data;
}

export async function regenerateTrainerCode(
  trainerId: number,
): Promise<RegenerateTrainerCodeResponse> {
  const { data } = await apiClient.post<unknown>(
    `/api/admin/trainers/${trainerId}/regenerate-code`,
  );
  if (isRecord(data)) {
    const nested = isRecord(data.trainer) ? data.trainer : null;
    const code =
      asNullableString(data.invite_code) ??
      asNullableString(nested?.invite_code) ??
      '';
    return {
      message: asNullableString(data.message) ?? undefined,
      invite_code: code,
    };
  }
  return { invite_code: '' };
}

export async function getAdminLinks(
  params: AdminLinksQueryParams = {},
): Promise<AdminLinksResponse> {
  const queryParams: Record<string, string> = {};
  if (params.status) {
    queryParams.status = params.status;
  }

  const { data } = await apiClient.get<unknown>('/api/admin/links', {
    params: queryParams,
  });

  const rawList = Array.isArray(data)
    ? data
    : isRecord(data) && Array.isArray(data.links)
      ? data.links
      : [];

  const links = rawList
    .map(normalizeAdminLink)
    .filter((item): item is AdminLinkItem => item !== null);

  const total =
    isRecord(data) && typeof data.total === 'number' ? data.total : links.length;

  return { links, total };
}

export async function upsertAdminLink(
  payload: UpsertAdminLinkPayload,
): Promise<{ message?: string; link?: AdminLinkItem }> {
  const { data } = await apiClient.post<{ message?: string; link?: AdminLinkItem }>(
    '/api/admin/links',
    payload,
  );
  return data;
}

export async function deleteAdminLink(
  trainerId: number,
  clientId: number,
): Promise<DeleteAdminLinkResponse> {
  const { data } = await apiClient.delete<DeleteAdminLinkResponse>(
    `/api/admin/links/${trainerId}/${clientId}`,
  );
  return data;
}

export async function getAdminRoutines(
  params: AdminRoutinesQueryParams = {},
): Promise<AdminRoutinesResponse> {
  const queryParams: Record<string, string | boolean> = {};
  if (params.search && params.search.trim().length > 0) {
    queryParams.search = params.search.trim();
  }
  if (params.origin) {
    queryParams.origin = params.origin;
  }
  if (typeof params.is_public === 'boolean') {
    queryParams.is_public = params.is_public;
  }

  const { data } = await apiClient.get<unknown>('/api/admin/routines', {
    params: queryParams,
  });

  const root = isRecord(data) ? data : {};
  const rawList = Array.isArray(root.routines) ? root.routines : [];

  const routines: AdminRoutineItem[] = rawList.filter(isRecord).map((r) => {
    const rawAuthor = isRecord(r.author) ? r.author : null;
    return {
      id: asNumber(r.id),
      name: asString(r.name, 'Sin nombre'),
      goal: asNullableString(r.goal),
      difficulty_level: asNullableString(r.difficulty_level),
      origin: asNullableString(r.origin),
      is_public: r.is_public === true,
      saves_count: asNumber(r.saves_count),
      days_count: asNumber(r.days_count),
      exercises_count: asNumber(r.exercises_count),
      assigned_clients_count: asNumber(r.assigned_clients_count),
      author: rawAuthor
        ? {
            id: asNumber(rawAuthor.id),
            full_name: asString(rawAuthor.full_name, 'Sin autor'),
            role_code: normalizeRoleCode(rawAuthor.role_code),
            avatar_id: asNullableString(rawAuthor.avatar_id),
          }
        : null,
    };
  });

  return { routines, total: asNumber(root.total, routines.length) };
}

export async function setAdminRoutineVisibility(
  routineId: number,
  isPublic: boolean,
): Promise<void> {
  await apiClient.patch(`/api/routines/${routineId}/visibility`, {
    is_public: isPublic,
  });
}

export async function deleteAdminRoutine(routineId: number): Promise<void> {
  await apiClient.delete(`/api/routines/${routineId}`);
}

export async function createAdminExercise(
  payload: ExerciseFormPayload,
): Promise<Exercise> {
  const { data } = await apiClient.post<Exercise>('/api/exercises', payload);
  return data;
}

export async function updateAdminExercise(
  id: number | string,
  payload: ExerciseFormPayload,
): Promise<Exercise> {
  const { data } = await apiClient.put<Exercise>(`/api/exercises/${id}`, payload);
  return data;
}

export async function deleteAdminExercise(id: number | string): Promise<void> {
  await apiClient.delete(`/api/exercises/${id}`);
}

export async function getAdminAiUsage(): Promise<AdminAiUsageResponse> {
  const { data } = await apiClient.get<unknown>('/api/admin/ai-usage');
  const root = isRecord(data) ? data : {};
  const summary = isRecord(root.summary) ? root.summary : {};

  const topUsers: AdminAiTopUser[] = (Array.isArray(root.top_users) ? root.top_users : [])
    .filter(isRecord)
    .map((u) => ({
      user_id: asNumber(u.user_id),
      full_name: asString(u.full_name, 'Usuario'),
      role_code: normalizeRoleCode(u.role_code),
      requests_count: asNumber(u.requests_count),
    }));

  const recentLogs: AdminAiLogItem[] = (
    Array.isArray(root.recent_logs) ? root.recent_logs : []
  )
    .filter(isRecord)
    .map((l, idx) => ({
      id:
        typeof l.id === 'number' || typeof l.id === 'string' ? l.id : `log-${idx}`,
      user_id: asNullableNumber(l.user_id),
      user_name: asNullableString(l.user_name),
      role_code:
        l.role_code === 'ADM' || l.role_code === 'TRN' || l.role_code === 'CLI'
          ? l.role_code
          : null,
      request_type: asNullableString(l.request_type),
      prompt_preview: asNullableString(l.prompt_preview),
      response_preview: asNullableString(l.response_preview),
      created_at: asNullableString(l.created_at),
    }));

  return {
    summary: {
      total_requests: asNumber(summary.total_requests),
      requests_7d: asNumber(summary.requests_7d),
      chat_count: asNumber(summary.chat_count),
      routine_gen_count: asNumber(summary.routine_gen_count),
      unique_users_count: asNumber(summary.unique_users_count),
    },
    top_users: topUsers,
    recent_logs: recentLogs,
  };
}

// ─── Hooks TanStack Query ────────────────────────────────────────────────────

export function useAdminDashboard() {
  return useQuery({
    queryKey: adminKeys.dashboard(),
    queryFn: getAdminDashboard,
  });
}

export function useClearAdminCache() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload?: ClearAdminCachePayload) => clearAdminCache(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard() });
    },
  });
}

export function useAdminUsers(params: AdminUsersQueryParams = {}) {
  return useQuery({
    queryKey: adminKeys.users(params),
    queryFn: () => getAdminUsers(params),
  });
}

export function useCreateAdminUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateAdminUserPayload) => createAdminUser(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.usersAll() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.trainers() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard() });
    },
  });
}

export function useUpdateAdminUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateAdminUserPayload }) =>
      updateAdminUser(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.usersAll() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.trainers() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.linksAll() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard() });
    },
  });
}

export function useAdminTrainers() {
  return useQuery({
    queryKey: adminKeys.trainers(),
    queryFn: getAdminTrainers,
  });
}

export function useUpdateAdminTrainer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      trainerId,
      payload,
    }: {
      trainerId: number;
      payload: UpdateAdminTrainerPayload;
    }) => updateAdminTrainer(trainerId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.trainers() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.usersAll() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard() });
    },
  });
}

export function useRegenerateTrainerCode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (trainerId: number) => regenerateTrainerCode(trainerId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.trainers() });
    },
  });
}

export function useAdminLinks(params: AdminLinksQueryParams = {}) {
  return useQuery({
    queryKey: adminKeys.links(params),
    queryFn: () => getAdminLinks(params),
  });
}

export function useUpsertAdminLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpsertAdminLinkPayload) => upsertAdminLink(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.linksAll() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.trainers() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.usersAll() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard() });
    },
  });
}

export function useDeleteAdminLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ trainerId, clientId }: { trainerId: number; clientId: number }) =>
      deleteAdminLink(trainerId, clientId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.linksAll() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.trainers() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard() });
    },
  });
}

export function useAdminRoutines(params: AdminRoutinesQueryParams = {}) {
  return useQuery({
    queryKey: adminKeys.routines(params),
    queryFn: () => getAdminRoutines(params),
  });
}

export function useAdminAiUsage() {
  return useQuery({
    queryKey: adminKeys.aiUsage(),
    queryFn: getAdminAiUsage,
  });
}

export function useCreateAdminExercise() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ExerciseFormPayload) => createAdminExercise(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: exerciseKeys.all });
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard() });
    },
  });
}

export function useUpdateAdminExercise() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: ExerciseFormPayload }) =>
      updateAdminExercise(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: exerciseKeys.all });
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard() });
    },
  });
}

export function useDeleteAdminExercise() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number | string) => deleteAdminExercise(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: exerciseKeys.all });
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard() });
    },
  });
}

export function useSetAdminRoutineVisibility() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ routineId, isPublic }: { routineId: number; isPublic: boolean }) =>
      setAdminRoutineVisibility(routineId, isPublic),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.routinesAll() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.trainers() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard() });
    },
  });
}

export function useDeleteAdminRoutine() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (routineId: number) => deleteAdminRoutine(routineId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.routinesAll() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.trainers() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard() });
    },
  });
}

/** Indica si el backend respondió 409 Conflict (ej. ejercicio en uso en rutinas activas). */
export function isConflictError(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 409;
}

// ─── Reportes de Ayuda (Admin) ───────────────────────────────────────────────

export interface AdminReportUser {
  id: number;
  full_name: string;
  email: string;
  role_code: RoleCode;
  avatar_id: string | null;
}

export interface AdminSupportReportItem extends SupportReportItem {
  user: AdminReportUser | null;
}

export interface AdminReportsResponse {
  reports: AdminSupportReportItem[];
  total: number;
}

export interface UpdateAdminReportPayload {
  status?: SupportReportStatus;
  admin_response?: string;
}

export async function getAdminReports(
  status?: SupportReportStatus | '',
): Promise<AdminReportsResponse> {
  const { data } = await apiClient.get<unknown>('/api/admin/reports', {
    params: status ? { status } : undefined,
  });

  const root = isRecord(data) ? data : {};
  const rawList = Array.isArray(root.reports) ? root.reports : [];
  const reports: AdminSupportReportItem[] = [];

  for (const item of rawList) {
    const base = normalizeSupportReport(item);
    if (!base || !isRecord(item)) continue;
    const rawUser = isRecord(item.user) ? item.user : null;
    reports.push({
      ...base,
      user: rawUser
        ? {
            id: asNumber(rawUser.id),
            full_name: asString(rawUser.full_name, 'Usuario'),
            email: asString(rawUser.email),
            role_code: normalizeRoleCode(rawUser.role_code),
            avatar_id: asNullableString(rawUser.avatar_id),
          }
        : null,
    });
  }

  return {
    reports,
    total: asNumber(root.total, reports.length),
  };
}

export async function updateAdminReport(
  id: number,
  payload: UpdateAdminReportPayload,
): Promise<{ message?: string; report?: SupportReportItem | null }> {
  const { data } = await apiClient.patch<unknown>(`/api/admin/reports/${id}`, payload);
  const root = isRecord(data) ? data : {};
  return {
    message: asNullableString(root.message) ?? undefined,
    report: normalizeSupportReport(root.report),
  };
}

export function useAdminReports(status?: SupportReportStatus | '') {
  return useQuery({
    queryKey: adminKeys.reports(status),
    queryFn: () => getAdminReports(status),
  });
}

export function useUpdateAdminReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateAdminReportPayload }) =>
      updateAdminReport(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.reportsAll() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard() });
    },
  });
}
