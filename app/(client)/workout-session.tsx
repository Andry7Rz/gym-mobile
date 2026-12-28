import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Check,
  CheckCircle2,
  Minus,
  PlayCircle,
  Plus,
  Timer,
  X,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { extractApiErrorMessage } from '../../src/api/client';
import { useMyRoutines } from '../../src/api/routine.api';
import {
  CreateWorkoutSessionPayload,
  WorkoutSessionSetPayload,
  useCreateWorkoutSession,
} from '../../src/api/session.api';
import { Button } from '../../src/components/ui/Button';
import { useThemeColors } from '../../src/store/theme.store';
import {
  LiveExercise,
  LiveSet,
  parseReps,
  parseWeightKg,
  useWorkoutSessionStore,
} from '../../src/store/workoutSession.store';

function formatElapsed(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function formatLocalDateYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatVolumeKg(volumeKg: number): string {
  const rounded = Math.round(volumeKg);
  return `${rounded.toLocaleString('es-ES')} kg`;
}

function rpeLabel(rpe: number): string {
  if (rpe <= 3) return 'Muy ligero';
  if (rpe <= 5) return 'Moderado';
  if (rpe <= 7) return 'Exigente';
  if (rpe <= 9) return 'Muy intenso';
  return 'Esfuerzo máximo';
}

interface CompletedSummary {
  routineName: string;
  dayName: string;
  durationSeconds: number;
  completedSets: number;
  totalSets: number;
  volumeKg: number;
  rpe: number;
}

interface SetRowProps {
  setItem: LiveSet;
  onChangeWeight: (value: string) => void;
  onChangeReps: (value: string) => void;
  onToggleComplete: () => void;
}

function SetRow({ setItem, onChangeWeight, onChangeReps, onToggleComplete }: SetRowProps) {
  const c = useThemeColors();

  return (
    <View
      className={`flex-row items-center gap-2.5 rounded-xl px-2 py-1.5 ${
        setItem.completed ? 'bg-success/10' : ''
      }`}
    >
      <View className="w-10 items-center justify-center">
        <Text
          className={`text-base font-bold ${
            setItem.completed ? 'text-success' : 'text-secondary dark:text-dark-secondary'
          }`}
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {setItem.setNumber}
        </Text>
      </View>

      <View className="flex-1">
        <TextInput
          value={setItem.weight}
          onChangeText={onChangeWeight}
          placeholder="0"
          placeholderTextColor={c.textSecondary}
          keyboardType="decimal-pad"
          returnKeyType="done"
          selectTextOnFocus
          accessibilityLabel={`Peso en kilogramos serie ${setItem.setNumber}`}
          className={`h-12 rounded-xl border px-2 text-center text-lg font-bold text-primary dark:text-dark-primary ${
            setItem.completed
              ? 'border-success/40 bg-card dark:bg-dark-card'
              : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
          }`}
          style={{ fontVariant: ['tabular-nums'] }}
        />
      </View>

      <View className="flex-1">
        <TextInput
          value={setItem.reps}
          onChangeText={onChangeReps}
          placeholder="0"
          placeholderTextColor={c.textSecondary}
          keyboardType="number-pad"
          returnKeyType="done"
          selectTextOnFocus
          accessibilityLabel={`Repeticiones serie ${setItem.setNumber}`}
          className={`h-12 rounded-xl border px-2 text-center text-lg font-bold text-primary dark:text-dark-primary ${
            setItem.completed
              ? 'border-success/40 bg-card dark:bg-dark-card'
              : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
          }`}
          style={{ fontVariant: ['tabular-nums'] }}
        />
      </View>

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: setItem.completed }}
        accessibilityLabel={`Marcar serie ${setItem.setNumber} completada`}
        onPress={onToggleComplete}
        className={`h-12 w-12 items-center justify-center rounded-xl border active:opacity-80 ${
          setItem.completed
            ? 'border-success bg-success'
            : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
        }`}
      >
        <Check
          size={22}
          strokeWidth={2.75}
          color={setItem.completed ? '#FFFFFF' : c.textSecondary}
        />
      </Pressable>
    </View>
  );
}

