import { ReactNode, useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Award,
  Calendar,
  ChevronRight,
  LogOut,
  Moon,
  Pencil,
  Ruler,
  Scale,
  Sun,
  Target,
  Users,
} from 'lucide-react-native';
import { extractApiErrorMessage } from '../../src/api/client';
import {
  UpdateMyProfilePayload,
  useMyProfile,
  useUpdateMyProfile,
} from '../../src/api/profile.api';
import { AvatarPickerModal } from '../../src/components/profile/AvatarPickerModal';
import { EditProfileModal } from '../../src/components/profile/EditProfileModal';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { UserAvatar } from '../../src/components/ui/UserAvatar';
import { useAuthStore } from '../../src/store/auth.store';
import { useThemeColors, useThemeStore } from '../../src/store/theme.store';
import { RoleCode } from '../../src/types/auth.types';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

const ROLE_LABELS: Record<RoleCode, string> = {
  CLI: 'Cliente',
  TRN: 'Entrenador',
  ADM: 'Administrador',
};

const GOAL_LABELS: Record<string, string> = {
  HYPERTROPHY: 'Hipertrofia',
  STRENGTH: 'Fuerza',
  FAT_LOSS: 'Pérdida de grasa',
  HEALTH: 'Salud',
};

const LEVEL_LABELS: Record<string, string> = {
  BEGINNER: 'Principiante',
  INTERMEDIATE: 'Intermedio',
  ADVANCED: 'Avanzado',
};

const SPECIALTY_LABELS: Record<string, string> = {
  HYPERTROPHY: 'Hipertrofia',
  STRENGTH: 'Fuerza',
  FAT_LOSS: 'Pérdida de grasa',
  HEALTH_AND_REHABILITATION: 'Salud y rehabilitación',
  GENERAL_CONDITIONING: 'Acondicionamiento general',
};

function translateGoal(goal?: string | null): string {
  if (!goal) return 'Sin definir';
  return GOAL_LABELS[goal.toUpperCase()] ?? goal;
}

function translateLevel(level?: string | null): string {
  if (!level) return '—';
  return LEVEL_LABELS[level.toUpperCase()] ?? level;
}

function translateSpecialty(specialty?: string | null): string {
  if (!specialty) return 'Entrenador personal';
  return SPECIALTY_LABELS[specialty.toUpperCase()] ?? specialty;
}

function extractJoinYear(iso?: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return String(parsed.getFullYear());
}

function formatMetric(value: number | null | undefined, unit: string): string {
  if (value == null || !Number.isFinite(value)) return '—';
  const formatted = Number.isInteger(value) ? String(value) : value.toFixed(1);
  return `${formatted} ${unit}`;
}

function trainerStatusBadge(status: string): {
  label: string;
  tone: 'success' | 'warning' | 'neutral';
} {
  const normalized = status.toUpperCase();
  if (normalized === 'ACTIVE' || normalized === 'APPROVED') {
    return { label: 'Activo', tone: 'success' };
  }
  if (normalized === 'PENDING') {
    return { label: 'Pendiente', tone: 'warning' };
  }
  return { label: status, tone: 'neutral' };
}

function MetricTile({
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
        className="text-lg font-bold text-primary dark:text-dark-primary"
      >
        {value}
      </Text>
    </View>
  );
}

