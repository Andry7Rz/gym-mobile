import { useCallback, useState } from 'react';
import { Alert, BackHandler, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ChevronLeft, Copy, Globe, Plus, Sparkles } from 'lucide-react-native';
import { extractApiErrorMessage } from '../../src/api/client';
import {
  useActivateRoutine,
  useCreateRoutine,
  useUpdateRoutine,
} from '../../src/api/routine.api';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { ExercisePickerModal } from '../../src/components/workouts/ExercisePickerModal';
import { StudioExerciseCard } from '../../src/components/workouts/StudioExerciseCard';
import { WeekDayPicker } from '../../src/components/workouts/WeekDayPicker';
import {
  DAY_LETTERS,
  DAY_NAMES,
  GOAL_OPTIONS,
  estimateMinutes,
  muscleBalance,
  totalSets,
  volumeLevel,
} from '../../src/components/workouts/routine.utils';
import { useAuthStore } from '../../src/store/auth.store';
import { buildDays, useRoutineDraftStore } from '../../src/store/routineDraft.store';
import { useThemeColors } from '../../src/store/theme.store';

export default function RoutineStudioScreen() {
  const c = useThemeColors();
  const userRole = useAuthStore((s) => s.user?.role_code);
  const isTrainer = userRole === 'TRN';
  const isAdmin = userRole === 'ADM';
  const isStaff = isTrainer || isAdmin;
  const canPublish = userRole === 'TRN' || userRole === 'ADM';
  const store = useRoutineDraftStore();
  const { draft, mode } = store;

  const createMut = useCreateRoutine();
  const updateMut = useUpdateRoutine();
  const activateMut = useActivateRoutine();

  const [activeDow, setActiveDow] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [dupOpen, setDupOpen] = useState(false);

  const days = draft.days;
  const day = days.find((d) => d.day_of_week === activeDow) ?? days[0] ?? null;
  const selectedDows = days.map((d) => d.day_of_week);
  const freeDows = [1, 2, 3, 4, 5, 6, 7].filter((d) => !selectedDows.includes(d));

  const sets = day ? totalSets(day.exercises) : 0;
  const minutes = day ? estimateMinutes(day.exercises) : 0;
  const balance = day ? muscleBalance(day.exercises) : [];
  const level = volumeLevel(sets);

  const saving = createMut.isPending || updateMut.isPending || activateMut.isPending;
  const saveLabel =
    mode === 'edit' ? 'Guardar Cambios' : mode === 'ai-preview' ? 'Aprobar y Guardar Plan IA' : 'Guardar Rutina';
  const title =
    mode === 'edit' ? 'Editar rutina' : mode === 'ai-preview' ? 'Plan del Arquitecto IA' : 'Routine Studio';

  const leave = useCallback(() => {
    store.reset();
    if (isTrainer) {
      router.replace('/(trainer)/routines');
      return;
    }
    if (isAdmin) {
      router.replace('/(admin)/content');
      return;
    }
    router.back();
  }, [isTrainer, isAdmin, store]);

  useFocusEffect(
    useCallback(() => {
      if (!isStaff) return undefined;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        leave();
        return true;
      });
      return () => subscription.remove();
    }, [isStaff, leave]),
  );

  const onToggleDay = (dow: number) => {
    const existing = days.find((d) => d.day_of_week === dow);
    if (existing && existing.exercises.length > 0) {
      Alert.alert('Quitar día', `¿Quitar ${DAY_NAMES[dow - 1]} y sus ${existing.exercises.length} ejercicios?`, [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Quitar',
          style: 'destructive',
          onPress: () => {
            store.toggleDay(dow);
            setActiveDow(null);
          },
        },
      ]);
      return;
    }
    store.toggleDay(dow);
    if (!existing) setActiveDow(dow);
    else setActiveDow(null);
  };

  const validate = (): string | null => {
    if (!draft.name.trim()) return 'Ponle un nombre a tu rutina.';
    if (days.length === 0) return 'Selecciona al menos un día de entrenamiento.';
    const empty = days.find((d) => d.exercises.length === 0);
    if (empty) return `${DAY_NAMES[empty.day_of_week - 1]} no tiene ejercicios todavía.`;
    return null;
  };

  const save = async () => {
    const problem = validate();
    if (problem) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Alert.alert('Falta algo', problem);
      return;
    }
    const payloadBase = {
      name: draft.name.trim(),
      description: draft.description,
      goal: draft.goal,
      origin: isStaff ? ('TRAINER' as const) : draft.origin,
      ...(canPublish ? { is_public: draft.isPublic } : {}),
      days: buildDays(draft),
    };
    try {
      if (mode === 'edit' && store.editingRoutineId !== null) {
        await updateMut.mutateAsync({ id: store.editingRoutineId, payload: payloadBase });
        if (!isStaff && store.activate && !store.originalActive) {
          await activateMut.mutateAsync(store.editingRoutineId);
        }
      } else {
        await createMut.mutateAsync({
          ...payloadBase,
          activate: isStaff ? false : store.activate,
        });
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      store.reset();
      router.replace(
        isTrainer ? '/(trainer)/routines' : isAdmin ? '/(admin)/content' : '/(client)/workouts',
      );
    } catch (e) {
      Alert.alert('No se pudo guardar', extractApiErrorMessage(e));
    }
  };

  return (
    <ScreenContainer
      scroll
      keyboardAvoiding
      footer={
        <View className="gap-3">
          {!isStaff ? (
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                Marcar como rutina activa
              </Text>
              <Switch
                value={store.activate}
                onValueChange={(v) => {
                  void Haptics.selectionAsync();
                  store.setActivate(v);
                }}
                trackColor={{ true: c.accent, false: c.border }}
              />
            </View>
          ) : null}
          <Button title={saveLabel} loading={saving} haptic onPress={() => void save()} />
        </View>
      }
    >
      <View className="mb-4 flex-row items-center gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={leave}
          className="h-11 w-11 items-center justify-center rounded-full active:opacity-70"
        >
          <ChevronLeft size={26} color={c.textPrimary} />
        </Pressable>
        <Text className="text-xl font-bold text-primary dark:text-dark-primary">{title}</Text>
      </View>

      {mode === 'ai-preview' ? (
        <View
          className="mb-4 flex-row items-start gap-3 rounded-xl border p-3"
          style={{ borderColor: '#7C3AED66', backgroundColor: '#7C3AED14' }}
        >
          <Sparkles size={20} color="#7C3AED" />
          <Text className="flex-1 text-sm text-primary dark:text-dark-primary">
            {store.aiMessage ?? 'Tu semana está lista. Ajusta lo que quieras y guarda.'}
          </Text>
        </View>
      ) : null}

      <Card className="mb-4 gap-4">
        <TextInput
          value={draft.name}
          onChangeText={store.setName}
          placeholder="Nombre de tu rutina"
          placeholderTextColor={c.textSecondary}
          maxLength={80}
          className="min-h-[48px] text-xl font-bold text-primary dark:text-dark-primary"
        />
        <View className="flex-row flex-wrap gap-2">
          {GOAL_OPTIONS.map((g) => {
            const on = draft.goal === g.key;
            return (
              <Pressable
                key={g.key}
                accessibilityRole="button"
                onPress={() => {
                  void Haptics.selectionAsync();
                  store.setGoal(g.key);
                }}
                className={`min-h-[40px] items-center justify-center rounded-full border px-4 active:opacity-70 ${
                  on
                    ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
                    : 'border-border dark:border-dark-border'
                }`}
              >
                <Text
                  className={`text-sm font-semibold ${
                    on ? 'text-white dark:text-dark-background' : 'text-primary dark:text-dark-primary'
                  }`}
                >
                  {g.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
            Días de entrenamiento
          </Text>
          <WeekDayPicker selected={selectedDows} onToggle={onToggleDay} />
        </View>
        {canPublish ? (
          <View className="flex-row items-center justify-between gap-3 border-t border-border/60 pt-3.5 dark:border-dark-border/60">
            <View className="flex-1 flex-row items-center gap-2.5">
              <View className="h-9 w-9 items-center justify-center rounded-lg bg-accent/10 dark:bg-dark-accent/15">
                <Globe size={18} color={c.accent} />
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                  Publicar en Biblioteca de Coaches
                </Text>
                <Text className="text-xs text-secondary dark:text-dark-secondary">
                  Visible para que cualquier alumno pueda guardarla
                </Text>
              </View>
            </View>
            <Switch
              value={draft.isPublic}
              onValueChange={(v) => {
                void Haptics.selectionAsync();
                store.setIsPublic(v);
              }}
              trackColor={{ true: c.accent, false: c.border }}
            />
          </View>
        ) : null}
      </Card>

      {day ? (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2"
            className="mb-4 grow-0"
          >
            {days.map((d) => {
              const on = d.day_of_week === day.day_of_week;
              return (
                <Pressable
                  key={d.key}
                  accessibilityRole="button"
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setActiveDow(d.day_of_week);
                    setDupOpen(false);
                  }}
                  className={`min-h-[52px] min-w-[72px] items-center justify-center rounded-xl border px-3 ${
                    on
                      ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
                      : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
                  }`}
                >
                  <Text
                    className={`text-base font-bold ${
                      on ? 'text-white dark:text-dark-background' : 'text-primary dark:text-dark-primary'
                    }`}
                  >
                    {DAY_LETTERS[d.day_of_week - 1]}
                  </Text>
                  <Text
                    className={`text-[11px] ${
                      on ? 'text-white/80 dark:text-dark-background/80' : 'text-secondary dark:text-dark-secondary'
                    }`}
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {d.exercises.length} ej.
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Card className="mb-4 gap-4">
            <View className="flex-row items-center gap-2">
              <TextInput
                value={day.name}
                onChangeText={(t) => store.renameDay(day.day_of_week, t)}
                placeholder="Nombre del día (ej. Empuje)"
                placeholderTextColor={c.textSecondary}
                maxLength={60}
                className="min-h-[48px] flex-1 text-lg font-bold text-primary dark:text-dark-primary"
              />
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  if (freeDows.length === 0) {
                    Alert.alert('Sin días libres', 'Ya tienes los 7 días de la semana en uso.');
                    return;
                  }
                  setDupOpen((v) => !v);
                }}
                className="min-h-[40px] flex-row items-center gap-1 rounded-lg border border-border px-3 active:opacity-70 dark:border-dark-border"
              >
                <Copy size={16} color={c.accent} />
                <Text className="text-sm font-semibold text-accent dark:text-dark-accent">Duplicar día</Text>
              </Pressable>
            </View>

            {dupOpen ? (
              <View className="gap-2">
                <Text className="text-xs text-secondary dark:text-dark-secondary">Copiar a un día libre:</Text>
                <View className="flex-row flex-wrap gap-2">
                  {freeDows.map((dow) => (
                    <Pressable
                      key={dow}
                      accessibilityRole="button"
                      accessibilityLabel={DAY_NAMES[dow - 1]}
                      onPress={() => {
                        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                        store.duplicateDay(day.day_of_week, dow);
                        setActiveDow(dow);
                        setDupOpen(false);
                      }}
                      className="h-11 w-11 items-center justify-center rounded-xl border border-accent active:opacity-70 dark:border-dark-accent"
                    >
                      <Text className="font-bold text-accent dark:text-dark-accent">{DAY_LETTERS[dow - 1]}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}

            <View className="flex-row justify-between">
              {[
                { v: `~${minutes} min`, l: 'Tiempo' },
                { v: String(day.exercises.length), l: 'Ejercicios' },
                { v: String(sets), l: 'Series' },
              ].map((m) => (
                <View key={m.l} className="items-center">
                  <Text
                    className="text-2xl font-bold text-primary dark:text-dark-primary"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {m.v}
                  </Text>
                  <Text className="text-xs text-secondary dark:text-dark-secondary">{m.l}</Text>
                </View>
              ))}
            </View>

            <View className="gap-2">
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                  Volumen del día
                </Text>
                <Text className="text-sm font-bold" style={{ color: level.tone }}>
                  {level.label}
                </Text>
              </View>
              <View className="h-2 overflow-hidden rounded-full bg-border dark:bg-dark-border">
                <View
                  className="h-2 rounded-full"
                  style={{ width: `${Math.max(4, level.ratio * 100)}%`, backgroundColor: level.tone }}
                />
              </View>
            </View>

            {balance.length > 0 ? (
              <View className="flex-row flex-wrap gap-2">
                {balance.map((b) => (
                  <View
                    key={b.label}
                    className="rounded-full bg-accent/10 px-3 py-1.5 dark:bg-dark-accent/15"
                  >
                    <Text
                      className="text-xs font-semibold text-accent dark:text-dark-accent"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {b.label}: {b.sets}s
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </Card>

          <View className="gap-3">
            {day.exercises.map((ex, i) => (
              <StudioExerciseCard
                key={ex.key}
                item={ex}
                index={i}
                total={day.exercises.length}
                onChange={(patch) => store.updateExercise(day.day_of_week, ex.key, patch)}
                onMove={(dir) => store.moveExercise(day.day_of_week, ex.key, dir)}
                onRemove={() => store.removeExercise(day.day_of_week, ex.key)}
                onInfo={() =>
                  router.push({
                    pathname: isTrainer ? '/(trainer)/exercise/[id]' : '/(client)/exercise/[id]',
                    params: {
                      id: String(ex.exercise_id),
                      returnTo: isTrainer ? '/(trainer)/routine-studio' : '/(client)/routine-studio',
                    },
                  })
                }
              />
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setPickerOpen(true);
              }}
              className="min-h-[56px] flex-row items-center justify-center gap-2 rounded-xl border border-dashed border-accent active:opacity-70 dark:border-dark-accent"
            >
              <Plus size={20} color={c.accent} />
              <Text className="text-base font-semibold text-accent dark:text-dark-accent">
                Agregar ejercicios
              </Text>
            </Pressable>
          </View>

          {pickerOpen ? (
            <ExercisePickerModal
              addedIds={day.exercises.map((e) => e.exercise_id)}
              onClose={() => setPickerOpen(false)}
              onConfirm={(list) => {
                store.addExercises(day.day_of_week, list);
                setPickerOpen(false);
              }}
            />
          ) : null}
        </>
      ) : (
        <Card className="items-center gap-2 py-10">
          <Text className="text-lg font-semibold text-primary dark:text-dark-primary">
            Elige tus días de entreno
          </Text>
          <Text className="px-4 text-center text-sm text-secondary dark:text-dark-secondary">
            Toca las letras de arriba: cada día seleccionado crea su propia pestaña.
          </Text>
        </Card>
      )}
    </ScreenContainer>
  );
}