interface ExerciseCardProps {
  exercise: LiveExercise;
  index: number;
  onUpdateSet: (setId: string, field: 'weight' | 'reps', value: string) => void;
  onToggleSet: (setId: string) => void;
  onAddSet: () => void;
  onRemoveLastSet: () => void;
  onOpenExercise: () => void;
}

function LiveExerciseCard({
  exercise,
  index,
  onUpdateSet,
  onToggleSet,
  onAddSet,
  onRemoveLastSet,
  onOpenExercise,
}: ExerciseCardProps) {
  const c = useThemeColors();
  const completedCount = exercise.sets.filter((s) => s.completed).length;
  const allDone = exercise.sets.length > 0 && completedCount === exercise.sets.length;

  const metaParts = [`${exercise.repsRange} reps`];
  if (exercise.restSeconds > 0) metaParts.push(`${exercise.restSeconds}s`);
  if (exercise.targetRpe) metaParts.push(`RPE ${exercise.targetRpe}`);

  return (
    <View
      className={`rounded-2xl border bg-card p-4 dark:bg-dark-card ${
        allDone ? 'border-success/50' : 'border-border dark:border-dark-border'
      }`}
    >
      <View className="mb-3 flex-row items-center gap-3">
        <View
          className={`h-9 w-9 items-center justify-center rounded-xl border ${
            allDone
              ? 'border-success/40 bg-success/15'
              : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
          }`}
        >
          {allDone ? (
            <Check size={18} strokeWidth={2.75} color={c.success} />
          ) : (
            <Text
              className="text-sm font-bold text-secondary dark:text-dark-secondary"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {index + 1}
            </Text>
          )}
        </View>

        <View className="flex-1 gap-0.5">
          <Text
            numberOfLines={2}
            className="text-lg font-bold leading-6 text-primary dark:text-dark-primary"
          >
            {exercise.name}
          </Text>
          <Text
            numberOfLines={1}
            className="text-xs font-medium text-secondary dark:text-dark-secondary"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {metaParts.join(' · ')}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ver técnica de ${exercise.name}`}
          onPress={onOpenExercise}
          className="h-11 w-11 items-center justify-center rounded-xl border border-border bg-background active:opacity-70 dark:border-dark-border dark:bg-dark-background"
        >
          <PlayCircle size={20} color={c.accent} />
        </Pressable>
      </View>

      {exercise.notes ? (
        <Text
          numberOfLines={2}
          className="mb-3 rounded-xl bg-background px-3 py-2 text-xs leading-4 text-secondary dark:bg-dark-background dark:text-dark-secondary"
        >
          {exercise.notes}
        </Text>
      ) : null}

      <View className="mb-1.5 flex-row items-center gap-2.5 px-2">
        <Text className="w-10 text-center text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
          Serie
        </Text>
        <Text className="flex-1 text-center text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
          Kg
        </Text>
        <Text className="flex-1 text-center text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
          Reps
        </Text>
        <View className="w-12 items-center">
          <Check size={14} color={c.textSecondary} />
        </View>
      </View>

      <View className="gap-2">
        {exercise.sets.map((s) => (
          <SetRow
            key={s.id}
            setItem={s}
            onChangeWeight={(val) => onUpdateSet(s.id, 'weight', val)}
            onChangeReps={(val) => onUpdateSet(s.id, 'reps', val)}
            onToggleComplete={() => onToggleSet(s.id)}
          />
        ))}
      </View>

      <View className="mt-3 flex-row items-center gap-2">
        <Pressable
          accessibilityRole="button"
          onPress={onAddSet}
          className="min-h-[44px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-border bg-background active:opacity-75 dark:border-dark-border dark:bg-dark-background"
        >
          <Plus size={16} color={c.textPrimary} />
          <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
            Agregar serie
          </Text>
        </Pressable>

        {exercise.sets.length > 1 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quitar última serie"
            onPress={onRemoveLastSet}
            className="h-11 w-11 items-center justify-center rounded-xl border border-border bg-background active:opacity-75 dark:border-dark-border dark:bg-dark-background"
          >
            <Minus size={16} color={c.textSecondary} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export default function WorkoutSessionScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ routineId?: string; dayId?: string }>();

  const session = useWorkoutSessionStore((s) => s.session);
  const restTimer = useWorkoutSessionStore((s) => s.restTimer);
  const startSession = useWorkoutSessionStore((s) => s.startSession);
  const updateSetField = useWorkoutSessionStore((s) => s.updateSetField);
  const toggleSetCompleted = useWorkoutSessionStore((s) => s.toggleSetCompleted);
  const addSet = useWorkoutSessionStore((s) => s.addSet);
  const removeLastSet = useWorkoutSessionStore((s) => s.removeLastSet);
  const adjustRestTimer = useWorkoutSessionStore((s) => s.adjustRestTimer);
  const clearRestTimer = useWorkoutSessionStore((s) => s.clearRestTimer);
  const clearSession = useWorkoutSessionStore((s) => s.clearSession);

  const { data: routines } = useMyRoutines();
  const saveMutation = useCreateWorkoutSession();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [rpe, setRpe] = useState<number>(8);
  const [notes, setNotes] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [completedSummary, setCompletedSummary] = useState<CompletedSummary | null>(null);
  const restNotifiedRef = useRef<number | null>(null);

  // Fallback initialization if navigated directly with params and store is empty
  useEffect(() => {
    if (session || completedSummary || !routines || !params.routineId) return;
    const targetRoutineId = Number(params.routineId);
    const targetDayId = params.dayId ? Number(params.dayId) : null;
    const foundRoutine = routines.find((r) => r.id === targetRoutineId);
    if (!foundRoutine) return;
    const foundDay =
      (targetDayId ? foundRoutine.days.find((d) => d.id === targetDayId) : null) ??
      foundRoutine.days[0] ??
      null;
    if (foundDay) {
      startSession(foundRoutine, foundDay);
    }
  }, [session, completedSummary, routines, params.routineId, params.dayId, startSession]);

  // 1-second ticker for elapsed clock & rest timer
  useEffect(() => {
    if (!session) return;
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => clearInterval(interval);
  }, [session]);

  // Notify with haptic when rest timer finishes
  const restRemainingSeconds = restTimer ? Math.max(0, Math.ceil((restTimer.endAtMs - nowMs) / 1000)) : 0;

  useEffect(() => {
    if (!restTimer) {
      restNotifiedRef.current = null;
      return;
    }
    if (restRemainingSeconds <= 0 && restNotifiedRef.current !== restTimer.endAtMs) {
      restNotifiedRef.current = restTimer.endAtMs;
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      clearRestTimer();
    }
  }, [restTimer, restRemainingSeconds, clearRestTimer]);

  const stats = useMemo(() => {
    if (!session) {
      return { completedSets: 0, totalSets: 0, volumeKg: 0, progressPct: 0 };
    }
    let completedSets = 0;
    let totalSets = 0;
    let volumeKg = 0;

    for (const ex of session.exercises) {
      for (const s of ex.sets) {
        totalSets += 1;
        if (s.completed) {
          completedSets += 1;
          volumeKg += parseWeightKg(s.weight) * parseReps(s.reps);
        }
      }
    }

    const progressPct = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;
    return { completedSets, totalSets, volumeKg, progressPct };
  }, [session]);

  const elapsedSeconds = session ? Math.max(0, Math.floor((nowMs - session.startedAtMs) / 1000)) : 0;

  const confirmDiscard = useCallback(() => {
    if (!session) {
      router.navigate('/(client)/workouts');
      return;
    }
    void Haptics.selectionAsync();
    Alert.alert(
      '¿Descartar entrenamiento?',
      'Se perderá el progreso de esta sesión sin guardarlo.',
      [
        { text: 'Seguir entrenando', style: 'cancel' },
        {
          text: 'Descartar',
          style: 'destructive',
          onPress: () => {
            clearSession();
            router.navigate('/(client)/workouts');
          },
        },
      ],
    );
  }, [session, clearSession]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (completedSummary) {
          router.navigate('/(client)/workouts');
          return true;
        }
        if (finishModalOpen) {
          setFinishModalOpen(false);
          return true;
        }
        confirmDiscard();
        return true;
      });
      return () => sub.remove();
    }, [completedSummary, finishModalOpen, confirmDiscard]),
  );

  const handleOpenFinish = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSaveError(null);
    if (stats.completedSets === 0) {
      Alert.alert(
        'Aún no completaste series',
        'Marca al menos una serie con el check verde antes de finalizar tu entrenamiento.',
      );
      return;
    }
    setFinishModalOpen(true);
  };

  const handleSaveSession = () => {
    if (!session || saveMutation.isPending) return;
    setSaveError(null);

    const endMs = Math.max(Date.now(), session.startedAtMs + 1000);
    const setsPayload: WorkoutSessionSetPayload[] = [];

    for (const ex of session.exercises) {
      ex.sets.forEach((s, idx) => {
        setsPayload.push({
          routine_exercise_id: ex.routineExerciseId,
          set_number: idx + 1,
          reps_performed: parseReps(s.reps),
          weight_kg: parseWeightKg(s.weight),
          completed: s.completed,
        });
      });
    }

    const trimmedNotes = notes.trim();
    const payload: CreateWorkoutSessionPayload = {
      ...(typeof session.assignmentId === 'number' ? { assignment_id: session.assignmentId } : {}),
      routine_day_id: session.routineDayId,
      session_date: formatLocalDateYmd(new Date(endMs)),
      start_time: session.startTimeIso,
      end_time: new Date(endMs).toISOString(),
      status: 'COMPLETED',
      perceived_exertion: rpe,
      ...(trimmedNotes.length > 0 ? { notes: trimmedNotes } : {}),
      sets: setsPayload,
    };

    const summarySnapshot: CompletedSummary = {
      routineName: session.routineName,
      dayName: session.dayName,
      durationSeconds: Math.max(1, Math.floor((endMs - session.startedAtMs) / 1000)),
      completedSets: stats.completedSets,
      totalSets: stats.totalSets,
      volumeKg: stats.volumeKg,
      rpe,
    };

    saveMutation.mutate(payload, {
      onSuccess: () => {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setFinishModalOpen(false);
        clearSession();
        setCompletedSummary(summarySnapshot);
      },
      onError: (err) => {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setSaveError(extractApiErrorMessage(err));
      },
    });
  };

  // Post-save completion view
  if (completedSummary) {
    return (
      <View
        className="flex-1 justify-between bg-background px-6 dark:bg-dark-background"
        style={{
          paddingTop: insets.top + 32,
          paddingBottom: Math.max(insets.bottom, 20),
        }}
      >
        <View className="flex-1 items-center justify-center gap-6">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-success/15">
            <CheckCircle2 size={44} color={c.success} />
          </View>

          <View className="items-center gap-1.5">
            <Text className="text-center text-3xl font-extrabold tracking-tight text-primary dark:text-dark-primary">
              Entrenamiento guardado
            </Text>
            <Text className="text-center text-base text-secondary dark:text-dark-secondary">
              {completedSummary.dayName} · {completedSummary.routineName}
            </Text>
          </View>

          <View className="w-full flex-row rounded-2xl border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card">
            <View className="flex-1 items-center gap-1">
              <Text
                className="text-2xl font-extrabold text-primary dark:text-dark-primary"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {formatElapsed(completedSummary.durationSeconds)}
              </Text>
              <Text className="text-xs font-medium text-secondary dark:text-dark-secondary">
                Duración
              </Text>
            </View>
            <View className="w-px bg-border dark:bg-dark-border" />
            <View className="flex-1 items-center gap-1">
              <Text
                className="text-2xl font-extrabold text-primary dark:text-dark-primary"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {completedSummary.completedSets}/{completedSummary.totalSets}
              </Text>
              <Text className="text-xs font-medium text-secondary dark:text-dark-secondary">
                Series
              </Text>
            </View>
            <View className="w-px bg-border dark:bg-dark-border" />
            <View className="flex-1 items-center gap-1">
              <Text
                className="text-2xl font-extrabold text-primary dark:text-dark-primary"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {formatVolumeKg(completedSummary.volumeKg)}
              </Text>
              <Text className="text-xs font-medium text-secondary dark:text-dark-secondary">
                Volumen
              </Text>
            </View>
          </View>
        </View>

        <Button
          title="Volver a mis rutinas"
          onPress={() => {
            void Haptics.selectionAsync();
            setCompletedSummary(null);
            router.navigate('/(client)/workouts');
          }}
        />
      </View>
    );
  }

  // Empty fallback state
  if (!session) {
    return (
      <View
        className="flex-1 items-center justify-center gap-4 bg-background px-6 dark:bg-dark-background"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      >
        <Text className="text-center text-xl font-bold text-primary dark:text-dark-primary">
          No hay un entrenamiento activo
        </Text>
        <Text className="text-center text-sm text-secondary dark:text-dark-secondary">
          Selecciona una rutina y un día para comenzar tu sesión en vivo.
        </Text>
        <View className="w-full max-w-[260px] pt-2">
          <Button
            title="Ir a mis rutinas"
            onPress={() => router.navigate('/(client)/workouts')}
          />
        </View>
      </View>
    );
  }

  const restProgressPct =
    restTimer && restTimer.durationSeconds > 0
      ? Math.min(100, Math.max(0, (restRemainingSeconds / restTimer.durationSeconds) * 100))
      : 0;

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background dark:bg-dark-background"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Sticky Top Header */}
      <View
        className="border-b border-border bg-card dark:border-dark-border dark:bg-dark-card"
        style={{ paddingTop: insets.top }}
      >
        <View className="flex-row items-center justify-between gap-3 px-4 py-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Salir del entrenamiento"
            onPress={confirmDiscard}
            className="h-11 w-11 items-center justify-center rounded-xl border border-border bg-background active:opacity-70 dark:border-dark-border dark:bg-dark-background"
          >
            <X size={20} color={c.textPrimary} />
          </Pressable>

          <View className="flex-1 items-center">
            <Text
              className="text-2xl font-extrabold tracking-tight text-primary dark:text-dark-primary"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {formatElapsed(elapsedSeconds)}
            </Text>
            <Text
              numberOfLines={1}
              className="text-xs font-medium text-secondary dark:text-dark-secondary"
            >
              {session.dayName}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={handleOpenFinish}
            className="min-h-[44px] items-center justify-center rounded-xl bg-accent px-4 active:opacity-85 dark:bg-dark-accent"
          >
            <Text className="text-sm font-bold text-white dark:text-dark-background">
              Finalizar
            </Text>
          </Pressable>
        </View>

        {/* Ultra-thin Workout Progress Bar */}
        <View className="h-1 w-full bg-border/60 dark:bg-dark-border/60">
          <View
            className="h-full bg-success"
            style={{ width: `${stats.progressPct}%` }}
          />
        </View>
      </View>

      {/* Main Scrollable Workout Content */}
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: restTimer ? 140 + insets.bottom : 32 + insets.bottom,
          gap: 16,
        }}
      >
        {/* Compact 3-Metric Live Strip */}
        <View className="flex-row rounded-2xl border border-border bg-card px-2 py-3 dark:border-dark-border dark:bg-dark-card">
          <View className="flex-1 items-center">
            <Text
              className="text-xl font-bold text-primary dark:text-dark-primary"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {stats.completedSets}/{stats.totalSets}
            </Text>
            <Text className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
              Series
            </Text>
          </View>

          <View className="w-px bg-border dark:bg-dark-border" />

          <View className="flex-1 items-center">
            <Text
              className="text-xl font-bold text-primary dark:text-dark-primary"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {formatVolumeKg(stats.volumeKg)}
            </Text>
            <Text className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
              Volumen
            </Text>
          </View>

          <View className="w-px bg-border dark:bg-dark-border" />

          <View className="flex-1 items-center">
            <Text
              className="text-xl font-bold text-primary dark:text-dark-primary"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {stats.progressPct}%
            </Text>
            <Text className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
              Progreso
            </Text>
          </View>
        </View>

        {/* Exercise Cards */}
        {session.exercises.map((exercise, index) => (
          <LiveExerciseCard
            key={exercise.routineExerciseId}
            exercise={exercise}
            index={index}
            onUpdateSet={(setId, field, value) =>
              updateSetField(exercise.routineExerciseId, setId, field, value)
            }
            onToggleSet={(setId) => {
              const completed = toggleSetCompleted(exercise.routineExerciseId, setId);
              if (completed) {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              } else {
                void Haptics.selectionAsync();
              }
            }}
            onAddSet={() => {
              void Haptics.selectionAsync();
              addSet(exercise.routineExerciseId);
            }}
            onRemoveLastSet={() => {
              void Haptics.selectionAsync();
              removeLastSet(exercise.routineExerciseId);
            }}
            onOpenExercise={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push({
                pathname: '/(client)/exercise/[id]',
                params: {
                  id: String(exercise.exerciseId),
                  returnTo: '/(client)/workout-session',
                },
              });
            }}
          />
        ))}
      </ScrollView>

      {/* Docked Rest Timer Bar (only visible while resting) */}
      {restTimer ? (
        <View
          className="absolute bottom-0 left-0 right-0 border-t border-border bg-card dark:border-dark-border dark:bg-dark-card"
          style={{ paddingBottom: Math.max(insets.bottom, 12) }}
        >
          <View className="h-1 w-full bg-border/60 dark:bg-dark-border/60">
            <View
              className="h-full bg-accent dark:bg-dark-accent"
              style={{ width: `${restProgressPct}%` }}
            />
          </View>

          <View className="flex-row items-center justify-between gap-3 px-4 pt-3">
            <View className="flex-row items-center gap-2.5">
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
                <Timer size={20} color={c.accent} />
              </View>
              <View>
                <Text className="text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                  Descanso
                </Text>
                <Text
                  className="text-2xl font-extrabold leading-7 text-primary dark:text-dark-primary"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {formatCountdown(restRemainingSeconds)}
                </Text>
              </View>
            </View>

            <View className="flex-row items-center gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Restar 15 segundos"
                onPress={() => {
                  void Haptics.selectionAsync();
                  adjustRestTimer(-15);
                }}
                className="min-h-[44px] min-w-[52px] items-center justify-center rounded-xl border border-border bg-background px-2.5 active:opacity-70 dark:border-dark-border dark:bg-dark-background"
              >
                <Text
                  className="text-sm font-bold text-primary dark:text-dark-primary"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  -15s
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Sumar 15 segundos"
                onPress={() => {
                  void Haptics.selectionAsync();
                  adjustRestTimer(15);
                }}
                className="min-h-[44px] min-w-[52px] items-center justify-center rounded-xl border border-border bg-background px-2.5 active:opacity-70 dark:border-dark-border dark:bg-dark-background"
              >
                <Text
                  className="text-sm font-bold text-primary dark:text-dark-primary"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  +15s
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  void Haptics.selectionAsync();
                  clearRestTimer();
                }}
                className="min-h-[44px] items-center justify-center rounded-xl bg-accent px-3.5 active:opacity-85 dark:bg-dark-accent"
              >
                <Text className="text-sm font-bold text-white dark:text-dark-background">
                  Saltar
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}

      {/* Finish Workout Summary Modal */}
      <Modal
        visible={finishModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!saveMutation.isPending) setFinishModalOpen(false);
        }}
      >
        <KeyboardAvoidingView
          className="flex-1 justify-end bg-black/60"
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View
            className="gap-5 rounded-t-3xl border-t border-border bg-card px-5 pt-5 dark:border-dark-border dark:bg-dark-card"
            style={{ paddingBottom: Math.max(insets.bottom, 20) }}
          >
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-xl font-bold text-primary dark:text-dark-primary">
                  Finalizar sesión
                </Text>
                <Text className="text-xs text-secondary dark:text-dark-secondary">
                  {session.dayName} · {session.routineName}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
                disabled={saveMutation.isPending}
                onPress={() => setFinishModalOpen(false)}
                className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-background dark:border-dark-border dark:bg-dark-background"
              >
                <X size={18} color={c.textPrimary} />
              </Pressable>
            </View>

            {/* Summary Numbers */}
            <View className="flex-row rounded-2xl border border-border bg-background p-3.5 dark:border-dark-border dark:bg-dark-background">
              <View className="flex-1 items-center">
                <Text
                  className="text-xl font-extrabold text-primary dark:text-dark-primary"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {formatElapsed(elapsedSeconds)}
                </Text>
                <Text className="text-[11px] font-medium text-secondary dark:text-dark-secondary">
                  Duración
                </Text>
              </View>
              <View className="w-px bg-border dark:bg-dark-border" />
              <View className="flex-1 items-center">
                <Text
                  className="text-xl font-extrabold text-primary dark:text-dark-primary"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {stats.completedSets}/{stats.totalSets}
                </Text>
                <Text className="text-[11px] font-medium text-secondary dark:text-dark-secondary">
                  Series
                </Text>
              </View>
              <View className="w-px bg-border dark:bg-dark-border" />
              <View className="flex-1 items-center">
                <Text
                  className="text-xl font-extrabold text-primary dark:text-dark-primary"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {formatVolumeKg(stats.volumeKg)}
                </Text>
                <Text className="text-[11px] font-medium text-secondary dark:text-dark-secondary">
                  Volumen
                </Text>
              </View>
            </View>

            {/* Perceived Exertion (RPE 1-10) */}
            <View className="gap-2.5">
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                  Esfuerzo percibido (RPE)
                </Text>
                <Text
                  className="text-sm font-bold text-accent dark:text-dark-accent"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {rpe}/10 · {rpeLabel(rpe)}
                </Text>
              </View>

              <View className="gap-2">
                {[
                  [1, 2, 3, 4, 5],
                  [6, 7, 8, 9, 10],
                ].map((row, rowIdx) => (
                  <View key={rowIdx} className="flex-row gap-2">
                    {row.map((val) => {
                      const selected = rpe === val;
                      return (
                        <Pressable
                          key={val}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          disabled={saveMutation.isPending}
                          onPress={() => {
                            void Haptics.selectionAsync();
                            setRpe(val);
                          }}
                          className={`min-h-[48px] flex-1 items-center justify-center rounded-xl border ${
                            selected
                              ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
                              : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
                          }`}
                        >
                          <Text
                            className={`text-base font-bold ${
                              selected
                                ? 'text-white dark:text-dark-background'
                                : 'text-primary dark:text-dark-primary'
                            }`}
                            style={{ fontVariant: ['tabular-nums'] }}
                          >
                            {val}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>
            </View>

            {/* Optional Notes */}
            <View className="gap-1.5">
              <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                Notas (opcional)
              </Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Sensaciones, récords, ajustes..."
                placeholderTextColor={c.textSecondary}
                multiline
                maxLength={500}
                editable={!saveMutation.isPending}
                className="min-h-[72px] rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-primary dark:border-dark-border dark:bg-dark-background dark:text-dark-primary"
                style={{ textAlignVertical: 'top' }}
              />
            </View>

            {/* Error Banner */}
            {saveError ? (
              <View className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
                <Text className="text-sm font-medium text-danger">{saveError}</Text>
              </View>
            ) : null}

            {/* Modal Actions */}
            <View className="gap-2.5">
              <Button
                title="Guardar entrenamiento"
                loading={saveMutation.isPending}
                disabled={saveMutation.isPending}
                onPress={handleSaveSession}
              />
              <Button
                title="Seguir entrenando"
                variant="secondary"
                disabled={saveMutation.isPending}
                onPress={() => setFinishModalOpen(false)}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}
