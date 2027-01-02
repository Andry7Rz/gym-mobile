import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Flame } from 'lucide-react-native';
import {
  useFontScaleMultiplier,
  useSettingsStore,
  type WeightUnit,
} from '../../store/settings.store';
import { useThemeColors } from '../../store/theme.store';
import { triggerHaptic } from '../../utils/haptics';
import { formatVolumeByUnit } from './home.utils';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type RingProps = {
  completed: number;
  target: number;
  size?: number;
  strokeWidth?: number;
};

function AnimatedProgressRing({
  completed,
  target,
  size = 98,
  strokeWidth = 9,
}: RingProps) {
  const c = useThemeColors();
  const reduceMotion = useSettingsStore((s) => s.reduceMotion);

  const safeTarget = Math.max(1, target);
  const ratio = Math.max(0, Math.min(1, completed / safeTarget));
  const pct = Math.round(ratio * 100);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  const animatedRatio = useSharedValue(reduceMotion ? ratio : 0);

  useEffect(() => {
    if (reduceMotion) {
      animatedRatio.value = ratio;
      return;
    }
    animatedRatio.value = withTiming(ratio, {
      duration: 650,
      easing: Easing.out(Easing.cubic),
    });
  }, [animatedRatio, ratio, reduceMotion]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - animatedRatio.value),
  }));

  return (
    <View
      style={{ width: size, height: size }}
      className="items-center justify-center"
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Track de fondo */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={c.border}
          strokeWidth={strokeWidth}
          fill="none"
          opacity={0.75}
        />
        {/* Arco animado en color de acento */}
        <AnimatedCircle
          cx={center}
          cy={center}
          r={radius}
          stroke={c.accent}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={animatedProps}
          fill="none"
          rotation={-90}
          originX={center}
          originY={center}
        />
      </Svg>

      {/* Fracción y porcentaje en el centro */}
      <View className="absolute items-center justify-center">
        <Text
          style={TAB_NUM}
          className="text-xl font-extrabold tracking-tight text-primary dark:text-dark-primary"
        >
          {completed}/{safeTarget}
        </Text>
        <Text
          style={TAB_NUM}
          className="text-[11px] font-bold text-secondary dark:text-dark-secondary"
        >
          {pct}%
        </Text>
      </View>
    </View>
  );
}

type Props = {
  weeklyCompleted: number;
  weeklyTarget: number;
  streakDays: number;
  totalVolumeKg: number;
  totalSessions: number;
  weightUnit: WeightUnit;
  onPressRing: () => void;
};

/**
 * Panel Visual Bento de 2 columnas (misma altura):
 * - Izquierda: Anillo animado SVG de completación semanal.
 * - Derecha: Racha actual + Volumen total (o sesiones totales).
 */
export function HomeProgressBento({
  weeklyCompleted,
  weeklyTarget,
  streakDays,
  totalVolumeKg,
  totalSessions,
  weightUnit,
  onPressRing,
}: Props) {
  const c = useThemeColors();
  const fontScale = useFontScaleMultiplier();

  const safeTarget = Math.max(1, weeklyTarget);
  const remaining = Math.max(0, safeTarget - weeklyCompleted);
  const weeklyHint =
    weeklyCompleted >= safeTarget
      ? '¡Meta cumplida!'
      : weeklyCompleted === 0
        ? 'Empieza tu semana'
        : remaining === 1
          ? '¡A 1 día de lograrla!'
          : `Faltan ${remaining} días`;

  const hasVolume = totalVolumeKg > 0;
  const bottomValue = hasVolume
    ? formatVolumeByUnit(totalVolumeKg, weightUnit, true)
    : String(totalSessions);
  const bottomLabel = hasVolume
    ? 'Volumen total'
    : totalSessions === 1
      ? 'Sesión total'
      : 'Sesiones totales';

  return (
    <View className="flex-row gap-3">
      {/* Tarjeta Izquierda: Anillo Semanal */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Meta semanal: ${weeklyCompleted} de ${safeTarget}. ${weeklyHint}`}
        onPress={() => {
          triggerHaptic('selection');
          onPressRing();
        }}
        style={{ borderRadius: 22 }}
        className="flex-1 items-center justify-between gap-2.5 border border-border bg-card px-3.5 py-4 active:opacity-85 dark:border-dark-border dark:bg-dark-card"
      >
        <AnimatedProgressRing completed={weeklyCompleted} target={safeTarget} />

        <View className="items-center gap-0.5">
          <Text
            style={{ fontSize: Math.round(13 * fontScale) }}
            className="font-bold text-primary dark:text-dark-primary"
          >
            Meta semanal
          </Text>
          <Text
            numberOfLines={1}
            className="text-center text-xs font-medium text-accent dark:text-dark-accent"
          >
            {weeklyHint}
          </Text>
        </View>
      </Pressable>

      {/* Tarjeta Derecha: Racha y Volumen */}
      <View
        style={{ borderRadius: 22 }}
        className="flex-1 justify-between border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card"
      >
        {/* Bloque superior: Racha */}
        <View className="gap-2">
          <View className="flex-row items-center justify-between">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-accent/15 dark:bg-dark-accent/20">
              <Flame size={19} color={c.accent} fill={c.accent} />
            </View>
          </View>
          <View className="gap-0.5">
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[TAB_NUM, { fontSize: Math.round(28 * fontScale) }]}
              className="font-extrabold leading-8 tracking-tight text-primary dark:text-dark-primary"
            >
              {streakDays}
            </Text>
            <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">
              {streakDays === 1 ? 'Día de racha' : 'Días de racha'}
            </Text>
          </View>
        </View>

        {/* Separador sutil */}
        <View className="my-2.5 h-[1px] bg-border dark:bg-dark-border" />

        {/* Bloque inferior: Volumen o Sesiones */}
        <View className="gap-0.5">
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[TAB_NUM, { fontSize: Math.round(18 * fontScale) }]}
            className="font-extrabold tracking-tight text-primary dark:text-dark-primary"
          >
            {bottomValue}
          </Text>
          <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">
            {bottomLabel}
          </Text>
        </View>
      </View>
    </View>
  );
}
