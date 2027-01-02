import { ReactNode, useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSettingsStore } from '../../store/settings.store';
import { useThemeColors } from '../../store/theme.store';
import { triggerHaptic } from '../../utils/haptics';

type Props = {
  currentStep: number;
  totalSteps: number;
  onBack?: () => void;
  showBack?: boolean;
  rightAction?: ReactNode;
};

export function OnboardingHeader({
  currentStep,
  totalSteps,
  onBack,
  showBack = true,
  rightAction,
}: Props) {
  const themeColors = useThemeColors();
  const reduceMotion = useSettingsStore((state) => state.reduceMotion);
  const clampedStep = Math.max(1, Math.min(currentStep, totalSteps));
  const targetRatio = totalSteps > 0 ? clampedStep / totalSteps : 0;

  const progress = useSharedValue(targetRatio);

  useEffect(() => {
    progress.value = withTiming(targetRatio, {
      duration: reduceMotion ? 0 : 280,
      easing: Easing.out(Easing.cubic),
    });
  }, [progress, reduceMotion, targetRatio]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progress.value * 100)}%`,
  }));

  const handleBack = () => {
    triggerHaptic('selection');
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(auth)/welcome');
    }
  };

  return (
    <View className="gap-3.5 pb-2">
      <View className="flex-row items-center justify-between">
        {showBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            onPress={handleBack}
            className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-card active:opacity-80 dark:border-dark-border dark:bg-dark-card"
          >
            <ArrowLeft size={20} color={themeColors.textPrimary} />
          </Pressable>
        ) : (
          <View className="h-12 w-12" />
        )}

        <Text
          className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          Paso {clampedStep} de {totalSteps}
        </Text>

        {rightAction ? rightAction : <View className="h-12 w-12" />}
      </View>

      <View className="h-1.5 w-full overflow-hidden rounded-full bg-border dark:bg-dark-border">
        <Animated.View
          className="h-full rounded-full bg-accent dark:bg-dark-accent"
          style={barStyle}
        />
      </View>
    </View>
  );
}
