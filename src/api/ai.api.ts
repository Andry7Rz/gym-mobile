import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';

export type AiCategory = 'ROUTINE' | 'TECHNIQUE' | 'NUTRITION' | 'GENERAL';

export interface AiConsultPayload {
  prompt: string;
  category?: AiCategory;
}

export interface AiConsultResponse {
  id: number;
  prompt: string;
  response: string;
  created_at: string;
  source?: string;
  category?: AiCategory | string;
}

export interface AiHistoryItem {
  id: number;
  prompt: string;
  response: string;
  created_at: string;
  request_type: string;
}

export const AI_HISTORY_QUERY_KEY = ['ai', 'history'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function normalizeHistoryList(raw: unknown): AiHistoryItem[] {
  const list = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.data)
      ? raw.data
      : isRecord(raw) && Array.isArray(raw.history)
        ? raw.history
        : [];

  return list
    .filter(isRecord)
    .map((item, idx) => ({
      id: typeof item.id === 'number' ? item.id : idx + 1,
      prompt: typeof item.prompt === 'string' ? item.prompt : '',
      response: typeof item.response === 'string' ? item.response : '',
      created_at:
        typeof item.created_at === 'string' ? item.created_at : new Date().toISOString(),
      request_type:
        typeof item.request_type === 'string' ? item.request_type : 'GENERAL',
    }))
    .filter((item) => item.prompt.length > 0 || item.response.length > 0);
}

export async function getAiHistory(): Promise<AiHistoryItem[]> {
  const { data } = await apiClient.get<unknown>('/api/ai/history', {
    params: {
      onlyChat: true,
      limit: 50,
      order: 'asc',
    },
  });
  return normalizeHistoryList(data);
}

export async function sendAiConsult(payload: AiConsultPayload): Promise<AiConsultResponse> {
  const { data } = await apiClient.post<AiConsultResponse>('/api/ai/consult', payload, {
    timeout: 45000,
  });
  return data;
}

export async function clearAiHistory(): Promise<void> {
  await apiClient.delete('/api/ai/history');
}

export function useAiHistory() {
  return useQuery({
    queryKey: AI_HISTORY_QUERY_KEY,
    queryFn: getAiHistory,
  });
}

export function useAiConsult() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: sendAiConsult,
    onSuccess: (created) => {
      queryClient.setQueryData<AiHistoryItem[]>(AI_HISTORY_QUERY_KEY, (prev) => {
        const list = prev ?? [];
        const newItem: AiHistoryItem = {
          id: created.id,
          prompt: created.prompt,
          response: created.response,
          created_at: created.created_at,
          request_type: created.category ?? 'GENERAL',
        };
        if (list.some((item) => item.id === newItem.id)) {
          return list;
        }
        return [...list, newItem];
      });
    },
  });
}

export function useClearAiHistory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: clearAiHistory,
    onSuccess: () => {
      queryClient.setQueryData<AiHistoryItem[]>(AI_HISTORY_QUERY_KEY, []);
      void queryClient.invalidateQueries({ queryKey: AI_HISTORY_QUERY_KEY });
    },
  });
}
