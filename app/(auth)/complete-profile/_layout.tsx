import { Stack } from 'expo-router';
import { useThemeColors } from '../../../src/store/theme.store';

export default function CompleteProfileLayout() {
  const themeColors = useThemeColors();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: themeColors.background },
      }}
    />
  );
}
