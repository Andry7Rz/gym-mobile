import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import {
  getClientSessions,
  sessionKeys,
  type WorkoutSessionHistory,
  type WorkoutSessionHistorySet,
} from './session.api';

export type { WorkoutSessionHistory, WorkoutSessionHistorySet };

export interface VolumeBySessionPoint {
  session_id: number;
  date: string;
  label: string;
  volume_kg: number;
  duration_minutes: number | null;
  rpe: number | null;
}

export interface PersonalRecordHistoryPoint {
  date: string;
  max_weight_kg: number;
  volume_kg: number;
}

export interface PersonalRecord {
  exercise_id: number;
  exercise_name: string;
  muscle_group: string;
  max_weight_kg: number;
  achieved_at: string;
  best_set_volume: number;
  history: PersonalRecordHistoryPoint[];
}

export interface ClientAnalyticsSummary {
  client_id: number;
  total_sessions: number;
  sessions_last_7_days: number;
  sessions_last_30_days: number;
  weekly_sessions_completed: number;
  current_streak_days: number;
  adherence_percentage: number;
  total_volume_kg: number;
  average_rpe: number | null;
  volume_by_session: VolumeBySessionPoint[];
  personal_records: PersonalRecord[];
}

export const analyticsKeys = {
  all: ['analytics'] as const,
  summary: (clientId: number) => ['analytics', clientId] as const,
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

function toNum(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') {
    const parsed = Number(value.replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function toNullableNum(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = toNum(value);
  return Number.isFinite(n) ? n : null;
}

function normalizeSummary(raw: unknown, fallbackClientId: number): ClientAnalyticsSummary {
  const data = isRecord(raw) ? raw : {};

  const rawVolume = Array.isArray(data.volume_by_session) ? data.volume_by_session : [];
  const volumeBySession: VolumeBySessionPoint[] = rawVolume
    .filter(isRecord)
    .map((point) => ({
      session_id: toNum(point.session_id),
      date: typeof point.date === 'string' ? point.date : '',
      label: typeof point.label === 'string' ? point.label : '',
      volume_kg: toNum(point.volume_kg),
      duration_minutes: toNullableNum(point.duration_minutes),
      rpe: toNullableNum(point.rpe),
    }));

  const rawRecords = Array.isArray(data.personal_records) ? data.personal_records : [];
  const personalRecords: PersonalRecord[] = rawRecords
    .filter(isRecord)
    .map((record) => {
      const rawHistory = Array.isArray(record.history) ? record.history : [];
      const history: PersonalRecordHistoryPoint[] = rawHistory
        .filter(isRecord)
        .map((h) => ({
          date: typeof h.date === 'string' ? h.date : '',
          max_weight_kg: toNum(h.max_weight_kg),
          volume_kg: toNum(h.volume_kg),
        }));

      return {
        exercise_id: toNum(record.exercise_id),
        exercise_name:
          typeof record.exercise_name === 'string' ? record.exercise_name : 'Ejercicio',
        muscle_group: typeof record.muscle_group === 'string' ? record.muscle_group : '',
        max_weight_kg: toNum(record.max_weight_kg),
        achieved_at: typeof record.achieved_at === 'string' ? record.achieved_at : '',
        best_set_volume: toNum(record.best_set_volume),
        history,
      };
    });

  return {
    client_id: typeof data.client_id === 'number' ? data.client_id : fallbackClientId,
    total_sessions: toNum(data.total_sessions),
    sessions_last_7_days: toNum(data.sessions_last_7_days),
    sessions_last_30_days: toNum(data.sessions_last_30_days),
    weekly_sessions_completed: toNum(data.weekly_sessions_completed),
    current_streak_days: toNum(data.current_streak_days),
    adherence_percentage: Math.min(100, Math.max(0, Math.round(toNum(data.adherence_percentage)))),
    total_volume_kg: toNum(data.total_volume_kg),
    average_rpe: toNullableNum(data.average_rpe),
    volume_by_session: volumeBySession,
    personal_records: personalRecords,
  };
}

export async function getClientAnalyticsSummary(clientId: number): Promise<ClientAnalyticsSummary> {
  const res = await apiClient.get<unknown>(`/api/analytics/client/${clientId}/summary`);
  return normalizeSummary(unwrap(res.data), clientId);
}

export function useClientAnalytics(clientId: number | null | undefined) {
  return useQuery({
    queryKey: analyticsKeys.summary(clientId ?? 0),
    queryFn: () => getClientAnalyticsSummary(clientId as number),
    enabled: typeof clientId === 'number' && clientId > 0,
    staleTime: 60 * 1000,
    retry: 1,
  });
}

export function useClientSessionsHistory(clientId: number | null | undefined) {
  return useQuery({
    queryKey: sessionKeys.byClient(clientId ?? 0),
    queryFn: () => getClientSessions(clientId as number),
    enabled: typeof clientId === 'number' && clientId > 0,
    staleTime: 60 * 1000,
    retry: 1,
  });
}
