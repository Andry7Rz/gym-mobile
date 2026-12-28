export type RoleCode = 'ADM' | 'TRN' | 'CLI';

export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export type PrimaryGoal = 'HYPERTROPHY' | 'STRENGTH' | 'FAT_LOSS' | 'HEALTH';

export type ExperienceLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export type TrainerSpecialty =
  | 'HYPERTROPHY'
  | 'STRENGTH'
  | 'FAT_LOSS'
  | 'HEALTH_AND_REHABILITATION'
  | 'GENERAL_CONDITIONING';

export interface TrainerProfile {
  id?: string | number;
  user_id?: string | number;
  specialty: TrainerSpecialty | string;
  bio?: string | null;
  biography?: string | null;
  experience_years?: number | null;
  years_experience?: number | null;
  phone?: string | null;
  invite_code?: string | null;
  status?: string | null;
}

export interface LinkedTrainerSummary {
  trainer_id: string | number;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  avatar_id: string | null;
  specialty: string | null;
  status: string;
  assigned_at: string | null;
}

export interface ClientProfile {
  id?: string | number;
  user_id?: string | number;
  height?: number | null;
  height_cm?: number | null;
  weight_kg?: number | null;
  initial_body_fat_percentage?: number | null;
  primary_goal: PrimaryGoal;
  goal?: PrimaryGoal | string | null;
  experience_level: ExperienceLevel;
  fitness_level?: ExperienceLevel | string | null;
  medical_condition?: string | null;
}

export interface User {
  id: string | number;
  first_name: string;
  last_name: string;
  email: string;
  avatar_id?: string | null;
  birth_date?: string | null;
  age?: number | null;
  gender?: Gender | null;
  created_at?: string | null;
  role_code: RoleCode;
  client_profile?: ClientProfile | null;
  trainer_profile?: TrainerProfile | null;
  linked_trainer?: LinkedTrainerSummary | null;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user?: User;
}

export interface RegisterPayload {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  birth_date: string;
  role_code: Exclude<RoleCode, 'ADM'>;
  gender?: Gender;
}

export interface RegisterResponse {
  message?: string;
  token?: string;
  user?: User;
}

export interface RecoverPasswordPayload {
  email: string;
}

export interface RecoverPasswordResponse {
  message?: string;
}

export interface CreateTrainerProfilePayload {
  specialty: TrainerSpecialty;
  biography?: string;
  years_experience: number;
  phone?: string;
}

export interface CreateClientProfilePayload {
  height: number;
  initial_body_fat_percentage?: number;
  primary_goal: PrimaryGoal;
  experience_level: ExperienceLevel;
  medical_condition?: string;
}

export function hasCompletedProfile(user: User | null): boolean {
  if (!user) return false;
  if (user.role_code === 'CLI') return Boolean(user.client_profile);
  if (user.role_code === 'TRN') return Boolean(user.trainer_profile);
  return true;
}
