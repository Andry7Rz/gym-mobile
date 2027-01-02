import { ActivityIndicator, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { ScreenContainer } from '../src/components/ui/ScreenContainer';
import { useAuthStore } from '../src/store/auth.store';
import { useThemeColors } from '../src/store/theme.store';
import { hasCompletedProfile } from '../src/types/auth.types';

export default function IndexScreen() {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isLoading = useAuthStore((state) => state.isLoading);
  const themeColors = useThemeColors();

  if (isLoading) {
    return (
      <ScreenContainer>
        <View className="flex-1 items-center justify-center gap-3">
          <ActivityIndicator size="large" color={themeColors.accent} />
          <Text className="text-sm text-secondary dark:text-dark-secondary">
            Cargando sesión...
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/welcome" />;
  }

  if (!hasCompletedProfile(user)) {
    return (
      <Redirect
        href={
          user.role_code === 'TRN'
            ? '/(auth)/complete-profile/specialty'
            : '/(auth)/complete-profile/goal'
        }
      />
    );
  }

  if (user.role_code === 'ADM') {
    return <Redirect href="/(admin)" />;
  }

  if (user.role_code === 'CLI') {
    return <Redirect href="/(client)" />;
  }

  return <Redirect href="/(trainer)" />;
}
