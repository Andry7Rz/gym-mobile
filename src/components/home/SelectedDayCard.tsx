import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import {
  CalendarArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Play,
} from 'lucide-react-native';
import type { Routine, RoutineDay } from '../../api/routine.api';
import type { WorkoutSessionHistory } from '../../api/session.api';
import { useFontScaleMultiplier, type WeightUnit } from '../../store/settings.store';
import { useThemeColors, useThemeStore } from '../../store/theme.store';
import { triggerHaptic } from '../../utils/haptics';
import { estimateMinutes } from '../workouts/routine.utils';
import { Button } from '../ui/Button';
import {
  formatVolumeByUnit,
  getRelativeDayBadgeLabel,
  type NextScheduledDay,
} from './home.utils';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };
const PREVIEW_LIMIT = 3;

export type SelectedDayState =
  | {
      kind: 'workout';
      routine: Routine;
      day: RoutineDay;
      selectedDow: number;
      todayDow: number;
      isResumingThisDay: boolean;
    }
  | {
      kind: 'completed';
      session: WorkoutSessionHistory;
      selectedDow: number;
      todayDow: number;
      routineName: string | null;
    }
  | {
      kind: 'rest';
      routine: Routine;
      selectedDow: number;
      todayDow: number;
      nextWorkout: NextScheduledDay | null;
    }
  | { kind: 'empty' };

type Props = {
  state: SelectedDayState;
  weightUnit: WeightUnit;
  onStartWorkout: (routine: Routine, day: RoutineDay) => void;
  onOpenRoutine: (routineId: number) => void;
  onJumpToDay: (dow: number) => void;
  onCreateRoutine: () => void;
  onOpenPublicRoutines: () => void;
};

/** Decoración SVG sutil en la esquina superior derecha para día con rutina. */
function WorkoutCornerSvg({ color, opacity }: { color: string; opacity: number }) {
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: -10, right: -10, opacity }}
    >
      <Svg width={132} height={116} viewBox="0 0 132 116" fill="none">
        <Circle cx="104" cy="24" r="56" stroke={color} strokeWidth="1.5" />
        <Circle cx="104" cy="24" r="38" stroke={color} strokeWidth="1.5" strokeDasharray="4 5" />
        <Path
          d="M 52 68 L 108 32"
          stroke={color}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <Rect
          x="44"
          y="56"
          width="9"
          height="24"
          rx="4"
          transform="rotate(-33 44 56)"
          fill={color}
        />
        <Rect
          x="99"
          y="21"
          width="9"
          height="24"
          rx="4"
          transform="rotate(-33 99 21)"
          fill={color}
        />
      </Svg>
    </View>
  );
}

/** Decoración SVG serena para día de descanso. */
function RestCornerSvg({ color, opacity }: { color: string; opacity: number }) {
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: -8, right: -8, opacity }}
    >
      <Svg width={120} height={106} viewBox="0 0 120 106" fill="none">
        <Circle cx="94" cy="22" r="48" stroke={color} strokeWidth="1.5" />
        <Path
          d="M 28 62 Q 48 40 68 58 T 108 48"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <Path
          d="M 38 78 Q 58 58 78 72 T 112 64"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          opacity={0.65}
        />
      </Svg>
    </View>
  );
}

/** Ilustración SVG compacta cuando el usuario aún no tiene rutina activa. */
function EmptyPlanSvg({ accent, fg, border }: { accent: string; fg: string; border: string }) {
  return (
    <Svg width={92} height={74} viewBox="0 0 92 74" fill="none">
      <Circle cx="46" cy="37" r="32" fill={accent} opacity={0.12} />
      <Circle cx="46" cy="37" r="24" stroke={border} strokeWidth="1.5" strokeDasharray="3 4" />
      <Path
        d="M 46 11 A 26 26 0 0 1 70 47"
        stroke={accent}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <Line x1="25" y1="37" x2="67" y2="37" stroke={fg} strokeWidth="3.5" strokeLinecap="round" />
      <Rect x="27" y="27" width="6" height="20" rx="2.5" fill={accent} />
      <Rect x="59" y="27" width="6" height="20" rx="2.5" fill={accent} />
      <Rect x="21" y="31" width="4" height="12" rx="2" fill={fg} opacity={0.8} />
      <Rect x="67" y="31" width="4" height="12" rx="2" fill={fg} opacity={0.8} />
    </Svg>
  );
}

