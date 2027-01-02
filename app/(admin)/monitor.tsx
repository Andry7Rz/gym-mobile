import { ReactNode, useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import {
  AdminAiLogItem,
  AdminCachePrefix,
  formatRelativeDate,
  useAdminAiUsage,
  useAdminDashboard,
  useClearAdminCache,
} from '../../src/api/admin.api';
import { extractApiErrorMessage } from '../../src/api/client';
import { AdminReportsTab } from '../../src/components/admin/AdminReportsTab';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { HeaderCornerActions } from '../../src/components/ui/UserAvatar';
import { useThemeColors } from '../../src/store/theme.store';
import { RoleCode } from '../../src/types/auth.types';
import { triggerHaptic } from '../../src/utils/haptics';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

function roleTone(role: RoleCode | null): 'accent' | 'warning' | 'neutral' {
  if (role === 'ADM') return 'warning';
  if (role === 'TRN') return 'accent';
  return 'neutral';
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
      {children}
    </Text>
  );
}

function HealthRow({
  label,
  value,
  ok,
  last = false,
}: {
  label: string;
  value: string;
  ok: boolean;
  last?: boolean;
}) {
  return (
    <View
      className={`min-h-[56px] flex-row items-center justify-between gap-3 px-4 py-3 ${
        last ? '' : 'border-b border-border dark:border-dark-border'
      }`}
    >
      <View className="flex-1 flex-row items-center gap-3">
        <View className={`h-2.5 w-2.5 rounded-full ${ok ? 'bg-success' : 'bg-danger'}`} />
        <Text className="flex-1 text-sm font-semibold text-primary dark:text-dark-primary">
          {label}
        </Text>
      </View>
      <Text
        style={TAB_NUM}
        className={`text-sm font-bold ${ok ? 'text-success' : 'text-danger'}`}
      >
        {value}
      </Text>
    </View>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <View className="flex-1 gap-0.5 rounded-2xl border border-border bg-card p-3.5 dark:border-dark-border dark:bg-dark-card">
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={TAB_NUM}
        className="text-2xl font-extrabold tracking-tight text-primary dark:text-dark-primary"
      >
        {value}
      </Text>
      <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">
        {label}
      </Text>
    </View>
  );
}

function requestTypeLabel(type: string | null): string {
  const t = (type ?? '').toLowerCase();
  if (t.includes('chat')) return 'Chat';
  if (t.includes('routine') || t.includes('rutina')) return 'Rutina';
  return type ? type.replace(/_/g, ' ') : 'Consulta';
}

function isFallbackLog(log: AdminAiLogItem): boolean {
  const text = (log.response_preview ?? '').toLowerCase();
  return text.includes('respaldo') || text.includes('fallback');
}

const CACHE_ACTIONS: readonly { prefix: AdminCachePrefix; label: string }[] = [
  { prefix: 'all', label: 'Limpiar todo' },
  { prefix: 'exercises', label: 'Ejercicios' },
  { prefix: 'analytics', label: 'Analíticas' },
] as const;

