import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Dumbbell,
  Flame,
  Gauge,
  MessageCircle,
  Plus,
  StickyNote,
  TrendingUp,
  UserMinus,
  Weight,
  X,
} from 'lucide-react-native';
import {
  useClientAnalytics,
  useClientSessionsHistory,
} from '../../../src/api/analytics.api';
import { extractApiErrorMessage } from '../../../src/api/client';
import type { Routine } from '../../../src/api/routine.api';
import {
  translateClientGoal,
  translateClientLevel,
  useAssignRoutineToClient,
  useMyClients,
  useRemoveTrainerClient,
  useTrainerRoutines,
} from '../../../src/api/trainer.api';
import {
  formatKg,
  formatWeekdayDate,
  rpeHumanLabel,
} from '../../../src/components/progress/progress.utils';
import { Badge } from '../../../src/components/ui/Badge';
import { Button } from '../../../src/components/ui/Button';
import { Card } from '../../../src/components/ui/Card';
import { ScreenContainer } from '../../../src/components/ui/ScreenContainer';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import { UserAvatar } from '../../../src/components/ui/UserAvatar';
import {
  goalLabel,
  routineStats,
} from '../../../src/components/workouts/routine.utils';
import { useRoutineDraftStore } from '../../../src/store/routineDraft.store';
import { useThemeColors } from '../../../src/store/theme.store';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function TrainerClientDetailScreen() {
  const c = useThemeColors();
  const { id } = useLocalSearchParams<{ id: string | string[] }>();
  const rawId = Array.isArray(id) ? id[0] : id;
  const parsedId = Number(rawId);
  const clientId = Number.isFinite(parsedId) && parsedId > 0 ? parsedId : null;

  const clientsQuery = useMyClients();
  const analyticsQuery = useClientAnalytics(clientId);
  const sessionsQuery = useClientSessionsHistory(clientId);
  const routinesQuery = useTrainerRoutines();
  const assignMutation = useAssignRoutineToClient();
  const removeMutation = useRemoveTrainerClient();
  const startCreate = useRoutineDraftStore((s) => s.startCreate);

  const [refreshing, setRefreshing] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assigningRoutineId, setAssigningRoutineId] = useState<number | null>(null);
  const [assignFeedback, setAssignFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const client = useMemo(
    () => (clientsQuery.data ?? []).find((item) => item.client_id === clientId) ?? null,
    [clientsQuery.data, clientId],
  );

  const recentSessions = useMemo(
    () => (sessionsQuery.data ?? []).slice(0, 5),
    [sessionsQuery.data],
  );

  const handleGoBack = useCallback(() => {
    Haptics.selectionAsync().catch(() => undefined);
    router.navigate('/(trainer)');
  }, []);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        router.navigate('/(trainer)');
        return true;
      });
      return () => subscription.remove();
    }, []),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        clientsQuery.refetch(),
        analyticsQuery.refetch(),
        sessionsQuery.refetch(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [clientsQuery, analyticsQuery, sessionsQuery]);

  const handleAssignRoutine = (routine: Routine) => {
    if (!clientId || assignMutation.isPending) return;
    setModalError(null);
    setAssignFeedback(null);
    setAssigningRoutineId(routine.id);

    const start = new Date();
    const end = new Date(start.getTime());
    end.setDate(end.getDate() + 30);

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

    assignMutation.mutate(
      {
        routine_id: routine.id,
        client_id: clientId,
        start_date: toIsoDate(start),
        end_date: toIsoDate(end),
      },
      {
        onSuccess: (res) => {
          setAssigningRoutineId(null);
          setAssignModalOpen(false);
          setAssignFeedback({
            type: 'success',
            message: res.message || `Rutina "${routine.name}" asignada por 30 días.`,
          });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
        },
        onError: (err) => {
          setAssigningRoutineId(null);
          setModalError(extractApiErrorMessage(err));
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
            () => undefined,
          );
        },
      },
    );
  };

  const handleConfirmUnlink = () => {
    if (!clientId || removeMutation.isPending) return;
    const displayName = client?.full_name ?? 'este alumno';
    Haptics.selectionAsync().catch(() => undefined);

    Alert.alert(
      'Desvincular alumno',
      `¿Seguro que quieres desvincular a ${displayName}? Perderás el acceso a su progreso y rutinas asignadas.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desvincular',
          style: 'destructive',
          onPress: () => {
            removeMutation.mutate(clientId, {
              onSuccess: () => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
                  () => undefined,
                );
                router.navigate('/(trainer)');
              },
              onError: (err) => {
                Alert.alert('No se pudo desvincular', extractApiErrorMessage(err));
              },
            });
          },
        },
      ],
    );
  };

  const summary = analyticsQuery.data;
  const avgRpeDisplay =
    summary && summary.average_rpe !== null
      ? `${Number(summary.average_rpe.toFixed(1))} / 10`
      : '—';

  return (
    <ScreenContainer
      scroll
      className="gap-5 pb-10"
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
      <View className="flex-row items-center gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver a Mis Clientes"
          onPress={handleGoBack}
          className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-card active:opacity-80 dark:border-dark-border dark:bg-dark-card"
        >
          <ArrowLeft size={20} color={c.textPrimary} />
        </Pressable>
        <View className="flex-1">
          <Text
            numberOfLines={1}
            className="text-xl font-bold tracking-tight text-primary dark:text-dark-primary"
          >
            {client?.full_name ?? 'Ficha del alumno'}
          </Text>
          <Text className="text-xs text-secondary dark:text-dark-secondary">
            Seguimiento y progreso
          </Text>
        </View>
      </View>

      {/* Feedback de asignación */}
      {assignFeedback ? (
        <View
          className={`flex-row items-center justify-between gap-2.5 rounded-xl border px-4 py-3 ${
            assignFeedback.type === 'success'
              ? 'border-success/40 bg-success/10'
              : 'border-danger/40 bg-danger/10'
          }`}
        >
          <View className="flex-1 flex-row items-center gap-2">
            {assignFeedback.type === 'success' ? (
              <CheckCircle2 size={16} color={c.success} />
            ) : null}
            <Text
              className={`flex-1 text-xs font-semibold ${
                assignFeedback.type === 'success' ? 'text-success' : 'text-danger'
              }`}
            >
              {assignFeedback.message}
            </Text>
          </View>
          <Pressable hitSlop={8} onPress={() => setAssignFeedback(null)}>
            <X
              size={15}
              color={assignFeedback.type === 'success' ? c.success : c.danger}
            />
          </Pressable>
        </View>
      ) : null}

      {/* Tarjeta superior del alumno */}
      {clientsQuery.isLoading && !client ? (
        <Skeleton height={180} />
      ) : !client ? (
        <Card className="items-center gap-3 py-8">
          <Text className="text-base font-bold text-primary dark:text-dark-primary">
            No encontramos la ficha de este alumno
          </Text>
          <Button title="Volver a Clientes" variant="secondary" onPress={handleGoBack} />
        </Card>
      ) : (
        <>
          <Card className="gap-5 p-5">
            <View className="flex-row items-center gap-4">
              <UserAvatar
                size={62}
                avatarId={client.avatar_id}
                firstName={client.first_name}
                lastName={client.last_name}
                fullName={client.full_name}
              />
              <View className="flex-1 gap-1">
                <Text
                  numberOfLines={1}
                  className="text-xl font-bold tracking-tight text-primary dark:text-dark-primary"
                >
                  {client.full_name}
                </Text>
                {client.email ? (
                  <Text
                    numberOfLines={1}
                    className="text-xs text-secondary dark:text-dark-secondary"
                  >
                    {client.email}
                  </Text>
                ) : null}
                <View className="mt-1 flex-row flex-wrap gap-1.5">
                  <Badge label={translateClientGoal(client.goal)} tone="accent" />
                  <Badge label={translateClientLevel(client.fitness_level)} tone="neutral" />
                </View>
              </View>
            </View>

            {/* Rutina activa actual */}
            <View className="flex-row items-center justify-between gap-3 rounded-xl border border-border bg-background px-3.5 py-3 dark:border-dark-border dark:bg-dark-background">
              <View className="flex-1 flex-row items-center gap-2.5">
                <View className="h-8 w-8 items-center justify-center rounded-lg bg-accent/10 dark:bg-dark-accent/15">
                  <Dumbbell size={15} color={c.accent} />
                </View>
                <View className="flex-1">
                  <Text className="text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                    Rutina activa
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="text-sm font-bold text-primary dark:text-dark-primary"
                  >
                    {client.active_routine
                      ? client.active_routine.routine_name
                      : 'Sin rutina asignada'}
                  </Text>
                </View>
              </View>
              {client.active_routine?.end_date ? (
                <Text
                  style={TAB_NUM}
                  className="text-[11px] font-medium text-secondary dark:text-dark-secondary"
                >
                  Hasta {client.active_routine.end_date.slice(0, 10)}
                </Text>
              ) : null}
            </View>

            {/* 2 botones principales de acción */}
            <View className="flex-row gap-3">
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  if (!clientId) return;
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
                  router.push(`/(trainer)/chat/${clientId}`);
                }}
                className="min-h-[50px] flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-accent px-3.5 active:scale-[0.98] active:opacity-90 dark:bg-dark-accent"
              >
                <MessageCircle size={17} color={c.accentForeground} />
                <Text
                  style={{ color: c.accentForeground }}
                  className="text-sm font-bold tracking-tight"
                >
                  Abrir chat
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  Haptics.selectionAsync().catch(() => undefined);
                  setModalError(null);
                  setAssignModalOpen(true);
                  void routinesQuery.refetch();
                }}
                className="min-h-[50px] flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-border bg-background px-3.5 active:scale-[0.98] active:opacity-85 dark:border-dark-border dark:bg-dark-background"
              >
                <Dumbbell size={17} color={c.textPrimary} />
                <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                  Asignar rutina
                </Text>
              </Pressable>
            </View>
          </Card>

          {/* Bloque: Progreso del alumno */}
          <View className="gap-3.5">
            <View className="flex-row items-center gap-2">
              <TrendingUp size={16} color={c.accent} />
              <Text className="text-base font-bold text-primary dark:text-dark-primary">
                Progreso del alumno
              </Text>
            </View>

            {analyticsQuery.isLoading && !summary ? (
              <View className="gap-3">
                <View className="flex-row gap-3">
                  <View className="flex-1">
                    <Skeleton height={96} />
                  </View>
                  <View className="flex-1">
                    <Skeleton height={96} />
                  </View>
                </View>
                <View className="flex-row gap-3">
                  <View className="flex-1">
                    <Skeleton height={96} />
                  </View>
                  <View className="flex-1">
                    <Skeleton height={96} />
                  </View>
                </View>
              </View>
            ) : analyticsQuery.isError ? (
              <Card className="gap-3 border-danger/35">
                <Text className="text-sm text-danger">
                  {extractApiErrorMessage(analyticsQuery.error)}
                </Text>
                <Button
                  title="Reintentar"
                  variant="secondary"
                  onPress={() => {
                    void analyticsQuery.refetch();
                    void sessionsQuery.refetch();
                  }}
                />
              </Card>
            ) : (
              /* Cuadrícula 2×2 */
              <View className="gap-3">
                <View className="flex-row gap-3">
                  <View className="flex-1 gap-1.5 rounded-2xl border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card">
                    <View className="flex-row items-center gap-1.5">
                      <Calendar size={13} color={c.accent} />
                      <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">
                        Entrenamientos
                      </Text>
                    </View>
                    <Text
                      style={TAB_NUM}
                      className="text-2xl font-extrabold text-primary dark:text-dark-primary"
                    >
                      {summary?.total_sessions ?? 0}
                    </Text>
                    <Text
                      style={TAB_NUM}
                      className="text-[11px] text-secondary dark:text-dark-secondary"
                    >
                      Últimos 30 días: {summary?.sessions_last_30_days ?? 0}
                    </Text>
                  </View>

                  <View className="flex-1 gap-1.5 rounded-2xl border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card">
                    <View className="flex-row items-center gap-1.5">
                      <Flame size={13} color={c.accent} />
                      <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">
                        Racha actual
                      </Text>
                    </View>
                    <Text
                      style={TAB_NUM}
                      className="text-2xl font-extrabold text-primary dark:text-dark-primary"
                    >
                      {summary?.current_streak_days ?? 0}{' '}
                      <Text className="text-sm font-semibold text-secondary dark:text-dark-secondary">
                        {(summary?.current_streak_days ?? 0) === 1 ? 'día' : 'días'}
                      </Text>
                    </Text>
                    <Text
                      style={TAB_NUM}
                      className="text-[11px] text-secondary dark:text-dark-secondary"
                    >
                      Esta semana: {summary?.weekly_sessions_completed ?? 0}
                    </Text>
                  </View>
                </View>

                <View className="flex-row gap-3">
                  <View className="flex-1 gap-1.5 rounded-2xl border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card">
                    <View className="flex-row items-center gap-1.5">
                      <Weight size={13} color={c.accent} />
                      <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">
                        Peso levantado
                      </Text>
                    </View>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={TAB_NUM}
                      className="text-2xl font-extrabold text-primary dark:text-dark-primary"
                    >
                      {formatKg(summary?.total_volume_kg ?? 0)}
                    </Text>
                    <Text className="text-[11px] text-secondary dark:text-dark-secondary">
                      Volumen acumulado
                    </Text>
                  </View>

                  <View className="flex-1 gap-1.5 rounded-2xl border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card">
                    <View className="flex-row items-center gap-1.5">
                      <Gauge size={13} color={c.accent} />
                      <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">
                        Esfuerzo (RPE)
                      </Text>
                    </View>
                    <Text
                      style={TAB_NUM}
                      className="text-2xl font-extrabold text-primary dark:text-dark-primary"
                    >
                      {avgRpeDisplay}
                    </Text>
                    <Text className="text-[11px] text-secondary dark:text-dark-secondary">
                      {summary && summary.average_rpe !== null
                        ? rpeHumanLabel(summary.average_rpe)
                        : 'Sin registros aún'}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Últimas sesiones recientes */}
            <View className="mt-1 gap-3">
              <View className="flex-row items-center justify-between">
                <Text className="text-sm font-bold text-primary dark:text-dark-primary">
                  Sesiones recientes
                </Text>
                {recentSessions.length > 0 ? (
                  <Text
                    style={TAB_NUM}
                    className="text-xs text-secondary dark:text-dark-secondary"
                  >
                    Últimas {recentSessions.length}
                  </Text>
                ) : null}
              </View>

              {sessionsQuery.isLoading && recentSessions.length === 0 ? (
                <View className="gap-2.5">
                  <Skeleton height={84} />
                  <Skeleton height={84} />
                </View>
              ) : sessionsQuery.isError ? (
                <Card className="gap-2 border-danger/35">
                  <Text className="text-xs text-danger">
                    {extractApiErrorMessage(sessionsQuery.error)}
                  </Text>
                </Card>
              ) : recentSessions.length === 0 ? (
                <Card className="items-center gap-2 py-6">
                  <Dumbbell size={22} color={c.textSecondary} />
                  <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                    Sin entrenamientos registrados
                  </Text>
                  <Text className="px-4 text-center text-xs text-secondary dark:text-dark-secondary">
                    Cuando {client.first_name || 'el alumno'} complete sus sesiones aparecerán aquí
                    con volumen, duración y notas.
                  </Text>
                </Card>
              ) : (
                <View className="gap-2.5">
                  {recentSessions.map((session) => (
                    <Card key={session.id} className="gap-2.5 p-4">
                      <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1 gap-0.5">
                          <Text
                            numberOfLines={1}
                            className="text-sm font-bold text-primary dark:text-dark-primary"
                          >
                            {session.day_name || session.routine_name || 'Sesión de entrenamiento'}
                          </Text>
                          <Text
                            style={TAB_NUM}
                            className="text-xs text-secondary dark:text-dark-secondary"
                          >
                            {formatWeekdayDate(session.session_date)}
                            {session.routine_name && session.day_name
                              ? ` · ${session.routine_name}`
                              : ''}
                          </Text>
                        </View>
                        {session.perceived_exertion !== null ? (
                          <Badge
                            label={`RPE ${session.perceived_exertion}`}
                            tone="accent"
                          />
                        ) : null}
                      </View>

                      <View className="flex-row flex-wrap items-center gap-4 border-t border-border/60 pt-2.5 dark:border-dark-border/60">
                        <View className="flex-row items-center gap-1.5">
                          <Clock size={13} color={c.textSecondary} />
                          <Text
                            style={TAB_NUM}
                            className="text-xs font-semibold text-primary dark:text-dark-primary"
                          >
                            {session.duration_minutes != null
                              ? `${session.duration_minutes} min`
                              : '—'}
                          </Text>
                        </View>

                        <View className="flex-row items-center gap-1.5">
                          <Weight size={13} color={c.textSecondary} />
                          <Text
                            style={TAB_NUM}
                            className="text-xs font-semibold text-primary dark:text-dark-primary"
                          >
                            {formatKg(session.total_volume_kg)}
                          </Text>
                        </View>

                        {session.completed_sets_count > 0 ? (
                          <Text
                            style={TAB_NUM}
                            className="text-xs text-secondary dark:text-dark-secondary"
                          >
                            {session.completed_sets_count} series
                          </Text>
                        ) : null}
                      </View>

                      {session.notes && session.notes.trim().length > 0 ? (
                        <View className="flex-row items-start gap-2 rounded-xl bg-background px-3 py-2 dark:bg-dark-background">
                          <StickyNote
                            size={13}
                            color={c.textSecondary}
                            style={{ marginTop: 2 }}
                          />
                          <Text className="flex-1 text-xs leading-4 text-secondary dark:text-dark-secondary">
                            {session.notes.trim()}
                          </Text>
                        </View>
                      ) : null}
                    </Card>
                  ))}
                </View>
              )}
            </View>
          </View>

          {/* Acción discreta al final: Desvincular alumno */}
          <View className="mt-2 border-t border-border pt-5 dark:border-dark-border">
            <Pressable
              accessibilityRole="button"
              disabled={removeMutation.isPending}
              onPress={handleConfirmUnlink}
              className={`min-h-[48px] flex-row items-center justify-center gap-2 rounded-xl border border-danger/35 bg-danger/5 px-4 active:opacity-75 ${
                removeMutation.isPending ? 'opacity-50' : ''
              }`}
            >
              {removeMutation.isPending ? (
                <ActivityIndicator size="small" color={c.danger} />
              ) : (
                <>
                  <UserMinus size={16} color={c.danger} />
                  <Text className="text-sm font-semibold text-danger">
                    Desvincular alumno
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </>
      )}

      {/* Modal: Asignar rutina */}
      <Modal
        visible={assignModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!assignMutation.isPending) setAssignModalOpen(false);
        }}
      >
        <View className="flex-1 justify-end bg-black/55">
          <Pressable
            className="flex-1"
            onPress={() => {
              if (!assignMutation.isPending) setAssignModalOpen(false);
            }}
          />

          <View className="max-h-[82%] rounded-t-3xl border-t border-border bg-card px-5 pb-8 pt-4 dark:border-dark-border dark:bg-dark-card">
            <View className="mb-4 h-1.5 w-11 self-center rounded-full bg-border dark:bg-dark-border" />

            <View className="mb-4 flex-row items-center justify-between gap-3">
              <View className="flex-1 gap-0.5">
                <Text className="text-lg font-bold text-primary dark:text-dark-primary">
                  Asignar rutina
                </Text>
                <Text className="text-xs text-secondary dark:text-dark-secondary">
                  Selecciona un plan para asignarlo por 30 días desde hoy.
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar modal"
                disabled={assignMutation.isPending}
                onPress={() => setAssignModalOpen(false)}
                className="h-10 w-10 items-center justify-center rounded-full border border-border bg-background active:opacity-75 dark:border-dark-border dark:bg-dark-background"
              >
                <X size={18} color={c.textPrimary} />
              </Pressable>
            </View>

            {modalError ? (
              <View className="mb-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
                <Text className="text-xs font-medium text-danger">{modalError}</Text>
              </View>
            ) : null}

            {routinesQuery.isLoading ? (
              <View className="items-center justify-center gap-3 py-10">
                <ActivityIndicator color={c.accent} />
                <Text className="text-sm text-secondary dark:text-dark-secondary">
                  Cargando tus rutinas...
                </Text>
              </View>
            ) : routinesQuery.isError ? (
              <View className="items-center gap-3 py-6">
                <Text className="text-center text-sm text-danger">
                  {extractApiErrorMessage(routinesQuery.error)}
                </Text>
                <Button
                  title="Reintentar"
                  variant="secondary"
                  onPress={() => void routinesQuery.refetch()}
                />
              </View>
            ) : (routinesQuery.data ?? []).length === 0 ? (
              <View className="items-center gap-3 py-8">
                <View className="h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 dark:bg-dark-accent/15">
                  <Dumbbell size={22} color={c.accent} />
                </View>
                <Text className="text-center text-base font-bold text-primary dark:text-dark-primary">
                  Aún no has creado rutinas
                </Text>
                <Text className="px-4 text-center text-xs text-secondary dark:text-dark-secondary">
                  Crea tu primer plan en el Routine Studio para poder asignárselo a tus alumnos.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setAssignModalOpen(false);
                    startCreate('TRAINER');
                    router.push('/(trainer)/routine-studio');
                  }}
                  className="mt-1 min-h-[48px] flex-row items-center justify-center gap-2 rounded-xl bg-accent px-5 active:opacity-85 dark:bg-dark-accent"
                >
                  <Plus size={16} color={c.accentForeground} />
                  <Text
                    style={{ color: c.accentForeground }}
                    className="text-sm font-bold"
                  >
                    Crear rutina
                  </Text>
                </Pressable>
              </View>
            ) : (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerClassName="gap-2.5 pb-2"
              >
                {(routinesQuery.data ?? []).map((routine) => {
                  const stats = routineStats(routine);
                  const isCurrent = client?.active_routine?.routine_id === routine.id;
                  const isLoadingThis =
                    assignMutation.isPending && assigningRoutineId === routine.id;

                  return (
                    <Pressable
                      key={routine.id}
                      accessibilityRole="button"
                      disabled={assignMutation.isPending}
                      onPress={() => handleAssignRoutine(routine)}
                      className={`flex-row items-center gap-3 rounded-2xl border p-4 active:opacity-80 ${
                        isCurrent
                          ? 'border-accent/50 bg-accent/10 dark:border-dark-accent/50 dark:bg-dark-accent/15'
                          : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
                      } ${assignMutation.isPending && !isLoadingThis ? 'opacity-50' : ''}`}
                    >
                      <View className="flex-1 gap-1">
                        <View className="flex-row items-center gap-2">
                          <Text
                            numberOfLines={1}
                            className="flex-shrink text-base font-bold text-primary dark:text-dark-primary"
                          >
                            {routine.name}
                          </Text>
                          {isCurrent ? <Badge label="Actual" tone="success" /> : null}
                        </View>
                        <Text
                          style={TAB_NUM}
                          className="text-xs text-secondary dark:text-dark-secondary"
                        >
                          {goalLabel(routine.goal)} · {stats.daysPerWeek}{' '}
                          {stats.daysPerWeek === 1 ? 'día' : 'días'} · {stats.exercises} ej.
                        </Text>
                      </View>

                      {isLoadingThis ? (
                        <ActivityIndicator size="small" color={c.accent} />
                      ) : (
                        <View className="rounded-lg bg-accent/15 px-3 py-1.5 dark:bg-dark-accent/20">
                          <Text className="text-xs font-bold text-accent dark:text-dark-accent">
                            Asignar
                          </Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}
