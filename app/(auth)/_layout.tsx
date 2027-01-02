import { Stack } from 'expo-router';
import { useSettingsStore } from '../../src/store/settings.store';
import { useThemeColors } from '../../src/store/theme.store';

export const unstable_settings = {
  anchor: 'welcome',
};

export default function AuthLayout() {
  const themeColors = useThemeColors();
  const reduceMotion = useSettingsStore((state) => state.reduceMotion);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reduceMotion ? 'none' : 'slide_from_right',
        contentStyle: { backgroundColor: themeColors.background },
      }}
    >
      <Stack.Screen
        name="welcome"
        options={{ animation: reduceMotion ? 'none' : 'fade' }}
      />
      <Stack.Screen name="login" />
      <Stack.Screen name="recover-password" />
      <Stack.Screen name="register" />
      <Stack.Screen name="complete-profile" />
    </Stack>
  );
}
