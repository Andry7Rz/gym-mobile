import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {
  CalendarDays,
  ChevronRight,
  Compass,
  Dumbbell,
} from 'lucide-react-native';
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
import type { WorkoutSessionHistory } from '../../src/api/session.api';
import { HomeProgressBento } from '../../src/components/home/HomeProgressBento';
import {
  SelectedDayCard,
  type SelectedDayState,
} from '../../src/components/home/SelectedDayCard';
import {
  WeeklyStripSelector,
  type WeeklyStripDayItem,
} from '../../src/components/home/WeeklyStripSelector';
import {
  findNextTrainingDay,
  formatRelativeSessionDate,
  formatShortEditorialDate,
  formatVolumeByUnit,
  getCurrentWeekDays,
  toLocalDateKey,
} from '../../src/components/home/home.utils';
import { parseSafeDate } from '../../src/components/progress/progress.utils';
import { Badge } from '../../src/components/ui/Badge';
import { Skeleton } from '../../src/components/ui/Skeleton';
import {
  HeaderCornerActions,
  UserAvatar,
} from '../../src/components/ui/UserAvatar';
import { goalLabel, todayDow } from '../../src/components/workouts/routine.utils';
import { useAuthStore } from '../../src/store/auth.store';
import { useRoutineDraftStore } from '../../src/store/routineDraft.store';
import {
  useFontScaleMultiplier,
  useSettingsStore,
} from '../../src/store/settings.store';
import { useThemeColors } from '../../src/store/theme.store';
import { useWorkoutSessionStore } from '../../src/store/workoutSession.store';
import { triggerHaptic } from '../../src/utils/haptics';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

