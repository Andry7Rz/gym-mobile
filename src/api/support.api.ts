import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';

export type SupportReportCategory =
  | 'BUG'
  | 'ACCOUNT'
  | 'ROUTINE'
  | 'COACH'
  | 'SUGGESTION'
  | 'OTHER';

export type SupportReportStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

export interface SupportReportItem {
  id: number;
  user_id: number;
  category: SupportReportCategory;
  subject: string;
  description: string;
  status: SupportReportStatus;
  admin_response: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface CreateSupportReportPayload {
  category: SupportReportCategory;
  subject: string;
  description: string;
}

export interface CreateSupportReportResponse {
  message?: string;
  report: SupportReportItem;
}

export interface MySupportReportsResponse {
  reports: SupportReportItem[];
  total: number;
}

export const SUPPORT_CATEGORY_OPTIONS: readonly {
  value: SupportReportCategory;
  label: string;
}[] = [
  { value: 'BUG', label: 'Error técnico' },
  { value: 'ACCOUNT', label: 'Mi cuenta' },
  { value: 'ROUTINE', label: 'Rutinas' },
  { value: 'COACH', label: 'Entrenador' },
  { value: 'SUGGESTION', label: 'Sugerencia' },
  { value: 'OTHER', label: 'Otro' },
] as const;

const CATEGORY_LABEL_MAP: Record<SupportReportCategory, string> = {
  BUG: 'Error técnico',
  ACCOUNT: 'Mi cuenta',
  ROUTINE: 'Rutinas',
  COACH: 'Entrenador',
  SUGGESTION: 'Sugerencia',
  OTHER: 'Otro',
};

export function translateSupportCategory(category?: string | null): string {
  if (!category) return 'Otro';
  const key = category.trim().toUpperCase() as SupportReportCategory;
  return CATEGORY_LABEL_MAP[key] ?? category;
}

export function translateSupportStatus(status?: SupportReportStatus | string | null): {
  label: string;
  tone: 'warning' | 'accent' | 'success' | 'neutral';
} {
  switch ((status ?? '').toUpperCase()) {
    case 'OPEN':
      return { label: 'Abierto', tone: 'warning' };
    case 'IN_PROGRESS':
      return { label: 'En revisión', tone: 'accent' };
    case 'RESOLVED':
      return { label: 'Resuelto', tone: 'success' };
    default:
      return { label: status ?? 'Abierto', tone: 'neutral' };
  }
}

export const supportKeys = {
  all: ['support'] as const,
  myReports: () => [...supportKeys.all, 'my-reports'] as const,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function normalizeCategory(value: unknown): SupportReportCategory {
  if (
    value === 'BUG' ||
    value === 'ACCOUNT' ||
    value === 'ROUTINE' ||
    value === 'COACH' ||
    value === 'SUGGESTION' ||
    value === 'OTHER'
  ) {
    return value;
  }
  return 'OTHER';
}

function normalizeStatus(value: unknown): SupportReportStatus {
  if (value === 'OPEN' || value === 'IN_PROGRESS' || value === 'RESOLVED') {
    return value;
  }
  return 'OPEN';
}

export function normalizeSupportReport(raw: unknown): SupportReportItem | null {
  if (!isRecord(raw)) return null;
  const id = typeof raw.id === 'number' ? raw.id : Number(raw.id);
  if (!Number.isFinite(id)) return null;

  return {
    id,
    user_id: typeof raw.user_id === 'number' ? raw.user_id : Number(raw.user_id) || 0,
    category: normalizeCategory(raw.category),
    subject: typeof raw.subject === 'string' ? raw.subject : 'Sin asunto',
    description: typeof raw.description === 'string' ? raw.description : '',
    status: normalizeStatus(raw.status),
    admin_response:
      typeof raw.admin_response === 'string' && raw.admin_response.trim().length > 0
        ? raw.admin_response
        : null,
    created_at: typeof raw.created_at === 'string' ? raw.created_at : null,
    updated_at: typeof raw.updated_at === 'string' ? raw.updated_at : null,
  };
}

export async function createSupportReport(
  payload: CreateSupportReportPayload,
): Promise<CreateSupportReportResponse> {
  const { data } = await apiClient.post<unknown>('/api/support/reports', payload);
  const root = isRecord(data) ? data : {};
  const report = normalizeSupportReport(root.report);
  if (!report) {
    throw new Error('Respuesta inválida al enviar el reporte.');
  }
  return {
    message: typeof root.message === 'string' ? root.message : undefined,
    report,
  };
}

export async function getMySupportReports(): Promise<MySupportReportsResponse> {
  const { data } = await apiClient.get<unknown>('/api/support/reports/me');
  const root = isRecord(data) ? data : {};
  const rawList = Array.isArray(root.reports) ? root.reports : [];
  const reports = rawList
    .map(normalizeSupportReport)
    .filter((item): item is SupportReportItem => item !== null);
  const total = typeof root.total === 'number' ? root.total : reports.length;
  return { reports, total };
}

export function useMySupportReports(enabled = true) {
  return useQuery({
    queryKey: supportKeys.myReports(),
    queryFn: getMySupportReports,
    enabled,
  });
}

export function useCreateSupportReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateSupportReportPayload) => createSupportReport(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: supportKeys.myReports() });
    },
  });
}
