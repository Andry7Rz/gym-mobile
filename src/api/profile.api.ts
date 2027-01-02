import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import { normalizeUser } from './auth.api';
import { useAuthStore } from '../store/auth.store';
import {
  ClientProfile,
  CreateClientProfilePayload,
  CreateTrainerProfilePayload,
  Gender,
  LinkedTrainerSummary,
  RoleCode,
  TrainerProfile,
  User,
} from '../types/auth.types';

export interface MyClientProfileData {
  height_cm: number | null;
  weight_kg: number | null;
  goal: string | null;
  fitness_level: string | null;
  medical_condition: string | null;
}

export interface MyProfileData {
  id: string | number;
  first_name: string;
  last_name: string;
  email: string;
  role_code: RoleCode;
  avatar_id: string | null;
  gender: Gender | null;
  birth_date: string | null;
  age: number | null;
  created_at: string | null;
  client_profile: MyClientProfileData | null;
  trainer_profile: TrainerProfile | null;
  linked_trainer: LinkedTrainerSummary | null;
}

export interface UpdateMyProfilePayload {
  avatar_id?: string | null;
  first_name?: string;
  last_name?: string;
  weight_kg?: number;
  height_cm?: number;
  goal?: string;
  fitness_level?: string;
  specialty?: string;
  bio?: string;
  experience_years?: number;
  phone?: string;
  status?: string;
}

export interface UpdateMyProfileResponse {
  message?: string;
  user: MyProfileData;
}

