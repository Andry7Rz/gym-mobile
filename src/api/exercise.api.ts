import { apiClient } from './client';

export interface Exercise {
  id: number | string;
  name: string;
  muscle_group: string;
  primary_muscle?: string | null;
  equipment?: string | null;
  movement_pattern?: string | null;
  difficulty?: string | null;
  difficulty_level?: string | null;
  purpose?: string | null;
  description?: string | null;
  instructions?: string | null;
  video_url?: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function unwrap(payload: unknown): unknown {
  if (isRecord(payload) && !Array.isArray(payload) && 'data' in payload) {
    return payload.data;
  }
  return payload;
}

export async function getExercises(): Promise<Exercise[]> {
  const res = await apiClient.get<unknown>('/api/exercises');
  const data = unwrap(res.data);
  return Array.isArray(data) ? (data as Exercise[]) : [];
}

export async function getExerciseById(id: string | number): Promise<Exercise> {
  const res = await apiClient.get<unknown>(`/api/exercises/${id}`);
  return unwrap(res.data) as Exercise;
}
