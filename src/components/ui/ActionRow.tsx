import { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronRight } from 'lucide-react-native';
import { useThemeColors } from '../../store/theme.store';

type Props = {
  icon: ReactNode;
  title: string;
  description?: string;
  onPress?: () => void;
  trailing?: ReactNode;
};

/** Fila táctil tipo tarjeta (acciones rápidas, ajustes, listas). */
export function ActionRow({ icon, title, description, onPress, trailing }: Props) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        Haptics.selectionAsync().catch(() => undefined);
        onPress?.();
      }}
      className="min-h-[64px] flex-row items-center gap-3 rounded-2xl border border-border bg-card p-3.5 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
    >
      <View className="h-11 w-11 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
        {icon}
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="text-base font-semibold text-primary dark:text-dark-primary">{title}</Text>
        {description ? (
          <Text className="text-sm text-secondary dark:text-dark-secondary">{description}</Text>
        ) : null}
      </View>
      {trailing ?? <ChevronRight size={20} color={c.textSecondary} />}
    </Pressable>
  );
}
