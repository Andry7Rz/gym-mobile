import { useQuery } from '@tanstack/react-query';
import { getExerciseById, getExercises } from './exercise.api';

export const exerciseKeys = {
  all: ['exercises'] as const,
  detail: (id: string | number) => ['exercises', id] as const,
};

export function useExercises() {
  return useQuery({
    queryKey: exerciseKeys.all,
    queryFn: getExercises,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function useExercise(id: string | number | undefined) {
  return useQuery({
    queryKey: exerciseKeys.detail(id ?? 'none'),
    queryFn: () => getExerciseById(id as string | number),
    enabled: id !== undefined,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
