import { useCallback, useState } from 'react';
import { Alert, BackHandler, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Lock,
  Pencil,
  Play,
  PlayCircle,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { extractApiErrorMessage } from '../../../src/api/client';
import {
  RoutineExercise,
  useActivateRoutine,
  useCloneRoutine,
  useDeleteRoutine,
  useMyRoutines,
} from '../../../src/api/routine.api';
import { Button } from '../../../src/components/ui/Button';
import { ScreenContainer } from '../../../src/components/ui/ScreenContainer';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import {
  DAY_LETTERS,
  DAY_NAMES,
  isGenericDayName,
  ORIGIN_META,
  alpha,
  estimateMinutes,
  goalLabel,
  muscleLabelOf,
  originBadgeLabel,
  routineStats,
  totalSets,
} from '../../../src/components/workouts/routine.utils';
import { useRoutineDraftStore } from '../../../src/store/routineDraft.store';
import { useThemeColors } from '../../../src/store/theme.store';
import { useWorkoutSessionStore } from '../../../src/store/workoutSession.store';

function MetricTile({ label, value, muted = false }: { label: string; value: string; muted?: boolean }) {
  return (
    <View className="flex-1 rounded-xl border border-border/70 bg-background px-3.5 py-3 dark:border-dark-border/70 dark:bg-dark-background">
      <Text className="text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
        {label}
      </Text>
      <Text
        className={`mt-1 text-xl font-bold ${
          muted ? 'text-secondary dark:text-dark-secondary' : 'text-primary dark:text-dark-primary'
        }`}
        style={{ fontVariant: ['tabular-nums'] }}
      >
        {value}
      </Text>
    </View>
  );
}

function ExerciseAccordionCard({
  item,
  index,
  expanded,
  accentColor,
  onToggle,
  onOpenExercise,
}: {
  item: RoutineExercise;
  index: number;
  expanded: boolean;
  accentColor: string;
  onToggle: () => void;
  onOpenExercise: () => void;
}) {
  const c = useThemeColors();
  const setsLabel = `${item.sets} ${item.sets === 1 ? 'serie' : 'series'}`;
  const summary = `${muscleLabelOf(item.exercise)} · ${setsLabel} × ${item.reps_range} reps`;

  return (
    <View
      className="overflow-hidden rounded-2xl border bg-card dark:bg-dark-card"
      style={{
        borderColor: expanded ? alpha(accentColor, 0.45) : c.border,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={onToggle}
        className="min-h-[70px] flex-row items-center gap-3.5 px-4 py-3.5 active:opacity-75"
      >
        <View
          className="h-8 w-8 items-center justify-center rounded-lg border"
          style={{
            borderColor: expanded ? alpha(accentColor, 0.35) : c.border,
            backgroundColor: expanded ? alpha(accentColor, 0.12) : c.background,
          }}
        >
          <Text
            className="text-xs font-bold"
            style={{
              color: expanded ? accentColor : c.textSecondary,
              fontVariant: ['tabular-nums'],
            }}
          >
            {index + 1}
          </Text>
        </View>

        <View className="flex-1 gap-1">
          <Text
            numberOfLines={2}
            className="font-bold text-primary dark:text-dark-primary"
            style={{ fontSize: 17, lineHeight: 22 }}
          >
            {item.exercise.name}
          </Text>
          <Text
            numberOfLines={1}
            className="text-[13px] text-secondary dark:text-dark-secondary"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {summary}
          </Text>
        </View>

        {expanded ? (
          <ChevronUp size={20} color={accentColor} />
        ) : (
          <ChevronDown size={20} color={c.textSecondary} />
        )}
      </Pressable>

      {expanded ? (
        <View className="gap-3.5 border-t border-border/70 px-4 pb-4 pt-3.5 dark:border-dark-border/70">
          <View className="gap-2.5">
            <View className="flex-row gap-2.5">
              <MetricTile label="Series" value={String(item.sets)} />
              <MetricTile label="Repeticiones" value={item.reps_range} />
            </View>
            <View className="flex-row gap-2.5">
              <MetricTile label="Descanso" value={`${item.rest_seconds}s`} />
              <MetricTile
                label="Esfuerzo"
                value={item.target_rpe ? `RPE ${item.target_rpe}` : 'Libre'}
                muted={!item.target_rpe}
              />
            </View>
          </View>

          {item.notes ? (
            <View
              className="rounded-l-sm rounded-r-xl bg-background px-3.5 py-2.5 dark:bg-dark-background"
              style={{ borderLeftWidth: 3, borderLeftColor: accentColor }}
            >
              <Text className="mb-0.5 text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                Nota técnica
              </Text>
              <Text className="text-sm leading-5 text-primary dark:text-dark-primary">{item.notes}</Text>
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            onPress={onOpenExercise}
            className="min-h-[48px] flex-row items-center justify-center gap-2 rounded-xl border active:opacity-75"
            style={{
              borderColor: alpha(accentColor, 0.35),
              backgroundColor: alpha(accentColor, 0.08),
            }}
          >
            <PlayCircle size={18} color={accentColor} />
            <Text className="text-sm font-semibold" style={{ color: accentColor }}>
              Ver video y técnica
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

export default function RoutineDetailScreen() {
  const c = useThemeColors();
  const params = useLocalSearchParams<{ id: string; day?: string }>();
  const id = Number(params.id);
  const paramDay = params.day ? Number(params.day) : null;

  const { data, isLoading } = useMyRoutines();
  const activate = useActivateRoutine();
  const del = useDeleteRoutine();
  const clone = useCloneRoutine();
  const startEdit = useRoutineDraftStore((s) => s.startEdit);
  const activeSession = useWorkoutSessionStore((s) => s.session);
  const startWorkoutSession = useWorkoutSessionStore((s) => s.startSession);

  const [pickedDow, setPickedDow] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const routine = data?.find((r) => r.id === id) ?? null;

  const back = useCallback(() => {
    void Haptics.selectionAsync();
    router.navigate('/(client)/workouts');
  }, []);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        back();
        return true;
      });
      return () => subscription.remove();
    }, [back]),
  );

  if (isLoading) {
    return (
      <ScreenContainer>
        <View className="gap-4">
          <Skeleton height={40} />
          <Skeleton height={180} />
          <Skeleton height={120} />
        </View>
      </ScreenContainer>
    );
  }

  if (!routine) {
    return (
      <ScreenContainer>
        <View className="flex-1 items-center justify-center gap-4">
          <Text className="text-lg font-semibold text-primary dark:text-dark-primary">Rutina no encontrada</Text>
          <Button title="Volver" variant="secondary" onPress={back} />
        </View>
      </ScreenContainer>
    );
  }

  const meta = ORIGIN_META[routine.origin];
  const stats = routineStats(routine);
  const days = [...routine.days].sort((a, b) => a.day_of_week - b.day_of_week);
  const wanted = pickedDow ?? paramDay;
  const day = days.find((d) => d.day_of_week === wanted) ?? days[0] ?? null;
  const exercises = day ? [...day.exercises].sort((a, b) => a.order_index - b.order_index) : [];
  const editable = routine.origin === 'CLIENT' || routine.origin === 'AI';
  const busy = activate.isPending || del.isPending || clone.isPending;

  const onActivate = () =>
    activate.mutate(routine.id, {
      onSuccess: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
      onError: (e) => Alert.alert('No se pudo activar', extractApiErrorMessage(e)),
    });

  const onEdit = () => {
    startEdit(routine);
    router.push('/(client)/routine-studio');
  };

  const onDelete = () =>
    Alert.alert('Eliminar rutina', `¿Eliminar "${routine.name}"? Esta acción no se puede deshacer.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () =>
          del.mutate(routine.id, {
            onSuccess: () => back(),
            onError: (e) => Alert.alert('No se pudo eliminar', extractApiErrorMessage(e)),
          }),
      },
    ]);

  const onClone = () =>
    clone.mutate(
      { id: routine.id, payload: { name: `${routine.name} (copia)` } },
      {
        onSuccess: (copy) => {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          Alert.alert('Copia creada', 'Ahora puedes editarla a tu gusto.', [
            { text: 'Ver copia', onPress: () => router.replace(`/(client)/routine/${copy.id}`) },
            { text: 'Ok', style: 'cancel' },
          ]);
        },
        onError: (e) => Alert.alert('No se pudo clonar', extractApiErrorMessage(e)),
      },
    );

  const isResumingThisDay =
    Boolean(day) &&
    activeSession?.routineId === routine.id &&
    activeSession?.routineDayId === day?.id;

  const onStartWorkout = () => {
    if (!day) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const openLive = () =>
      router.push({
        pathname: '/(client)/workout-session',
        params: { routineId: String(routine.id), dayId: String(day.id) },
      });

    if (isResumingThisDay) {
      openLive();
      return;
    }

    if (activeSession) {
      Alert.alert(
        'Entrenamiento en curso',
        `Ya tienes activa la sesión "${activeSession.dayName}". ¿Deseas retomarla o iniciar esta nueva?`,
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Retomar actual',
            onPress: () => router.push('/(client)/workout-session'),
          },
          {
            text: 'Iniciar nueva',
            style: 'destructive',
            onPress: () => {
              startWorkoutSession(routine, day);
              openLive();
            },
          },
        ],
      );
      return;
    }

    startWorkoutSession(routine, day);
    openLive();
  };

  return (
    <ScreenContainer
      scroll
      footer={
        <View className="pb-1">
          <Pressable
            accessibilityRole="button"
            disabled={!day}
            onPress={onStartWorkout}
            className="min-h-[52px] flex-row items-center justify-center gap-2 rounded-xl active:opacity-85"
            style={{ backgroundColor: meta.color, opacity: day ? 1 : 0.5 }}
          >
            <Play size={18} color="#FFFFFF" />
            <Text className="text-base font-semibold tracking-tight text-white">
              {isResumingThisDay ? 'Continuar entrenamiento' : 'Iniciar entrenamiento'}
            </Text>
          </Pressable>
        </View>
      }
    >
      <View className="mb-4 flex-row items-center gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={back}
          className="h-11 w-11 items-center justify-center rounded-xl border border-border bg-card active:opacity-70 dark:border-dark-border dark:bg-dark-card"
        >
          <ChevronLeft size={22} color={c.textPrimary} />
        </Pressable>
        <Text className="text-base font-semibold text-secondary dark:text-dark-secondary">
          Detalle de rutina
        </Text>
      </View>

      <View
        className="mb-5 gap-3.5 rounded-2xl border p-4"
        style={{ borderColor: alpha(meta.color, 0.4), backgroundColor: alpha(meta.color, 0.07) }}
      >
        <View className="flex-row items-center justify-between gap-2">
          <View
            className="flex-row items-center gap-1.5 rounded-full px-3 py-1.5"
            style={{ backgroundColor: alpha(meta.color, 0.15) }}
          >
            {routine.origin === 'AI' ? <Sparkles size={13} color={meta.color} /> : null}
            <Text className="text-xs font-bold" style={{ color: meta.color }}>
              {originBadgeLabel(routine)}
            </Text>
          </View>
          {routine.is_active ? (
            <View className="rounded-full px-3 py-1.5" style={{ backgroundColor: meta.color }}>
              <Text className="text-[11px] font-extrabold tracking-wider text-white">ACTIVA</Text>
            </View>
          ) : null}
        </View>

        <View className="gap-1">
          <Text className="text-2xl font-bold text-primary dark:text-dark-primary">{routine.name}</Text>
          {routine.description ? (
            <Text className="text-sm leading-5 text-secondary dark:text-dark-secondary">
              {routine.description}
            </Text>
          ) : null}
        </View>

        <View className="flex-row justify-between border-t border-border/50 pt-3 dark:border-dark-border/50">
          {[
            { v: String(stats.daysPerWeek), l: 'Días/sem' },
            { v: String(stats.exercises), l: 'Ejercicios' },
            { v: String(stats.sets), l: 'Series/sem' },
            { v: goalLabel(routine.goal), l: 'Objetivo' },
          ].map((m) => (
            <View key={m.l} className="items-center">
              <Text
                className="text-base font-bold text-primary dark:text-dark-primary"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {m.v}
              </Text>
              <Text className="mt-0.5 text-[11px] text-secondary dark:text-dark-secondary">{m.l}</Text>
            </View>
          ))}
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2"
        className="mb-5 grow-0"
      >
        {days.map((d) => {
          const on = d.day_of_week === day?.day_of_week;
          return (
            <Pressable
              key={d.id}
              accessibilityRole="button"
              onPress={() => {
                void Haptics.selectionAsync();
                setPickedDow(d.day_of_week);
                setExpandedId(null);
              }}
              className="min-h-[54px] min-w-[64px] items-center justify-center rounded-xl border px-3"
              style={{
                borderColor: on ? meta.color : c.border,
                backgroundColor: on ? meta.color : c.card,
              }}
            >
              <Text className="text-base font-bold" style={{ color: on ? '#FFFFFF' : c.textPrimary }}>
                {DAY_LETTERS[d.day_of_week - 1]}
              </Text>
              <Text className="text-[11px]" style={{ color: on ? '#FFFFFFCC' : c.textSecondary }}>
                {DAY_NAMES[d.day_of_week - 1].slice(0, 3)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {day ? (
        <View className="mb-6 gap-3">
          <View className="mb-0.5 gap-0.5">
            {!isGenericDayName(day.name) ? (
              <Text className="text-xl font-bold text-primary dark:text-dark-primary">{day.name}</Text>
            ) : null}
            <Text
              className="text-sm text-secondary dark:text-dark-secondary"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {exercises.length} {exercises.length === 1 ? 'ejercicio' : 'ejercicios'} · {totalSets(exercises)} series · ~{estimateMinutes(exercises)} min
            </Text>
          </View>

          {exercises.map((e, i) => (
            <ExerciseAccordionCard
              key={e.id}
              item={e}
              index={i}
              expanded={expandedId === e.id}
              accentColor={meta.color}
              onToggle={() => {
                void Haptics.selectionAsync();
                setExpandedId((prev) => (prev === e.id ? null : e.id));
              }}
              onOpenExercise={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push({
                  pathname: '/(client)/exercise/[id]',
                  params: {
                    id: String(e.exercise_id),
                    returnTo: `/(client)/routine/${routine.id}`,
                  },
                });
              }}
            />
          ))}
        </View>
      ) : null}

      <View className="gap-3 pb-6">
        {routine.origin === 'TRAINER' ? (
          <View
            className="flex-row items-start gap-3 rounded-xl border p-3.5"
            style={{ borderColor: alpha(meta.color, 0.35), backgroundColor: alpha(meta.secondary, 0.08) }}
          >
            <Lock size={18} color={meta.secondary} />
            <View className="flex-1">
              <Text className="text-sm font-bold text-primary dark:text-dark-primary">
                Plan asignado por tu entrenador
              </Text>
              <Text className="mt-0.5 text-xs leading-4 text-secondary dark:text-dark-secondary">
                No se puede modificar, pero puedes crear una copia propia y editarla.
              </Text>
            </View>
          </View>
        ) : null}

        {!routine.is_active ? (
          <Button
            title="Activar rutina"
            variant="secondary"
            loading={activate.isPending}
            disabled={busy}
            onPress={onActivate}
          />
        ) : null}

        {routine.origin === 'TRAINER' ? (
          <Button
            title="Clonar copia editable"
            variant="secondary"
            loading={clone.isPending}
            disabled={busy}
            onPress={onClone}
          />
        ) : null}

        {editable ? (
          <View className="flex-row gap-3">
            <Pressable
              accessibilityRole="button"
              onPress={onEdit}
              className="min-h-[52px] flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-border bg-card active:opacity-70 dark:border-dark-border dark:bg-dark-card"
            >
              <Pencil size={18} color={c.textPrimary} />
              <Text className="text-base font-semibold text-primary dark:text-dark-primary">
                Editar en Studio
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={onDelete}
              disabled={busy}
              className="min-h-[52px] flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-danger active:opacity-70"
            >
              <Trash2 size={18} color={c.danger} />
              <Text className="text-base font-semibold text-danger">Eliminar</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </ScreenContainer>
  );
}