function LiveSessionBanner({
  dayName,
  onPress,
}: {
  dayName: string;
  onPress: () => void;
}) {
  const c = useThemeColors();
  const reduceMotion = useSettingsStore((s) => s.reduceMotion);
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(0.35, { duration: 750, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 750, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, [pulse, reduceMotion]);

  const dotStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Volver a la sesión en curso: ${dayName}`}
      onPress={() => {
        triggerHaptic('light');
        onPress();
      }}
      style={{ borderRadius: 16 }}
      className="min-h-[48px] flex-row items-center justify-between gap-3 border border-accent/35 bg-accent/10 px-4 py-2.5 active:opacity-80 dark:border-dark-accent/40 dark:bg-dark-accent/15"
    >
      <View className="flex-1 flex-row items-center gap-2.5">
        <Animated.View
          style={[
            {
              width: 9,
              height: 9,
              borderRadius: 4.5,
              backgroundColor: c.accent,
            },
            dotStyle,
          ]}
        />
        <Text
          numberOfLines={1}
          className="flex-1 text-xs font-bold text-accent dark:text-dark-accent"
        >
          Sesión en curso · {dayName}
        </Text>
      </View>
      <ChevronRight size={16} color={c.accent} />
    </Pressable>
  );
}

export default function ClientHomeScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const fontScale = useFontScaleMultiplier();
  const weightUnit = useSettingsStore((s) => s.weightUnit);

  const user = useAuthStore((s) => s.user);
  const activeSession = useWorkoutSessionStore((s) => s.session);
  const startWorkoutSession = useWorkoutSessionStore((s) => s.startSession);
  const startCreateRoutine = useRoutineDraftStore((s) => s.startCreate);

  const parsedUserId = user?.id ? Number(user.id) : NaN;
  const clientId =
    Number.isFinite(parsedUserId) && parsedUserId > 0 ? parsedUserId : null;

  const profileQuery = useMyProfile();
  const routinesQuery = useMyRoutines();
  const analyticsQuery = useClientAnalytics(clientId);
  const sessionsQuery = useClientSessionsHistory(clientId);
  const conversationsQuery = useConversations();

  const currentDow = todayDow();
  const [selectedDow, setSelectedDow] = useState<number>(currentDow);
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

  const firstName = (profileQuery.data?.first_name || user?.first_name || '').trim();
  const shortDate = useMemo(() => formatShortEditorialDate(new Date()), []);
  const greeting = firstName ? `Hola, ${firstName}` : 'Hola';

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

  const weekBaseDays = useMemo(() => getCurrentWeekDays(new Date()), []);

  // Mapa de sesiones completadas durante la semana calendario actual (por YYYY-MM-DD)
  const completedSessionByDateKey = useMemo(() => {
    const validKeys = new Set(weekBaseDays.map((d) => d.dateKey));
    const map = new Map<string, WorkoutSessionHistory>();
    for (const s of completedSessions) {
      const parsed = parseSafeDate(s.session_date);
      if (!parsed) continue;
      const key = toLocalDateKey(parsed);
      if (validKeys.has(key) && !map.has(key)) {
        map.set(key, s);
      }
    }
    return map;
  }, [completedSessions, weekBaseDays]);

  const scheduledDows = useMemo(
    () => new Set((activeRoutine?.days ?? []).map((d) => d.day_of_week)),
    [activeRoutine],
  );

  const stripDays = useMemo<WeeklyStripDayItem[]>(
    () =>
      weekBaseDays.map((d) => ({
        ...d,
        isToday: d.dow === currentDow,
        hasRoutine: scheduledDows.has(d.dow),
        isCompleted: completedSessionByDateKey.has(d.dateKey),
      })),
    [weekBaseDays, currentDow, scheduledDows, completedSessionByDateKey],
  );

  const selectedDayInfo = useMemo(
    () => stripDays.find((d) => d.dow === selectedDow) ?? stripDays[0],
    [stripDays, selectedDow],
  );

  const selectedDayState = useMemo<SelectedDayState>(() => {
    const completedForDay = selectedDayInfo
      ? completedSessionByDateKey.get(selectedDayInfo.dateKey) ?? null
      : null;

    if (completedForDay) {
      return {
        kind: 'completed',
        session: completedForDay,
        selectedDow,
        todayDow: currentDow,
        routineName: activeRoutine?.name ?? null,
      };
    }

    if (!activeRoutine) {
      return { kind: 'empty' };
    }

    const routineDay =
      activeRoutine.days.find((d) => d.day_of_week === selectedDow) ?? null;

    if (routineDay) {
      const isResumingThisDay =
        activeSession?.routineId === activeRoutine.id &&
        activeSession?.routineDayId === routineDay.id;

      return {
        kind: 'workout',
        routine: activeRoutine,
        day: routineDay,
        selectedDow,
        todayDow: currentDow,
        isResumingThisDay,
      };
    }

    return {
      kind: 'rest',
      routine: activeRoutine,
      selectedDow,
      todayDow: currentDow,
      nextWorkout: findNextTrainingDay(activeRoutine, selectedDow),
    };
  }, [
    activeRoutine,
    activeSession,
    completedSessionByDateKey,
    currentDow,
    selectedDayInfo,
    selectedDow,
  ]);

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
          'Sesión en curso',
          `Ya tienes activa "${activeSession.dayName}". ¿Deseas retomarla o iniciar esta nueva?`,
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

  const handleCreateRoutine = useCallback(() => {
    startCreateRoutine('CLIENT');
    router.push('/(client)/routine-studio');
  }, [startCreateRoutine]);

  const handleOpenPublicRoutines = useCallback(() => {
    router.push('/(client)/public-routines');
  }, []);

  // A) Mensaje sin leer del Coach (solo si unread_count > 0)
  const unreadCoachConversation = useMemo(() => {
    const unread = (conversationsQuery.data ?? []).filter(
      (conv) => conv.unread_count > 0,
    );
    if (unread.length === 0) return null;
    return unread.find((conv) => conv.other_user.role_code === 'TRN') ?? unread[0];
  }, [conversationsQuery.data]);

  // C) Último entrenamiento registrado
  const latestSession = completedSessions[0] ?? null;
  const latestSessionMetrics = useMemo(() => {
    if (!latestSession) return '';
    const parts: string[] = [];
    if (latestSession.duration_minutes != null && latestSession.duration_minutes > 0) {
      parts.push(`${Math.round(latestSession.duration_minutes)} min`);
    }
    if (latestSession.total_volume_kg > 0) {
      parts.push(formatVolumeByUnit(latestSession.total_volume_kg, weightUnit));
    }
    return parts.join(' · ');
  }, [latestSession, weightUnit]);

  const weeklyTargetDays =
    activeRoutine && activeRoutine.days.length > 0 ? activeRoutine.days.length : 4;
  const weeklyCompletedDays =
    analyticsQuery.data?.weekly_sessions_completed ??
    completedSessionByDateKey.size;
  const streakDays = analyticsQuery.data?.current_streak_days ?? 0;
  const totalVolumeKg = analyticsQuery.data?.total_volume_kg ?? 0;
  const totalSessions = analyticsQuery.data?.total_sessions ?? completedSessions.length;

  const isDayCardLoading =
    (routinesQuery.isLoading && !routinesQuery.data) ||
    (sessionsQuery.isLoading && !sessionsQuery.data);
  const isBentoLoading = analyticsQuery.isLoading && !analyticsQuery.data;

  return (
    <View className="flex-1 bg-background dark:bg-dark-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: Math.max(insets.bottom, 20) + 22,
          paddingHorizontal: 20,
          gap: 18,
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
        {/* 1. Cabecera Limpia + Banner Condicional de Sesión en Vivo */}
        <View className="gap-3">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1 gap-0.5">
              <Text
                style={[TAB_NUM, { letterSpacing: 1 }]}
                className="text-[11px] font-bold uppercase text-secondary dark:text-dark-secondary"
              >
                {shortDate}
              </Text>
              <Text
                numberOfLines={1}
                style={{ fontSize: Math.round(25 * fontScale) }}
                className="font-extrabold tracking-tight text-primary dark:text-dark-primary"
              >
                {greeting}
              </Text>
            </View>

            <HeaderCornerActions
              profileHref="/(client)/profile"
              settingsHref="/(client)/settings"
            />
          </View>

          {activeSession ? (
            <LiveSessionBanner
              dayName={activeSession.dayName}
              onPress={() => router.push('/(client)/workout-session')}
            />
          ) : null}
        </View>

        {/* 2. Tira Semanal Interactiva */}
        <WeeklyStripSelector
          days={stripDays}
          selectedDow={selectedDow}
          onSelectDow={setSelectedDow}
        />

        {/* 3. Tarjeta Desplegable del Día Seleccionado */}
        {isDayCardLoading ? (
          <Skeleton height={272} className="rounded-[24px]" />
        ) : (
          <SelectedDayCard
            state={selectedDayState}
            weightUnit={weightUnit}
            onStartWorkout={handleStartWorkout}
            onOpenRoutine={handleOpenRoutine}
            onJumpToDay={setSelectedDow}
            onCreateRoutine={handleCreateRoutine}
            onOpenPublicRoutines={handleOpenPublicRoutines}
          />
        )}

        {/* 4. Panel Visual Bento: Anillo Animado + Racha y Volumen */}
        {isBentoLoading ? (
          <View className="flex-row gap-3">
            <Skeleton height={184} className="flex-1 rounded-[22px]" />
            <Skeleton height={184} className="flex-1 rounded-[22px]" />
          </View>
        ) : (
          <HomeProgressBento
            weeklyCompleted={weeklyCompletedDays}
            weeklyTarget={weeklyTargetDays}
            streakDays={streakDays}
            totalVolumeKg={totalVolumeKg}
            totalSessions={totalSessions}
            weightUnit={weightUnit}
            onPressRing={() => router.push('/(client)/workouts')}
          />
        )}

        {/* 5. Cartillas Contextuales Inferiores */}
        <View className="gap-3">
          {/* A) Mensaje de tu Coach (solo si hay no leídos) */}
          {unreadCoachConversation ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Abrir chat con ${unreadCoachConversation.other_user.full_name}`}
              onPress={() => {
                triggerHaptic('selection');
                router.push(
                  `/(client)/chat/${unreadCoachConversation.other_user.id}`,
                );
              }}
              style={{ borderRadius: 20 }}
              className="flex-row items-center gap-3.5 border border-accent/35 bg-card px-4 py-3.5 active:opacity-80 dark:border-dark-accent/40 dark:bg-dark-card"
            >
              <UserAvatar
                size={42}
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

          {/* B) Cartilla de Tu Plan Activo (o explorar Planes de Coaches) */}
          {activeRoutine ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                triggerHaptic('selection');
                handleOpenRoutine(activeRoutine.id);
              }}
              style={{ borderRadius: 20 }}
              className="flex-row items-center gap-3.5 border border-border bg-card px-4 py-3.5 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
            >
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
                <CalendarDays size={19} color={c.accent} />
              </View>

              <View className="flex-1 gap-1">
                <View className="flex-row items-center gap-2">
                  <Text
                    style={{ letterSpacing: 0.7 }}
                    className="text-[10px] font-bold uppercase text-secondary dark:text-dark-secondary"
                  >
                    Tu plan activo
                  </Text>
                  <Badge label={goalLabel(activeRoutine.goal)} tone="accent" />
                </View>
                <Text
                  numberOfLines={1}
                  className="text-sm font-bold text-primary dark:text-dark-primary"
                >
                  {activeRoutine.name}
                </Text>
                <Text
                  style={TAB_NUM}
                  className="text-xs text-secondary dark:text-dark-secondary"
                >
                  {activeRoutine.days.length}{' '}
                  {activeRoutine.days.length === 1 ? 'día' : 'días'} por semana
                </Text>
              </View>

              <ChevronRight size={18} color={c.textSecondary} />
            </Pressable>
          ) : !isDayCardLoading ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                triggerHaptic('selection');
                handleOpenPublicRoutines();
              }}
              style={{ borderRadius: 20 }}
              className="flex-row items-center gap-3.5 border border-border bg-card px-4 py-3.5 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
            >
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
                <Compass size={19} color={c.accent} />
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="text-sm font-bold text-primary dark:text-dark-primary">
                  Planes de Coaches
                </Text>
                <Text className="text-xs text-secondary dark:text-dark-secondary">
                  Explora rutinas listas para activar en un toque
                </Text>
              </View>
              <ChevronRight size={18} color={c.textSecondary} />
            </Pressable>
          ) : null}

          {/* C) Último Entrenamiento (si existe historial) */}
          {latestSession ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                triggerHaptic('selection');
                router.push('/(client)/workouts');
              }}
              style={{ borderRadius: 20 }}
              className="flex-row items-center gap-3.5 border border-border bg-card px-4 py-3.5 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
            >
              <View className="h-10 w-10 items-center justify-center rounded-full bg-accent/10 dark:bg-dark-accent/15">
                <Dumbbell size={18} color={c.accent} />
              </View>

              <View className="flex-1 gap-0.5">
                <Text
                  numberOfLines={1}
                  className="text-sm font-bold text-primary dark:text-dark-primary"
                >
                  {latestSession.day_name ||
                    latestSession.routine_name ||
                    'Último entrenamiento'}
                </Text>
                <Text
                  style={TAB_NUM}
                  className="text-xs text-secondary dark:text-dark-secondary"
                >
                  {formatRelativeSessionDate(latestSession.session_date)}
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
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
