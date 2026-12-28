import { create } from 'zustand';
import type { Routine, RoutineDay, RoutineExercise } from '../api/routine.api';

export interface LiveSet {
  id: string;
  setNumber: number;
  weight: string;
  reps: string;
  completed: boolean;
}

export interface LiveExercise {
  routineExerciseId: number;
  exerciseId: number;
  name: string;
  muscleGroup: string | null;
  repsRange: string;
  restSeconds: number;
  targetRpe: number | null;
  notes: string | null;
  sets: LiveSet[];
}

export interface ActiveWorkoutSession {
  routineId: number;
  routineName: string;
  assignmentId: number | null;
  routineDayId: number;
  dayNumber: number;
  dayOfWeek: number;
  dayName: string;
  startTimeIso: string;
  startedAtMs: number;
  exercises: LiveExercise[];
}

export interface RestTimerState {
  endAtMs: number;
  durationSeconds: number;
  exerciseName: string;
}

interface WorkoutSessionStore {
  session: ActiveWorkoutSession | null;
  restTimer: RestTimerState | null;
  startSession: (routine: Routine, day: RoutineDay) => void;
  updateSetField: (
    routineExerciseId: number,
    setId: string,
    field: 'weight' | 'reps',
    value: string,
  ) => void;
  toggleSetCompleted: (routineExerciseId: number, setId: string) => boolean;
  addSet: (routineExerciseId: number) => void;
  removeLastSet: (routineExerciseId: number) => void;
  startRestTimer: (seconds: number, exerciseName: string) => void;
  adjustRestTimer: (deltaSeconds: number) => void;
  clearRestTimer: () => void;
  clearSession: () => void;
}

function defaultRepsFromRange(repsRange: string): string {
  const match = repsRange.match(/\d+/);
  return match ? match[0] : '10';
}

function buildLiveExercise(item: RoutineExercise): LiveExercise {
  const count = Math.max(1, item.sets || 1);
  const initialReps = defaultRepsFromRange(item.reps_range);
  const sets: LiveSet[] = Array.from({ length: count }, (_, idx) => ({
    id: `${item.id}-set-${idx + 1}`,
    setNumber: idx + 1,
    weight: '',
    reps: initialReps,
    completed: false,
  }));

  return {
    routineExerciseId: item.id,
    exerciseId: item.exercise_id,
    name: item.exercise.name,
    muscleGroup: item.exercise.primary_muscle ?? item.exercise.muscle_group ?? null,
    repsRange: item.reps_range,
    restSeconds: item.rest_seconds > 0 ? item.rest_seconds : 0,
    targetRpe: item.target_rpe,
    notes: item.notes,
    sets,
  };
}

export function sanitizeWeightInput(raw: string): string {
  const normalized = raw.replace(',', '.').replace(/[^0-9.]/g, '');
  const firstDot = normalized.indexOf('.');
  if (firstDot === -1) return normalized.slice(0, 5);
  const integerPart = normalized.slice(0, firstDot).slice(0, 4);
  const decimalPart = normalized
    .slice(firstDot + 1)
    .replace(/\./g, '')
    .slice(0, 2);
  return `${integerPart}.${decimalPart}`;
}

export function sanitizeRepsInput(raw: string): string {
  return raw.replace(/[^0-9]/g, '').slice(0, 3);
}

export function parseWeightKg(raw: string): number {
  const cleaned = raw.replace(',', '.').trim();
  if (!cleaned) return 0;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100) / 100;
}

export function parseReps(raw: string): number {
  const cleaned = raw.trim();
  if (!cleaned) return 0;
  const num = parseInt(cleaned, 10);
  if (!Number.isFinite(num) || num < 0) return 0;
  return num;
}

