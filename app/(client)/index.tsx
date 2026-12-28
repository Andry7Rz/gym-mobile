import { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ChevronRight } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useClientAnalytics,
  useClientSessionsHistory,
} from '../../src/api/analytics.api';
import { useConversations } from '../../src/api/message.api';
import { useMyProfile } from '../../src/api/profile.api';
import {
  type Routine,
  type RoutineDay,
  useMyRoutines,
} from '../../src/api/routine.api';
import {
  TodayHeroCard,
  type TodayHeroState,
} from '../../src/components/home/TodayHeroCard';
import { WeeklyRhythmCard } from '../../src/components/home/WeeklyRhythmCard';
import {
  formatKg,
  formatShortDate,
  parseSafeDate,
} from '../../src/components/progress/progress.utils';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { ProfileCornerButton, UserAvatar } from '../../src/components/ui/UserAvatar';
import { dayName, todayDow } from '../../src/components/workouts/routine.utils';
import { useAuthStore } from '../../src/store/auth.store';
import { useRoutineDraftStore } from '../../src/store/routineDraft.store';
import { useThemeColors } from '../../src/store/theme.store';
import { useWorkoutSessionStore } from '../../src/store/workoutSession.store';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

const WEEKDAYS_UPPER = [
  'DOMINGO',
  'LUNES',
  'MARTES',
  'MIÉRCOLES',
  'JUEVES',
  'VIERNES',
  'SÁBADO',
] as const;

const MONTHS_UPPER = [
  'ENE',
  'FEB',
  'MAR',
  'ABR',
  'MAY',
  'JUN',
  'JUL',
  'AGO',
  'SEP',
  'OCT',
  'NOV',
  'DIC',
] as const;

function formatTodayEditorialDate(date: Date): string {
  const weekday = WEEKDAYS_UPPER[date.getDay()] ?? '';
  const month = MONTHS_UPPER[date.getMonth()] ?? '';
  return `${weekday}, ${date.getDate()} ${month}`;
}

function formatDynamicGreeting(firstName: string | undefined): string {
  const hour = new Date().getHours();
  const base =
    hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';
  const cleanName = firstName?.trim();
  return cleanName ? `${base}, ${cleanName}` : base;
}

function isSameLocalDay(isoDate: string, reference: Date): boolean {
  const parsed = parseSafeDate(isoDate);
  if (!parsed) return false;
  return (
    parsed.getFullYear() === reference.getFullYear() &&
    parsed.getMonth() === reference.getMonth() &&
    parsed.getDate() === reference.getDate()
  );
}

function formatRelativeDayLabel(isoDate: string): string {
  const parsed = parseSafeDate(isoDate);
  if (!parsed) return formatShortDate(isoDate);

  const now = new Date();
  const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dateMs = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate(),
  ).getTime();
  const diffDays = Math.round((todayMs - dateMs) / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 'Hoy';
  if (diffDays === 1) return 'Ayer';
  if (diffDays < 30) return `Hace ${diffDays} días`;
  return formatShortDate(isoDate);
}

function findNextScheduledLabel(routine: Routine, currentDow: number): string | null {
  if (!routine.days.length) return null;
  for (let offset = 1; offset <= 7; offset += 1) {
    const candidateDow = ((currentDow - 1 + offset) % 7) + 1;
    const match = routine.days.find((d) => d.day_of_week === candidateDow);
    if (match) {
      const prefix = offset === 1 ? 'Mañana' : dayName(match.day_of_week);
      return `${prefix}: ${match.name}`;
    }
  }
  return null;
}

