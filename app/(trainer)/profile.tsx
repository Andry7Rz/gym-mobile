import { ReactNode, useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Award,
  Briefcase,
  ChevronRight,
  CircleDot,
  FileText,
  LogOut,
  Moon,
  Pencil,
  Phone,
  Sun,
} from 'lucide-react-native';
import { extractApiErrorMessage } from '../../src/api/client';
import {
  UpdateMyProfilePayload,
  useMyProfile,
  useUpdateMyProfile,
} from '../../src/api/profile.api';
import {
  translateSpecialty,
  translateTrainerStatus,
} from '../../src/api/trainer.api';
import { AvatarPickerModal } from '../../src/components/profile/AvatarPickerModal';
import { EditTrainerProfileModal } from '../../src/components/profile/EditTrainerProfileModal';
import { InviteCodeCard } from '../../src/components/trainer/InviteCodeCard';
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

function InfoTile({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <View className="flex-1 gap-2 rounded-2xl border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card">
      <View className="flex-row items-center gap-1.5">
        {icon}
        <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
          {label}
        </Text>
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={TAB_NUM}
        className="text-base font-bold text-primary dark:text-dark-primary"
      >
        {value}
      </Text>
    </View>
  );
}

export default function TrainerProfileScreen() {
  const themeColors = useThemeColors();
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const logout = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();

  const profileQuery = useMyProfile();
  const updateMutation = useUpdateMyProfile();

  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const profile = profileQuery.data;
  const tp = profile?.trainer_profile ?? null;

  const handleGoBack = useCallback(() => {
    Haptics.selectionAsync().catch(() => undefined);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(trainer)');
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

  const handleEditSubmit = (payload: UpdateMyProfilePayload) => {
    setModalError(null);
    updateMutation.mutate(payload, {
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
          () => undefined,
        );
        setEditModalOpen(false);
      },
      onError: (err) => {
        setModalError(extractApiErrorMessage(err));
      },
    });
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
  const statusInfo = translateTrainerStatus(tp?.status);
  const expYears = tp?.experience_years ?? tp?.years_experience ?? null;
  const bioText = tp?.bio ?? tp?.biography ?? null;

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
          accessibilityLabel="Volver"
          onPress={handleGoBack}
          className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-card active:opacity-80 dark:border-dark-border dark:bg-dark-card"
        >
          <ArrowLeft size={20} color={themeColors.textPrimary} />
        </Pressable>
        <Text className="text-xl font-bold tracking-tight text-primary dark:text-dark-primary">
          Mi Perfil
        </Text>
      </View>

      {/* Estado de carga inicial */}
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
          {/* 1. Tarjeta Hero de Identidad */}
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
              <Badge label="Entrenador" tone="accent" />
              <Badge
                label={statusInfo.label}
                tone={statusInfo.available ? 'success' : 'warning'}
              />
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

          {/* 2. Código de invitación */}
          <InviteCodeCard inviteCode={tp?.invite_code} compact />

          {/* 3. Perfil profesional editable */}
          <View className="gap-3">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-bold text-primary dark:text-dark-primary">
                Perfil profesional
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Editar perfil profesional"
                onPress={() => {
                  Haptics.selectionAsync().catch(() => undefined);
                  setModalError(null);
                  setEditModalOpen(true);
                }}
                className="min-h-[38px] flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
              >
                <Pencil size={13} color={themeColors.accent} />
                <Text className="text-xs font-semibold text-accent dark:text-dark-accent">
                  Editar
                </Text>
              </Pressable>
            </View>

            <View className="gap-3">
              <View className="flex-row gap-3">
                <InfoTile
                  label="Especialidad"
                  value={translateSpecialty(tp?.specialty)}
                  icon={<Briefcase size={14} color={themeColors.accent} />}
                />
                <InfoTile
                  label="Experiencia"
                  value={
                    expYears != null
                      ? `${expYears} ${expYears === 1 ? 'año' : 'años'}`
                      : '—'
                  }
                  icon={<Award size={14} color={themeColors.accent} />}
                />
              </View>
              <View className="flex-row gap-3">
                <InfoTile
                  label="Teléfono"
                  value={tp?.phone || '—'}
                  icon={<Phone size={14} color={themeColors.accent} />}
                />
                <InfoTile
                  label="Estado"
                  value={statusInfo.label}
                  icon={<CircleDot size={14} color={themeColors.accent} />}
                />
              </View>
            </View>

            <Card className="gap-2 p-4">
              <View className="flex-row items-center gap-1.5">
                <FileText size={14} color={themeColors.accent} />
                <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                  Biografía
                </Text>
              </View>
              <Text className="text-sm leading-5 text-primary dark:text-dark-primary">
                {bioText && bioText.trim().length > 0
                  ? bioText.trim()
                  : 'Añade una breve descripción sobre tu metodología y experiencia para que tus futuros alumnos te conozcan.'}
              </Text>
            </Card>
          </View>

          {/* 4. Preferencias y Cuenta */}
          <View className="gap-3">
            <Text className="text-base font-bold text-primary dark:text-dark-primary">
              Preferencias y Cuenta
            </Text>

            <Card className="overflow-hidden p-0">
              {/* Selector de tema */}
              <View className="flex-row items-center justify-between gap-3 px-4 py-3.5">
                <View className="flex-row items-center gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-xl bg-background dark:bg-dark-background">
                    {mode === 'dark' ? (
                      <Moon size={18} color={themeColors.accent} />
                    ) : (
                      <Sun size={18} color={themeColors.accent} />
                    )}
                  </View>
                  <View className="gap-0.5">
                    <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                      Tema
                    </Text>
                    <Text className="text-xs text-secondary dark:text-dark-secondary">
                      {mode === 'dark' ? 'Oscuro' : 'Claro'}
                    </Text>
                  </View>
                </View>

                <View className="flex-row rounded-xl border border-border bg-background p-1 dark:border-dark-border dark:bg-dark-background">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Activar tema claro"
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => undefined);
                      setMode('light');
                    }}
                    className={`min-h-[36px] flex-row items-center gap-1.5 rounded-lg px-3 ${
                      mode === 'light' ? 'bg-accent dark:bg-dark-accent' : ''
                    }`}
                  >
                    <Sun
                      size={14}
                      color={
                        mode === 'light'
                          ? themeColors.accentForeground
                          : themeColors.textSecondary
                      }
                    />
                    <Text
                      style={
                        mode === 'light'
                          ? { color: themeColors.accentForeground }
                          : undefined
                      }
                      className={`text-xs font-semibold ${
                        mode === 'light'
                          ? ''
                          : 'text-secondary dark:text-dark-secondary'
                      }`}
                    >
                      Claro
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Activar tema oscuro"
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => undefined);
                      setMode('dark');
                    }}
                    className={`min-h-[36px] flex-row items-center gap-1.5 rounded-lg px-3 ${
                      mode === 'dark' ? 'bg-accent dark:bg-dark-accent' : ''
                    }`}
                  >
                    <Moon
                      size={14}
                      color={
                        mode === 'dark'
                          ? themeColors.accentForeground
                          : themeColors.textSecondary
                      }
                    />
                    <Text
                      style={
                        mode === 'dark'
                          ? { color: themeColors.accentForeground }
                          : undefined
                      }
                      className={`text-xs font-semibold ${
                        mode === 'dark'
                          ? ''
                          : 'text-secondary dark:text-dark-secondary'
                      }`}
                    >
                      Oscuro
                    </Text>
                  </Pressable>
                </View>
              </View>

              <View className="h-[1px] bg-border dark:bg-dark-border" />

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

          {/* Modales */}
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

          <EditTrainerProfileModal
            visible={editModalOpen}
            profile={profile}
            isSaving={updateMutation.isPending}
            errorMessage={modalError}
            onSubmitPayload={handleEditSubmit}
            onClose={() => {
              if (!updateMutation.isPending) {
                setModalError(null);
                setEditModalOpen(false);
              }
            }}
          />
        </>
      ) : null}
    </ScreenContainer>
  );
}