export function SelectedDayCard({
  state,
  weightUnit,
  onStartWorkout,
  onOpenRoutine,
  onJumpToDay,
  onCreateRoutine,
  onOpenPublicRoutines,
}: Props) {
  const c = useThemeColors();
  const mode = useThemeStore((s) => s.mode);
  const fontScale = useFontScaleMultiplier();

  const [expandedDayId, setExpandedDayId] = useState<number | null>(null);
  const decorativeOpacity = mode === 'dark' ? 0.16 : 0.11;

  // ── Estado 4: Sin rutina activa ──────────────────────────────────────────
  if (state.kind === 'empty') {
    return (
      <View
        style={{ borderRadius: 24 }}
        className="overflow-hidden border border-border bg-card p-5 dark:border-dark-border dark:bg-dark-card"
      >
        <View className="items-center gap-3 py-1">
          <EmptyPlanSvg accent={c.accent} fg={c.textPrimary} border={c.border} />
          <View className="items-center gap-1.5">
            <Text
              style={{ fontSize: Math.round(21 * fontScale) }}
              className="text-center font-extrabold tracking-tight text-primary dark:text-dark-primary"
            >
              Diseña tu semana
            </Text>
            <Text
              style={{ fontSize: Math.round(14 * fontScale) }}
              className="max-w-[280px] text-center leading-5 text-secondary dark:text-dark-secondary"
            >
              Crea una rutina a tu medida o adopta un plan listo de nuestros coaches.
            </Text>
          </View>
        </View>

        <View className="mt-5 gap-2.5">
          <Button
            title="Crear rutina"
            haptic
            onPress={onCreateRoutine}
            className="min-h-[52px]"
          />
          <Button
            title="Planes de coaches"
            variant="secondary"
            haptic
            onPress={onOpenPublicRoutines}
            className="min-h-[50px]"
          />
        </View>
      </View>
    );
  }

  // ── Estado 2: Día ya completado esta semana ──────────────────────────────
  if (state.kind === 'completed') {
    const { session, selectedDow, todayDow, routineName } = state;
    const badgeLabel = getRelativeDayBadgeLabel(selectedDow, todayDow);
    const durationText =
      session.duration_minutes != null && session.duration_minutes > 0
        ? `${Math.round(session.duration_minutes)} min`
        : '—';
    const volumeText =
      session.total_volume_kg > 0
        ? formatVolumeByUnit(session.total_volume_kg, weightUnit)
        : '—';

    return (
      <View
        style={{ borderRadius: 24 }}
        className="overflow-hidden border border-success/35 bg-card p-5 dark:bg-dark-card"
      >
        <RestCornerSvg color={c.success} opacity={decorativeOpacity} />

        <View className="gap-4">
          <View className="flex-row items-center gap-2.5">
            <View className="h-10 w-10 items-center justify-center rounded-2xl bg-success/15">
              <CheckCircle2 size={21} color={c.success} strokeWidth={2.3} />
            </View>
            <View className="flex-1 gap-0.5">
              <Text
                style={{ letterSpacing: 0.9 }}
                className="text-[11px] font-bold uppercase text-success"
              >
                {badgeLabel} · Completado
              </Text>
              <Text
                numberOfLines={1}
                style={{ fontSize: Math.round(19 * fontScale) }}
                className="font-extrabold tracking-tight text-primary dark:text-dark-primary"
              >
                {session.day_name || routineName || 'Entrenamiento completado'}
              </Text>
            </View>
          </View>

          <View className="flex-row gap-3">
            <View className="flex-1 gap-1 rounded-2xl border border-border bg-background px-3.5 py-3 dark:border-dark-border dark:bg-dark-background">
              <View className="flex-row items-center gap-1.5">
                <Clock size={13} color={c.textSecondary} />
                <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">
                  Duración
                </Text>
              </View>
              <Text
                style={TAB_NUM}
                className="text-lg font-extrabold text-primary dark:text-dark-primary"
              >
                {durationText}
              </Text>
            </View>

            <View className="flex-1 gap-1 rounded-2xl border border-border bg-background px-3.5 py-3 dark:border-dark-border dark:bg-dark-background">
              <View className="flex-row items-center gap-1.5">
                <Dumbbell size={13} color={c.textSecondary} />
                <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">
                  Volumen
                </Text>
              </View>
              <Text
                style={TAB_NUM}
                className="text-lg font-extrabold text-primary dark:text-dark-primary"
              >
                {volumeText}
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  }

  // ── Estado 3: Día de descanso ────────────────────────────────────────────
  if (state.kind === 'rest') {
    const { selectedDow, todayDow, nextWorkout } = state;
    const badgeLabel = getRelativeDayBadgeLabel(selectedDow, todayDow);

    return (
      <View
        style={{ borderRadius: 24 }}
        className="overflow-hidden border border-border bg-card p-5 dark:border-dark-border dark:bg-dark-card"
      >
        <RestCornerSvg color={c.accent} opacity={decorativeOpacity} />

        <View className="gap-3.5">
          <View className="gap-1">
            <Text
              style={{ letterSpacing: 1 }}
              className="text-[11px] font-bold uppercase text-secondary dark:text-dark-secondary"
            >
              {badgeLabel} · Recuperación
            </Text>
            <Text
              style={{ fontSize: Math.round(22 * fontScale) }}
              className="font-extrabold tracking-tight text-primary dark:text-dark-primary"
            >
              Día de descanso
            </Text>
            <Text
              style={{ fontSize: Math.round(14 * fontScale) }}
              className="leading-5 text-secondary dark:text-dark-secondary"
            >
              {nextWorkout
                ? `Tu próximo entrenamiento es ${nextWorkout.label}.`
                : 'Aprovecha para recuperar energía, hidratarte y dormir bien.'}
            </Text>
          </View>

          {nextWorkout ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                triggerHaptic('selection');
                onJumpToDay(nextWorkout.dow);
              }}
              className="min-h-[46px] flex-row items-center justify-center gap-2 self-start rounded-xl border border-accent/35 bg-accent/10 px-4 active:opacity-80 dark:border-dark-accent/40 dark:bg-dark-accent/15"
            >
              <CalendarArrowUp size={16} color={c.accent} />
              <Text className="text-sm font-bold text-accent dark:text-dark-accent">
                Ir al próximo día
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  }

  // ── Estado 1: Día con rutina asignada ────────────────────────────────────
  const { routine, day, selectedDow, todayDow, isResumingThisDay } = state;
  const sortedExercises = [...day.exercises].sort((a, b) => a.order_index - b.order_index);
  const estimatedMin = Math.max(15, estimateMinutes(sortedExercises));
  const isExpanded = expandedDayId === day.id;
  const hasMore = sortedExercises.length > PREVIEW_LIMIT;
  const visibleExercises = isExpanded
    ? sortedExercises
    : sortedExercises.slice(0, PREVIEW_LIMIT);

  const badgeLabel = getRelativeDayBadgeLabel(selectedDow, todayDow);
  const isToday = selectedDow === todayDow;
  const ctaTitle = isResumingThisDay
    ? 'Continuar entrenamiento'
    : isToday
      ? 'Comenzar entrenamiento'
      : 'Entrenar este día';

  return (
    <View
      style={{ borderRadius: 24 }}
      className="overflow-hidden border border-border bg-card p-5 dark:border-dark-border dark:bg-dark-card"
    >
      <WorkoutCornerSvg color={c.accent} opacity={decorativeOpacity} />

      {/* Encabezado del día */}
      <View className="gap-1.5">
        <View className="flex-row items-center gap-2 pr-12">
          <View className="rounded-full bg-accent/15 px-2.5 py-0.5 dark:bg-dark-accent/20">
            <Text
              style={{ letterSpacing: 0.8 }}
              className="text-[11px] font-extrabold uppercase text-accent dark:text-dark-accent"
            >
              {badgeLabel}
            </Text>
          </View>
          <Text
            numberOfLines={1}
            className="flex-1 text-xs font-semibold text-secondary dark:text-dark-secondary"
          >
            {routine.name}
          </Text>
        </View>

        <Text
          numberOfLines={2}
          style={{ fontSize: Math.round(23 * fontScale), lineHeight: Math.round(28 * fontScale) }}
          className="pr-8 font-extrabold tracking-tight text-primary dark:text-dark-primary"
        >
          {day.name}
        </Text>

        <Text
          style={TAB_NUM}
          className="text-xs font-semibold text-secondary dark:text-dark-secondary"
        >
          {sortedExercises.length}{' '}
          {sortedExercises.length === 1 ? 'ejercicio' : 'ejercicios'} · ~{estimatedMin} min
        </Text>
      </View>

      {/* Lista desplegable de ejercicios */}
      {visibleExercises.length > 0 ? (
        <View className="mt-4 overflow-hidden rounded-2xl border border-border/80 bg-background/70 dark:border-dark-border/80 dark:bg-dark-background/70">
          {visibleExercises.map((ex, idx) => (
            <View
              key={ex.id}
              className={`min-h-[44px] flex-row items-center justify-between gap-3 px-3.5 py-2.5 ${
                idx > 0 ? 'border-t border-border/70 dark:border-dark-border/70' : ''
              }`}
            >
              <Text
                numberOfLines={1}
                className="flex-1 text-sm font-semibold text-primary dark:text-dark-primary"
              >
                {ex.exercise.name}
              </Text>
              <Text
                style={TAB_NUM}
                className="text-xs font-bold text-secondary dark:text-dark-secondary"
              >
                {ex.sets} × {ex.reps_range}
              </Text>
            </View>
          ))}

          {hasMore ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                triggerHaptic('selection');
                setExpandedDayId(isExpanded ? null : day.id);
              }}
              className="min-h-[40px] flex-row items-center justify-center gap-1.5 border-t border-border/70 bg-card/60 px-3 active:opacity-75 dark:border-dark-border/70 dark:bg-dark-card/60"
            >
              <Text className="text-xs font-bold text-accent dark:text-dark-accent">
                {isExpanded ? 'Ocultar' : `Ver todos (${sortedExercises.length})`}
              </Text>
              {isExpanded ? (
                <ChevronUp size={15} color={c.accent} />
              ) : (
                <ChevronDown size={15} color={c.accent} />
              )}
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {/* Acción principal + enlace discreto a la rutina */}
      <View className="mt-5 gap-2.5">
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            triggerHaptic('light');
            onStartWorkout(routine, day);
          }}
          className="min-h-[54px] flex-row items-center justify-center gap-2 rounded-2xl bg-accent px-5 active:scale-[0.98] active:opacity-90 dark:bg-dark-accent"
        >
          <Play size={17} color={c.accentForeground} fill={c.accentForeground} />
          <Text
            style={{ color: c.accentForeground }}
            className="text-base font-bold tracking-tight"
          >
            {ctaTitle}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            triggerHaptic('selection');
            onOpenRoutine(routine.id);
          }}
          className="min-h-[36px] items-center justify-center self-center px-3 active:opacity-70"
        >
          <Text className="text-xs font-bold text-secondary dark:text-dark-secondary">
            Ver rutina completa
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
