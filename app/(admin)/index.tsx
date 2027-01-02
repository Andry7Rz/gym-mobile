import { ReactNode, useCallback, useState } from 'react';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  AlertTriangle,
  ChevronRight,
  Dumbbell,
  LifeBuoy,
  Link2,
  ShieldAlert,
  UserCog,
  Users,
  UserX,
  Video,
} from 'lucide-react-native';
import { formatRelativeDate, useAdminDashboard } from '../../src/api/admin.api';
import { extractApiErrorMessage } from '../../src/api/client';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { HeaderCornerActions, UserAvatar } from '../../src/components/ui/UserAvatar';
import { useThemeColors } from '../../src/store/theme.store';
import { RoleCode } from '../../src/types/auth.types';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

function roleBadgeTone(role: RoleCode): 'accent' | 'warning' | 'neutral' {
  if (role === 'ADM') return 'warning';
  if (role === 'TRN') return 'accent';
  return 'neutral';
}

function tap(action: () => void) {
  Haptics.selectionAsync().catch(() => undefined);
  action();
}

function StatCard({
  label,
  value,
  subtitle,
  icon,
  onPress,
}: {
  label: string;
  value: number;
  subtitle?: string;
  icon: ReactNode;
  onPress: () => void;
}) {
  const themeColors = useThemeColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      onPress={() => tap(onPress)}
      className="min-h-[124px] flex-1 justify-between rounded-2xl border border-border bg-card p-4 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
    >
      <View className="flex-row items-center justify-between">
        <View className="h-9 w-9 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
          {icon}
        </View>
        <ChevronRight size={16} color={themeColors.textSecondary} />
      </View>
      <View className="gap-0.5">
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={TAB_NUM}
          className="text-3xl font-extrabold tracking-tight text-primary dark:text-dark-primary"
        >
          {value}
        </Text>
        <Text className="text-sm font-semibold text-secondary dark:text-dark-secondary">
          {label}
        </Text>
        {subtitle ? (
          <Text
            style={TAB_NUM}
            className="text-xs text-secondary dark:text-dark-secondary"
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

function AlertCard({
  title,
  tone,
  icon,
  onPress,
}: {
  title: string;
  tone: 'warning' | 'danger';
  icon: ReactNode;
  onPress: () => void;
}) {
  const themeColors = useThemeColors();
  const barColor = tone === 'danger' ? themeColors.danger : themeColors.warning;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => tap(onPress)}
      className="min-h-[56px] flex-row items-center overflow-hidden rounded-2xl border border-border bg-card active:opacity-80 dark:border-dark-border dark:bg-dark-card"
    >
      <View style={{ width: 3, alignSelf: 'stretch', backgroundColor: barColor }} />
      <View className="flex-1 flex-row items-center gap-3 px-3.5 py-3">
        <View
          className={`h-9 w-9 items-center justify-center rounded-full ${
            tone === 'danger' ? 'bg-danger/10' : 'bg-warning/10'
          }`}
        >
          {icon}
        </View>
        <Text
          numberOfLines={1}
          style={TAB_NUM}
          className="flex-1 text-sm font-bold text-primary dark:text-dark-primary"
        >
          {title}
        </Text>
        <ChevronRight size={16} color={themeColors.textSecondary} />
      </View>
    </Pressable>
  );
}

export default function AdminDashboardScreen() {
  const themeColors = useThemeColors();
  const dashboardQuery = useAdminDashboard();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await dashboardQuery.refetch();
    setRefreshing(false);
  }, [dashboardQuery]);

  const data = dashboardQuery.data;
  const kpis = data?.kpis;
  const alerts = data?.alerts;
  const recentUsers = (data?.recent_users ?? []).slice(0, 5);

  const openUsers = (tab: 'accounts' | 'trainers' | 'links', status?: string) =>
    router.push({
      pathname: '/(admin)/users',
      params: { tab, ...(status ? { status } : {}), t: String(Date.now()) },
    });

  const openContent = (issue: 'no_video' | 'no_difficulty' | '') =>
    router.push({
      pathname: '/(admin)/content',
      params: { tab: 'exercises', ...(issue ? { issue } : {}), t: String(Date.now()) },
    });

  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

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
      {/* Cabecera */}
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1 flex-row items-center gap-2.5">
          <Text className="text-[26px] font-bold tracking-tight text-primary dark:text-dark-primary">
            Panel Admin
          </Text>
          <Badge label="ADM" tone="accent" />
        </View>
        <HeaderCornerActions
          profileHref="/(admin)/profile"
          settingsHref="/(admin)/settings"
        />
      </View>

      {dashboardQuery.isLoading && !data ? (
        <View className="gap-3">
          <View className="flex-row gap-3">
            <Skeleton height={124} className="flex-1 rounded-2xl" />
            <Skeleton height={124} className="flex-1 rounded-2xl" />
          </View>
          <View className="flex-row gap-3">
            <Skeleton height={124} className="flex-1 rounded-2xl" />
            <Skeleton height={124} className="flex-1 rounded-2xl" />
          </View>
          <Skeleton height={190} className="rounded-2xl" />
        </View>
      ) : null}

      {dashboardQuery.isError && !data ? (
        <Card className="gap-3 border-danger/40">
          <Text className="text-sm font-medium text-danger">
            {extractApiErrorMessage(dashboardQuery.error)}
          </Text>
          <Button
            title="Reintentar"
            variant="secondary"
            loading={dashboardQuery.isRefetching}
            onPress={() => void dashboardQuery.refetch()}
          />
        </Card>
      ) : null}

      {data && kpis ? (
        <>
          {/* Resumen ejecutivo 2x2 */}
          <View className="gap-3">
            <View className="flex-row gap-3">
              <StatCard
                label="Usuarios"
                value={kpis.total_users}
                icon={<Users size={18} color={themeColors.accent} />}
                onPress={() => openUsers('accounts')}
              />
              <StatCard
                label="Entrenadores"
                value={kpis.trainers_count}
                icon={<UserCog size={18} color={themeColors.accent} />}
                onPress={() => openUsers('trainers')}
              />
            </View>
            <View className="flex-row gap-3">
              <StatCard
                label="Vínculos activos"
                value={kpis.active_links_count}
                icon={<Link2 size={18} color={themeColors.accent} />}
                onPress={() => openUsers('links')}
              />
              <StatCard
                label="Ejercicios"
                value={kpis.total_exercises}
                subtitle={
                  kpis.public_routines_count > 0
                    ? `${kpis.public_routines_count} planes`
                    : undefined
                }
                icon={<Dumbbell size={18} color={themeColors.accent} />}
                onPress={() => router.push('/(admin)/content')}
              />
            </View>
          </View>

          {/* Alertas accionables */}
          {alerts &&
          ((alerts.open_reports_count ?? 0) > 0 ||
            alerts.suspended_users_count > 0 ||
            alerts.inactive_trainers_count > 0 ||
            alerts.exercises_without_video > 0 ||
            alerts.exercises_without_difficulty > 0) ? (
            <View className="gap-2.5">
              <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                Requiere atención
              </Text>
              {(alerts.open_reports_count ?? 0) > 0 ? (
                <AlertCard
                  tone="warning"
                  title={plural(
                    alerts.open_reports_count ?? 0,
                    'reporte de ayuda abierto',
                    'reportes de ayuda abiertos',
                  )}
                  icon={<LifeBuoy size={17} color={themeColors.warning} />}
                  onPress={() =>
                    router.push({
                      pathname: '/(admin)/monitor',
                      params: { section: 'reports', t: String(Date.now()) },
                    })
                  }
                />
              ) : null}
              {alerts.suspended_users_count > 0 ? (
                <AlertCard
                  tone="danger"
                  title={plural(
                    alerts.suspended_users_count,
                    'cuenta suspendida',
                    'cuentas suspendidas',
                  )}
                  icon={<UserX size={17} color={themeColors.danger} />}
                  onPress={() => openUsers('accounts', 'INACTIVE')}
                />
              ) : null}
              {alerts.inactive_trainers_count > 0 ? (
                <AlertCard
                  tone="warning"
                  title={plural(
                    alerts.inactive_trainers_count,
                    'entrenador inactivo',
                    'entrenadores inactivos',
                  )}
                  icon={<ShieldAlert size={17} color={themeColors.warning} />}
                  onPress={() => openUsers('trainers')}
                />
              ) : null}
              {alerts.exercises_without_video > 0 ? (
                <AlertCard
                  tone="warning"
                  title={plural(
                    alerts.exercises_without_video,
                    'ejercicio sin video',
                    'ejercicios sin video',
                  )}
                  icon={<Video size={17} color={themeColors.warning} />}
                  onPress={() => openContent('no_video')}
                />
              ) : null}
              {alerts.exercises_without_difficulty > 0 ? (
                <AlertCard
                  tone="warning"
                  title={plural(
                    alerts.exercises_without_difficulty,
                    'ejercicio sin dificultad',
                    'ejercicios sin dificultad',
                  )}
                  icon={<AlertTriangle size={17} color={themeColors.warning} />}
                  onPress={() => openContent('no_difficulty')}
                />
              ) : null}
            </View>
          ) : null}

          {/* Últimos registros */}
          <View className="gap-2.5">
            <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
              Últimos registros
            </Text>

            <Card className="overflow-hidden p-0">
              {recentUsers.length === 0 ? (
                <View className="items-center py-6">
                  <Text className="text-sm text-secondary dark:text-dark-secondary">
                    Sin registros recientes.
                  </Text>
                </View>
              ) : (
                recentUsers.map((user, idx) => (
                  <Pressable
                    key={user.id}
                    accessibilityRole="button"
                    onPress={() =>
                      tap(() =>
                        router.push({
                          pathname: '/(admin)/users',
                          params: {
                            tab: 'accounts',
                            userId: String(user.id),
                            search: user.email,
                            t: String(Date.now()),
                          },
                        }),
                      )
                    }
                    className={`min-h-[64px] flex-row items-center gap-3 px-4 py-3 active:opacity-75 ${
                      idx > 0 ? 'border-t border-border dark:border-dark-border' : ''
                    }`}
                  >
                    <UserAvatar
                      size={40}
                      avatarId={user.avatar_id}
                      firstName={user.first_name}
                      lastName={user.last_name}
                      fullName={user.full_name}
                    />
                    <View className="flex-1 gap-0.5">
                      <Text
                        numberOfLines={1}
                        className="text-sm font-bold text-primary dark:text-dark-primary"
                      >
                        {user.full_name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        className="text-xs text-secondary dark:text-dark-secondary"
                      >
                        {user.email}
                      </Text>
                    </View>
                    <View className="items-end gap-1">
                      <Badge
                        label={user.role_code}
                        tone={roleBadgeTone(user.role_code)}
                      />
                      <Text
                        style={TAB_NUM}
                        className="text-[11px] text-secondary dark:text-dark-secondary"
                      >
                        {formatRelativeDate(user.created_at)}
                      </Text>
                    </View>
                  </Pressable>
                ))
              )}
            </Card>
          </View>
        </>
      ) : null}
    </ScreenContainer>
  );
}
