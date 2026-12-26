import { isAxiosError } from 'axios';
import { apiClient } from './client';
import {
  ActiveAssignment,
  AiConsultPayload,
  ClientAnalytics,
  HistoryEntry,
  SubscriptionInfo,
  TrainerRequestResult,
} from '../types/home.types';

type Rec = Record<string, unknown>;

function isRec(v: unknown): v is Rec {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function pick(obj: unknown, ...keys: string[]): unknown {
  if (!isRec(obj)) return undefined;
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null) return obj[k];
  }
  return undefined;
}

function toNum(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
}

function toStr(v: unknown): string | null {
  return typeof v === 'string' && v.trim().length > 0 ? v : null;
}

/** Desenvuelve respuestas tipo `{ data: ... }`. */
function unwrap(raw: unknown): unknown {
  if (isRec(raw) && 'data' in raw && raw.data !== undefined) return raw.data;
  return raw;
}

function isNotFound(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 404;
}

async function safeGet(url: string): Promise<unknown | null> {
  try {
    const res = await apiClient.get<unknown>(url);
    return unwrap(res.data);
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export async function getActiveAssignment(
  clientId: string | number,
): Promise<ActiveAssignment | null> {
  const raw = await safeGet(`/api/assignments/client/${clientId}/active`);
  if (!isRec(raw)) return null;

  const routine = pick(raw, 'routine', 'rutina');
  const name =
    toStr(pick(routine, 'name', 'title')) ?? toStr(pick(raw, 'routine_name', 'name', 'title'));
  if (!name) return null;

  const days = pick(routine, 'days', 'routine_days', 'dias') ?? pick(raw, 'days');
  const firstDay = Array.isArray(days) ? days[0] : undefined;
  const exercises =
    pick(firstDay, 'exercises', 'routine_exercises') ??
    pick(routine, 'exercises', 'routine_exercises') ??
    pick(raw, 'exercises');

  const count =
    toNum(pick(raw, 'exercise_count', 'exercises_count')) ??
    (Array.isArray(exercises) ? exercises.length : null);

  const dayLabel =
    toStr(pick(firstDay, 'name', 'label', 'day_name')) ??
    toStr(pick(raw, 'day_name', 'today_day', 'day'));

  return { routineName: name, dayLabel, exerciseCount: count };
}

export async function getClientAnalytics(
  clientId: string | number,
): Promise<ClientAnalytics | null> {
  const raw = await safeGet(`/api/analytics/client/${clientId}/summary`);
  if (!isRec(raw)) return null;

  const sessionsRaw = pick(raw, 'session_dates', 'sessions_dates', 'recent_sessions', 'sessions');
  const sessionDates = Array.isArray(sessionsRaw)
    ? sessionsRaw
        .map((s) => (typeof s === 'string' ? s : toStr(pick(s, 'date', 'session_date', 'created_at'))))
        .filter((s): s is string => Boolean(s))
        .map((s) => s.slice(0, 10))
    : [];

  const pr = pick(raw, 'last_pr', 'latest_pr', 'personal_record');
  const prLabel = isRec(pr)
    ? [toStr(pick(pr, 'exercise_name', 'exercise', 'name')), toNum(pick(pr, 'weight', 'weight_kg', 'value'))]
        .filter((p) => p !== null)
        .map((p, i) => (i === 1 ? `${p} kg` : String(p)))
        .join(' · ') || null
    : toStr(pr);

  return {
    sessionsThisWeek:
      toNum(pick(raw, 'sessions_this_week', 'weekly_sessions', 'completed_sessions')) ??
      sessionDates.length,
    weeklyGoal: toNum(pick(raw, 'weekly_goal', 'sessions_goal', 'planned_sessions')) ?? 4,
    avgRpe: toNum(pick(raw, 'avg_rpe', 'average_rpe', 'rpe_avg')),
    weeklyVolume: toNum(pick(raw, 'weekly_volume', 'total_volume', 'volume')),
    lastPr: prLabel,
    sessionDates,
  };
}

export async function getClientHistory(): Promise<HistoryEntry[]> {
  const raw = await safeGet('/api/history');
  const list = Array.isArray(raw) ? raw : isRec(raw) ? pick(raw, 'history', 'items', 'records') : null;
  if (!Array.isArray(list)) return [];

  const entries: HistoryEntry[] = [];
  for (const item of list) {
    const w = toNum(pick(item, 'weight_kg', 'weight', 'body_weight'));
    if (w === null) continue;
    entries.push({
      weightKg: w,
      date: toStr(pick(item, 'record_date', 'date', 'created_at')),
    });
  }
  // Más reciente primero.
  return entries.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
}

export async function logBodyWeight(weightKg: number): Promise<void> {
  await apiClient.post('/api/history', {
    weight_kg: weightKg,
    record_date: new Date().toISOString(),
  });
}

export async function getMySubscription(): Promise<SubscriptionInfo | null> {
  const raw = await safeGet('/api/subscriptions/me');
  if (!isRec(raw)) return null;
  const status = (toStr(pick(raw, 'status', 'payment_status')) ?? '').toUpperCase();
  if (!status) return null;

  if (['ACTIVE', 'PAID', 'ACTIVA', 'AL_DIA'].includes(status)) {
    return { status, label: 'Mensualidad al día', tone: 'success' };
  }
  if (['PENDING', 'PENDIENTE'].includes(status)) {
    return { status, label: 'Pago pendiente', tone: 'warning' };
  }
  if (['OVERDUE', 'EXPIRED', 'VENCIDA', 'CANCELLED'].includes(status)) {
    return { status, label: 'Mensualidad vencida', tone: 'danger' };
  }
  return { status, label: status, tone: 'neutral' };
}

export async function requestTrainerByCode(invite_code: string): Promise<TrainerRequestResult> {
  const res = await apiClient.post<unknown>('/api/trainer-client/request', { invite_code });
  const data = unwrap(res.data);
  const trainer = pick(data, 'trainer');
  return {
    message: toStr(pick(data, 'message', 'mensaje')) ?? undefined,
    trainerName:
      toStr(pick(data, 'trainer_name')) ??
      toStr(pick(trainer, 'name', 'first_name')) ??
      undefined,
    specialty: toStr(pick(trainer, 'specialty')) ?? undefined,
  };
}

export async function consultAi(payload: AiConsultPayload): Promise<unknown> {
  const res = await apiClient.post<unknown>('/api/ai/consult', payload, { timeout: 60000 });
  return unwrap(res.data);
}
