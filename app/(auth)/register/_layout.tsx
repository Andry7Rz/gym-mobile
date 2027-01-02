import { Stack } from 'expo-router';
import { useSettingsStore } from '../../../src/store/settings.store';
import { useThemeColors } from '../../../src/store/theme.store';

export default function RegisterLayout() {
  const themeColors = useThemeColors();
  const reduceMotion = useSettingsStore((state) => state.reduceMotion);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reduceMotion ? 'none' : 'slide_from_right',
        contentStyle: { backgroundColor: themeColors.background },
      }}
    />
  );
}
