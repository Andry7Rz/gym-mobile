export interface ActiveAssignment {
  routineName: string;
  dayLabel: string | null;
  exerciseCount: number | null;
}

export interface ClientAnalytics {
  sessionsThisWeek: number;
  weeklyGoal: number;
  avgRpe: number | null;
  weeklyVolume: number | null;
  lastPr: string | null;
  /** Fechas ISO (YYYY-MM-DD) de sesiones registradas recientemente. */
  sessionDates: string[];
}

export interface HistoryEntry {
  weightKg: number;
  date: string | null;
}

export interface SubscriptionInfo {
  status: string;
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'neutral';
}

export interface TrainerRequestResult {
  message?: string;
  trainerName?: string;
  specialty?: string;
}

export type AiRequestType = 'GENERATE_ROUTINE';

export interface AiConsultPayload {
  request_type: AiRequestType;
  prompt: string;
}

export interface AiPreferences {
  daysPerWeek: number;
  equipment: string;
  focusArea: string;
  notes: string;
}
