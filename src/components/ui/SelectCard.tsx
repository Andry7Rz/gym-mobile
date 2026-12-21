import { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Check } from 'lucide-react-native';
import { useThemeColors } from '../../store/theme.store';

type Props = {
  title: string;
  description?: string;
  icon?: ReactNode;
  selected: boolean;
  onPress: () => void;
  haptic?: boolean;
  className?: string;
};

export function SelectCard({
  title,
  description,
  icon,
  selected,
  onPress,
  haptic = true,
  className = '',
}: Props) {
  const themeColors = useThemeColors();

  const handlePress = () => {
    if (haptic) {
      Haptics.selectionAsync().catch(() => undefined);
    }
    onPress();
  };

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={handlePress}
      className={`flex-row items-center gap-4 rounded-2xl border-[1.5px] p-4 active:opacity-90 ${
        selected
          ? 'border-accent bg-accent/10 dark:border-dark-accent dark:bg-dark-accent/15'
          : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
      } ${className}`}
    >
      {icon ? (
        <View
          className={`h-12 w-12 items-center justify-center rounded-xl ${
            selected
              ? 'bg-accent/15 dark:bg-dark-accent/20'
              : 'bg-background dark:bg-dark-background'
          }`}
        >
          {icon}
        </View>
      ) : null}

      <View className="flex-1 gap-0.5">
        <Text
          className={`text-base font-semibold tracking-tight ${
            selected
              ? 'text-accent dark:text-dark-accent'
              : 'text-primary dark:text-dark-primary'
          }`}
        >
          {title}
        </Text>
        {description ? (
          <Text className="text-sm leading-5 text-secondary dark:text-dark-secondary">
            {description}
          </Text>
        ) : null}
      </View>

      <View
        className={`h-6 w-6 items-center justify-center rounded-full border-[1.5px] ${
          selected
            ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
            : 'border-border bg-transparent dark:border-dark-border'
        }`}
      >
        {selected ? <Check size={14} strokeWidth={3} color={themeColors.accentForeground} /> : null}
      </View>
    </Pressable>
  );
}