export default function ClientProfileScreen() {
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

  const handleGoBack = () => {
    Haptics.selectionAsync().catch(() => undefined);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(client)/workouts');
    }
  };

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
              <Badge label={ROLE_LABELS[profile.role_code]} tone="accent" />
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

          {/* 2. Sección "Mi cuerpo y objetivo" */}
          <View className="gap-3">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-bold text-primary dark:text-dark-primary">
                Mi cuerpo y objetivo
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Editar datos de perfil"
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
                <MetricTile
                  label="Peso"
                  value={formatMetric(profile.client_profile?.weight_kg, 'kg')}
                  icon={<Scale size={14} color={themeColors.accent} />}
                />
                <MetricTile
                  label="Estatura"
                  value={formatMetric(profile.client_profile?.height_cm, 'cm')}
                  icon={<Ruler size={14} color={themeColors.accent} />}
                />
              </View>
              <View className="flex-row gap-3">
                <MetricTile
                  label="Edad"
                  value={profile.age != null ? `${profile.age} años` : '—'}
                  icon={<Calendar size={14} color={themeColors.accent} />}
                />
                <MetricTile
                  label="Nivel"
                  value={translateLevel(profile.client_profile?.fitness_level)}
                  icon={<Award size={14} color={themeColors.accent} />}
                />
              </View>
            </View>

            <Card className="flex-row items-center justify-between gap-3 py-3.5">
              <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
                  <Target size={18} color={themeColors.accent} />
                </View>
                <View className="gap-0.5">
                  <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                    Objetivo principal
                  </Text>
                  <Text className="text-base font-bold text-primary dark:text-dark-primary">
                    {translateGoal(profile.client_profile?.goal)}
                  </Text>
                </View>
              </View>
            </Card>
          </View>

          {/* 3. Tarjeta "Mi Entrenador" */}
          <View className="gap-3">
            <Text className="text-base font-bold text-primary dark:text-dark-primary">
              Mi Entrenador
            </Text>

            {profile.linked_trainer ? (
              <Card className="gap-4">
                <View className="flex-row items-center gap-3.5">
                  <UserAvatar
                    size={50}
                    avatarId={profile.linked_trainer.avatar_id}
                    firstName={profile.linked_trainer.first_name}
                    lastName={profile.linked_trainer.last_name}
                    fullName={profile.linked_trainer.full_name}
                  />
                  <View className="flex-1 gap-1">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text
                        numberOfLines={1}
                        className="flex-1 text-base font-bold text-primary dark:text-dark-primary"
                      >
                        {profile.linked_trainer.full_name}
                      </Text>
                      <Badge
                        label={trainerStatusBadge(profile.linked_trainer.status).label}
                        tone={trainerStatusBadge(profile.linked_trainer.status).tone}
                      />
                    </View>
                    <Text className="text-xs text-secondary dark:text-dark-secondary">
                      {translateSpecialty(profile.linked_trainer.specialty)}
                    </Text>
                  </View>
                </View>

                <Button
                  title="Ir a mi Coach"
                  variant="secondary"
                  haptic
                  onPress={() => router.push('/(client)/find-trainer')}
                />
              </Card>
            ) : (
              <Card className="gap-4">
                <View className="flex-row items-center gap-3.5">
                  <View className="h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 dark:bg-dark-accent/15">
                    <Users size={22} color={themeColors.accent} />
                  </View>
                  <View className="flex-1 gap-0.5">
                    <Text className="text-base font-bold text-primary dark:text-dark-primary">
                      Sin entrenador vinculado
                    </Text>
                    <Text className="text-xs leading-5 text-secondary dark:text-dark-secondary">
                      Conecta con tu entrenador usando su código COACH-XXXX o explora tus opciones.
                    </Text>
                  </View>
                </View>

                <Button
                  title="Ir a Coach"
                  variant="secondary"
                  haptic
                  onPress={() => router.push('/(client)/find-trainer')}
                />
              </Card>
            )}
          </View>

          {/* 4. Tarjeta "Preferencias y Cuenta" */}
          <View className="gap-3">
            <Text className="text-base font-bold text-primary dark:text-dark-primary">
              Preferencias y Cuenta
            </Text>

            <Card className="p-0 overflow-hidden">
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
                      color={mode === 'light' ? '#FFFFFF' : themeColors.textSecondary}
                    />
                    <Text
                      className={`text-xs font-semibold ${
                        mode === 'light'
                          ? 'text-white'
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
                      color={mode === 'dark' ? '#FFFFFF' : themeColors.textSecondary}
                    />
                    <Text
                      className={`text-xs font-semibold ${
                        mode === 'dark'
                          ? 'text-white'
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
                  <Text className="text-sm font-semibold text-danger">Cerrar sesión</Text>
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

          <EditProfileModal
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