export default function ClientHomeScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const activeSession = useWorkoutSessionStore((s) => s.session);
  const startWorkoutSession = useWorkoutSessionStore((s) => s.startSession);
  const startCreateRoutine = useRoutineDraftStore((s) => s.startCreate);

  const parsedUserId = user?.id ? Number(user.id) : NaN;
  const clientId = Number.isFinite(parsedUserId) && parsedUserId > 0 ? parsedUserId : null;

  const profileQuery = useMyProfile();
  const routinesQuery = useMyRoutines();
  const analyticsQuery = useClientAnalytics(clientId);
  const sessionsQuery = useClientSessionsHistory(clientId);
  const conversationsQuery = useConversations();

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        profileQuery.refetch(),
        routinesQuery.refetch(),
        analyticsQuery.refetch(),
        sessionsQuery.refetch(),
        conversationsQuery.refetch(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [
    profileQuery,
    routinesQuery,
    analyticsQuery,
    sessionsQuery,
    conversationsQuery,
  ]);

  const firstName = profileQuery.data?.first_name || user?.first_name;
  const editorialDate = useMemo(() => formatTodayEditorialDate(new Date()), []);
  const greeting = formatDynamicGreeting(firstName);

  const activeRoutine = useMemo(
    () => (routinesQuery.data ?? []).find((r) => r.is_active) ?? null,
    [routinesQuery.data],
  );

  const completedSessions = useMemo(
    () =>
      (sessionsQuery.data ?? []).filter(
        (s) => s.status === 'COMPLETED' || !s.status,
      ),
    [sessionsQuery.data],
  );

  const todayCompletedSession = useMemo(() => {
    const now = new Date();
    return completedSessions.find((s) => isSameLocalDay(s.session_date, now)) ?? null;
  }, [completedSessions]);

  const heroState = useMemo<TodayHeroState>(() => {
    if (todayCompletedSession) {
      return {
        kind: 'completed',
        session: todayCompletedSession,
        routineName: activeRoutine?.name ?? null,
      };
    }

    if (!activeRoutine) {
      return { kind: 'empty' };
    }

    const dow = todayDow();
    const todayDay = activeRoutine.days.find((d) => d.day_of_week === dow) ?? null;

    if (todayDay) {
      const isResumingThisDay =
        activeSession?.routineId === activeRoutine.id &&
        activeSession?.routineDayId === todayDay.id;

      return {
        kind: 'workout',
        routine: activeRoutine,
        day: todayDay,
        isResumingThisDay,
      };
    }

    return {
      kind: 'rest',
      routine: activeRoutine,
      nextDayLabel: findNextScheduledLabel(activeRoutine, dow),
    };
  }, [activeRoutine, activeSession, todayCompletedSession]);

  const handleStartWorkout = useCallback(
    (routine: Routine, day: RoutineDay) => {
      const openLive = () =>
        router.push({
          pathname: '/(client)/workout-session',
          params: { routineId: String(routine.id), dayId: String(day.id) },
        });

      const isResumingThisDay =
        activeSession?.routineId === routine.id &&
        activeSession?.routineDayId === day.id;

      if (isResumingThisDay) {
        openLive();
        return;
      }

      if (activeSession) {
        Alert.alert(
          'Entrenamiento en curso',
          `Ya tienes activa la sesión "${activeSession.dayName}". ¿Deseas retomarla o iniciar esta nueva?`,
          [
            { text: 'Cancelar', style: 'cancel' },
            {
              text: 'Retomar actual',
              onPress: () => router.push('/(client)/workout-session'),
            },
            {
              text: 'Iniciar nueva',
              style: 'destructive',
              onPress: () => {
                startWorkoutSession(routine, day);
                openLive();
              },
            },
          ],
        );
        return;
      }

      startWorkoutSession(routine, day);
      openLive();
    },
    [activeSession, startWorkoutSession],
  );

  const handleOpenRoutine = useCallback((routineId: number) => {
    router.push(`/(client)/routine/${routineId}`);
  }, []);

  const handleOpenWorkouts = useCallback(() => {
    router.push('/(client)/workouts');
  }, []);

  const handleCreateRoutine = useCallback(() => {
    startCreateRoutine('CLIENT');
    router.push('/(client)/routine-studio');
  }, [startCreateRoutine]);

  // Señal Viva A: mensaje sin leer del entrenador (o cualquier conversación con unread_count > 0)
  const unreadCoachConversation = useMemo(() => {
    const unread = (conversationsQuery.data ?? []).filter((conv) => conv.unread_count > 0);
    if (unread.length === 0) return null;
    return unread.find((conv) => conv.other_user.role_code === 'TRN') ?? unread[0];
  }, [conversationsQuery.data]);

  // Señal Viva B: última sesión (solo si no es la misma ya mostrada en el Hero)
  const latestDistinctSession = useMemo(() => {
    const latest = completedSessions[0] ?? null;
    if (!latest) return null;
    if (todayCompletedSession && latest.id === todayCompletedSession.id) {
      return null;
    }
    return latest;
  }, [completedSessions, todayCompletedSession]);

  const weeklyTargetDays =
    activeRoutine && activeRoutine.days.length > 0 ? activeRoutine.days.length : 4;
  const weeklyCompletedDays = analyticsQuery.data?.weekly_sessions_completed ?? 0;
  const streakDays = analyticsQuery.data?.current_streak_days ?? 0;
  const totalVolumeKg = analyticsQuery.data?.total_volume_kg ?? 0;

  const isHeroLoading =
    (routinesQuery.isLoading && !routinesQuery.data) ||
    (sessionsQuery.isLoading && !sessionsQuery.data);
  const isWeeklyLoading = analyticsQuery.isLoading && !analyticsQuery.data;

  const latestSessionMetrics = useMemo(() => {
    if (!latestDistinctSession) return '';
    const parts: string[] = [];
    if (
      latestDistinctSession.duration_minutes != null &&
      latestDistinctSession.duration_minutes > 0
    ) {
      parts.push(`${Math.round(latestDistinctSession.duration_minutes)} min`);
    }
    if (latestDistinctSession.total_volume_kg > 0) {
      parts.push(formatKg(latestDistinctSession.total_volume_kg));
    }
    return parts.join(' · ');
  }, [latestDistinctSession]);

  return (
    <View className="flex-1 bg-background dark:bg-dark-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 14,
          paddingBottom: Math.max(insets.bottom, 20) + 20,
          paddingHorizontal: 20,
          gap: 22,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={c.accent}
            colors={[c.accent]}
          />
        }
      >
        {/* 1. Cabecera Editorial */}
        <View className="gap-3.5">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1 gap-1">
              <Text
                style={[TAB_NUM, { letterSpacing: 1.1 }]}
                className="text-[11px] font-semibold uppercase text-secondary dark:text-dark-secondary"
              >
                {editorialDate}
              </Text>
              <Text
                numberOfLines={1}
                className="text-[26px] font-bold tracking-tight text-primary dark:text-dark-primary"
              >
                {greeting}
              </Text>
            </View>
            <ProfileCornerButton href="/(client)/profile" />
          </View>

          {/* Banner condicional de sesión en vivo */}
          {activeSession ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Volver al entrenamiento en curso: ${activeSession.dayName}`}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
                router.push('/(client)/workout-session');
              }}
              style={{ borderRadius: 16 }}
              className="min-h-[48px] flex-row items-center justify-between gap-3 border border-accent/35 bg-accent/10 px-4 py-2.5 active:opacity-80 dark:border-dark-accent/40 dark:bg-dark-accent/15"
            >
              <View className="flex-1 flex-row items-center gap-2.5">
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: c.accent,
                  }}
                />
                <Text
                  numberOfLines={1}
                  className="flex-1 text-xs font-bold text-accent dark:text-dark-accent"
                >
                  Entrenamiento en curso · {activeSession.dayName}
                </Text>
              </View>
              <ChevronRight size={16} color={c.accent} />
            </Pressable>
          ) : null}
        </View>

        {/* 2. Tarjeta Hero — Tu sesión de hoy */}
        {isHeroLoading ? (
          <Skeleton height={248} className="rounded-[26px]" />
        ) : (
          <TodayHeroCard
            state={heroState}
            onStartWorkout={handleStartWorkout}
            onOpenRoutine={handleOpenRoutine}
            onOpenWorkouts={handleOpenWorkouts}
            onCreateRoutine={handleCreateRoutine}
          />
        )}

        {/* 3. Tarjeta "Tu semana" */}
        {isWeeklyLoading ? (
          <Skeleton height={216} className="rounded-[24px]" />
        ) : (
          <WeeklyRhythmCard
            completedDays={weeklyCompletedDays}
            targetDays={weeklyTargetDays}
            streakDays={streakDays}
            totalVolumeKg={totalVolumeKg}
          />
        )}

        {/* 4. Señales Vivas */}
        {unreadCoachConversation || latestDistinctSession ? (
          <View className="gap-4">
            {/* A) Aviso de Coach (solo si hay mensajes sin leer) */}
            {unreadCoachConversation ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Abrir chat con ${unreadCoachConversation.other_user.full_name}`}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => undefined);
                  router.push(
                    `/(client)/chat/${unreadCoachConversation.other_user.id}`,
                  );
                }}
                style={{ borderRadius: 22 }}
                className="flex-row items-center gap-3.5 border border-accent/35 bg-card px-4 py-4 active:opacity-80 dark:border-dark-accent/40 dark:bg-dark-card"
              >
                <UserAvatar
                  size={44}
                  avatarId={unreadCoachConversation.other_user.avatar_id}
                  firstName={unreadCoachConversation.other_user.first_name}
                  lastName={unreadCoachConversation.other_user.last_name}
                  fullName={unreadCoachConversation.other_user.full_name}
                />

                <View className="flex-1 gap-0.5">
                  <Text
                    numberOfLines={1}
                    className="text-sm font-bold text-primary dark:text-dark-primary"
                  >
                    Mensaje de{' '}
                    {unreadCoachConversation.other_user.first_name ||
                      unreadCoachConversation.other_user.full_name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="text-xs text-secondary dark:text-dark-secondary"
                  >
                    {unreadCoachConversation.last_message?.content ||
                      'Tienes un mensaje nuevo'}
                  </Text>
                </View>

                <View className="flex-row items-center gap-2">
                  <View
                    style={{ backgroundColor: c.accent }}
                    className="h-6 min-w-[24px] items-center justify-center rounded-full px-2"
                  >
                    <Text
                      style={[TAB_NUM, { color: c.accentForeground }]}
                      className="text-xs font-bold"
                    >
                      {unreadCoachConversation.unread_count > 9
                        ? '9+'
                        : unreadCoachConversation.unread_count}
                    </Text>
                  </View>
                  <ChevronRight size={17} color={c.textSecondary} />
                </View>
              </Pressable>
            ) : null}

            {/* B) Última sesión (solo si existe historial distinto al Hero de hoy) */}
            {latestDistinctSession ? (
              <View className="gap-2.5">
                <Text
                  style={{ letterSpacing: 1.1 }}
                  className="px-1 text-[11px] font-semibold uppercase text-secondary dark:text-dark-secondary"
                >
                  Última sesión
                </Text>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => undefined);
                    router.push('/(client)/workouts');
                  }}
                  style={{ borderRadius: 22 }}
                  className="flex-row items-center justify-between gap-3 border border-border bg-card px-5 py-4 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
                >
                  <View className="flex-1 gap-0.5">
                    <Text
                      numberOfLines={1}
                      className="text-sm font-bold text-primary dark:text-dark-primary"
                    >
                      {latestDistinctSession.day_name ||
                        latestDistinctSession.routine_name ||
                        'Entrenamiento'}
                    </Text>
                    <Text
                      style={TAB_NUM}
                      className="text-xs font-medium text-secondary dark:text-dark-secondary"
                    >
                      {formatRelativeDayLabel(latestDistinctSession.session_date)}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-2">
                    {latestSessionMetrics ? (
                      <Text
                        style={TAB_NUM}
                        className="text-xs font-semibold text-secondary dark:text-dark-secondary"
                      >
                        {latestSessionMetrics}
                      </Text>
                    ) : null}
                    <ChevronRight size={17} color={c.textSecondary} />
                  </View>
                </Pressable>
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
