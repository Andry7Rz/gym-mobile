import { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { CalendarDays, ChevronRight, Dumbbell, Plus } from 'lucide-react-native';
import { extractApiErrorMessage } from '../../src/api/client';
import type { Routine } from '../../src/api/routine.api';
import { useTrainerRoutines } from '../../src/api/trainer.api';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { ProfileCornerButton } from '../../src/components/ui/UserAvatar';
import { ExerciseCatalog } from '../../src/components/workouts/ExerciseCatalog';
import {
  DAY_LETTERS,
  goalLabel,
  routineStats,
} from '../../src/components/workouts/routine.utils';
import { useRoutineDraftStore } from '../../src/store/routineDraft.store';
import { useThemeColors } from '../../src/store/theme.store';

const SEGMENTS = ['Mis Planes', 'Catálogo'] as const;
const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

function TrainerPlanCard({
  routine,
  onPress,
}: {
  routine: Routine;
  onPress: () => void;
}) {
  const c = useThemeColors();
  const stats = routineStats(routine);
  const activeDows = routine.days.map((d) => d.day_of_week);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Editar rutina ${routine.name}`}
      onPress={onPress}
      className="rounded-2xl border border-border bg-card p-4 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
    >
      <View className="gap-3">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 gap-1">
            <View className="flex-row items-center gap-2">
              <Badge label={goalLabel(routine.goal)} tone="accent" />
            </View>
            <Text
              numberOfLines={2}
              className="mt-0.5 text-lg font-bold tracking-tight text-primary dark:text-dark-primary"
            >
              {routine.name}
            </Text>
            {routine.description ? (
              <Text
                numberOfLines={2}
                className="text-xs leading-5 text-secondary dark:text-dark-secondary"
              >
                {routine.description}
              </Text>
            ) : null}
          </View>
          <ChevronRight size={18} color={c.textSecondary} style={{ marginTop: 4 }} />
        </View>

        {/* Indicador de días de la semana */}
        <View className="flex-row gap-1.5">
          {DAY_LETTERS.map((letter, idx) => {
            const on = activeDows.includes(idx + 1);
            return (
              <View
                key={letter}
                className={`h-7 flex-1 items-center justify-center rounded-md ${
                  on ? 'bg-accent/15 dark:bg-dark-accent/20' : 'bg-background dark:bg-dark-background'
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    on
                      ? 'text-accent dark:text-dark-accent'
                      : 'text-secondary opacity-45 dark:text-dark-secondary'
                  }`}
                >
                  {on ? letter : '·'}
                </Text>
              </View>
            );
          })}
        </View>

        {/* Métricas de días y ejercicios */}
        <View className="flex-row flex-wrap items-center gap-2">
          <View className="flex-row items-center gap-1.5 rounded-full border border-border px-3 py-1 dark:border-dark-border">
            <CalendarDays size={12} color={c.textSecondary} />
            <Text
              style={TAB_NUM}
              className="text-xs font-semibold text-secondary dark:text-dark-secondary"
            >
              {stats.daysPerWeek} {stats.daysPerWeek === 1 ? 'día/sem' : 'días/sem'}
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5 rounded-full border border-border px-3 py-1 dark:border-dark-border">
            <Dumbbell size={12} color={c.textSecondary} />
            <Text
              style={TAB_NUM}
              className="text-xs font-semibold text-secondary dark:text-dark-secondary"
            >
              {stats.exercises} {stats.exercises === 1 ? 'ejercicio' : 'ejercicios'}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export default function TrainerRoutinesScreen() {
  const c = useThemeColors();
  const [segment, setSegment] = useState<(typeof SEGMENTS)[number]>('Mis Planes');

  const routinesQuery = useTrainerRoutines();
  const startCreate = useRoutineDraftStore((s) => s.startCreate);
  const startEdit = useRoutineDraftStore((s) => s.startEdit);

  const routines = routinesQuery.data ?? [];

  const handleCreateRoutine = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    startCreate('TRAINER');
    router.push('/(trainer)/routine-studio');
  };

  const handleOpenRoutine = (routine: Routine) => {
    Haptics.selectionAsync().catch(() => undefined);
    startEdit(routine);
    router.push('/(trainer)/routine-studio');
  };

  return (
    <ScreenContainer>
      {/* Cabecera */}
      <View className="mb-5 flex-row items-center justify-between gap-3">
        <View className="flex-1 gap-0.5">
          <Text className="text-[28px] font-bold tracking-tight text-primary dark:text-dark-primary">
            Rutinas
          </Text>
          <Text className="text-sm text-secondary dark:text-dark-secondary">
            Diseña planes para tus alumnos y consulta el catálogo
          </Text>
        </View>
        <ProfileCornerButton href="/(trainer)/profile" />
      </View>

      {/* Control segmentado limpio */}
      <View className="mb-5 flex-row rounded-xl border border-border bg-card p-1 dark:border-dark-border dark:bg-dark-card">
        {SEGMENTS.map((item) => {
          const active = item === segment;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                setSegment(item);
              }}
              className={`min-h-[44px] flex-1 items-center justify-center rounded-lg ${
                active ? 'bg-accent dark:bg-dark-accent' : ''
              }`}
            >
              <Text
                style={active ? { color: c.accentForeground } : undefined}
                className={`text-sm font-semibold ${
                  active ? '' : 'text-secondary dark:text-dark-secondary'
                }`}
              >
                {item}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {segment === 'Catálogo' ? (
        <ExerciseCatalog
          exerciseBasePath="/(trainer)/exercise/[id]"
          returnTo="/(trainer)/routines"
        />
      ) : (
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerClassName="gap-4 pb-8"
          refreshControl={
            <RefreshControl
              refreshing={routinesQuery.isRefetching}
              onRefresh={() => void routinesQuery.refetch()}
              tintColor={c.accent}
              colors={[c.accent]}
            />
          }
        >
          <Pressable
            accessibilityRole="button"
            onPress={handleCreateRoutine}
            className="min-h-[52px] flex-row items-center justify-center gap-2 rounded-xl bg-accent active:scale-[0.99] active:opacity-85 dark:bg-dark-accent"
          >
            <Plus size={19} color={c.accentForeground} strokeWidth={2.5} />
            <Text
              style={{ color: c.accentForeground }}
              className="text-base font-bold tracking-tight"
            >
              Nueva Rutina
            </Text>
          </Pressable>

          {routinesQuery.isLoading && !routinesQuery.data ? (
            <View className="gap-3">
              <Skeleton height={138} />
              <Skeleton height={138} />
              <Skeleton height={138} />
            </View>
          ) : routinesQuery.isError && !routinesQuery.data ? (
            <Card className="items-center gap-3 py-8">
              <Text className="text-center text-sm text-danger">
                {extractApiErrorMessage(routinesQuery.error)}
              </Text>
              <Button
                title="Reintentar"
                variant="secondary"
                loading={routinesQuery.isRefetching}
                onPress={() => void routinesQuery.refetch()}
              />
            </Card>
          ) : routines.length === 0 ? (
            <Card className="items-center gap-3 px-6 py-10">
              <View className="h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 dark:bg-dark-accent/15">
                <Dumbbell size={26} color={c.accent} />
              </View>
              <Text className="text-center text-lg font-bold text-primary dark:text-dark-primary">
                Aún no tienes planes creados
              </Text>
              <Text className="text-center text-sm leading-5 text-secondary dark:text-dark-secondary">
                Crea tu primera rutina personalizada en el Routine Studio para asignarla a tus
                alumnos activos.
              </Text>
            </Card>
          ) : (
            <View className="gap-3">
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                  Tus planes creados
                </Text>
                <Text
                  style={TAB_NUM}
                  className="text-xs font-semibold text-secondary dark:text-dark-secondary"
                >
                  {routines.length} {routines.length === 1 ? 'plan' : 'planes'}
                </Text>
              </View>

              {routines.map((routine) => (
                <TrainerPlanCard
                  key={routine.id}
                  routine={routine}
                  onPress={() => handleOpenRoutine(routine)}
                />
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </ScreenContainer>
  );
}
