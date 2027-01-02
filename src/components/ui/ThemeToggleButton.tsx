import { Pressable } from 'react-native';
import { Moon, Sun } from 'lucide-react-native';
import { useThemeColors, useThemeStore } from '../../store/theme.store';
import { triggerHaptic } from '../../utils/haptics';

export function ThemeToggleButton() {
  const mode = useThemeStore((state) => state.mode);
  const toggleMode = useThemeStore((state) => state.toggleMode);
  const themeColors = useThemeColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        mode === 'light' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'
      }
      hitSlop={6}
      onPress={() => {
        triggerHaptic('selection');
        toggleMode();
      }}
      className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card active:scale-95 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
    >
      {mode === 'light' ? (
        <Moon size={19} color={themeColors.textPrimary} strokeWidth={2} />
      ) : (
        <Sun size={19} color={themeColors.textPrimary} strokeWidth={2} />
      )}
    </Pressable>
  );
}
