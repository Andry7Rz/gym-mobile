import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Pressable,
  RefreshControl,
  Switch,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ChevronRight,
  LogOut,
  Moon,
  Pencil,
  ShieldCheck,
  Sun,
} from 'lucide-react-native';
import { extractApiErrorMessage } from '../../src/api/client';
import { useMyProfile, useUpdateMyProfile } from '../../src/api/profile.api';
import { AvatarPickerModal } from '../../src/components/profile/AvatarPickerModal';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { UserAvatar } from '../../src/components/ui/UserAvatar';
import { useAuthStore } from '../../src/store/auth.store';
import { useThemeColors, useThemeStore } from '../../src/store/theme.store';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

function extractJoinYear(iso?: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return String(parsed.getFullYear());
}

export default function AdminProfileScreen() {
  const themeColors = useThemeColors();
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const logout = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();

  const profileQuery = useMyProfile();
  const updateMutation = useUpdateMyProfile();

  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const profile = profileQuery.data;

  const handleGoBack = useCallback(() => {
    Haptics.selectionAsync().catch(() => undefined);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(admin)');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        handleGoBack();
        return true;
      });
      return () => subscription.remove();
    }, [handleGoBack]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await profileQuery.refetch();
    setRefreshing(false);
  }, [profileQuery]);

  const handleAvatarSelect = (avatarId: string | null) => {
    setModalError(null);
    updateMutation.mutate(
      { avatar_id: avatarId },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          setAvatarModalOpen(false);
        },
        onError: (err) => {
          setModalError(extractApiErrorMessage(err));
        },
      },
    );
  };

  const handleToggleDarkTheme = (enabled: boolean) => {
    Haptics.selectionAsync().catch(() => undefined);
    setMode(enabled ? 'dark' : 'light');
  };

  const handleConfirmLogout = () => {
    Haptics.selectionAsync().catch(() => undefined);
    Alert.alert(
      'Cerrar sesión',
      '¿Seguro que quieres cerrar sesión en este dispositivo?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar sesión',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              queryClient.clear();
              await logout();
              router.replace('/(auth)/welcome');
            })();
          },
        },
      ],
    );
  };

  const joinYear = extractJoinYear(profile?.created_at);
  const isDark = mode === 'dark';

  return (
    <ScreenContainer
      scroll
      className="gap-5 pb-10"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void onRefresh()}
          tintColor={themeColors.accent}
          colors={[themeColors.accent]}
        />
      }
    >
      {/* Cabecera con botón Atrás */}
      <View className="flex-row items-center gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver al panel"
          onPress={handleGoBack}
          className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-card active:opacity-80 dark:border-dark-border dark:bg-dark-card"
        >
          <ArrowLeft size={20} color={themeColors.textPrimary} />
        </Pressable>
        <Text className="text-xl font-bold tracking-tight text-primary dark:text-dark-primary">
          Mi Perfil
        </Text>
      </View>

      {/* Estado de carga */}
      {profileQuery.isLoading && !profile ? (
        <View className="items-center justify-center gap-3 py-16">
          <ActivityIndicator size="large" color={themeColors.accent} />
          <Text className="text-sm text-secondary dark:text-dark-secondary">
            Cargando tu perfil...
          </Text>
        </View>
      ) : null}

      {/* Estado de error */}
      {profileQuery.isError && !profile ? (
        <Card className="gap-3 border-danger/40">
          <Text className="text-sm text-danger">
            {extractApiErrorMessage(profileQuery.error)}
          </Text>
          <Button
            title="Reintentar"
            variant="secondary"
            loading={profileQuery.isRefetching}
            onPress={() => void profileQuery.refetch()}
          />
        </Card>
      ) : null}

      {profile ? (
        <>
          {/* 1. Tarjeta de Identidad */}
          <Card className="items-center gap-3.5 py-6">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cambiar avatar"
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                setModalError(null);
                setAvatarModalOpen(true);
              }}
              className="relative active:scale-95"
            >
              <UserAvatar
                size={84}
                avatarId={profile.avatar_id}
                firstName={profile.first_name}
                lastName={profile.last_name}
              />
              <View className="absolute -bottom-0.5 -right-0.5 h-8 w-8 items-center justify-center rounded-full border-2 border-card bg-accent dark:border-dark-card dark:bg-dark-accent">
                <Pencil size={13} color={themeColors.accentForeground} />
              </View>
            </Pressable>

            <View className="items-center gap-1">
              <Text className="text-center text-2xl font-bold tracking-tight text-primary dark:text-dark-primary">
                {profile.first_name} {profile.last_name}
              </Text>
              <Text className="text-center text-sm text-secondary dark:text-dark-secondary">
                {profile.email}
              </Text>
            </View>

            <View className="flex-row flex-wrap items-center justify-center gap-2">
              <Badge label="Administrador" tone="accent" />
              {joinYear ? (
                <View className="rounded-full border border-border bg-background px-3 py-1 dark:border-dark-border dark:bg-dark-background">
                  <Text
                    style={TAB_NUM}
                    className="text-xs font-semibold text-secondary dark:text-dark-secondary"
                  >
                    Desde {joinYear}
                  </Text>
                </View>
              ) : null}
            </View>
          </Card>

          {/* 2. Permisos */}
          <Card className="flex-row items-center gap-3.5 py-3.5">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
              <ShieldCheck size={19} color={themeColors.accent} />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-sm font-bold text-primary dark:text-dark-primary">
                Control total de GymLab
              </Text>
              <Text className="text-xs leading-4 text-secondary dark:text-dark-secondary">
                Acceso administrativo a cuentas, entrenadores, vínculos y salud del
                sistema.
              </Text>
            </View>
          </Card>

          {/* 3. Preferencias y Cuenta */}
          <View className="gap-3">
            <Text className="text-base font-bold text-primary dark:text-dark-primary">
              Preferencias y Cuenta
            </Text>

            <Card className="overflow-hidden p-0">
              {/* Switch de Tema Claro/Oscuro */}
              <View className="min-h-[60px] flex-row items-center justify-between gap-3 px-4 py-3">
                <View className="flex-1 flex-row items-center gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-xl bg-background dark:bg-dark-background">
                    {isDark ? (
                      <Moon size={18} color={themeColors.accent} />
                    ) : (
                      <Sun size={18} color={themeColors.accent} />
                    )}
                  </View>
                  <View className="flex-1 gap-0.5">
                    <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                      Tema Oscuro
                    </Text>
                    <Text className="text-xs text-secondary dark:text-dark-secondary">
                      {isDark ? 'Modo oscuro activado' : 'Modo claro activado'}
                    </Text>
                  </View>
                </View>

                <Switch
                  value={isDark}
                  onValueChange={handleToggleDarkTheme}
                  trackColor={{
                    false: themeColors.border,
                    true: themeColors.accent,
                  }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {/* Separador */}
              <View className="h-px bg-border dark:bg-dark-border" />

              {/* Cerrar sesión */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar sesión"
                onPress={handleConfirmLogout}
                className="min-h-[58px] flex-row items-center justify-between px-4 py-3.5 active:opacity-75"
              >
                <View className="flex-row items-center gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-xl bg-danger/10">
                    <LogOut size={18} color={themeColors.danger} />
                  </View>
                  <Text className="text-sm font-semibold text-danger">
                    Cerrar sesión
                  </Text>
                </View>
                <ChevronRight size={18} color={themeColors.danger} />
              </Pressable>
            </Card>
          </View>

          <AvatarPickerModal
            visible={avatarModalOpen}
            currentAvatarId={profile.avatar_id}
            firstName={profile.first_name}
            lastName={profile.last_name}
            isSaving={updateMutation.isPending}
            errorMessage={modalError}
            onSelect={handleAvatarSelect}
            onClose={() => {
              if (!updateMutation.isPending) {
                setModalError(null);
                setAvatarModalOpen(false);
              }
            }}
          />
        </>
      ) : null}
    </ScreenContainer>
  );
}
