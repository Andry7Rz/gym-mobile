import { create } from 'zustand';
import type { Exercise } from '../api/exercise.api';
import type {
  CreateRoutinePayload,
  GeneratedRoutine,
  Routine,
  RoutineGoal,
  RoutineOrigin,
} from '../api/routine.api';
import { dayName, isGenericDayName } from '../components/workouts/routine.utils';

export type DraftMode = 'create' | 'edit' | 'ai-preview';

export interface DraftExercise {
  key: string;
  exercise_id: number;
  sets: number;
  reps_range: string;
  rest_seconds: number;
  target_rpe: number | null;
  notes: string;
  exercise: Exercise;
}

export interface DraftDay {
  key: string;
  day_of_week: number;
  name: string;
  exercises: DraftExercise[];
}

export interface RoutineDraft {
  name: string;
  description: string;
  goal: RoutineGoal;
  origin: RoutineOrigin;
  isPublic: boolean;
  days: DraftDay[];
}

let keySeq = 0;
const nextKey = (prefix: string) => `${prefix}${++keySeq}`;

const emptyDraft = (origin: RoutineOrigin = 'CLIENT'): RoutineDraft => ({
  name: '',
  description: '',
  goal: 'HYPERTROPHY',
  origin,
  isPublic: false,
  days: [],
});

const sortDays = (days: DraftDay[]) => [...days].sort((a, b) => a.day_of_week - b.day_of_week);

export function newDraftExercise(exercise: Exercise): DraftExercise {
  return {
    key: nextKey('e'),
    exercise_id: Number(exercise.id),
    sets: 3,
    reps_range: '8-12',
    rest_seconds: 90,
    target_rpe: null,
    notes: '',
    exercise,
  };
}

function draftFromRoutine(routine: Routine): RoutineDraft {
  return {
    name: routine.name,
    description: routine.description ?? '',
    goal: routine.goal,
    origin: routine.origin,
    isPublic: Boolean(routine.is_public),
    days: sortDays(
      routine.days.map((d) => ({
        key: nextKey('d'),
        day_of_week: d.day_of_week,
        name: isGenericDayName(d.name) ? '' : d.name,
        exercises: [...d.exercises]
          .sort((a, b) => a.order_index - b.order_index)
          .map((e) => ({
            key: nextKey('e'),
            exercise_id: e.exercise_id,
            sets: e.sets,
            reps_range: e.reps_range,
            rest_seconds: e.rest_seconds,
            target_rpe: e.target_rpe,
            notes: e.notes ?? '',
            exercise: e.exercise,
          })),
      })),
    ),
  };
}

/** Convierte la rutina generada por la IA en un borrador, hidratando `exercise` desde el catálogo. */
export function draftFromGenerated(generated: GeneratedRoutine, catalog: Exercise[]): RoutineDraft {
  const byId = new Map<number, Exercise>(catalog.map((e) => [Number(e.id), e]));
  const days: DraftDay[] = generated.days.map((d) => ({
    key: nextKey('d'),
    day_of_week: d.day_of_week,
    name: d.name,
    exercises: [...d.exercises]
      .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0))
      .flatMap((e): DraftExercise[] => {
        const exercise = e.exercise ?? byId.get(Number(e.exercise_id));
        if (!exercise) return [];
        return [
          {
            key: nextKey('e'),
            exercise_id: Number(e.exercise_id),
            sets: Math.min(10, Math.max(1, e.sets ?? 3)),
            reps_range: e.reps_range ?? '8-12',
            rest_seconds: e.rest_seconds ?? 90,
            target_rpe: e.target_rpe ?? null,
            notes: e.notes ?? '',
            exercise,
          },
        ];
      }),
  }));
  return {
    name: generated.name,
    description: generated.description ?? '',
    goal: generated.goal ?? 'HYPERTROPHY',
    origin: 'AI',
    isPublic: false,
    days: sortDays(days),
  };
}

export function buildDays(draft: RoutineDraft): CreateRoutinePayload['days'] {
  return sortDays(draft.days).map((d, di) => ({
    day_number: di + 1,
    day_of_week: d.day_of_week,
    name: d.name.trim() || dayName(d.day_of_week),
    exercises: d.exercises.map((e, ei) => ({
      exercise_id: e.exercise_id,
      order_index: ei + 1,
      sets: e.sets,
      reps_range: e.reps_range.trim() || '8-12',
      rest_seconds: e.rest_seconds,
      target_rpe: e.target_rpe,
      notes: e.notes.trim() ? e.notes.trim() : null,
    })),
  }));
}

interface DraftState {
  mode: DraftMode;
  editingRoutineId: number | null;
  originalActive: boolean;
  activate: boolean;
  aiHistoryId: number | null;
  aiMessage: string | null;
  draft: RoutineDraft;

