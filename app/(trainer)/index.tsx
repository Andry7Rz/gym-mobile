import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  Share,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Check,
  ChevronRight,
  Clock,
  Dumbbell,
  Share2,
  Users,
  X,
} from 'lucide-react-native';
import { extractApiErrorMessage } from '../../src/api/client';
import { useMyProfile } from '../../src/api/profile.api';
import {
  TrainerClientItem,
  translateClientGoal,
  translateClientLevel,
  useMyClients,
  useUpdateClientStatus,
} from '../../src/api/trainer.api';
import { InviteCodeCard } from '../../src/components/trainer/InviteCodeCard';
import { formatLastSessionLabel } from '../../src/components/trainer/trainer.utils';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { ProfileCornerButton, UserAvatar } from '../../src/components/ui/UserAvatar';
import { useThemeColors } from '../../src/store/theme.store';

function formatGoalAndLevel(client: TrainerClientItem): string {
  const parts: string[] = [];
  if (client.goal) parts.push(translateClientGoal(client.goal));
  if (client.fitness_level) parts.push(translateClientLevel(client.fitness_level));
  return parts.length > 0 ? parts.join(' · ') : 'Perfil de entrenamiento';
}

export default function TrainerClientsScreen() {
  const c = useThemeColors();
  const profileQuery = useMyProfile();
  const clientsQuery = useMyClients();
  const updateStatusMutation = useUpdateClientStatus();

  const [refreshing, setRefreshing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    clientId: number;
    status: 'ACTIVE' | 'REJECTED';
  } | null>(null);

  const inviteCode = profileQuery.data?.trainer_profile?.invite_code ?? null;

  const { pendingClients, activeClients } = useMemo(() => {
    const all = clientsQuery.data ?? [];
    return {
      pendingClients: all.filter((item) => item.status === 'PENDING'),
      activeClients: all.filter((item) => item.status === 'ACTIVE'),
    };
  }, [clientsQuery.data]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([profileQuery.refetch(), clientsQuery.refetch()]);
    } finally {
      setRefreshing(false);
    }
  }, [profileQuery, clientsQuery]);

  const handleStatusDecision = (clientId: number, status: 'ACTIVE' | 'REJECTED') => {
    if (updateStatusMutation.isPending) return;
    setActionError(null);
    setPendingAction({ clientId, status });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

    updateStatusMutation.mutate(
      { clientId, status },
      {
        onSuccess: () => {
          setPendingAction(null);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
        },
        onError: (err) => {
          setPendingAction(null);
          setActionError(extractApiErrorMessage(err));
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
            () => undefined,
          );
        },
      },
    );
  };

  const handleShareCode = async () => {
    if (!inviteCode) return;
    Haptics.selectionAsync().catch(() => undefined);
    try {
      await Share.share({
        message: `Únete a entrenar conmigo en GymLab usando mi código: ${inviteCode}`,
      });
    } catch {
      // Cancelado por el usuario
    }
  };

  return (
    <ScreenContainer
      scroll
      className="gap-6 pb-8"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void onRefresh()}
          tintColor={c.accent}
          colors={[c.accent]}
        />
      }
    >
      {/* Cabecera */}
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1 gap-0.5">
          <Text className="text-[28px] font-bold tracking-tight text-primary dark:text-dark-primary">
            Mis Clientes
          </Text>
          <Text className="text-sm text-secondary dark:text-dark-secondary">
            Invita alumnos, aprueba solicitudes y revisa su avance
          </Text>
        </View>
        <ProfileCornerButton href="/(trainer)/profile" />
      </View>

      {/* 1. Tarjeta compacta de código de invitación */}
      <InviteCodeCard inviteCode={inviteCode} compact />

      {/* Banner de error de acciones */}
      {actionError ? (
        <View className="flex-row items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3">
          <Text className="flex-1 text-xs font-medium text-danger">{actionError}</Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setActionError(null)}
          >
            <Text className="text-xs font-semibold text-danger">Cerrar</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Estado de carga */}
      {clientsQuery.isLoading && !clientsQuery.data ? (
        <View className="gap-3">
          <Skeleton width="42%" height={18} />
          <Skeleton height={92} />
          <Skeleton height={92} />
        </View>
      ) : clientsQuery.isError && !clientsQuery.data ? (
        <Card className="items-center gap-3 py-8">
          <Text className="text-center text-sm text-danger">
            {extractApiErrorMessage(clientsQuery.error)}
          </Text>
          <Button
            title="Reintentar"
            variant="secondary"
            loading={clientsQuery.isRefetching}
            onPress={() => void clientsQuery.refetch()}
          />
        </Card>
      ) : (
        <>
          {/* 2. Solicitudes pendientes (solo visible si hay PENDING) */}
          {pendingClients.length > 0 ? (
            <View className="gap-3">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <Clock size={15} color={c.warning} />
                  <Text className="text-base font-bold text-primary dark:text-dark-primary">
                    Solicitudes pendientes
                  </Text>
                </View>
                <Badge
                  label={`${pendingClients.length} ${
                    pendingClients.length === 1 ? 'nueva' : 'nuevas'
                  }`}
                  tone="warning"
                />
              </View>

              <View className="gap-3">
                {pendingClients.map((client) => {
                  const isBusy =
                    updateStatusMutation.isPending &&
                    pendingAction?.clientId === client.client_id;
                  const isAccepting = isBusy && pendingAction?.status === 'ACTIVE';
                  const isRejecting = isBusy && pendingAction?.status === 'REJECTED';

                  return (
                    <Card key={client.client_id} className="gap-4 p-4">
                      <View className="flex-row items-center gap-3.5">
                        <UserAvatar
                          size={48}
                          avatarId={client.avatar_id}
                          firstName={client.first_name}
                          lastName={client.last_name}
                          fullName={client.full_name}
                        />
                        <View className="flex-1 gap-0.5">
                          <Text
                            numberOfLines={1}
                            className="text-base font-bold text-primary dark:text-dark-primary"
                          >
                            {client.full_name}
                          </Text>
                          <Text
                            numberOfLines={1}
                            className="text-xs font-medium text-secondary dark:text-dark-secondary"
                          >
                            {formatGoalAndLevel(client)}
                          </Text>
                        </View>
                      </View>

                      <View className="flex-row gap-2.5">
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Rechazar a ${client.full_name}`}
                          disabled={updateStatusMutation.isPending}
                          onPress={() => handleStatusDecision(client.client_id, 'REJECTED')}
                          className={`min-h-[48px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-danger/35 bg-danger/10 px-3 active:scale-[0.98] active:opacity-85 ${
                            updateStatusMutation.isPending && !isRejecting ? 'opacity-50' : ''
                          }`}
                        >
                          {isRejecting ? (
                            <ActivityIndicator size="small" color={c.danger} />
                          ) : (
                            <>
                              <X size={16} color={c.danger} strokeWidth={2.4} />
                              <Text className="text-sm font-bold text-danger">Rechazar</Text>
                            </>
                          )}
                        </Pressable>

                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Aceptar a ${client.full_name}`}
                          disabled={updateStatusMutation.isPending}
                          onPress={() => handleStatusDecision(client.client_id, 'ACTIVE')}
                          className={`min-h-[48px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-accent px-3 active:scale-[0.98] active:opacity-90 dark:bg-dark-accent ${
                            updateStatusMutation.isPending && !isAccepting ? 'opacity-50' : ''
                          }`}
                        >
                          {isAccepting ? (
                            <ActivityIndicator size="small" color={c.accentForeground} />
                          ) : (
                            <>
                              <Check size={16} color={c.accentForeground} strokeWidth={2.5} />
                              <Text
                                style={{ color: c.accentForeground }}
                                className="text-sm font-bold"
                              >
                                Aceptar
                              </Text>
                            </>
                          )}
                        </Pressable>
                      </View>
                    </Card>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* 3. Alumnos activos */}
          <View className="gap-3">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-bold text-primary dark:text-dark-primary">
                Alumnos activos
              </Text>
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="text-xs font-semibold text-secondary dark:text-dark-secondary"
              >
                {activeClients.length}{' '}
                {activeClients.length === 1 ? 'activo' : 'activos'}
              </Text>
            </View>

            {activeClients.length === 0 ? (
              <Card className="items-center gap-3.5 px-6 py-8">
                <View className="h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 dark:bg-dark-accent/15">
                  <Users size={26} color={c.accent} />
                </View>
                <View className="items-center gap-1">
                  <Text className="text-center text-lg font-bold text-primary dark:text-dark-primary">
                    Aún no tienes alumnos activos
                  </Text>
                  <Text className="text-center text-sm leading-5 text-secondary dark:text-dark-secondary">
                    Comparte tu código{' '}
                    <Text className="font-bold text-primary dark:text-dark-primary">
                      {inviteCode ?? 'COACH-XXXX'}
                    </Text>{' '}
                    con tus atletas para que puedan vincularte y empezar su seguimiento.
                  </Text>
                </View>
                {inviteCode ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void handleShareCode()}
                    className="mt-1 min-h-[48px] flex-row items-center justify-center gap-2 rounded-xl border border-accent/35 bg-accent/10 px-5 active:opacity-80 dark:border-dark-accent/40 dark:bg-dark-accent/15"
                  >
                    <Share2 size={16} color={c.accent} />
                    <Text className="text-sm font-semibold text-accent dark:text-dark-accent">
                      Compartir código
                    </Text>
                  </Pressable>
                ) : null}
              </Card>
            ) : (
              <View className="gap-3">
                {activeClients.map((client) => (
                  <Pressable
                    key={client.client_id}
                    accessibilityRole="button"
                    accessibilityLabel={`Ver ficha de ${client.full_name}`}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => undefined);
                      router.push(`/(trainer)/client/${client.client_id}`);
                    }}
                    className="rounded-2xl border border-border bg-card p-4 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
                  >
                    <View className="flex-row items-center gap-3.5">
                      <UserAvatar
                        size={50}
                        avatarId={client.avatar_id}
                        firstName={client.first_name}
                        lastName={client.last_name}
                        fullName={client.full_name}
                      />

                      <View className="flex-1 gap-1.5">
                        <View className="gap-0.5">
                          <Text
                            numberOfLines={1}
                            className="text-base font-bold text-primary dark:text-dark-primary"
                          >
                            {client.full_name}
                          </Text>
                          <Text
                            numberOfLines={1}
                            className="text-xs font-medium text-secondary dark:text-dark-secondary"
                          >
                            {formatGoalAndLevel(client)}
                          </Text>
                        </View>

                        <View className="flex-row flex-wrap items-center gap-2">
                          {client.active_routine ? (
                            <View className="flex-row items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 dark:border-dark-accent/35 dark:bg-dark-accent/15">
                              <Dumbbell size={11} color={c.accent} />
                              <Text
                                numberOfLines={1}
                                className="max-w-[180px] text-[11px] font-semibold text-accent dark:text-dark-accent"
                              >
                                {client.active_routine.routine_name}
                              </Text>
                            </View>
                          ) : (
                            <Badge label="Sin rutina asignada" tone="neutral" />
                          )}

                          <View className="flex-row items-center gap-1">
                            <Clock size={11} color={c.textSecondary} />
                            <Text
                              style={{ fontVariant: ['tabular-nums'] }}
                              numberOfLines={1}
                              className="text-[11px] font-medium text-secondary dark:text-dark-secondary"
                            >
                              {formatLastSessionLabel(client.last_session_date)}
                            </Text>
                          </View>
                        </View>
                      </View>

                      <ChevronRight size={18} color={c.textSecondary} />
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </>
      )}
    </ScreenContainer>
  );
}