export const useWorkoutSessionStore = create<WorkoutSessionStore>((set, get) => ({
  session: null,
  restTimer: null,

  startSession: (routine, day) => {
    const now = Date.now();
    const sortedExercises = [...day.exercises].sort((a, b) => a.order_index - b.order_index);

    set({
      session: {
        routineId: routine.id,
        routineName: routine.name,
        assignmentId: routine.assignment_id,
        routineDayId: day.id,
        dayNumber: day.day_number,
        dayOfWeek: day.day_of_week,
        dayName: day.name,
        startTimeIso: new Date(now).toISOString(),
        startedAtMs: now,
        exercises: sortedExercises.map(buildLiveExercise),
      },
      restTimer: null,
    });
  },

  updateSetField: (routineExerciseId, setId, field, value) => {
    const sanitized = field === 'weight' ? sanitizeWeightInput(value) : sanitizeRepsInput(value);
    set((state) => {
      if (!state.session) return state;
      return {
        session: {
          ...state.session,
          exercises: state.session.exercises.map((ex) => {
            if (ex.routineExerciseId !== routineExerciseId) return ex;
            return {
              ...ex,
              sets: ex.sets.map((s) => (s.id === setId ? { ...s, [field]: sanitized } : s)),
            };
          }),
        },
      };
    });
  },

  toggleSetCompleted: (routineExerciseId, setId) => {
    const current = get().session;
    if (!current) return false;

    let nowCompleted = false;
    let restSeconds = 0;
    let exerciseName = '';

    const updatedExercises = current.exercises.map((ex) => {
      if (ex.routineExerciseId !== routineExerciseId) return ex;
      restSeconds = ex.restSeconds;
      exerciseName = ex.name;

      let toggledIndex = -1;
      let toggledWeight = '';
      const nextSets = ex.sets.map((s, idx) => {
        if (s.id !== setId) return s;
        toggledIndex = idx;
        nowCompleted = !s.completed;
        toggledWeight = s.weight;
        return { ...s, completed: nowCompleted };
      });

      // Carry weight forward to the immediate next empty uncompleted set for faster logging
      if (nowCompleted && toggledWeight && toggledIndex >= 0 && toggledIndex + 1 < nextSets.length) {
        const nextSet = nextSets[toggledIndex + 1];
        if (!nextSet.completed && !nextSet.weight) {
          nextSets[toggledIndex + 1] = { ...nextSet, weight: toggledWeight };
        }
      }

      return { ...ex, sets: nextSets };
    });

    const nextRestTimer: RestTimerState | null =
      nowCompleted && restSeconds > 0
        ? {
            endAtMs: Date.now() + restSeconds * 1000,
            durationSeconds: restSeconds,
            exerciseName,
          }
        : get().restTimer;

    set({
      session: { ...current, exercises: updatedExercises },
      restTimer: nextRestTimer,
    });

    return nowCompleted;
  },

  addSet: (routineExerciseId) => {
    set((state) => {
      if (!state.session) return state;
      return {
        session: {
          ...state.session,
          exercises: state.session.exercises.map((ex) => {
            if (ex.routineExerciseId !== routineExerciseId) return ex;
            const last = ex.sets[ex.sets.length - 1];
            const nextNumber = ex.sets.length + 1;
            const newSet: LiveSet = {
              id: `${ex.routineExerciseId}-set-${nextNumber}-${Date.now()}`,
              setNumber: nextNumber,
              weight: last?.weight ?? '',
              reps: last?.reps || defaultRepsFromRange(ex.repsRange),
              completed: false,
            };
            return { ...ex, sets: [...ex.sets, newSet] };
          }),
        },
      };
    });
  },

  removeLastSet: (routineExerciseId) => {
    set((state) => {
      if (!state.session) return state;
      return {
        session: {
          ...state.session,
          exercises: state.session.exercises.map((ex) => {
            if (ex.routineExerciseId !== routineExerciseId || ex.sets.length <= 1) return ex;
            return { ...ex, sets: ex.sets.slice(0, -1) };
          }),
        },
      };
    });
  },

  startRestTimer: (seconds, exerciseName) => {
    if (seconds <= 0) return;
    set({
      restTimer: {
        endAtMs: Date.now() + seconds * 1000,
        durationSeconds: seconds,
        exerciseName,
      },
    });
  },

  adjustRestTimer: (deltaSeconds) => {
    set((state) => {
      if (!state.restTimer) return state;
      const remainingMs = state.restTimer.endAtMs - Date.now() + deltaSeconds * 1000;
      if (remainingMs <= 0) {
        return { restTimer: null };
      }
      const nextDuration = Math.max(state.restTimer.durationSeconds, Math.ceil(remainingMs / 1000));
      return {
        restTimer: {
          ...state.restTimer,
          endAtMs: Date.now() + remainingMs,
          durationSeconds: nextDuration,
        },
      };
    });
  },

  clearRestTimer: () => set({ restTimer: null }),

  clearSession: () => set({ session: null, restTimer: null }),
}));
