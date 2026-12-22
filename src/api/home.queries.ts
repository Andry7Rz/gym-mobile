import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  consultAi,
  getActiveAssignment,
  getClientAnalytics,
  getClientHistory,
  getMySubscription,
  logBodyWeight,
  requestTrainerByCode,
} from './home.api';

export const homeKeys = {
  assignment: (id: string | number) => ['home', 'assignment', id] as const,
  analytics: (id: string | number) => ['home', 'analytics', id] as const,
  history: ['home', 'history'] as const,
  subscription: ['home', 'subscription'] as const,
};

export function useActiveAssignment(clientId: string | number | undefined) {
  return useQuery({
    queryKey: homeKeys.assignment(clientId ?? 'none'),
    queryFn: () => getActiveAssignment(clientId as string | number),
    enabled: clientId !== undefined,
    retry: 1,
  });
}

export function useClientAnalytics(clientId: string | number | undefined) {
  return useQuery({
    queryKey: homeKeys.analytics(clientId ?? 'none'),
    queryFn: () => getClientAnalytics(clientId as string | number),
    enabled: clientId !== undefined,
    retry: 1,
  });
}

export function useClientHistory() {
  return useQuery({ queryKey: homeKeys.history, queryFn: getClientHistory, retry: 1 });
}

export function useMySubscription(enabled: boolean) {
  return useQuery({
    queryKey: homeKeys.subscription,
    queryFn: getMySubscription,
    enabled,
    retry: 1,
  });
}

export function useLogWeight() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: logBodyWeight,
    onSuccess: () => qc.invalidateQueries({ queryKey: homeKeys.history }),
  });
}

export function useRequestTrainer() {
  return useMutation({ mutationFn: requestTrainerByCode });
}

export function useAiConsult() {
  return useMutation({ mutationFn: consultAi });
}
