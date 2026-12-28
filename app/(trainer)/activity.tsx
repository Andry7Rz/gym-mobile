import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  MessageCircle,
  MessageSquareText,
  StickyNote,
  User,
  X,
} from 'lucide-react-native';
import { extractApiErrorMessage } from '../../src/api/client';
import {
  type TrainerActivitySession,
  type TrainerAlert,
  useReviewSession,
  useTrainerActivity,
} from '../../src/api/trainer.api';
import { formatWeekdayDate } from '../../src/components/progress/progress.utils';
import { ReviewSessionModal } from '../../src/components/trainer/ReviewSessionModal';
import {
  formatSessionContext,
  formatSessionMetricsLine,
  groupSessionSets,
} from '../../src/components/trainer/trainer.utils';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { ProfileCornerButton, UserAvatar } from '../../src/components/ui/UserAvatar';
import { useThemeColors } from '../../src/store/theme.store';

type SessionFilter = 'pending' | 'all';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

function AlertRowCard({ alert }: { alert: TrainerAlert }) {
  const c = useThemeColors();

  const config = useMemo(() => {
    if (alert.reason === 'HIGH_RPE') {
      return {
        containerClass: 'border-warning/35 bg-warning/10',
        buttonClass: 'border-warning/40 bg-card dark:bg-dark-card',
        buttonTextClass: 'text-warning',
        actionLabel: 'Chat',
        icon: <AlertTriangle size={13} color={c.warning} />,
        onPress: () => router.push(`/(trainer)/chat/${alert.client_id}`),
      };
    }
    if (alert.reason === 'NO_ROUTINE') {
      return {
        containerClass:
          'border-accent/35 bg-accent/10 dark:border-dark-accent/35 dark:bg-dark-accent/15',
        buttonClass: 'border-accent/35 bg-card dark:border-dark-accent/35 dark:bg-dark-card',
        buttonTextClass: 'text-accent dark:text-dark-accent',
        actionLabel: 'Ver perfil',
        icon: <Dumbbell size={13} color={c.accent} />,
        onPress: () => router.push(`/(trainer)/client/${alert.client_id}`),
      };
    }
    return {
      containerClass: 'border-border bg-card dark:border-dark-border dark:bg-dark-card',
      buttonClass:
        'border-border bg-background dark:border-dark-border dark:bg-dark-background',
      buttonTextClass: 'text-primary dark:text-dark-primary',
      actionLabel: 'Escribir',
      icon: <Clock size={13} color={c.textSecondary} />,
      onPress: () => router.push(`/(trainer)/chat/${alert.client_id}`),
    };
  }, [alert.client_id, alert.reason, c.accent, c.textSecondary, c.warning]);

  return (
    <View
      className={`flex-row items-center gap-3 rounded-2xl border px-3.5 py-3 ${config.containerClass}`}
    >
      <UserAvatar
        size={40}
        avatarId={alert.avatar_id}
        fullName={alert.full_name}
      />
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-center gap-1.5">
          {config.icon}
          <Text
            numberOfLines={1}
            className="flex-1 text-sm font-bold text-primary dark:text-dark-primary"
          >
            {alert.full_name}
          </Text>
        </View>
        <Text
          numberOfLines={2}
          className="text-xs leading-4 text-secondary dark:text-dark-secondary"
        >
          {alert.detail}
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${config.actionLabel} para ${alert.full_name}`}
        onPress={() => {
          Haptics.selectionAsync().catch(() => undefined);
          config.onPress();
        }}
        className={`min-h-[38px] flex-row items-center justify-center gap-1 rounded-xl border px-3 active:opacity-80 ${config.buttonClass}`}
      >
        {alert.reason === 'NO_ROUTINE' ? (
          <User size={13} color={c.accent} />
        ) : (
          <MessageCircle
            size={13}
            color={alert.reason === 'HIGH_RPE' ? c.warning : c.textPrimary}
          />
        )}
        <Text className={`text-xs font-bold ${config.buttonTextClass}`}>
          {config.actionLabel}
        </Text>
      </Pressable>
    </View>
  );
}

function ActivitySessionAccordion({
  session,
  expanded,
  onToggle,
  onQuickMarkReviewed,
  onOpenReviewModal,
  isMarkingReviewed,
}: {
  session: TrainerActivitySession;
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

  const contextLine = formatSessionContext(session.day_name, session.routine_name);

  return (
    <Card className="overflow-hidden p-0">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => {
          Haptics.selectionAsync().catch(() => undefined);
          onToggle();
        }}
        className="gap-2.5 p-4 active:opacity-85"
      >
        <View className="flex-row items-center gap-3">
          <UserAvatar
            size={42}
            avatarId={session.client.avatar_id}
            fullName={session.client.full_name}
          />
          <View className="flex-1 gap-0.5">
            <Text
              numberOfLines={1}
              className="text-base font-bold text-primary dark:text-dark-primary"
            >
              {session.client.full_name}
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

        <View className="gap-0.5 pl-1">
          <Text
            numberOfLines={1}
            className="text-sm font-semibold text-primary dark:text-dark-primary"
          >
            {contextLine}
          </Text>
          <Text
            style={TAB_NUM}
            numberOfLines={1}
            className="text-xs font-medium text-secondary dark:text-dark-secondary"
          >
            {metricsLine}
          </Text>
        </View>
      </Pressable>

      {expanded ? (
        <View className="gap-3.5 border-t border-border bg-background/50 px-4 pb-4 pt-3.5 dark:border-dark-border dark:bg-dark-background/40">
          {/* Nota del alumno */}
          {session.notes ? (
            <View className="flex-row items-start gap-2 rounded-xl border border-border/70 bg-card px-3 py-2.5 dark:border-dark-border/70 dark:bg-dark-card">
              <StickyNote size={14} color={c.textSecondary} style={{ marginTop: 2 }} />
              <View className="flex-1 gap-0.5">
                <Text className="text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                  Nota del alumno
                </Text>
                <Text className="text-xs leading-5 text-primary dark:text-dark-primary">
                  {session.notes}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Ejercicios agrupados */}
          {groupedExercises.length > 0 ? (
            <View className="gap-2">
              <Text className="text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                Ejercicios registrados
              </Text>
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
            </View>
          ) : null}

          {/* Estado revisado o acciones de revisión */}
          {isReviewed ? (
            <View className="flex-row items-start gap-2 rounded-xl border border-border bg-card px-3 py-2.5 dark:border-dark-border dark:bg-dark-card">
              <CheckCircle2 size={15} color={c.success} style={{ marginTop: 1 }} />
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
            <View className="flex-row gap-2.5 pt-0.5">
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
                className={`min-h-[48px] flex-[1.25] flex-row items-center justify-center gap-1.5 rounded-xl bg-accent px-3 active:scale-[0.98] active:opacity-90 dark:bg-dark-accent ${
                  isMarkingReviewed ? 'opacity-60' : ''
                }`}
              >
                <MessageSquareText size={15} color={c.accentForeground} />
                <Text
                  style={{ color: c.accentForeground }}
                  numberOfLines={1}
                  className="text-xs font-bold"
                >
                  Revisar y enviar feedback
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      ) : null}
    </Card>
  );
}

export default function TrainerActivityScreen() {
  const c = useThemeColors();
  const activityQuery = useTrainerActivity();
  const reviewMutation = useReviewSession();

  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<SessionFilter>('pending');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [markingSessionId, setMarkingSessionId] = useState<number | null>(null);
  const [modalSession, setModalSession] = useState<TrainerActivitySession | null>(null);
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const summary = activityQuery.data?.summary;
  const alerts = useMemo(() => activityQuery.data?.alerts ?? [], [activityQuery.data?.alerts]);
  const allSessions = useMemo(
    () => activityQuery.data?.recent_sessions ?? [],
    [activityQuery.data?.recent_sessions],
  );

  const pendingSessionsCount = useMemo(
    () => allSessions.filter((s) => !s.trainer_reviewed_at).length,
    [allSessions],
  );

  const filteredSessions = useMemo(() => {
    if (filter === 'pending') {
      return allSessions.filter((s) => !s.trainer_reviewed_at);
    }
    return allSessions;
  }, [allSessions, filter]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await activityQuery.refetch();
    } finally {
      setRefreshing(false);
    }
  }, [activityQuery]);

  const handleQuickMarkReviewed = (sessionId: number) => {
    if (reviewMutation.isPending) return;
    setBanner(null);
    setMarkingSessionId(sessionId);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

    reviewMutation.mutate(
      { sessionId, feedback: null, send_to_chat: false },
      {
        onSuccess: () => {
          setMarkingSessionId(null);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          setBanner({ type: 'success', message: 'Sesión marcada como revisada.' });
        },
        onError: (err) => {
          setMarkingSessionId(null);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
            () => undefined,
          );
          setBanner({ type: 'error', message: extractApiErrorMessage(err) });
        },
      },
    );
  };

  const pendingCount = summary?.pending_reviews_count ?? 0;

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
            Actividad
          </Text>
          <Text className="text-sm text-secondary dark:text-dark-secondary">
            Seguimiento diario y revisión de entrenamientos
          </Text>
        </View>
        <ProfileCornerButton href="/(trainer)/profile" />
      </View>

      {/* Banner de confirmación / error */}
      {banner ? (
        <View
          className={`flex-row items-center justify-between gap-2.5 rounded-xl border px-4 py-3 ${
            banner.type === 'success'
              ? 'border-success/40 bg-success/10'
              : 'border-danger/40 bg-danger/10'
          }`}
        >
          <View className="flex-1 flex-row items-center gap-2">
            {banner.type === 'success' ? (
              <CheckCircle2 size={16} color={c.success} />
            ) : null}
            <Text
              className={`flex-1 text-xs font-semibold ${
                banner.type === 'success' ? 'text-success' : 'text-danger'
              }`}
            >
              {banner.message}
            </Text>
          </View>
          <Pressable hitSlop={8} onPress={() => setBanner(null)}>
            <X size={15} color={banner.type === 'success' ? c.success : c.danger} />
          </Pressable>
        </View>
      ) : null}

      {activityQuery.isLoading && !activityQuery.data ? (
        <View className="gap-4">
          <View className="flex-row gap-2.5">
            <View className="flex-1">
              <Skeleton height={82} />
            </View>
            <View className="flex-1">
              <Skeleton height={82} />
            </View>
            <View className="flex-1">
              <Skeleton height={82} />
            </View>
          </View>
          <Skeleton height={96} />
          <Skeleton height={116} />
          <Skeleton height={116} />
        </View>
      ) : activityQuery.isError && !activityQuery.data ? (
        <Card className="items-center gap-3 py-8">
          <Text className="text-center text-sm text-danger">
            {extractApiErrorMessage(activityQuery.error)}
          </Text>
          <Button
            title="Reintentar"
            variant="secondary"
            loading={activityQuery.isRefetching}
            onPress={() => void activityQuery.refetch()}
          />
        </Card>
      ) : (
        <>
          {/* 1. Resumen rápido (3 tarjetas compactas) */}
          <View className="flex-row gap-2.5">
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                setFilter('pending');
              }}
              className={`flex-1 gap-1 rounded-2xl border p-3.5 active:opacity-85 ${
                pendingCount > 0
                  ? 'border-accent/40 bg-accent/10 dark:border-dark-accent/40 dark:bg-dark-accent/15'
                  : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
              }`}
            >
              <Text
                numberOfLines={1}
                className={`text-[11px] font-semibold uppercase tracking-wider ${
                  pendingCount > 0
                    ? 'text-accent dark:text-dark-accent'
                    : 'text-secondary dark:text-dark-secondary'
                }`}
              >
                Por revisar
              </Text>
              <Text
                style={TAB_NUM}
                className={`text-2xl font-extrabold tracking-tight ${
                  pendingCount > 0
                    ? 'text-accent dark:text-dark-accent'
                    : 'text-primary dark:text-dark-primary'
                }`}
              >
                {pendingCount}
              </Text>
            </Pressable>

            <View className="flex-1 gap-1 rounded-2xl border border-border bg-card p-3.5 dark:border-dark-border dark:bg-dark-card">
              <Text
                numberOfLines={1}
                className="text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary"
              >
                Activos
              </Text>
              <Text
                style={TAB_NUM}
                className="text-2xl font-extrabold tracking-tight text-primary dark:text-dark-primary"
              >
                {summary?.active_clients_count ?? 0}
              </Text>
            </View>

            <View
              className={`flex-1 gap-1 rounded-2xl border p-3.5 ${
                alerts.length > 0
                  ? 'border-warning/35 bg-warning/10'
                  : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
              }`}
            >
              <Text
                numberOfLines={1}
                className={`text-[11px] font-semibold uppercase tracking-wider ${
                  alerts.length > 0
                    ? 'text-warning'
                    : 'text-secondary dark:text-dark-secondary'
                }`}
              >
                Alertas
              </Text>
              <Text
                style={TAB_NUM}
                className={`text-2xl font-extrabold tracking-tight ${
                  alerts.length > 0
                    ? 'text-warning'
                    : 'text-primary dark:text-dark-primary'
                }`}
              >
                {alerts.length}
              </Text>
            </View>
          </View>

          {/* 2. Radar de seguimiento (solo visible si alerts.length > 0) */}
          {alerts.length > 0 ? (
            <View className="gap-3">
              <View className="flex-row items-center justify-between">
                <Text className="text-base font-bold text-primary dark:text-dark-primary">
                  Radar de seguimiento
                </Text>
                <Text
                  style={TAB_NUM}
                  className="text-xs font-semibold text-secondary dark:text-dark-secondary"
                >
                  {alerts.length} {alerts.length === 1 ? 'aviso' : 'avisos'}
                </Text>
              </View>

              <View className="gap-2.5">
                {alerts.map((alert, idx) => (
                  <AlertRowCard
                    key={`${alert.client_id}-${alert.reason}-${idx}`}
                    alert={alert}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {/* 3. Bandeja de Entrenamientos Terminados */}
          <View className="gap-3.5">
            <View className="flex-row items-center justify-between gap-3">
              <Text className="text-base font-bold text-primary dark:text-dark-primary">
                Entrenamientos
              </Text>

              {/* Filtro simple Por revisar | Todos */}
              <View className="flex-row rounded-xl border border-border bg-card p-1 dark:border-dark-border dark:bg-dark-card">
                {(
                  [
                    {
                      id: 'pending' as const,
                      label:
                        pendingSessionsCount > 0
                          ? `Por revisar (${pendingSessionsCount})`
                          : 'Por revisar',
                    },
                    { id: 'all' as const, label: 'Todos' },
                  ] as const
                ).map((tab) => {
                  const active = filter === tab.id;
                  return (
                    <Pressable
                      key={tab.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => undefined);
                        setFilter(tab.id);
                      }}
                      className={`min-h-[34px] items-center justify-center rounded-lg px-3 ${
                        active ? 'bg-accent dark:bg-dark-accent' : ''
                      }`}
                    >
                      <Text
                        style={[
                          TAB_NUM,
                          active ? { color: c.accentForeground } : undefined,
                        ]}
                        className={`text-xs font-semibold ${
                          active ? '' : 'text-secondary dark:text-dark-secondary'
                        }`}
                      >
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {filteredSessions.length === 0 ? (
              <Card className="items-center gap-2.5 px-6 py-8">
                <View className="h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 dark:bg-dark-accent/15">
                  <CheckCircle2 size={22} color={c.accent} />
                </View>
                <Text className="text-center text-base font-bold text-primary dark:text-dark-primary">
                  {filter === 'pending'
                    ? 'Todo al día'
                    : 'Sin entrenamientos recientes'}
                </Text>
                <Text className="text-center text-xs leading-5 text-secondary dark:text-dark-secondary">
                  {filter === 'pending'
                    ? 'No tienes sesiones pendientes de revisar en este momento.'
                    : 'Cuando tus alumnos completen sesiones aparecerán aquí para que puedas revisarlas.'}
                </Text>
                {filter === 'pending' && allSessions.length > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => undefined);
                      setFilter('all');
                    }}
                    className="mt-1 min-h-[42px] items-center justify-center rounded-xl border border-border bg-background px-4 active:opacity-80 dark:border-dark-border dark:bg-dark-background"
                  >
                    <Text className="text-xs font-bold text-primary dark:text-dark-primary">
                      Ver todos ({allSessions.length})
                    </Text>
                  </Pressable>
                ) : null}
              </Card>
            ) : (
              <View className="gap-3">
                {filteredSessions.map((session) => (
                  <ActivitySessionAccordion
                    key={session.id}
                    session={session}
                    expanded={expandedId === session.id}
                    onToggle={() =>
                      setExpandedId((prev) => (prev === session.id ? null : session.id))
                    }
                    onQuickMarkReviewed={() => handleQuickMarkReviewed(session.id)}
                    onOpenReviewModal={() => {
                      Haptics.selectionAsync().catch(() => undefined);
                      setModalSession(session);
                    }}
                    isMarkingReviewed={
                      reviewMutation.isPending && markingSessionId === session.id
                    }
                  />
                ))}
              </View>
            )}
          </View>
        </>
      )}

      <ReviewSessionModal
        visible={modalSession !== null}
        sessionId={modalSession?.id ?? null}
        clientName={modalSession?.client.full_name}
        sessionSubtitle={
          modalSession
            ? formatSessionContext(modalSession.day_name, modalSession.routine_name)
            : undefined
        }
        onClose={() => setModalSession(null)}
        onSuccess={(message) => {
          setBanner({ type: 'success', message });
        }}
      />
    </ScreenContainer>
  );
}
