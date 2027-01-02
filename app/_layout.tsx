import '../global.css';

import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from '../src/store/auth.store';
import { useSettingsStore } from '../src/store/settings.store';
import { useThemeColors, useThemeVars } from '../src/store/theme.store';
import { hasCompletedProfile } from '../src/types/auth.types';
import {
  attachQueryCachePersistence,
  hydrateQueryCache,
} from '../src/utils/cacheManager';

const KEEP_AWAKE_TAG = 'gymlab-user-preference';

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
        defaultOptions: {
          queries: {
            retry: 1,
            staleTime: 5 * 60_000,
            gcTime: 30 * 60_000,
          },
        },
      }),
  );

  const mode = useSettingsStore((state) => state.themeMode);
  const reduceMotion = useSettingsStore((state) => state.reduceMotion);
  const keepScreenAwake = useSettingsStore((state) => state.keepScreenAwake);
  const hydrateSettings = useSettingsStore((state) => state.hydrateSettings);
  const hydrateSession = useAuthStore((state) => state.hydrateSession);
  const themeColors = useThemeColors();
  const themeVars = useThemeVars();
  const { setColorScheme } = useColorScheme();

  useEffect(() => {
    void hydrateSettings();
    void hydrateSession();
    void hydrateQueryCache(queryClient);
    const unsubscribe = attachQueryCachePersistence(queryClient);
    return () => unsubscribe();
  }, [hydrateSession, hydrateSettings, queryClient]);

  useEffect(() => {
    setColorScheme(mode);
  }, [mode, setColorScheme]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (keepScreenAwake) {
      activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => undefined);
    } else {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => undefined);
    }
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => undefined);
    };
  }, [keepScreenAwake]);

  return (
    <SafeAreaProvider>
      <View
        style={[{ flex: 1, backgroundColor: themeColors.background }, themeVars]}
      >
        <QueryClientProvider client={queryClient}>
          <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
          <NavigationGuard />
          <Stack
            screenOptions={{
              headerShown: false,
              animation: reduceMotion ? 'none' : 'fade',
              contentStyle: { backgroundColor: themeColors.background },
            }}
          />
        </QueryClientProvider>
      </View>
    </SafeAreaProvider>
  );
}