export const MY_PROFILE_QUERY_KEY = ['my-profile'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toFiniteNumberOrNull(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function normalizeMyProfile(raw: unknown): MyProfileData {
  const root =
    isRecord(raw) && isRecord(raw.user)
      ? raw.user
      : isRecord(raw) && isRecord(raw.data)
        ? raw.data
        : raw;

  if (!isRecord(root)) {
    throw new Error('Respuesta de perfil inválida del servidor.');
  }

  const rawClient = isRecord(root.client_profile) ? root.client_profile : null;
  const client_profile: MyClientProfileData | null = rawClient
    ? {
        height_cm:
          toFiniteNumberOrNull(rawClient.height_cm) ??
          toFiniteNumberOrNull(rawClient.height),
        weight_kg: toFiniteNumberOrNull(rawClient.weight_kg),
        goal:
          (typeof rawClient.goal === 'string' && rawClient.goal) ||
          (typeof rawClient.primary_goal === 'string' && rawClient.primary_goal) ||
          null,
        fitness_level:
          (typeof rawClient.fitness_level === 'string' && rawClient.fitness_level) ||
          (typeof rawClient.experience_level === 'string' && rawClient.experience_level) ||
          null,
        medical_condition:
          typeof rawClient.medical_condition === 'string'
            ? rawClient.medical_condition
            : null,
      }
    : null;

  const rawTrainerProfile = isRecord(root.trainer_profile) ? root.trainer_profile : null;
  const trainerBio =
    rawTrainerProfile && typeof rawTrainerProfile.bio === 'string'
      ? rawTrainerProfile.bio
      : rawTrainerProfile && typeof rawTrainerProfile.biography === 'string'
        ? rawTrainerProfile.biography
        : null;
  const trainerExpYears = rawTrainerProfile
    ? (toFiniteNumberOrNull(rawTrainerProfile.experience_years) ??
      toFiniteNumberOrNull(rawTrainerProfile.years_experience))
    : null;
  const trainer_profile: TrainerProfile | null = rawTrainerProfile
    ? {
        id:
          typeof rawTrainerProfile.id === 'number' || typeof rawTrainerProfile.id === 'string'
            ? rawTrainerProfile.id
            : undefined,
        user_id:
          typeof rawTrainerProfile.user_id === 'number' ||
          typeof rawTrainerProfile.user_id === 'string'
            ? rawTrainerProfile.user_id
            : undefined,
        specialty:
          typeof rawTrainerProfile.specialty === 'string' &&
          rawTrainerProfile.specialty.trim().length > 0
            ? rawTrainerProfile.specialty.trim()
            : 'GENERAL_CONDITIONING',
        bio: trainerBio,
        biography: trainerBio,
        experience_years: trainerExpYears,
        years_experience: trainerExpYears,
        phone:
          typeof rawTrainerProfile.phone === 'string' && rawTrainerProfile.phone.trim().length > 0
            ? rawTrainerProfile.phone.trim()
            : null,
        invite_code:
          typeof rawTrainerProfile.invite_code === 'string' &&
          rawTrainerProfile.invite_code.trim().length > 0
            ? rawTrainerProfile.invite_code.trim()
            : null,
        status:
          typeof rawTrainerProfile.status === 'string' && rawTrainerProfile.status.trim().length > 0
            ? rawTrainerProfile.status.trim()
            : null,
      }
    : null;

  const rawTrainer = isRecord(root.linked_trainer) ? root.linked_trainer : null;
  const linked_trainer: LinkedTrainerSummary | null = rawTrainer
    ? {
        trainer_id:
          typeof rawTrainer.trainer_id === 'number' || typeof rawTrainer.trainer_id === 'string'
            ? rawTrainer.trainer_id
            : '',
        first_name: typeof rawTrainer.first_name === 'string' ? rawTrainer.first_name : '',
        last_name: typeof rawTrainer.last_name === 'string' ? rawTrainer.last_name : '',
        full_name:
          typeof rawTrainer.full_name === 'string' && rawTrainer.full_name.trim().length > 0
            ? rawTrainer.full_name
            : `${typeof rawTrainer.first_name === 'string' ? rawTrainer.first_name : ''} ${typeof rawTrainer.last_name === 'string' ? rawTrainer.last_name : ''}`.trim(),
        email: typeof rawTrainer.email === 'string' ? rawTrainer.email : '',
        avatar_id: typeof rawTrainer.avatar_id === 'string' ? rawTrainer.avatar_id : null,
        specialty: typeof rawTrainer.specialty === 'string' ? rawTrainer.specialty : null,
        status: typeof rawTrainer.status === 'string' ? rawTrainer.status : 'ACTIVE',
        assigned_at: typeof rawTrainer.assigned_at === 'string' ? rawTrainer.assigned_at : null,
      }
    : null;

  const roleCode: RoleCode =
    root.role_code === 'ADM' || root.role_code === 'TRN' || root.role_code === 'CLI'
      ? root.role_code
      : 'CLI';

  const gender: Gender | null =
    root.gender === 'MALE' || root.gender === 'FEMALE' || root.gender === 'OTHER'
      ? root.gender
      : null;

  return {
    id:
      typeof root.id === 'number' || typeof root.id === 'string'
        ? root.id
        : '',
    first_name: typeof root.first_name === 'string' ? root.first_name : '',
    last_name: typeof root.last_name === 'string' ? root.last_name : '',
    email: typeof root.email === 'string' ? root.email : '',
    role_code: roleCode,
    avatar_id:
      typeof root.avatar_id === 'string' && root.avatar_id.trim().length > 0
        ? root.avatar_id
        : null,
    gender,
    birth_date: typeof root.birth_date === 'string' ? root.birth_date : null,
    age: toFiniteNumberOrNull(root.age),
    created_at: typeof root.created_at === 'string' ? root.created_at : null,
    client_profile,
    trainer_profile,
    linked_trainer,
  };
}

export async function getMyProfile(): Promise<MyProfileData> {
  const { data } = await apiClient.get<unknown>('/api/profiles/me');
  return normalizeMyProfile(data);
}

export async function updateMyProfile(
  payload: UpdateMyProfilePayload,
): Promise<UpdateMyProfileResponse> {
  const { data } = await apiClient.patch<unknown>('/api/profiles/me', payload);
  const message =
    isRecord(data) && typeof data.message === 'string' ? data.message : undefined;
  const user = normalizeMyProfile(data);
  return { message, user };
}

export function useMyProfile() {
  return useQuery({
    queryKey: MY_PROFILE_QUERY_KEY,
    queryFn: getMyProfile,
  });
}

export function useUpdateMyProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateMyProfile,
    onSuccess: (res) => {
      queryClient.setQueryData<MyProfileData>(MY_PROFILE_QUERY_KEY, res.user);
      void queryClient.invalidateQueries({ queryKey: MY_PROFILE_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ['profile', 'me'] });
      useAuthStore.getState().updateUser({
        first_name: res.user.first_name,
        last_name: res.user.last_name,
        avatar_id: res.user.avatar_id,
      });
    },
  });
}

export async function getMyProfileApi(): Promise<User> {
  const { data } = await apiClient.get<unknown>('/api/profiles/me');
  return normalizeUser(data);
}

export async function createTrainerProfileApi(
  payload: CreateTrainerProfilePayload,
): Promise<TrainerProfile> {
  const { data } = await apiClient.post<TrainerProfile>('/api/profiles/trainer', payload);
  return data;
}

export async function createClientProfileApi(
  payload: CreateClientProfilePayload,
): Promise<ClientProfile> {
  const { data } = await apiClient.post<ClientProfile>('/api/profiles/client', payload);
  return data;
}

export interface DeleteMyAccountPayload {
  password: string;
}

export async function deleteMyAccountApi(
  payload: DeleteMyAccountPayload,
): Promise<{ message?: string }> {
  const { data } = await apiClient.delete<unknown>('/api/profiles/me', {
    data: payload,
  });
  if (isRecord(data) && typeof data.message === 'string') {
    return { message: data.message };
  }
  return {};
}

export function useDeleteMyAccount() {
  return useMutation({
    mutationFn: (payload: DeleteMyAccountPayload) => deleteMyAccountApi(payload),
  });
}
