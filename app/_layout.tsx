import '../global.css';

import { useEffect, useRef, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from '../src/store/auth.store';
import { useThemeColors, useThemeStore } from '../src/store/theme.store';
import { hasCompletedProfile } from '../src/types/auth.types';

function NavigationGuard() {
  const router = useRouter();
  const segments = useSegments();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isLoading = useAuthStore((state) => state.isLoading);
  const lastRedirectRef = useRef<string | null>(null);

  useEffect(() => {
    if (isLoading) return;

    const segmentList: readonly string[] = segments;
    const firstSegment = segmentList[0];
    const secondSegment = segmentList[1];
    const inAuthGroup = firstSegment === '(auth)';
    const onCompleteProfile = inAuthGroup && secondSegment === 'complete-profile';

    let target:
      | '/(auth)/welcome'
      | '/(auth)/complete-profile/specialty'
      | '/(auth)/complete-profile/goal'
      | '/(client)'
      | '/(trainer)'
      | '/(admin)'
      | null = null;

    if (!isAuthenticated || !user) {
      if (!inAuthGroup || onCompleteProfile) {
        target = '/(auth)/welcome';
      }
    } else if (!hasCompletedProfile(user)) {
      if (!onCompleteProfile) {
        target =
          user.role_code === 'TRN'
            ? '/(auth)/complete-profile/specialty'
            : '/(auth)/complete-profile/goal';
      }
    } else if (user.role_code === 'ADM') {
      // El admin puede abrir el Routine Studio (y el detalle de ejercicio) del grupo (client)
      // para crear planes oficiales; el resto del grupo (client) lo devuelve al panel.
      const adminAllowedClientRoute =
        firstSegment === '(client)' &&
        (secondSegment === 'routine-studio' || secondSegment === 'exercise');
      if (firstSegment !== '(admin)' && !adminAllowedClientRoute) {
        target = '/(admin)';
      }
    } else if (user.role_code === 'CLI') {
      if (firstSegment !== '(client)') {
        target = '/(client)';
      }
    } else if (firstSegment !== '(trainer)') {
      target = '/(trainer)';
    }

    if (!target) {
      lastRedirectRef.current = null;
      return;
    }

    if (lastRedirectRef.current !== target) {
      lastRedirectRef.current = target;
      router.replace(target);
    }
  }, [isAuthenticated, isLoading, router, segments, user]);

  return null;
}

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
      }),
  );

  const mode = useThemeStore((state) => state.mode);
  const hydrateTheme = useThemeStore((state) => state.hydrateTheme);
  const hydrateSession = useAuthStore((state) => state.hydrateSession);
  const themeColors = useThemeColors();
  const { setColorScheme } = useColorScheme();

  useEffect(() => {
    void hydrateTheme();
    void hydrateSession();
  }, [hydrateSession, hydrateTheme]);

  useEffect(() => {
    setColorScheme(mode);
  }, [mode, setColorScheme]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        <NavigationGuard />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            contentStyle: { backgroundColor: themeColors.background },
          }}
        />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
