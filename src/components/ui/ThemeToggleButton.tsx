import { Pressable } from 'react-native';
import { Moon, Sun } from 'lucide-react-native';
import { useThemeColors, useThemeStore } from '../../store/theme.store';

export function ThemeToggleButton() {
  const mode = useThemeStore((state) => state.mode);
  const toggleMode = useThemeStore((state) => state.toggleMode);
  const themeColors = useThemeColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={mode === 'light' ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro'}
      onPress={toggleMode}
      className="h-12 w-12 items-center justify-center rounded-lg border border-border bg-card active:opacity-80 dark:border-dark-border dark:bg-dark-card"
    >
      {mode === 'light' ? (
        <Moon size={20} color={themeColors.textPrimary} />
      ) : (
        <Sun size={20} color={themeColors.textPrimary} />
      )}
    </Pressable>
  );
}
