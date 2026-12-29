import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Flame,
  Gauge,
  Lock,
  MessageCircle,
  MessageSquareText,
  Pencil,
  Plus,
  StickyNote,
  TrendingUp,
  UserMinus,
  Weight,
  X,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useClientAnalytics,
  useClientSessionsHistory,
  type WorkoutSessionHistory,
} from '../../../src/api/analytics.api';
import { extractApiErrorMessage } from '../../../src/api/client';
import type { Routine } from '../../../src/api/routine.api';
import {
  translateClientGoal,
  translateClientLevel,
  useAssignRoutineToClient,
  useMyClients,
  useRemoveTrainerClient,
  useReviewSession,
  useTrainerRoutines,
  useUpdateClientNotes,
} from '../../../src/api/trainer.api';
import {
  formatKg,
  formatWeekdayDate,
  rpeHumanLabel,
} from '../../../src/components/progress/progress.utils';
import { ReviewSessionModal } from '../../../src/components/trainer/ReviewSessionModal';
import {
  formatLastSessionLabel,
  formatSessionContext,
  formatSessionMetricsLine,
  groupSessionSets,
  toIsoDateOnly,
} from '../../../src/components/trainer/trainer.utils';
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
const MAX_NOTES_LENGTH = 1000;

function ClientSessionAccordion({
  session,
  expanded,
  onToggle,
  onQuickMarkReviewed,
  onOpenReviewModal,
  isMarkingReviewed,
}: {
  session: WorkoutSessionHistory;
  expanded: boolean;
  onToggle: () => void;
  onQuickMarkReviewed: () => void;
  onOpenReviewModal: () => void;
  isMarkingReviewed: boolean;
}) {
  const c = useThemeColors();
  const isReviewed = Boolean(session.trainer_reviewed_at);

  const groupedExercises = useMemo(
    () => (expanded ? groupSessionSets(session.set_record) : []),
    [expanded, session.set_record],
  );

  const metricsLine = useMemo(
    () =>
      formatSessionMetricsLine({
        duration_minutes: session.duration_minutes,
        total_volume_kg: session.total_volume_kg,
        perceived_exertion: session.perceived_exertion,
        completed_sets_count: session.completed_sets_count,
      }),
    [
      session.completed_sets_count,
      session.duration_minutes,
      session.perceived_exertion,
      session.total_volume_kg,
    ],
  );

  return (
    <Card className="overflow-hidden p-0">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => {
          Haptics.selectionAsync().catch(() => undefined);
          onToggle();
        }}
        className="gap-2 p-4 active:opacity-85"
      >
        <View className="flex-row items-start justify-between gap-2.5">
          <View className="flex-1 gap-0.5">
            <Text
              numberOfLines={1}
              className="text-sm font-bold text-primary dark:text-dark-primary"
            >
              {formatSessionContext(session.day_name, session.routine_name)}
            </Text>
            <Text
              style={TAB_NUM}
              numberOfLines={1}
              className="text-xs text-secondary dark:text-dark-secondary"
            >
              {formatWeekdayDate(session.session_date)}
            </Text>
          </View>

          <View className="flex-row items-center gap-1.5">
            <Badge
              label={isReviewed ? 'Revisada ✓' : 'Por revisar'}
              tone={isReviewed ? 'neutral' : 'accent'}
            />
            {expanded ? (
              <ChevronUp size={16} color={c.textSecondary} />
            ) : (
              <ChevronDown size={16} color={c.textSecondary} />
            )}
          </View>
        </View>

        <Text
          style={TAB_NUM}
          numberOfLines={1}
          className="text-xs font-medium text-secondary dark:text-dark-secondary"
        >
          {metricsLine}
        </Text>
      </Pressable>

      {expanded ? (
        <View className="gap-3 border-t border-border bg-background/50 px-4 pb-4 pt-3 dark:border-dark-border dark:bg-dark-background/40">
          {session.notes && session.notes.trim().length > 0 ? (
            <View className="flex-row items-start gap-2 rounded-xl border border-border/70 bg-card px-3 py-2.5 dark:border-dark-border/70 dark:bg-dark-card">
              <StickyNote size={13} color={c.textSecondary} style={{ marginTop: 2 }} />
              <View className="flex-1 gap-0.5">
                <Text className="text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                  Nota del alumno
                </Text>
                <Text className="text-xs leading-5 text-primary dark:text-dark-primary">
                  {session.notes.trim()}
                </Text>
              </View>
            </View>
          ) : null}

          {groupedExercises.length > 0 ? (
            <View className="gap-1.5 rounded-xl border border-border/70 bg-card p-3 dark:border-dark-border/70 dark:bg-dark-card">
              {groupedExercises.map((ex, idx) => (
                <View
                  key={ex.key}
                  className={
                    idx > 0
                      ? 'border-t border-border/50 pt-2 dark:border-dark-border/50'
                      : undefined
                  }
                >
                  <Text className="text-xs font-bold text-primary dark:text-dark-primary">
                    {ex.exerciseName}
                  </Text>
                  <Text
                    style={TAB_NUM}
                    className="mt-0.5 text-xs leading-4 text-secondary dark:text-dark-secondary"
                  >
                    {ex.summary}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          {isReviewed ? (
            <View className="flex-row items-start gap-2 rounded-xl border border-border bg-card px-3 py-2.5 dark:border-dark-border dark:bg-dark-card">
              <CheckCircle2 size={14} color={c.success} style={{ marginTop: 1 }} />
              <View className="flex-1 gap-0.5">
                <Text className="text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                  {session.trainer_feedback ? 'Tu feedback' : 'Sesión revisada'}
                </Text>
                <Text className="text-xs leading-5 text-primary dark:text-dark-primary">
                  {session.trainer_feedback ?? 'Marcada como revisada sin comentario adicional.'}
                </Text>
              </View>
            </View>
          ) : (
            <View className="flex-row gap-2.5">
              <Pressable
                accessibilityRole="button"
                disabled={isMarkingReviewed}
                onPress={onQuickMarkReviewed}
                className={`min-h-[48px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 active:scale-[0.98] active:opacity-80 dark:border-dark-border dark:bg-dark-card ${
                  isMarkingReviewed ? 'opacity-60' : ''
                }`}
              >
                {isMarkingReviewed ? (
                  <ActivityIndicator size="small" color={c.textPrimary} />
                ) : (
                  <>
                    <Check size={15} color={c.textPrimary} strokeWidth={2.4} />
                    <Text className="text-xs font-bold text-primary dark:text-dark-primary">
                      Marcar revisada
                    </Text>
                  </>
                )}
              </Pressable>

              <Pressable
                accessibilityRole="button"
                disabled={isMarkingReviewed}
                onPress={onOpenReviewModal}
                className={`min-h-[48px] flex-[1.2] flex-row items-center justify-center gap-1.5 rounded-xl bg-accent px-3 active:scale-[0.98] active:opacity-90 dark:bg-dark-accent ${
                  isMarkingReviewed ? 'opacity-60' : ''
                }`}
              >
                <MessageSquareText size={15} color={c.accentForeground} />
                <Text
                  style={{ color: c.accentForeground }}
                  numberOfLines={1}
                  className="text-xs font-bold"
                >
                  Enviar feedback
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      ) : null}
    </Card>
  );
}

export default function TrainerClientDetailScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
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
  const updateNotesMutation = useUpdateClientNotes();
  const reviewMutation = useReviewSession();
  const startCreate = useRoutineDraftStore((s) => s.startCreate);

  const [refreshing, setRefreshing] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assigningRoutineId, setAssigningRoutineId] = useState<number | null>(null);
  const [assignFeedback, setAssignFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [notesError, setNotesError] = useState<string | null>(null);

  const [expandedSessionId, setExpandedSessionId] = useState<number | null>(null);
  const [markingSessionId, setMarkingSessionId] = useState<number | null>(null);
  const [reviewModalSession, setReviewModalSession] = useState<WorkoutSessionHistory | null>(
    null,
  );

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
    if (client?.active_routine?.routine_id === routine.id) {
      setAssignFeedback(null);
      setModalError(`Este alumno ya ha sido asignado a la rutina "${routine.name}".`);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
      return;
    }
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
        start_date: toIsoDateOnly(start),
        end_date: toIsoDateOnly(end),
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

  const handleOpenNotesModal = () => {
    Haptics.selectionAsync().catch(() => undefined);
    setNotesDraft(client?.trainer_notes ?? '');
    setNotesError(null);
    setNotesModalOpen(true);
  };

  const handleSaveNotes = () => {
    if (!clientId || updateNotesMutation.isPending) return;
    setNotesError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

    const trimmed = notesDraft.trim();
    updateNotesMutation.mutate(
      {
        clientId,
        trainer_notes: trimmed.length > 0 ? trimmed : null,
      },
      {
        onSuccess: () => {
          setNotesModalOpen(false);
          setAssignFeedback({
            type: 'success',
            message: 'Notas privadas guardadas.',
          });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
        },
        onError: (err) => {
          setNotesError(extractApiErrorMessage(err));
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
            () => undefined,
          );
        },
      },
    );
  };

  const handleQuickMarkSessionReviewed = (sessionId: number) => {
    if (reviewMutation.isPending) return;
    setAssignFeedback(null);
    setMarkingSessionId(sessionId);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

    reviewMutation.mutate(
      { sessionId, feedback: null, send_to_chat: false },
      {
        onSuccess: () => {
          setMarkingSessionId(null);
          setAssignFeedback({
            type: 'success',
            message: 'Sesión marcada como revisada.',
          });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
        },
        onError: (err) => {
          setMarkingSessionId(null);
          setAssignFeedback({
            type: 'error',
            message: extractApiErrorMessage(err),
          });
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
          {/* Barra de accesos directos limpia arriba */}
          <View className="flex-row gap-3">
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (!clientId) return;
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
                router.push(`/(trainer)/chat/${clientId}`);
              }}
              className="min-h-[48px] flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-accent px-3.5 active:scale-[0.98] active:opacity-90 dark:bg-dark-accent"
            >
              <MessageCircle size={17} color={c.accentForeground} />
              <Text
                style={{ color: c.accentForeground }}
                className="text-sm font-bold tracking-tight"
              >
                Chat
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
              className="min-h-[48px] flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-border bg-card px-3.5 active:scale-[0.98] active:opacity-85 dark:border-dark-border dark:bg-dark-card"
            >
              <Dumbbell size={17} color={c.textPrimary} />
              <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                Asignar plan
              </Text>
            </Pressable>
          </View>

          {/* Tarjeta del alumno */}
          <Card className="gap-4 p-5">
            <View className="flex-row items-center gap-4">
              <UserAvatar
                size={60}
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
                <Text
                  style={TAB_NUM}
                  numberOfLines={1}
                  className="text-xs text-secondary dark:text-dark-secondary"
                >
                  {formatLastSessionLabel(client.last_session_date)}
                </Text>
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
          </Card>

          {/* Bloque: Notas privadas del coach */}
          <Card className="gap-3 p-4">
            <View className="flex-row items-center justify-between gap-2">
              <View className="flex-1 flex-row items-center gap-2">
                <View className="h-8 w-8 items-center justify-center rounded-lg bg-background dark:bg-dark-background">
                  <Lock size={14} color={c.textSecondary} />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-bold text-primary dark:text-dark-primary">
                    Notas privadas del coach
                  </Text>
                  <Text className="text-[11px] text-secondary dark:text-dark-secondary">
                    Solo visible para ti
                  </Text>
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Editar notas privadas del coach"
                onPress={handleOpenNotesModal}
                className="min-h-[38px] flex-row items-center gap-1.5 rounded-xl border border-border bg-background px-3 active:opacity-80 dark:border-dark-border dark:bg-dark-background"
              >
                <Pencil size={13} color={c.textPrimary} />
                <Text className="text-xs font-semibold text-primary dark:text-dark-primary">
                  Editar
                </Text>
              </Pressable>
            </View>

            <View className="rounded-xl border border-border/60 bg-background px-3.5 py-3 dark:border-dark-border/60 dark:bg-dark-background">
              {client.trainer_notes ? (
                <Text className="text-sm leading-5 text-primary dark:text-dark-primary">
                  {client.trainer_notes}
                </Text>
              ) : (
                <Text className="text-xs leading-5 text-secondary dark:text-dark-secondary">
                  Añade lesiones, objetivos o recordatorios de este alumno...
                </Text>
              )}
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
                    <ClientSessionAccordion
                      key={session.id}
                      session={session}
                      expanded={expandedSessionId === session.id}
                      onToggle={() =>
                        setExpandedSessionId((prev) =>
                          prev === session.id ? null : session.id,
                        )
                      }
                      onQuickMarkReviewed={() => handleQuickMarkSessionReviewed(session.id)}
                      onOpenReviewModal={() => {
                        Haptics.selectionAsync().catch(() => undefined);
                        setReviewModalSession(session);
                      }}
                      isMarkingReviewed={
                        reviewMutation.isPending && markingSessionId === session.id
                      }
                    />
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

          <View
            style={{ paddingBottom: Math.max(insets.bottom, 24) }}
            className="max-h-[82%] rounded-t-3xl border-t border-border bg-card px-5 pt-4 dark:border-dark-border dark:bg-dark-card"
          >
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
                          {isCurrent ? <Badge label="Ya asignado" tone="success" /> : null}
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
                      ) : isCurrent ? null : (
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

      {/* Modal: Notas privadas del coach */}
      <Modal
        visible={notesModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!updateNotesMutation.isPending) setNotesModalOpen(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 justify-end bg-black/55"
        >
          <Pressable
            className="flex-1"
            onPress={() => {
              if (!updateNotesMutation.isPending) setNotesModalOpen(false);
            }}
          />

          <View
            style={{ paddingBottom: Math.max(insets.bottom, 20) }}
            className="rounded-t-3xl border-t border-border bg-card px-5 pt-4 dark:border-dark-border dark:bg-dark-card"
          >
            <View className="mb-4 h-1.5 w-11 self-center rounded-full bg-border dark:bg-dark-border" />

            <View className="mb-4 flex-row items-center justify-between gap-3">
              <View className="flex-1 gap-0.5">
                <Text className="text-lg font-bold text-primary dark:text-dark-primary">
                  Notas privadas del coach
                </Text>
                <Text className="text-xs text-secondary dark:text-dark-secondary">
                  Solo visible para ti · {client?.full_name ?? 'Alumno'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar modal de notas"
                disabled={updateNotesMutation.isPending}
                onPress={() => setNotesModalOpen(false)}
                className="h-10 w-10 items-center justify-center rounded-full border border-border bg-background active:opacity-75 dark:border-dark-border dark:bg-dark-background"
              >
                <X size={18} color={c.textPrimary} />
              </Pressable>
            </View>

            {notesError ? (
              <View className="mb-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
                <Text className="text-xs font-medium text-danger">{notesError}</Text>
              </View>
            ) : null}

            <View className="mb-4 gap-1.5">
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                  Observaciones
                </Text>
                <Text
                  style={TAB_NUM}
                  className="text-[11px] font-medium text-secondary dark:text-dark-secondary"
                >
                  {notesDraft.length}/{MAX_NOTES_LENGTH}
                </Text>
              </View>
              <TextInput
                value={notesDraft}
                onChangeText={setNotesDraft}
                placeholder="Añade lesiones, objetivos o recordatorios de este alumno..."
                placeholderTextColor={c.textSecondary}
                multiline
                maxLength={MAX_NOTES_LENGTH}
                editable={!updateNotesMutation.isPending}
                textAlignVertical="top"
                className="min-h-[124px] rounded-xl border border-border bg-background px-3.5 py-3 text-sm leading-5 text-primary dark:border-dark-border dark:bg-dark-background dark:text-dark-primary"
              />
            </View>

            <Pressable
              accessibilityRole="button"
              disabled={updateNotesMutation.isPending}
              onPress={handleSaveNotes}
              className={`min-h-[52px] flex-row items-center justify-center gap-2 rounded-xl bg-accent px-4 active:scale-[0.99] active:opacity-90 dark:bg-dark-accent ${
                updateNotesMutation.isPending ? 'opacity-70' : ''
              }`}
            >
              {updateNotesMutation.isPending ? (
                <ActivityIndicator size="small" color={c.accentForeground} />
              ) : (
                <>
                  <Check size={18} color={c.accentForeground} strokeWidth={2.5} />
                  <Text
                    style={{ color: c.accentForeground }}
                    className="text-base font-bold tracking-tight"
                  >
                    Guardar notas
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal: Revisar sesión */}
      <ReviewSessionModal
        visible={reviewModalSession !== null}
        sessionId={reviewModalSession?.id ?? null}
        clientName={client?.full_name}
        sessionSubtitle={
          reviewModalSession
            ? formatSessionContext(
                reviewModalSession.day_name,
                reviewModalSession.routine_name,
              )
            : undefined
        }
        onClose={() => setReviewModalSession(null)}
        onSuccess={(message) => {
          setAssignFeedback({ type: 'success', message });
        }}
      />
    </ScreenContainer>
  );
}
