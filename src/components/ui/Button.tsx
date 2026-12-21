import { ActivityIndicator, Pressable, PressableProps, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useThemeColors } from '../../store/theme.store';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

type Props = Omit<PressableProps, 'children'> & {
  title: string;
  variant?: Variant;
  loading?: boolean;
  haptic?: boolean;
  className?: string;
};

const containerStyles: Record<Variant, string> = {
  primary: 'bg-accent dark:bg-dark-accent',
  secondary:
    'bg-card dark:bg-dark-card border border-border dark:border-dark-border',
  danger: 'bg-danger',
  ghost: 'bg-transparent',
};

const textStyles: Record<Variant, string> = {
  primary: 'text-white dark:text-dark-background',
  secondary: 'text-primary dark:text-dark-primary',
  danger: 'text-white',
  ghost: 'text-accent dark:text-dark-accent',
};

export function Button({
  title,
  variant = 'primary',
  loading = false,
  haptic = false,
  disabled,
  onPress,
  className = '',
  ...rest
}: Props) {
  const themeColors = useThemeColors();
  const isDisabled = disabled || loading;

  const spinnerColor =
    variant === 'primary'
      ? themeColors.accentForeground
      : variant === 'danger'
        ? '#FFFFFF'
        : variant === 'ghost'
          ? themeColors.accent
          : themeColors.textPrimary;

  const handlePress: PressableProps['onPress'] = (event) => {
    if (haptic) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }
    onPress?.(event);
  };

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={handlePress}
      className={`min-h-[52px] flex-row items-center justify-center rounded-xl px-5 active:opacity-85 ${containerStyles[variant]} ${isDisabled ? 'opacity-50' : ''} ${className}`}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={spinnerColor} />
      ) : (
        <View className="flex-row items-center gap-2">
          <Text className={`text-base font-semibold tracking-tight ${textStyles[variant]}`}>
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
