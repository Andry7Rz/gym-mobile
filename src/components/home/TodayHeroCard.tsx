import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  CheckCircle2,
  ChevronRight,
  Play,
  Plus,
} from 'lucide-react-native';
import type { Routine, RoutineDay } from '../../api/routine.api';
import type { WorkoutSessionHistory } from '../../api/session.api';
import { useThemeColors, useThemeStore } from '../../store/theme.store';
import { formatKg } from '../progress/progress.utils';
import { estimateMinutes } from '../workouts/routine.utils';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

export type TodayHeroState =
  | {
      kind: 'workout';
      routine: Routine;
      day: RoutineDay;
      isResumingThisDay: boolean;
    }
  | {
      kind: 'completed';
      session: WorkoutSessionHistory;
      routineName: string | null;
    }
  | {
      kind: 'rest';
      routine: Routine;
      nextDayLabel: string | null;
    }
  | {
      kind: 'empty';
    };

interface TodayHeroCardProps {
  state: TodayHeroState;
  onStartWorkout: (routine: Routine, day: RoutineDay) => void;
  onOpenRoutine: (routineId: number) => void;
  onOpenWorkouts: () => void;
  onCreateRoutine: () => void;
}

export function TodayHeroCard({
  state,
  onStartWorkout,
  onOpenRoutine,
  onOpenWorkouts,
  onCreateRoutine,
}: TodayHeroCardProps) {
  const c = useThemeColors();
  const mode = useThemeStore((s) => s.mode);
  const isDark = mode === 'dark';

  // Superficie contrastante estilo Nike Training / Whoop:
  // Claro -> carbón profundo elegante con texto blanco nítido y CTA en acento global.
  // Oscuro -> superficie elevada con borde sutil luminoso y acento limpio.
  const surfaceBg = isDark ? '#14203D' : '#161615';
  const surfaceBorder = isDark ? 'rgba(249, 115, 22, 0.28)' : '#262523';
  const insetBg = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.07)';
  const dividerColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.11)';
  const primaryText = '#FFFFFF';
  const mutedText = isDark ? '#94A3C0' : 'rgba(255, 255, 255, 0.66)';
  const exerciseText = 'rgba(255, 255, 255, 0.9)';

  const workoutDetails = useMemo(() => {
    if (state.kind !== 'workout') return null;
    const sorted = [...state.day.exercises].sort((a, b) => a.order_index - b.order_index);
    const preview = sorted.slice(0, 3);
    const extraCount = Math.max(0, sorted.length - preview.length);
    const rawMinutes = estimateMinutes(sorted);
    const minutes = sorted.length > 0 ? Math.max(10, rawMinutes) : 0;

    return {
      totalExercises: sorted.length,
      preview,
      extraCount,
      minutes,
    };
  }, [state]);

  return (
    <View
      style={{
        backgroundColor: surfaceBg,
        borderColor: surfaceBorder,
        borderWidth: 1,
        borderRadius: 26,
        padding: 24,
      }}
    >
      {/* CASO A — Hoy toca entrenar */}
      {state.kind === 'workout' && workoutDetails ? (
        <View className="gap-5">
          <View className="gap-2">
            <Text
              numberOfLines={1}
              style={{ color: mutedText, letterSpacing: 1.1 }}
              className="text-[11px] font-semibold uppercase"
            >
              HOY · {state.routine.name.toUpperCase()}
            </Text>

            <Text
              numberOfLines={2}
              style={{ color: primaryText, letterSpacing: -0.5, lineHeight: 32 }}
              className="text-[26px] font-extrabold"
            >
              {state.day.name}
            </Text>

            <Text
              style={[TAB_NUM, { color: mutedText }]}
              className="text-sm font-medium"
            >
              {workoutDetails.totalExercises}{' '}
              {workoutDetails.totalExercises === 1 ? 'ejercicio' : 'ejercicios'}
              {workoutDetails.minutes > 0 ? `  ·  ~${workoutDetails.minutes} min` : ''}
            </Text>
          </View>

          {/* Vista previa minimalista de ejercicios (máx. 3) */}
          {workoutDetails.preview.length > 0 ? (
            <View
              style={{
                borderTopWidth: 1,
                borderTopColor: dividerColor,
                paddingTop: 16,
              }}
              className="gap-2.5"
            >
              {workoutDetails.preview.map((item) => (
                <View key={item.id} className="flex-row items-center gap-3">
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: c.accent,
                    }}
                  />
                  <Text
                    numberOfLines={1}
                    style={{ color: exerciseText }}
                    className="flex-1 text-sm font-medium"
                  >
                    {item.exercise.name}
                  </Text>
                </View>
              ))}

              {workoutDetails.extraCount > 0 ? (
                <Text
                  style={[TAB_NUM, { color: mutedText, paddingLeft: 18 }]}
                  className="text-xs font-medium"
                >
                  +{workoutDetails.extraCount}{' '}
                  {workoutDetails.extraCount === 1 ? 'ejercicio más' : 'ejercicios más'}
                </Text>
              ) : null}
            </View>
          ) : null}

          {/* CTA principal + enlace discreto */}
          <View className="gap-3 pt-1">
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
                onStartWorkout(state.routine, state.day);
              }}
              style={{ backgroundColor: c.accent }}
              className="min-h-[54px] flex-row items-center justify-center gap-2.5 rounded-2xl px-5 active:scale-[0.985] active:opacity-90"
            >
              <Play
                size={17}
                color={c.accentForeground}
                fill={c.accentForeground}
              />
              <Text
                style={{ color: c.accentForeground }}
                className="text-base font-bold tracking-tight"
              >
                {state.isResumingThisDay
                  ? 'Continuar entrenamiento'
                  : 'Comenzar entrenamiento'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                onOpenRoutine(state.routine.id);
              }}
              className="min-h-[36px] flex-row items-center justify-center gap-1 active:opacity-70"
            >
              <Text style={{ color: mutedText }} className="text-xs font-semibold">
                Ver rutina completa
              </Text>
              <ChevronRight size={14} color={mutedText} />
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* CASO B — Ya completó su entrenamiento hoy */}
      {state.kind === 'completed' ? (
        <View className="gap-5">
          <View className="gap-2">
            <View className="flex-row items-center gap-2">
              <CheckCircle2 size={16} color={c.success} />
              <Text
                style={{ color: c.success, letterSpacing: 1.1 }}
                className="text-[11px] font-bold uppercase"
              >
                SESIÓN DE HOY LISTA
              </Text>
            </View>

            <Text
              style={{ color: primaryText, letterSpacing: -0.5, lineHeight: 32 }}
              className="text-[26px] font-extrabold"
            >
              Entrenamiento completado
            </Text>

            <Text
              numberOfLines={1}
              style={{ color: mutedText }}
              className="text-sm font-medium"
            >
              {[state.session.day_name, state.session.routine_name ?? state.routineName]
                .filter(Boolean)
                .join(' · ') || 'Sesión registrada hoy'}
            </Text>
          </View>

          <View
            style={{ backgroundColor: insetBg, borderRadius: 18 }}
            className="flex-row items-center px-4 py-4"
          >
            <View className="flex-1 gap-1">
              <Text
                style={{ color: mutedText, letterSpacing: 0.9 }}
                className="text-[11px] font-semibold uppercase"
              >
                Duración
              </Text>
              <Text
                style={[TAB_NUM, { color: primaryText }]}
                className="text-2xl font-extrabold tracking-tight"
              >
                {state.session.duration_minutes != null && state.session.duration_minutes > 0
                  ? `${Math.round(state.session.duration_minutes)} min`
                  : '—'}
              </Text>
            </View>

            <View
              style={{
                width: 1,
                height: 38,
                backgroundColor: dividerColor,
                marginHorizontal: 16,
              }}
            />

            <View className="flex-1 gap-1">
              <Text
                style={{ color: mutedText, letterSpacing: 0.9 }}
                className="text-[11px] font-semibold uppercase"
              >
                Peso levantado
              </Text>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[TAB_NUM, { color: primaryText }]}
                className="text-2xl font-extrabold tracking-tight"
              >
                {state.session.total_volume_kg > 0
                  ? formatKg(state.session.total_volume_kg)
                  : '—'}
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              Haptics.selectionAsync().catch(() => undefined);
              onOpenWorkouts();
            }}
            className="min-h-[42px] flex-row items-center justify-center gap-1 active:opacity-75"
          >
            <Text style={{ color: c.accent }} className="text-sm font-bold">
              Ver detalle en Progreso
            </Text>
            <ChevronRight size={15} color={c.accent} />
          </Pressable>
        </View>
      ) : null}

      {/* CASO C — Día de descanso */}
      {state.kind === 'rest' ? (
        <View className="gap-5">
          <View className="gap-2">
            <Text
              style={{ color: mutedText, letterSpacing: 1.1 }}
              className="text-[11px] font-semibold uppercase"
            >
              RECUPERACIÓN
            </Text>

            <Text
              style={{ color: primaryText, letterSpacing: -0.5, lineHeight: 32 }}
              className="text-[26px] font-extrabold"
            >
              Día de descanso
            </Text>

            <Text style={{ color: mutedText }} className="text-sm leading-5">
              Recuperar bien es parte del progreso. Tu cuerpo asimila el trabajo hoy.
            </Text>
          </View>

          {state.nextDayLabel ? (
            <View
              style={{ backgroundColor: insetBg, borderRadius: 16 }}
              className="gap-1 px-4 py-3.5"
            >
              <Text
                style={{ color: c.accent, letterSpacing: 1 }}
                className="text-[11px] font-bold uppercase"
              >
                Próxima sesión
              </Text>
              <Text
                numberOfLines={2}
                style={{ color: primaryText }}
                className="text-base font-bold"
              >
                {state.nextDayLabel}
              </Text>
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              Haptics.selectionAsync().catch(() => undefined);
              onOpenWorkouts();
            }}
            style={{
              backgroundColor: insetBg,
              borderColor: dividerColor,
              borderWidth: 1,
            }}
            className="min-h-[50px] flex-row items-center justify-center gap-1.5 rounded-2xl px-4 active:scale-[0.985] active:opacity-80"
          >
            <Text style={{ color: primaryText }} className="text-sm font-bold">
              Ver mi semana
            </Text>
            <ChevronRight size={16} color={primaryText} />
          </Pressable>
        </View>
      ) : null}

      {/* CASO D — Sin rutina activa */}
      {state.kind === 'empty' ? (
        <View className="gap-5">
          <View className="gap-2">
            <Text
              style={{ color: c.accent, letterSpacing: 1.1 }}
              className="text-[11px] font-bold uppercase"
            >
              EMPIEZA HOY
            </Text>

            <Text
              style={{ color: primaryText, letterSpacing: -0.5, lineHeight: 32 }}
              className="text-[26px] font-extrabold"
            >
              Arma tu plan semanal
            </Text>

            <Text style={{ color: mutedText }} className="text-sm leading-5">
              Organiza tus días de entrenamiento y registra cada serie sin fricción.
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
              onCreateRoutine();
            }}
            style={{ backgroundColor: c.accent }}
            className="min-h-[54px] flex-row items-center justify-center gap-2 rounded-2xl px-5 active:scale-[0.985] active:opacity-90"
          >
            <Plus size={18} color={c.accentForeground} strokeWidth={2.6} />
            <Text
              style={{ color: c.accentForeground }}
              className="text-base font-bold tracking-tight"
            >
              Crear mi rutina
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
