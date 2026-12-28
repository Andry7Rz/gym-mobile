import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useThemeColors } from '../../store/theme.store';
import { formatKg } from '../progress/progress.utils';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

interface WeeklyRhythmCardProps {
  completedDays: number;
  targetDays: number;
  streakDays: number;
  totalVolumeKg: number;
}

const RING_SIZE = 92;
const RING_STROKE = 9;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function WeeklyRhythmCard({
  completedDays,
  targetDays,
  streakDays,
  totalVolumeKg,
}: WeeklyRhythmCardProps) {
  const c = useThemeColors();
  const safeTarget = Math.max(1, targetDays);
  const safeCompleted = Math.max(0, completedDays);
  const progress = Math.min(1, safeCompleted / safeTarget);
  const percentage = Math.round(progress * 100);
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);
  const remaining = Math.max(0, safeTarget - safeCompleted);

  const statusHeadline =
    safeCompleted >= safeTarget
      ? 'Meta semanal cumplida'
      : safeCompleted > 0
        ? `Te ${remaining === 1 ? 'falta' : 'faltan'} ${remaining} ${
            remaining === 1 ? 'sesión' : 'sesiones'
          }`
        : 'Empieza tu semana hoy';

  const statusSubtext =
    safeCompleted >= safeTarget
      ? 'Excelente constancia esta semana'
      : safeCompleted > 0
        ? `${percentage}% de tu objetivo completado`
        : `Objetivo de ${safeTarget} ${safeTarget === 1 ? 'día' : 'días'} esta semana`;

  return (
    <View
      style={{ borderRadius: 24 }}
      className="gap-5 border border-border bg-card p-6 dark:border-dark-border dark:bg-dark-card"
    >
      {/* Encabezado */}
      <View className="flex-row items-baseline justify-between gap-3">
        <Text className="text-lg font-bold tracking-tight text-primary dark:text-dark-primary">
          Tu semana
        </Text>
        <Text style={TAB_NUM} className="text-sm font-bold text-primary dark:text-dark-primary">
          <Text style={{ color: safeCompleted > 0 ? c.accent : c.textPrimary }}>
            {safeCompleted}
          </Text>
          <Text className="font-semibold text-secondary dark:text-dark-secondary">
            {' '}
            / {safeTarget} {safeTarget === 1 ? 'día' : 'días'}
          </Text>
        </Text>
      </View>

      {/* Anillo circular de progreso + estado */}
      <View className="flex-row items-center gap-5">
        <View
          style={{ width: RING_SIZE, height: RING_SIZE }}
          className="items-center justify-center"
        >
          <Svg width={RING_SIZE} height={RING_SIZE}>
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              stroke={c.border}
              strokeWidth={RING_STROKE}
              fill="none"
            />
            {progress > 0 ? (
              <Circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                stroke={safeCompleted >= safeTarget ? c.success : c.accent}
                strokeWidth={RING_STROKE}
                strokeLinecap="round"
                strokeDasharray={`${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
                strokeDashoffset={strokeDashoffset}
                fill="none"
                transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
              />
            ) : null}
          </Svg>
          <View className="absolute items-center justify-center">
            <Text
              style={TAB_NUM}
              className="text-xl font-extrabold tracking-tight text-primary dark:text-dark-primary"
            >
              {percentage}%
            </Text>
          </View>
        </View>

        <View className="flex-1 gap-1">
          <Text
            style={{ letterSpacing: 1 }}
            className="text-[11px] font-semibold uppercase text-secondary dark:text-dark-secondary"
          >
            Ritmo semanal
          </Text>
          <Text className="text-base font-bold leading-6 text-primary dark:text-dark-primary">
            {statusHeadline}
          </Text>
          <Text
            style={TAB_NUM}
            className="text-xs font-medium text-secondary dark:text-dark-secondary"
          >
            {statusSubtext}
          </Text>
        </View>
      </View>

      {/* 2 métricas grandes respirables */}
      <View className="flex-row items-center border-t border-border/80 pt-5 dark:border-dark-border/80">
        <View className="flex-1 gap-1">
          <Text
            style={{ letterSpacing: 0.9 }}
            className="text-[11px] font-semibold uppercase text-secondary dark:text-dark-secondary"
          >
            Racha actual
          </Text>
          <Text
            style={TAB_NUM}
            className="text-2xl font-extrabold tracking-tight text-primary dark:text-dark-primary"
          >
            {streakDays}{' '}
            <Text className="text-sm font-semibold text-secondary dark:text-dark-secondary">
              {streakDays === 1 ? 'día' : 'días'}
            </Text>
          </Text>
        </View>

        <View className="mx-4 h-10 w-px bg-border dark:bg-dark-border" />

        <View className="flex-1 gap-1">
          <Text
            style={{ letterSpacing: 0.9 }}
            className="text-[11px] font-semibold uppercase text-secondary dark:text-dark-secondary"
          >
            Volumen total
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={TAB_NUM}
            className="text-2xl font-extrabold tracking-tight text-primary dark:text-dark-primary"
          >
            {totalVolumeKg > 0 ? formatKg(totalVolumeKg) : 'Sin registro'}
          </Text>
        </View>
      </View>
    </View>
  );
}
