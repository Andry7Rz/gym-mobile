import { ReactNode, useCallback, useState } from 'react';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useQueryClient } from '@tanstack/react-query';
import { Activity, ChevronRight, Flame, Play, Plus, Scale, Sparkles, Trophy } from 'lucide-react-native';
import {
  useActiveAssignment,
  useClientAnalytics,
  useClientHistory,
  useMySubscription,
} from '../../src/api/home.queries';
import { ProgressRing } from '../../src/components/home/ProgressRing';
import { WeekStrip } from '../../src/components/home/WeekStrip';
import { WeightModal } from '../../src/components/home/WeightModal';
import { Avatar } from '../../src/components/ui/Avatar';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { useAuthStore } from '../../src/store/auth.store';
import { useCoachStore } from '../../src/store/coach.store';
import { useThemeColors } from '../../src/store/theme.store';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

function todayLabel(): string {
  const s = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

function goProgress() {
  Haptics.selectionAsync().catch(() => undefined);
  router.push('/(client)/progress');
}

type TileProps = { title: string; icon: ReactNode; children: ReactNode; action?: ReactNode };

function Tile({ title, icon, children, action }: TileProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={goProgress}
      className="aspect-square flex-1 justify-between rounded-2xl border border-border bg-card p-4 active:opacity-85 dark:border-dark-border dark:bg-dark-card"
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-1.5">
          {icon}
          <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">{title}</Text>
        </View>
        {action}
      </View>
      <View className="flex-1 items-center justify-center">{children}</View>
    </Pressable>
  );
}

