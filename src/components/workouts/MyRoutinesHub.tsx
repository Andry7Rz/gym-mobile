import { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  CalendarDays,
  ChevronRight,
  Compass,
  Moon,
  Pencil,
  Play,
  Plus,
  Sparkles,
  X,
  Zap,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { extractApiErrorMessage } from '../../api/client';
import { Routine, useActivateRoutine, useMyRoutines } from '../../api/routine.api';
import { useRoutineDraftStore } from '../../store/routineDraft.store';
import { useThemeColors } from '../../store/theme.store';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Skeleton } from '../ui/Skeleton';
import {
  DAY_LETTERS,
  DAY_NAMES,
  isGenericDayName,
  ORIGIN_META,
  alpha,
  estimateMinutes,
  goalLabel,
  muscleBalance,
  originBadgeLabel,
  routineStats,
  todayDow,
  totalSets,
} from './routine.utils';

function RoutineCard({ routine, onActivate, activating }: { routine: Routine; onActivate: () => void; activating: boolean }) {
  const meta = ORIGIN_META[routine.origin];
  const stats = routineStats(routine);
  const dows = routine.days.map((d) => d.day_of_week);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push(`/(client)/routine/${routine.id}`);
      }}
      className="active:opacity-80"
    >
      <View
        className="overflow-hidden rounded-2xl border bg-card dark:bg-dark-card"
        style={{ borderColor: routine.is_active ? meta.color : alpha(meta.color, 0.35) }}
      >
        <View className="h-1.5" style={{ backgroundColor: meta.color }} />
        <View className="gap-3 p-4">
          <View className="flex-row items-center justify-between gap-2">
            <View
              className="flex-1 flex-row items-center gap-1.5 self-start rounded-full px-3 py-1.5"
              style={{ backgroundColor: alpha(meta.color, 0.14), maxWidth: '75%' }}
            >
              {routine.origin === 'AI' ? <Sparkles size={13} color={meta.color} /> : null}
              <Text numberOfLines={1} className="text-xs font-bold" style={{ color: meta.color }}>
                {originBadgeLabel(routine)}
              </Text>
            </View>
            {routine.is_active ? (
              <View className="rounded-full px-3 py-1.5" style={{ backgroundColor: meta.color }}>
                <Text className="text-xs font-extrabold tracking-wider text-white">ACTIVA</Text>
              </View>
            ) : null}
          </View>

          <Text numberOfLines={2} className="text-xl font-bold text-primary dark:text-dark-primary">
            {routine.name}
          </Text>

          <View className="flex-row gap-1.5">
            {DAY_LETTERS.map((l, i) => {
              const on = dows.includes(i + 1);
              return (
                <View
                  key={i}
                  className="h-7 flex-1 items-center justify-center rounded-md"
                  style={{ backgroundColor: on ? alpha(meta.color, 0.18) : 'transparent' }}
                >
                  <Text
                    className="text-xs font-bold text-secondary dark:text-dark-secondary"
                    style={on ? { color: meta.color } : { opacity: 0.45 }}
                  >
                    {on ? l : '·'}
                  </Text>
                </View>
              );
            })}
          </View>

          <View className="flex-row flex-wrap gap-2">
            {[`${stats.daysPerWeek} días/sem`, `${stats.exercises} ejercicios`, goalLabel(routine.goal)].map((p) => (
              <View key={p} className="rounded-full border border-border px-3 py-1 dark:border-dark-border">
                <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary" style={{ fontVariant: ['tabular-nums'] }}>
                  {p}
                </Text>
              </View>
            ))}
          </View>

          {!routine.is_active ? (
            <Pressable
              accessibilityRole="button"
              disabled={activating}
              onPress={onActivate}
              className="min-h-[44px] flex-row items-center justify-center gap-2 rounded-xl border active:opacity-70"
              style={{ borderColor: meta.color, opacity: activating ? 0.5 : 1 }}
            >
              <Zap size={16} color={meta.color} />
              <Text className="text-sm font-bold" style={{ color: meta.color }}>
                Activar
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export function MyRoutinesHub() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { data, isLoading, isError, refetch, isRefetching } = useMyRoutines();
  const activate = useActivateRoutine();
  const startCreate = useRoutineDraftStore((s) => s.startCreate);
  const [sheet, setSheet] = useState(false);
  const [selectedDow, setSelectedDow] = useState(todayDow());
  const today = todayDow();

  const routines = useMemo(() => data ?? [], [data]);
  const active = routines.find((r) => r.is_active) ?? null;
  const activeDows = useMemo(() => (active ? active.days.map((d) => d.day_of_week) : []), [active]);
  const selectedDay = active?.days.find((d) => d.day_of_week === selectedDow) ?? null;
  const meta = active ? ORIGIN_META[active.origin] : null;

  const nextTrainingDow = useMemo(() => {
    if (activeDows.length === 0) return null;
    for (let i = 1; i <= 7; i++) {
      const dow = ((selectedDow - 1 + i) % 7) + 1;
      if (activeDows.includes(dow)) return dow;
    }
    return null;
  }, [activeDows, selectedDow]);

  const doActivate = (id: number) => {
    activate.mutate(id, {
      onSuccess: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
      onError: (e) => Alert.alert('No se pudo activar', extractApiErrorMessage(e)),
    });
  };

  const openManual = () => {
    startCreate();
    setSheet(false);
    router.push('/(client)/routine-studio');
  };
  const openAi = () => {
    setSheet(false);
    router.push('/(client)/ai-architect');
  };
  const openPublicPlans = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSheet(false);
    router.push('/(client)/public-routines');
  };

  const dayMetrics = selectedDay
    ? {
        exercises: selectedDay.exercises.length,
        sets: totalSets(selectedDay.exercises),
        minutes: estimateMinutes(selectedDay.exercises),
        muscles: muscleBalance(selectedDay.exercises),
      }
    : null;

  return (
    <View className="flex-1">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="gap-5 pb-8"
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={c.accent} colors={[c.accent]} />
        }
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            setSheet(true);
          }}
          className="min-h-[52px] flex-row items-center justify-center gap-2 rounded-xl bg-accent active:opacity-85 dark:bg-dark-accent"
        >
          <Plus size={20} color={c.accentForeground} />
          <Text className="text-base font-bold text-white dark:text-dark-background">Nueva Rutina</Text>
        </Pressable>

        {isLoading ? (
          <View className="gap-4">
            <Skeleton height={70} />
            <Skeleton height={150} />
            <Skeleton height={190} />
          </View>
        ) : isError ? (
          <Card className="items-center gap-3 py-8">
            <Text className="text-base font-semibold text-primary dark:text-dark-primary">No pudimos cargar tus rutinas</Text>
            <Button title="Reintentar" variant="secondary" onPress={() => void refetch()} />
          </Card>
        ) : routines.length === 0 ? (
          <View className="gap-4">
            <Card className="items-center gap-3 py-10">
              <View className="h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 dark:bg-dark-accent/15">
                <CalendarDays size={26} color={c.accent} />
              </View>
              <Text className="text-lg font-bold text-primary dark:text-dark-primary">Aún no tienes rutinas</Text>
              <Text className="px-4 text-center text-sm text-secondary dark:text-dark-secondary">
                Diseña la tuya en el Routine Studio o deja que el Arquitecto IA arme tu semana.
              </Text>
            </Card>

            <Pressable
              accessibilityRole="button"
              onPress={openPublicPlans}
              className="flex-row items-center gap-3.5 rounded-2xl border border-border bg-card p-4 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
            >
              <View
                className="h-11 w-11 items-center justify-center rounded-xl"
                style={{ backgroundColor: alpha(ORIGIN_META.TRAINER.color, 0.14) }}
              >
                <Compass size={22} color={ORIGIN_META.TRAINER.color} />
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="text-base font-bold text-primary dark:text-dark-primary">
                  Planes de Coaches
                </Text>
                <Text className="text-xs leading-4 text-secondary dark:text-dark-secondary">
                  Explora rutinas verificadas y guárdalas en tu plan
                </Text>
              </View>
              <ChevronRight size={18} color={c.textSecondary} />
            </Pressable>
          </View>
        ) : (
          <>
            {active && meta ? (
              <View className="gap-3">
                <View className="flex-row gap-1.5">
                  {DAY_LETTERS.map((l, i) => {
                    const dow = i + 1;
                    const trains = activeDows.includes(dow);
                    const sel = dow === selectedDow;
                    const isToday = dow === today;
                    return (
                      <Pressable
                        key={i}
                        accessibilityRole="button"
                        accessibilityLabel={DAY_NAMES[i]}
                        onPress={() => {
                          void Haptics.selectionAsync();
                          setSelectedDow(dow);
                        }}
                        className="h-[68px] flex-1 items-center justify-center gap-1.5 rounded-2xl border active:opacity-70"
                        style={{
                          borderColor: isToday || sel ? meta.color : c.border,
                          borderWidth: isToday ? 2 : 1,
                          backgroundColor: sel ? alpha(meta.color, 0.14) : c.card,
                        }}
                      >
                        <Text
                          className="text-base font-bold"
                          style={{ color: sel ? meta.color : trains ? c.textPrimary : c.textSecondary, opacity: trains || sel ? 1 : 0.6 }}
                        >
                          {l}
                        </Text>
                        {trains ? (
                          <View className="h-2 w-2 rounded-full" style={{ backgroundColor: meta.color }} />
                        ) : (
                          <Moon size={11} color={c.textSecondary} style={{ opacity: 0.5 }} />
                        )}
                      </Pressable>
                    );
                  })}
                </View>

                {selectedDay && dayMetrics ? (
                  <View
                    className="gap-4 rounded-2xl border p-4"
                    style={{ borderColor: alpha(meta.color, 0.4), backgroundColor: alpha(meta.color, 0.07) }}
                  >
                    <View className="gap-1">
                      <Text className="text-xs font-bold uppercase tracking-wider" style={{ color: meta.color }}>
                        {DAY_NAMES[selectedDow - 1]}
                        {selectedDow === today ? ' · Hoy' : ''}
                      </Text>
                      {!isGenericDayName(selectedDay.name) ? (
                        <Text className="text-xl font-bold text-primary dark:text-dark-primary">{selectedDay.name}</Text>
                      ) : null}
                    </View>
                    <View className="flex-row justify-between">
                      {[
                        { v: String(dayMetrics.exercises), l: 'Ejercicios' },
                        { v: String(dayMetrics.sets), l: 'Series' },
                        { v: `~${dayMetrics.minutes} min`, l: 'Duración' },
                      ].map((m) => (
                        <View key={m.l} className="items-center">
                          <Text className="text-2xl font-bold text-primary dark:text-dark-primary" style={{ fontVariant: ['tabular-nums'] }}>
                            {m.v}
                          </Text>
                          <Text className="text-xs text-secondary dark:text-dark-secondary">{m.l}</Text>
                        </View>
                      ))}
                    </View>
                    <View className="flex-row flex-wrap gap-2">
                      {dayMetrics.muscles.map((m) => (
                        <View key={m.label} className="rounded-full px-3 py-1" style={{ backgroundColor: alpha(meta.color, 0.16) }}>
                          <Text className="text-xs font-semibold" style={{ color: meta.color }}>
                            {m.label}
                          </Text>
                        </View>
                      ))}
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                        router.push(`/(client)/routine/${active.id}?day=${selectedDow}`);
                      }}
                      className="min-h-[52px] flex-row items-center justify-center gap-2 rounded-xl active:opacity-85"
                      style={{ backgroundColor: meta.color }}
                    >
                      <Play size={18} color="#FFFFFF" />
                      <Text className="text-base font-bold text-white">Ver sesión del día</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View className="items-center gap-2 rounded-2xl border border-border bg-card p-5 dark:border-dark-border dark:bg-dark-card">
                    <Moon size={26} color={c.textSecondary} />
                    <Text className="text-lg font-bold text-primary dark:text-dark-primary">Día de recuperación</Text>
                    <Text className="text-center text-sm text-secondary dark:text-dark-secondary">
                      {nextTrainingDow
                        ? `Tu próximo entreno es ${nextTrainingDow === selectedDow ? 'el mismo día' : DAY_NAMES[nextTrainingDow - 1]}: ${
                            active.days.find((d) => d.day_of_week === nextTrainingDow)?.name ?? ''
                          }.`
                        : 'Descansa y recupérate.'}
                    </Text>
                  </View>
                )}
              </View>
            ) : (
              <Card className="gap-1">
                <Text className="text-base font-bold text-primary dark:text-dark-primary">Sin rutina activa</Text>
                <Text className="text-sm text-secondary dark:text-dark-secondary">
                  Activa una de tus rutinas para ver tu semana aquí.
                </Text>
              </Card>
            )}

            <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
              Biblioteca de rutinas
            </Text>
            <View className="gap-4">
              {routines.map((r) => (
                <RoutineCard
                  key={r.id}
                  routine={r}
                  onActivate={() => doActivate(r.id)}
                  activating={activate.isPending && activate.variables === r.id}
                />
              ))}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={openPublicPlans}
              className="flex-row items-center gap-3.5 rounded-2xl border border-border bg-card p-4 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
            >
              <View
                className="h-11 w-11 items-center justify-center rounded-xl"
                style={{ backgroundColor: alpha(ORIGIN_META.TRAINER.color, 0.14) }}
              >
                <Compass size={22} color={ORIGIN_META.TRAINER.color} />
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="text-base font-bold text-primary dark:text-dark-primary">
                  Planes de Coaches
                </Text>
                <Text className="text-xs leading-4 text-secondary dark:text-dark-secondary">
                  Explora rutinas verificadas y guárdalas en tu plan
                </Text>
              </View>
              <ChevronRight size={18} color={c.textSecondary} />
            </Pressable>
          </>
        )}
      </ScrollView>

      <Modal visible={sheet} transparent animationType="slide" onRequestClose={() => setSheet(false)}>
        <Pressable className="flex-1 bg-black/50" onPress={() => setSheet(false)} accessibilityLabel="Cerrar" />
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 28) }}
          className="gap-3.5 rounded-t-3xl border-t border-border bg-background px-5 pt-5 dark:border-dark-border dark:bg-dark-background"
        >
          <View className="flex-row items-center justify-between">
            <Text className="text-xl font-bold text-primary dark:text-dark-primary">Nueva rutina</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              onPress={() => setSheet(false)}
              className="h-11 w-11 items-center justify-center rounded-full active:opacity-70"
            >
              <X size={22} color={c.textPrimary} />
            </Pressable>
          </View>

          <Pressable accessibilityRole="button" onPress={openManual} className="active:opacity-80">
            <View
              className="gap-2 rounded-2xl border p-4"
              style={{ borderColor: alpha(ORIGIN_META.CLIENT.color, 0.5), backgroundColor: alpha(ORIGIN_META.CLIENT.color, 0.08) }}
            >
              <View className="h-11 w-11 items-center justify-center rounded-xl" style={{ backgroundColor: alpha(ORIGIN_META.CLIENT.color, 0.2) }}>
                <Pencil size={22} color={ORIGIN_META.CLIENT.color} />
              </View>
              <Text className="text-lg font-bold text-primary dark:text-dark-primary">Routine Studio (Manual)</Text>
              <Text className="text-sm text-secondary dark:text-dark-secondary">
                Diseña cada día, descansos y volumen a tu medida.
              </Text>
            </View>
          </Pressable>

          <Pressable accessibilityRole="button" onPress={openAi} className="active:opacity-80">
            <View
              className="gap-2 rounded-2xl border p-4"
              style={{ borderColor: alpha(ORIGIN_META.AI.color, 0.5), backgroundColor: alpha(ORIGIN_META.AI.color, 0.08) }}
            >
              <View className="h-11 w-11 items-center justify-center rounded-xl" style={{ backgroundColor: alpha(ORIGIN_META.AI.color, 0.2) }}>
                <Sparkles size={22} color={ORIGIN_META.AI.color} />
              </View>
              <Text className="text-lg font-bold text-primary dark:text-dark-primary">Arquitecto IA (Gemini)</Text>
              <Text className="text-sm text-secondary dark:text-dark-secondary">
                Armamos tu semana en segundos usando el catálogo real de GymLab.
              </Text>
            </View>
          </Pressable>

          <Pressable accessibilityRole="button" onPress={openPublicPlans} className="active:opacity-80">
            <View
              className="gap-2 rounded-2xl border p-4"
              style={{ borderColor: alpha(ORIGIN_META.TRAINER.color, 0.5), backgroundColor: alpha(ORIGIN_META.TRAINER.color, 0.08) }}
            >
              <View className="h-11 w-11 items-center justify-center rounded-xl" style={{ backgroundColor: alpha(ORIGIN_META.TRAINER.color, 0.2) }}>
                <Compass size={22} color={ORIGIN_META.TRAINER.color} />
              </View>
              <Text className="text-lg font-bold text-primary dark:text-dark-primary">Planes de Coaches</Text>
              <Text className="text-sm text-secondary dark:text-dark-secondary">
                Elige una rutina verificada creada por un entrenador.
              </Text>
            </View>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}