export default function AdminMonitorScreen() {
  const themeColors = useThemeColors();
  const params = useLocalSearchParams<{ section?: string; t?: string }>();
  const paramSection: 'system' | 'reports' | null =
    params.section === 'reports'
      ? 'reports'
      : params.section === 'system'
        ? 'system'
        : null;
  const paramsKey = `${paramSection ?? ''}|${params.t ?? ''}`;

  const [appliedKey, setAppliedKey] = useState(paramsKey);
  const [section, setSection] = useState<'system' | 'reports'>(
    paramSection ?? 'system',
  );

  if (paramsKey !== appliedKey) {
    setAppliedKey(paramsKey);
    if (paramSection) setSection(paramSection);
  }

  const dashboardQuery = useAdminDashboard();
  const aiQuery = useAdminAiUsage();
  const clearCacheMutation = useClearAdminCache();

  const [refreshing, setRefreshing] = useState(false);
  const [cacheNotice, setCacheNotice] = useState<string | null>(null);
  const [pendingPrefix, setPendingPrefix] = useState<AdminCachePrefix | null>(null);
  const [expandedLogs, setExpandedLogs] = useState<Record<string, boolean>>({});

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([dashboardQuery.refetch(), aiQuery.refetch()]);
    setRefreshing(false);
  }, [dashboardQuery, aiQuery]);

  const handleClear = (prefix: AdminCachePrefix) => {
    triggerHaptic('light');
    setCacheNotice(null);
    setPendingPrefix(prefix);
    clearCacheMutation.mutate(
      { prefix },
      {
        onSuccess: (res) => {
          triggerHaptic('success');
          setCacheNotice(
            `${res.cleared_keys} ${res.cleared_keys === 1 ? 'clave limpiada' : 'claves limpiadas'}`,
          );
        },
        onError: (err) => {
          triggerHaptic('error');
          Alert.alert('No se pudo limpiar la caché', extractApiErrorMessage(err));
        },
        onSettled: () => setPendingPrefix(null),
      },
    );
  };

  const health = dashboardQuery.data?.system_health;
  const openReportsCount = dashboardQuery.data?.alerts?.open_reports_count ?? 0;
  const ai = aiQuery.data;
  const topUsers = (ai?.top_users ?? []).slice(0, 5);
  const logs = ai?.recent_logs ?? [];

  return (
    <ScreenContainer
      scroll
      className="gap-5 pb-8"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void onRefresh()}
          tintColor={themeColors.accent}
          colors={[themeColors.accent]}
        />
      }
    >
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-[26px] font-bold tracking-tight text-primary dark:text-dark-primary">
          Monitor
        </Text>
        <HeaderCornerActions
          profileHref="/(admin)/profile"
          settingsHref="/(admin)/settings"
        />
      </View>

      {/* Selector segmentado: Sistema e IA | Reportes */}
      <View className="flex-row rounded-2xl border border-border bg-card p-1 dark:border-dark-border dark:bg-dark-card">
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: section === 'system' }}
          onPress={() => {
            triggerHaptic('selection');
            setSection('system');
          }}
          className={`min-h-[42px] flex-1 items-center justify-center rounded-xl px-2 ${
            section === 'system' ? 'bg-accent dark:bg-dark-accent' : ''
          }`}
        >
          <Text
            className={`text-sm font-bold ${
              section === 'system'
                ? 'text-white'
                : 'text-secondary dark:text-dark-secondary'
            }`}
          >
            Sistema e IA
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: section === 'reports' }}
          onPress={() => {
            triggerHaptic('selection');
            setSection('reports');
          }}
          className={`min-h-[42px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl px-2 ${
            section === 'reports' ? 'bg-accent dark:bg-dark-accent' : ''
          }`}
        >
          <Text
            className={`text-sm font-bold ${
              section === 'reports'
                ? 'text-white'
                : 'text-secondary dark:text-dark-secondary'
            }`}
          >
            Reportes
          </Text>
          {openReportsCount > 0 ? (
            <View
              className={`rounded-full px-1.5 py-0.5 ${
                section === 'reports' ? 'bg-white/25' : 'bg-warning'
              }`}
            >
              <Text
                style={TAB_NUM}
                className="text-[11px] font-bold text-white"
              >
                {openReportsCount > 99 ? '99+' : openReportsCount}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {section === 'reports' ? (
        <AdminReportsTab />
      ) : (
        <>

      {/* Salud del sistema */}
      <View className="gap-2.5">
        <SectionTitle>Salud del sistema</SectionTitle>
        {dashboardQuery.isLoading && !health ? (
          <Skeleton height={168} className="rounded-2xl" />
        ) : dashboardQuery.isError && !health ? (
          <Card className="gap-3 border-danger/40">
            <Text className="text-sm text-danger">
              {extractApiErrorMessage(dashboardQuery.error)}
            </Text>
            <Button
              title="Reintentar"
              variant="secondary"
              onPress={() => void dashboardQuery.refetch()}
            />
          </Card>
        ) : health ? (
          <Card className="overflow-hidden p-0">
            <HealthRow
              label="Base de datos (Neon PostgreSQL)"
              ok={health.database.ok}
              value={
                health.database.ok
                  ? health.database.latency_ms != null
                    ? `${health.database.latency_ms} ms`
                    : 'Conectada'
                  : 'Caída'
              }
            />
            <HealthRow
              label="Caché (Redis)"
              ok={health.redis.ok}
              value={health.redis.ok ? 'Conectado' : 'Desconectado'}
            />
            <HealthRow
              label="Motor Gemini IA"
              ok={health.gemini.configured}
              value={health.gemini.configured ? 'Configurado' : 'Sin clave'}
              last
            />
          </Card>
        ) : null}
      </View>

      {/* Control de caché */}
      <View className="gap-2.5">
        <SectionTitle>Control de caché (Redis)</SectionTitle>
        <View className="flex-row gap-2.5">
          {CACHE_ACTIONS.map((action) => (
            <View key={action.prefix} className="flex-1">
              <Button
                title={action.label}
                variant={action.prefix === 'all' ? 'primary' : 'secondary'}
                className="min-h-[52px] px-2"
                loading={pendingPrefix === action.prefix}
                disabled={clearCacheMutation.isPending}
                onPress={() => handleClear(action.prefix)}
              />
            </View>
          ))}
        </View>
        {cacheNotice ? (
          <View className="rounded-xl border border-success/40 bg-success/10 px-3.5 py-2.5">
            <Text style={TAB_NUM} className="text-xs font-semibold text-success">
              {cacheNotice}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Consumo de IA */}
      <View className="gap-3">
        <SectionTitle>Consumo de IA</SectionTitle>

        {aiQuery.isLoading && !ai ? (
          <Skeleton height={96} className="rounded-2xl" />
        ) : aiQuery.isError && !ai ? (
          <Card className="gap-3 border-danger/40">
            <Text className="text-sm text-danger">
              {extractApiErrorMessage(aiQuery.error)}
            </Text>
            <Button
              title="Reintentar"
              variant="secondary"
              onPress={() => void aiQuery.refetch()}
            />
          </Card>
        ) : ai ? (
          <>
            <View className="flex-row gap-2.5">
              <Metric label="Total" value={ai.summary.total_requests} />
              <Metric label="Últimos 7d" value={ai.summary.requests_7d} />
              <Metric label="Usuarios únicos" value={ai.summary.unique_users_count} />
            </View>
            <Text
              style={TAB_NUM}
              className="text-xs font-medium text-secondary dark:text-dark-secondary"
            >
              Chat: {ai.summary.chat_count} · Rutinas: {ai.summary.routine_gen_count}
            </Text>

            {/* Top usuarios */}
            <View className="gap-2.5">
              <Text className="text-sm font-bold text-primary dark:text-dark-primary">
                Top usuarios
              </Text>
              <Card className="overflow-hidden p-0">
                {topUsers.length === 0 ? (
                  <View className="items-center py-6">
                    <Text className="text-sm text-secondary dark:text-dark-secondary">
                      Aún no hay consultas de IA.
                    </Text>
                  </View>
                ) : (
                  topUsers.map((u, idx) => (
                    <View
                      key={`${u.user_id}-${idx}`}
                      className={`min-h-[52px] flex-row items-center gap-3 px-4 py-2.5 ${
                        idx > 0 ? 'border-t border-border dark:border-dark-border' : ''
                      }`}
                    >
                      <Text
                        style={TAB_NUM}
                        className="w-5 text-sm font-bold text-secondary dark:text-dark-secondary"
                      >
                        {idx + 1}
                      </Text>
                      <Text
                        numberOfLines={1}
                        className="flex-1 text-sm font-semibold text-primary dark:text-dark-primary"
                      >
                        {u.full_name}
                      </Text>
                      <Badge label={u.role_code} tone={roleTone(u.role_code)} />
                      <Text
                        style={TAB_NUM}
                        className="min-w-[28px] text-right text-sm font-bold text-primary dark:text-dark-primary"
                      >
                        {u.requests_count}
                      </Text>
                    </View>
                  ))
                )}
              </Card>
            </View>

            {/* Actividad reciente */}
            <View className="gap-2.5">
              <Text className="text-sm font-bold text-primary dark:text-dark-primary">
                Actividad reciente
              </Text>
              {logs.length === 0 ? (
                <Card className="items-center py-6">
                  <Text className="text-sm text-secondary dark:text-dark-secondary">
                    Sin actividad reciente.
                  </Text>
                </Card>
              ) : (
                logs.map((log) => {
                  const key = String(log.id);
                  const isOpen = expandedLogs[key] === true;
                  const fallback = isFallbackLog(log);

                  return (
                    <Pressable
                      key={key}
                      accessibilityRole="button"
                      accessibilityState={{ expanded: isOpen }}
                      onPress={() => {
                        triggerHaptic('selection');
                        setExpandedLogs((prev) => ({ ...prev, [key]: !isOpen }));
                      }}
                      className="gap-2.5 rounded-2xl border border-border bg-card p-3.5 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
                    >
                      <View className="flex-row items-center gap-2">
                        <View className="flex-1 gap-1">
                          <View className="flex-row flex-wrap items-center gap-1.5">
                            <Text
                              numberOfLines={1}
                              className="shrink text-sm font-bold text-primary dark:text-dark-primary"
                            >
                              {log.user_name ?? 'Usuario'}
                            </Text>
                            {log.role_code ? (
                              <Badge label={log.role_code} tone={roleTone(log.role_code)} />
                            ) : null}
                          </View>
                          <View className="flex-row flex-wrap items-center gap-1.5">
                            <Badge label={requestTypeLabel(log.request_type)} tone="neutral" />
                            {fallback ? <Badge label="Respaldo" tone="warning" /> : null}
                            <Text
                              style={TAB_NUM}
                              className="text-[11px] text-secondary dark:text-dark-secondary"
                            >
                              {formatRelativeDate(log.created_at)}
                            </Text>
                          </View>
                        </View>
                        {isOpen ? (
                          <ChevronUp size={18} color={themeColors.textSecondary} />
                        ) : (
                          <ChevronDown size={18} color={themeColors.textSecondary} />
                        )}
                      </View>

                      {isOpen ? (
                        <View className="gap-2.5 border-t border-border/60 pt-2.5 dark:border-dark-border/60">
                          <View className="gap-1">
                            <Text className="text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                              Consulta
                            </Text>
                            <Text className="text-xs leading-5 text-primary dark:text-dark-primary">
                              {log.prompt_preview ?? 'Sin vista previa'}
                            </Text>
                          </View>
                          <View className="gap-1">
                            <Text className="text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                              Respuesta
                            </Text>
                            <Text className="text-xs leading-5 text-primary dark:text-dark-primary">
                              {log.response_preview ?? 'Sin vista previa'}
                            </Text>
                          </View>
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })
              )}
            </View>
          </>
        ) : null}
      </View>
        </>
      )}
    </ScreenContainer>
  );
}
