import { apiClient } from './client';
import { normalizeUser } from './auth.api';
import {
  ClientProfile,
  CreateClientProfilePayload,
  CreateTrainerProfilePayload,
  TrainerProfile,
  User,
} from '../types/auth.types';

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