  startCreate: (origin?: RoutineOrigin) => void;
  startEdit: (routine: Routine) => void;
  startAiPreview: (draft: RoutineDraft, aiHistoryId: number | null, message: string | null) => void;
  reset: () => void;

  setName: (name: string) => void;
  setGoal: (goal: RoutineGoal) => void;
  setIsPublic: (value: boolean) => void;
  setActivate: (value: boolean) => void;
  toggleDay: (dow: number) => void;
  renameDay: (dow: number, name: string) => void;
  duplicateDay: (fromDow: number, toDow: number) => void;
  addExercises: (dow: number, exercises: Exercise[]) => void;
  removeExercise: (dow: number, key: string) => void;
  moveExercise: (dow: number, key: string, direction: -1 | 1) => void;
  updateExercise: (dow: number, key: string, patch: Partial<Omit<DraftExercise, 'key' | 'exercise'>>) => void;
}

const base = {
  mode: 'create' as DraftMode,
  editingRoutineId: null,
  originalActive: false,
  activate: false,
  aiHistoryId: null,
  aiMessage: null,
};

export const useRoutineDraftStore = create<DraftState>((set) => {
  const mapDay = (dow: number, fn: (d: DraftDay) => DraftDay) =>
    set((s) => ({
      draft: {
        ...s.draft,
        days: s.draft.days.map((d) => (d.day_of_week === dow ? fn(d) : d)),
      },
    }));

  return {
    ...base,
    draft: emptyDraft(),

    startCreate: (origin = 'CLIENT') => set({ ...base, draft: emptyDraft(origin) }),
    startEdit: (routine) =>
      set({
        ...base,
        mode: 'edit',
        editingRoutineId: routine.id,
        originalActive: routine.is_active,
        activate: routine.is_active,
        draft: draftFromRoutine(routine),
      }),
    startAiPreview: (draft, aiHistoryId, message) =>
      set({ ...base, mode: 'ai-preview', aiHistoryId, aiMessage: message, activate: false, draft }),
    reset: () => set({ ...base, draft: emptyDraft() }),

    setName: (name) => set((s) => ({ draft: { ...s.draft, name } })),
    setGoal: (goal) => set((s) => ({ draft: { ...s.draft, goal } })),
    setIsPublic: (isPublic) => set((s) => ({ draft: { ...s.draft, isPublic } })),
    setActivate: (activate) => set({ activate }),

    toggleDay: (dow) =>
      set((s) => {
        const exists = s.draft.days.some((d) => d.day_of_week === dow);
        const days = exists
          ? s.draft.days.filter((d) => d.day_of_week !== dow)
          : sortDays([
              ...s.draft.days,
              { key: nextKey('d'), day_of_week: dow, name: dayName(dow), exercises: [] },
            ]);
        return { draft: { ...s.draft, days } };
      }),

    renameDay: (dow, name) => mapDay(dow, (d) => ({ ...d, name })),

    duplicateDay: (fromDow, toDow) =>
      set((s) => {
        const src = s.draft.days.find((d) => d.day_of_week === fromDow);
        if (!src || s.draft.days.some((d) => d.day_of_week === toDow)) return s;
        const copy: DraftDay = {
          key: nextKey('d'),
          day_of_week: toDow,
          // Si el nombre es solo el del día (ej. Lunes), se deja vacío: el día ya se indica arriba.
          name: src.name.trim() === dayName(fromDow) ? '' : src.name,
          exercises: src.exercises.map((e) => ({ ...e, key: nextKey('e') })),
        };
        return { draft: { ...s.draft, days: sortDays([...s.draft.days, copy]) } };
      }),

    addExercises: (dow, exercises) =>
      mapDay(dow, (d) => ({
        ...d,
        exercises: [...d.exercises, ...exercises.map(newDraftExercise)],
      })),

    removeExercise: (dow, key) =>
      mapDay(dow, (d) => ({ ...d, exercises: d.exercises.filter((e) => e.key !== key) })),

    moveExercise: (dow, key, direction) =>
      mapDay(dow, (d) => {
        const idx = d.exercises.findIndex((e) => e.key === key);
        const target = idx + direction;
        if (idx < 0 || target < 0 || target >= d.exercises.length) return d;
        const list = [...d.exercises];
        const [item] = list.splice(idx, 1);
        list.splice(target, 0, item);
        return { ...d, exercises: list };
      }),

    updateExercise: (dow, key, patch) =>
      mapDay(dow, (d) => ({
        ...d,
        exercises: d.exercises.map((e) => (e.key === key ? { ...e, ...patch } : e)),
      })),
  };
});
