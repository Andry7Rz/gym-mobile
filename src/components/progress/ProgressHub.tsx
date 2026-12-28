import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { CalendarCheck2, Flame, TrendingUp } from 'lucide-react-native';
import {
  useClientAnalytics,
  useClientSessionsHistory,
} from '../../api/analytics.api';
import { extractApiErrorMessage } from '../../api/client';
import { useAuthStore } from '../../store/auth.store';
import { useThemeColors } from '../../store/theme.store';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';
import { PersonalRecordsSection } from './PersonalRecordsSection';
import { SessionHistorySection } from './SessionHistorySection';
import { VolumeBarChart } from './VolumeBarChart';
import {
  consistencyMessage,
  formatKg,
  rpeHumanLabel,
} from './progress.utils';

interface ProgressHubProps {
  onGoToRoutines: () => void;
}

const PERIODS = [
  { key: '7d', label: '7 días' },
  { key: '30d', label: '30 días' },
  { key: 'all', label: 'Histórico' },
] as const;

type PeriodKey = (typeof PERIODS)[number]['key'];

export function ProgressHub({ onGoToRoutines }: ProgressHubProps) {
  const c = useThemeColors();
  const rawUserId = useAuthStore((s) => s.user?.id);
  const parsedUserId = rawUserId !== undefined && rawUserId !== null ? Number(rawUserId) : NaN;
  const clientId = Number.isFinite(parsedUserId) && parsedUserId > 0 ? parsedUserId : null;
  const [period, setPeriod] = useState<PeriodKey>('30d');
  const [refreshing, setRefreshing] = useState(false);

  const analyticsQuery = useClientAnalytics(clientId);
  const historyQuery = useClientSessionsHistory(clientId);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([analyticsQuery.refetch(), historyQuery.refetch()]);
    } finally {
      setRefreshing(false);
    }
  };

  if (analyticsQuery.isLoading || (historyQuery.isLoading && !analyticsQuery.data)) {
    return (
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: 16, paddingBottom: 32 }}
      >
        <Skeleton height={112} />
        <Skeleton height={44} />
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
        <Skeleton height={200} />
      </ScrollView>
    );
  }

  if (analyticsQuery.isError) {
    return (
      <View className="mt-4 gap-4 rounded-2xl border border-danger/30 bg-card p-5 dark:bg-dark-card">
        <View className="gap-1">
          <Text className="text-base font-bold text-primary dark:text-dark-primary">
            No pudimos cargar tu progreso
          </Text>
          <Text className="text-sm text-secondary dark:text-dark-secondary">
            {extractApiErrorMessage(analyticsQuery.error)}
          </Text>
        </View>
        <Button
          title="Reintentar"
          variant="secondary"
          onPress={() => {
            void analyticsQuery.refetch();
            void historyQuery.refetch();
          }}
        />
      </View>
    );
  }

  const summary = analyticsQuery.data;
  const sessions = historyQuery.data ?? [];

  if (!summary || summary.total_sessions === 0) {
    return (
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={c.accent}
            colors={[c.accent]}
          />
        }
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 32 }}
      >
        <View className="items-center gap-4 rounded-2xl border border-border bg-card px-6 py-8 dark:border-dark-border dark:bg-dark-card">
          <View className="h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 dark:bg-dark-accent/15">
            <TrendingUp size={28} color={c.accent} />
          </View>

          <View className="items-center gap-1.5">
            <Text className="text-center text-xl font-bold text-primary dark:text-dark-primary">
              Tu progreso empieza con tu primer entrenamiento
            </Text>
            <Text className="text-center text-sm leading-5 text-secondary dark:text-dark-secondary">
              Cada vez que completes una sesión, aquí verás automáticamente tu peso levantado, tus
              mejores marcas y tu historial.
            </Text>
          </View>

          <View className="w-full pt-2">
            <Button
              title="Ir a mis rutinas"
              onPress={() => {
                void Haptics.selectionAsync();
                onGoToRoutines();
              }}
            />
          </View>
        </View>
      </ScrollView>
    );
  }

  const sessionsForPeriod =
    period === '7d'
      ? summary.sessions_last_7_days
      : period === '30d'
        ? summary.sessions_last_30_days
        : summary.total_sessions;

  const avgRpeDisplay =
    summary.average_rpe !== null
      ? `${Number(summary.average_rpe.toFixed(1))} / 10`
      : 'Sin registro';

  return (
    <ScrollView
      className="flex-1"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          tintColor={c.accent}
          colors={[c.accent]}
        />
      }
      contentContainerStyle={{ gap: 24, paddingBottom: 36 }}
    >
      {/* Bloque 1: Resumen Claro */}
      <View className="gap-4">
        {/* Tarjeta destacada de constancia */}
        <View className="gap-3.5 rounded-2xl border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card">
          <View className="flex-row items-center">
            <View className="flex-1 gap-1">
              <View className="flex-row items-center gap-1.5">
                <Flame size={15} color={c.accent} />
                <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                  Racha actual
                </Text>
              </View>
              <Text
                className="text-2xl font-extrabold text-primary dark:text-dark-primary"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {summary.current_streak_days}{' '}
                <Text className="text-base font-semibold text-secondary dark:text-dark-secondary">
                  {summary.current_streak_days === 1 ? 'día' : 'días'}
                </Text>
              </Text>
            </View>

            <View className="mx-3 h-10 w-px bg-border dark:bg-dark-border" />

            <View className="flex-1 gap-1">
              <View className="flex-row items-center gap-1.5">
                <CalendarCheck2 size={15} color={c.accent} />
                <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                  Esta semana
                </Text>
              </View>
              <Text
                className="text-2xl font-extrabold text-primary dark:text-dark-primary"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {summary.weekly_sessions_completed}{' '}
                <Text className="text-base font-semibold text-secondary dark:text-dark-secondary">
                  {summary.weekly_sessions_completed === 1 ? 'entreno' : 'entrenos'}
                </Text>
              </Text>
            </View>
          </View>

          <View className="border-t border-border/70 pt-2.5 dark:border-dark-border/70">
            <Text className="text-xs font-medium text-secondary dark:text-dark-secondary">
              {consistencyMessage(summary.current_streak_days, summary.weekly_sessions_completed)}
            </Text>
          </View>
        </View>

        {/* Selector simple de periodo */}
        <View className="flex-row rounded-xl border border-border bg-card p-1 dark:border-dark-border dark:bg-dark-card">
          {PERIODS.map((item) => {
            const active = period === item.key;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setPeriod(item.key);
                }}
                className={`min-h-[40px] flex-1 items-center justify-center rounded-lg ${
                  active ? 'bg-accent dark:bg-dark-accent' : ''
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    active
                      ? 'text-white dark:text-dark-background'
                      : 'text-secondary dark:text-dark-secondary'
                  }`}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Cuadrícula 2×2 limpia */}
        <View className="gap-3">
          <View className="flex-row gap-3">
            <View className="flex-1 gap-1.5 rounded-2xl border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card">
              <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">
                Entrenamientos
              </Text>
              <Text
                className="text-2xl font-extrabold text-primary dark:text-dark-primary"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {sessionsForPeriod}
              </Text>
              <Text className="text-[11px] text-secondary dark:text-dark-secondary">
                {period === '7d'
                  ? 'Últimos 7 días'
                  : period === '30d'
                    ? 'Últimos 30 días'
                    : 'Total acumulado'}
              </Text>
            </View>

            <View className="flex-1 gap-1.5 rounded-2xl border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card">
              <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">
                Peso levantado
              </Text>
              <Text
                className="text-2xl font-extrabold text-primary dark:text-dark-primary"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {formatKg(summary.total_volume_kg)}
              </Text>
              <Text className="text-[11px] text-secondary dark:text-dark-secondary">
                Volumen total
              </Text>
            </View>
          </View>

          <View className="flex-row gap-3">
            <View className="flex-1 gap-1.5 rounded-2xl border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card">
              <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">
                Esfuerzo promedio
              </Text>
              <Text
                className="text-2xl font-extrabold text-primary dark:text-dark-primary"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {avgRpeDisplay}
              </Text>
              <Text className="text-[11px] text-secondary dark:text-dark-secondary">
                {summary.average_rpe !== null
                  ? rpeHumanLabel(summary.average_rpe)
                  : 'Registra tu RPE al cerrar'}
              </Text>
            </View>

            <View className="flex-1 justify-between gap-2 rounded-2xl border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card">
              <View className="gap-1.5">
                <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">
                  Cumplimiento
                </Text>
                <Text
                  className="text-2xl font-extrabold text-primary dark:text-dark-primary"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {summary.adherence_percentage}%
                </Text>
              </View>
              <View className="h-2 w-full overflow-hidden rounded-full bg-border dark:bg-dark-border">
                <View
                  className="h-full rounded-full bg-accent dark:bg-dark-accent"
                  style={{ width: `${summary.adherence_percentage}%` }}
                />
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* Bloque 2: Gráfica visual de peso levantado por sesión */}
      {summary.volume_by_session.length > 0 ? (
        <VolumeBarChart data={summary.volume_by_session} />
      ) : null}

      {/* Bloque 3: Tus mejores marcas */}
      {summary.personal_records.length > 0 ? (
        <PersonalRecordsSection records={summary.personal_records} />
      ) : null}

      {/* Bloque 4: Historial de entrenamientos */}
      {historyQuery.isLoading ? (
        <View className="gap-3">
          <Skeleton width="55%" height={22} />
          <Skeleton height={86} />
          <Skeleton height={86} />
        </View>
      ) : (
        <SessionHistorySection sessions={sessions} />
      )}
    </ScrollView>
  );
}