export default function ClientHomeScreen() {
  const c = useThemeColors();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const clientId = user?.id;

  const aiCoachEnabled = useCoachStore((s) => s.aiCoachEnabled);
  const aiPreferences = useCoachStore((s) => s.aiPreferences);
  const linkedTrainer = useCoachStore((s) => s.linkedTrainer);
  const pendingCode = useCoachStore((s) => s.pendingTrainerCode);

  const assignment = useActiveAssignment(clientId);
  const analytics = useClientAnalytics(clientId);
  const history = useClientHistory();
  const subscription = useMySubscription(Boolean(linkedTrainer));

  const [weightOpen, setWeightOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await qc.invalidateQueries({ queryKey: ['home'] });
    setRefreshing(false);
  }, [qc]);

  const a = analytics.data;
  const lastWeight = history.data?.[0]?.weightKg;
  const goal = a?.weeklyGoal ?? 4;
  const done = a?.sessionsThisWeek ?? 0;

  const dayChip = (text: string) => (
    <View className="rounded-md bg-accent/10 px-2 py-1 dark:bg-dark-accent/15">
      <Text className="text-xs font-semibold text-accent dark:text-dark-accent">{text}</Text>
    </View>
  );

  return (
    <ScreenContainer
      scroll
      className="gap-5"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={c.accent}
          colors={[c.accent]}
        />
      }
    >
      {/* 1. Encabezado + racha */}
      <View className="gap-4">
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1 gap-0.5">
            <Text className="text-sm font-medium text-secondary dark:text-dark-secondary">{todayLabel()}</Text>
            <Text className="text-3xl font-bold tracking-tight text-primary dark:text-dark-primary">
              Hola{user ? `, ${user.first_name}` : ''}
            </Text>
          </View>
          {user ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ir al perfil"
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                router.push('/(client)/profile');
              }}
              className="active:opacity-80"
            >
              <Avatar name={`${user.first_name} ${user.last_name}`} size={48} />
            </Pressable>
          ) : null}
        </View>
        {analytics.isLoading ? (
          <Skeleton height={64} />
        ) : (
          <Card className="py-4">
            <WeekStrip sessionDates={a?.sessionDates ?? []} />
          </Card>
        )}
      </View>

      {/* 2. Hero: rutina de hoy */}
      {assignment.isLoading ? (
        <Card className="gap-3">
          <Skeleton width={120} height={14} />
          <Skeleton height={24} />
          <Skeleton height={52} />
        </Card>
      ) : assignment.data ? (
        <View className="gap-5 rounded-3xl bg-accent p-5 dark:bg-dark-accent">
          <View className="flex-row items-center justify-between">
            <Text className="text-xs font-bold uppercase tracking-wider text-white/80 dark:text-white/70">
              Tu rutina de hoy
            </Text>
            {assignment.data.dayLabel ? (
              <View className="rounded-full bg-white/20 px-3 py-1 dark:bg-white/20">
                <Text className="text-xs font-bold text-white dark:text-white">
                  {assignment.data.dayLabel}
                </Text>
              </View>
            ) : null}
          </View>
          <View className="gap-1">
            <Text className="text-3xl font-extrabold tracking-tight text-white dark:text-white">
              {assignment.data.routineName}
            </Text>
            {assignment.data.exerciseCount !== null ? (
              <Text style={TAB_NUM} className="text-base text-white/85 dark:text-white/75">
                {assignment.data.exerciseCount} ejercicios
              </Text>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
              router.push('/(client)/workouts');
            }}
            className="min-h-[56px] flex-row items-center justify-center gap-2 rounded-2xl bg-white active:opacity-90 dark:bg-white"
          >
            <Play size={18} color={c.accent} fill={c.accent} />
            <Text className="text-base font-bold text-accent dark:text-dark-accent">
              Iniciar entrenamiento
            </Text>
          </Pressable>
        </View>
      ) : (
        <Card className="gap-4">
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
              <Flame size={22} color={c.accent} />
            </View>
            <View className="flex-1">
              <Text className="text-lg font-bold text-primary dark:text-dark-primary">
                Aún no tienes rutina activa
              </Text>
              <Text className="text-sm text-secondary dark:text-dark-secondary">
                Crea una o deja que la IA la genere por ti.
              </Text>
            </View>
          </View>
          <View className="flex-row gap-3">
            <Button
              title="Crear rutina"
              haptic
              className="flex-1"
              onPress={() => router.push('/(client)/workouts')}
            />
            <Button
              title="Generar con IA"
              variant="secondary"
              haptic
              className="flex-1"
              onPress={() => router.push('/(client)/ai-coach-setup')}
            />
          </View>
        </Card>
      )}

      {/* 3. Bento 2x2 */}
      {analytics.isLoading && history.isLoading ? (
        <View className="gap-3">
          <View className="flex-row gap-3">
            <Skeleton height={160} className="rounded-lg" />
            <Skeleton height={160} className="rounded-lg" />
          </View>
        </View>
      ) : (
        <View className="gap-3">
          <View className="flex-row gap-3">
            <Tile title="Cumplimiento" icon={<Activity size={14} color={c.textSecondary} />}>
              <ProgressRing value={done} max={goal} />
            </Tile>
            <Tile
              title="Peso"
              icon={<Scale size={14} color={c.textSecondary} />}
              action={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Registrar peso"
                  hitSlop={8}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => undefined);
                    setWeightOpen(true);
                  }}
                  className="h-7 w-7 items-center justify-center rounded-full bg-accent dark:bg-dark-accent"
                >
                  <Plus size={16} color={c.accentForeground} />
                </Pressable>
              }
            >
              <Text style={TAB_NUM} className="text-2xl font-bold text-primary dark:text-dark-primary">
                {lastWeight !== undefined ? lastWeight.toFixed(1) : '--'}
              </Text>
              <Text className="text-xs text-secondary dark:text-dark-secondary">kg</Text>
            </Tile>
          </View>
          <View className="flex-row gap-3">
            <Tile title="Esfuerzo (RPE)" icon={<Flame size={14} color={c.textSecondary} />}>
              <Text style={TAB_NUM} className="text-2xl font-bold text-primary dark:text-dark-primary">
                {a?.avgRpe != null ? a.avgRpe.toFixed(1) : '--'}
              </Text>
              <Text className="text-xs text-secondary dark:text-dark-secondary">/ 10</Text>
              <View className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border dark:bg-dark-border">
                <View
                  className="h-full rounded-full bg-warning"
                  style={{ width: `${Math.min(100, ((a?.avgRpe ?? 0) / 10) * 100)}%` }}
                />
              </View>
            </Tile>
            <Tile
              title={a?.weeklyVolume != null ? 'Volumen' : 'Último PR'}
              icon={<Trophy size={14} color={c.textSecondary} />}
            >
              {a?.weeklyVolume != null ? (
                <>
                  <Text style={TAB_NUM} className="text-2xl font-bold text-primary dark:text-dark-primary">
                    {Math.round(a.weeklyVolume).toLocaleString('es-ES')}
                  </Text>
                  <Text className="text-xs text-secondary dark:text-dark-secondary">kg esta semana</Text>
                </>
              ) : (
                <Text
                  numberOfLines={3}
                  className="text-center text-base font-bold text-primary dark:text-dark-primary"
                >
                  {a?.lastPr ?? '--'}
                </Text>
              )}
            </Tile>
          </View>
        </View>
      )}

      {/* 4. Entrenador / Coach IA */}
      {linkedTrainer ? (
        <Card className="gap-4">
          <View className="flex-row items-center gap-3">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-accent dark:bg-dark-accent">
              <Text className="text-base font-bold text-white dark:text-white">
                {initials(linkedTrainer.name)}
              </Text>
            </View>
            <View className="flex-1 gap-1">
              <Text className="text-base font-bold text-primary dark:text-dark-primary">
                {linkedTrainer.name}
              </Text>
              {subscription.isLoading ? (
                <Skeleton width={110} height={20} />
              ) : subscription.data ? (
                <Badge label={subscription.data.label} tone={subscription.data.tone} />
              ) : (
                <Text className="text-xs text-secondary dark:text-dark-secondary">
                  {linkedTrainer.specialty ?? 'Tu entrenador'}
                </Text>
              )}
            </View>
          </View>
          <Button title="Espacio del entrenador" variant="secondary" onPress={() => router.push('/(client)/find-trainer')} />
        </Card>
      ) : null}

      {aiCoachEnabled ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/(client)/ai')}
          className="flex-row items-center gap-3 rounded-lg border border-accent/40 bg-accent/5 p-4 active:opacity-85 dark:border-dark-accent/40 dark:bg-dark-accent/10"
        >
          <View className="h-12 w-12 items-center justify-center rounded-xl bg-accent dark:bg-dark-accent">
            <Sparkles size={22} color={c.accentForeground} />
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-base font-bold text-primary dark:text-dark-primary">GymLab IA Coach</Text>
            {aiPreferences ? (
              <Text style={TAB_NUM} className="text-sm text-secondary dark:text-dark-secondary">
                {aiPreferences.daysPerWeek} días/sem · {aiPreferences.equipment.split(' ')[0]}
              </Text>
            ) : null}
            <Pressable
              hitSlop={8}
              onPress={() => router.push('/(client)/ai-coach-setup')}
            >
              <Text className="text-xs font-semibold text-accent dark:text-dark-accent">Editar preferencias</Text>
            </Pressable>
          </View>
          <ChevronRight size={20} color={c.textSecondary} />
        </Pressable>
      ) : null}

      {!linkedTrainer && !aiCoachEnabled ? (
        <Card className="gap-4">
          <View className="gap-1">
            <Text className="text-lg font-bold text-primary dark:text-dark-primary">¿Cómo quieres entrenar?</Text>
            <Text className="text-sm text-secondary dark:text-dark-secondary">
              {pendingCode
                ? `Solicitud ${pendingCode} pendiente de aprobación.`
                : 'Elige un entrenador o deja que la IA te guíe.'}
            </Text>
          </View>
          <View className="flex-row gap-3">
            <Button
              title="Buscar entrenador"
              variant="secondary"
              haptic
              className="flex-1"
              onPress={() => router.push('/(client)/find-trainer')}
            />
            <Button
              title="Activar Coach IA"
              haptic
              className="flex-1"
              onPress={() => router.push('/(client)/ai-coach-setup')}
            />
          </View>
        </Card>
      ) : null}

      <WeightModal visible={weightOpen} onClose={() => setWeightOpen(false)} />
    </ScreenContainer>
  );
}
