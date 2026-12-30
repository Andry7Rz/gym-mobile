import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  PlayCircle,
} from 'lucide-react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { extractApiErrorMessage } from '../../../src/api/client';
import {
  type RoutineExercise,
  useCloneRoutine,
  usePublicRoutineDetail,
} from '../../../src/api/routine.api';
import { translateSpecialty } from '../../../src/api/trainer.api';
import { Button } from '../../../src/components/ui/Button';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import { UserAvatar } from '../../../src/components/ui/UserAvatar';
import {
  DAY_LETTERS,
  DAY_NAMES,
  ORIGIN_META,
  alpha,
  difficultyLabel,
  estimateMinutes,
  goalLabel,
  isGenericDayName,
  muscleLabelOf,
  totalSets,
} from '../../../src/components/workouts/routine.utils';
import { useThemeColors } from '../../../src/store/theme.store';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

function MetricTile({
  label,
  value,
  muted = false,
}: {
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <View className="flex-1 rounded-xl border border-border/70 bg-background px-3.5 py-3 dark:border-dark-border/70 dark:bg-dark-background">
      <Text className="text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
        {label}
      </Text>
      <Text
        className={`mt-1 text-xl font-bold ${
          muted
            ? 'text-secondary dark:text-dark-secondary'
            : 'text-primary dark:text-dark-primary'
        }`}
        style={TAB_NUM}
      >
        {value}
      </Text>
    </View>
  );
}

function ExerciseAccordionCard({
  item,
  index,
  expanded,
  accentColor,
  onToggle,
  onOpenExercise,
}: {
  item: RoutineExercise;
  index: number;
  expanded: boolean;
  accentColor: string;
  onToggle: () => void;
  onOpenExercise: () => void;
}) {
  const c = useThemeColors();
  const setsLabel = `${item.sets} ${item.sets === 1 ? 'serie' : 'series'}`;
  const summary = `${muscleLabelOf(item.exercise)} · ${setsLabel} × ${item.reps_range} reps`;

  return (
    <View
      className="overflow-hidden rounded-2xl border bg-card dark:bg-dark-card"
      style={{
        borderColor: expanded ? alpha(accentColor, 0.45) : c.border,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={onToggle}
        className="min-h-[70px] flex-row items-center gap-3.5 px-4 py-3.5 active:opacity-75"
      >
        <View
          className="h-8 w-8 items-center justify-center rounded-lg border"
          style={{
            borderColor: expanded ? alpha(accentColor, 0.35) : c.border,
            backgroundColor: expanded ? alpha(accentColor, 0.12) : c.background,
          }}
        >
          <Text
            className="text-xs font-bold"
            style={{
              color: expanded ? accentColor : c.textSecondary,
              fontVariant: ['tabular-nums'],
            }}
          >
            {index + 1}
          </Text>
        </View>

        <View className="flex-1 gap-1">
          <Text
            numberOfLines={2}
            className="font-bold text-primary dark:text-dark-primary"
            style={{ fontSize: 17, lineHeight: 22 }}
          >
            {item.exercise.name}
          </Text>
          <Text
            numberOfLines={1}
            className="text-[13px] text-secondary dark:text-dark-secondary"
            style={TAB_NUM}
          >
            {summary}
          </Text>
        </View>

        {expanded ? (
          <ChevronUp size={20} color={accentColor} />
        ) : (
          <ChevronDown size={20} color={c.textSecondary} />
        )}
      </Pressable>

      {expanded ? (
        <View className="gap-3.5 border-t border-border/70 px-4 pb-4 pt-3.5 dark:border-dark-border/70">
          <View className="gap-2.5">
            <View className="flex-row gap-2.5">
              <MetricTile label="Series" value={String(item.sets)} />
              <MetricTile label="Repeticiones" value={item.reps_range} />
            </View>
            <View className="flex-row gap-2.5">
              <MetricTile label="Descanso" value={`${item.rest_seconds}s`} />
              <MetricTile
                label="Esfuerzo"
                value={item.target_rpe ? `RPE ${item.target_rpe}` : 'Libre'}
                muted={!item.target_rpe}
              />
            </View>
          </View>

          {item.notes ? (
            <View
              className="rounded-l-sm rounded-r-xl bg-background px-3.5 py-2.5 dark:bg-dark-background"
              style={{ borderLeftWidth: 3, borderLeftColor: accentColor }}
            >
              <Text className="mb-0.5 text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                Nota técnica
              </Text>
              <Text className="text-sm leading-5 text-primary dark:text-dark-primary">
                {item.notes}
              </Text>
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            onPress={onOpenExercise}
            className="min-h-[48px] flex-row items-center justify-center gap-2 rounded-xl border active:opacity-75"
            style={{
              borderColor: alpha(accentColor, 0.35),
              backgroundColor: alpha(accentColor, 0.08),
            }}
          >
            <PlayCircle size={18} color={accentColor} />
            <Text className="text-sm font-semibold" style={{ color: accentColor }}>
              Ver video y técnica
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

export default function PublicRoutineDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);
  return <PublicRoutineDetailContent key={String(params.id ?? id)} id={id} />;
}

function PublicRoutineDetailContent({ id }: { id: number }) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();

  const { data: routine, isLoading, isError, error, refetch } = usePublicRoutineDetail(id);
  const cloneMutation = useCloneRoutine();

  const [pickedDayId, setPickedDayId] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [activateOnSave, setActivateOnSave] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (navTimerRef.current) {
        clearTimeout(navTimerRef.current);
      }
    };
  }, []);

  const goBack = useCallback(() => {
    void Haptics.selectionAsync();
    router.navigate('/(client)/public-routines');
  }, []);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        goBack();
        return true;
      });
      return () => sub.remove();
    }, [goBack]),
  );

  const accentColor = ORIGIN_META.TRAINER.color;

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background dark:bg-dark-background">
        <View className="flex-1 gap-4 px-5 py-5">
          <Skeleton height={48} />
          <Skeleton height={180} />
          <Skeleton height={84} />
          <Skeleton height={120} />
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !routine) {
    return (
      <SafeAreaView className="flex-1 bg-background dark:bg-dark-background">
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <Text className="text-center text-lg font-bold text-primary dark:text-dark-primary">
            {isError ? extractApiErrorMessage(error) : 'No encontramos este plan'}
          </Text>
          <View className="w-full gap-2.5">
            {isError ? (
              <Button title="Reintentar" variant="primary" onPress={() => void refetch()} />
            ) : null}
            <Button title="Volver a Planes de Coaches" variant="secondary" onPress={goBack} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const days = [...routine.days].sort((a, b) => {
    if (a.day_of_week !== b.day_of_week) return a.day_of_week - b.day_of_week;
    return a.day_number - b.day_number;
  });
  const selectedDay = days.find((d) => d.id === pickedDayId) ?? days[0] ?? null;
  const exercises = selectedDay
    ? [...selectedDay.exercises].sort((a, b) => a.order_index - b.order_index)
    : [];

  const diffText = difficultyLabel(routine.difficulty_level);
  const heroMetaLine = [goalLabel(routine.goal), ...(diffText ? [diffText] : [])].join(' · ');

  const author = routine.author;
  const isCoachAuthor = author?.role_code === 'TRN';
  const authorSubtitle = author?.specialty
    ? translateSpecialty(author.specialty)
    : author?.role_code === 'ADM'
      ? 'Plan oficial GymLab'
      : 'Entrenamiento general';

  const handleSaveRoutine = () => {
    if (cloneMutation.isPending || savedSuccess) return;
    setSaveError(null);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    cloneMutation.mutate(
      { routineId: routine.id, activate: activateOnSave },
      {
        onSuccess: (cloned) => {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setSavedSuccess(true);
          const newId =
            cloned && typeof cloned.id === 'number' && Number.isFinite(cloned.id) && cloned.id > 0
              ? cloned.id
              : null;

          navTimerRef.current = setTimeout(() => {
            if (newId) {
              router.replace(`/(client)/routine/${newId}`);
            } else {
              router.replace('/(client)/workouts');
            }
          }, 550);
        },
        onError: (err) => {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          setSaveError(extractApiErrorMessage(err));
        },
      },
    );
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background dark:bg-dark-background">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-5 pb-8 pt-4"
      >
        {/* Cabecera */}
        <View className="mb-5 flex-row items-center gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver a Planes de Coaches"
            onPress={goBack}
            className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-card active:opacity-70 dark:border-dark-border dark:bg-dark-card"
          >
            <ChevronLeft size={22} color={c.textPrimary} />
          </Pressable>
          <Text className="text-base font-semibold text-secondary dark:text-dark-secondary">
            Vista previa del plan
          </Text>
        </View>

        {/* Bloque Hero limpio */}
        <View className="mb-5 gap-4 rounded-2xl border border-border bg-card p-5 dark:border-dark-border dark:bg-dark-card">
          <View className="gap-1.5">
            <Text
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: accentColor }}
            >
              {heroMetaLine}
            </Text>
            <Text className="text-2xl font-bold tracking-tight text-primary dark:text-dark-primary">
              {routine.name}
            </Text>
            {routine.description ? (
              <Text className="mt-0.5 text-sm leading-6 text-secondary dark:text-dark-secondary">
                {routine.description}
              </Text>
            ) : null}
          </View>

          <View className="flex-row justify-between border-t border-border/60 pt-4 dark:border-dark-border/60">
            {[
              { value: String(routine.days_count), label: 'Días/sem' },
              { value: String(routine.exercises_count), label: 'Ejercicios' },
              { value: String(routine.saves_count), label: 'Guardados' },
            ].map((metric) => (
              <View key={metric.label} className="flex-1 items-center">
                <Text
                  style={TAB_NUM}
                  className="text-2xl font-bold text-primary dark:text-dark-primary"
                >
                  {metric.value}
                </Text>
                <Text className="mt-0.5 text-xs text-secondary dark:text-dark-secondary">
                  {metric.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Tarjeta del Coach Autor */}
        {author ? (
          <View className="mb-6 flex-row items-center gap-3.5 rounded-2xl border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card">
            <UserAvatar
              size={44}
              avatarId={author.avatar_id}
              firstName={author.first_name}
              lastName={author.last_name}
              fullName={author.full_name}
            />
            <View className="flex-1 gap-0.5">
              <Text
                numberOfLines={1}
                className="text-sm font-bold text-primary dark:text-dark-primary"
              >
                Diseñada por {author.full_name}
              </Text>
              <Text
                numberOfLines={1}
                className="text-xs text-secondary dark:text-dark-secondary"
              >
                {authorSubtitle}
              </Text>
            </View>
            {isCoachAuthor ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  void Haptics.selectionAsync();
                  router.push(`/(client)/trainer/${author.id}`);
                }}
                hitSlop={6}
                className="min-h-[40px] flex-row items-center gap-1 rounded-lg px-2.5 active:opacity-70"
              >
                <Text className="text-xs font-bold" style={{ color: accentColor }}>
                  Ver coach
                </Text>
                <ArrowRight size={14} color={accentColor} />
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {/* Selector horizontal de días */}
        {days.length > 0 ? (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-2"
              className="mb-5 grow-0"
            >
              {days.map((d) => {
                const isSelected = d.id === selectedDay?.id;
                const letter = DAY_LETTERS[d.day_of_week - 1] ?? String(d.day_number);
                const shortDay = DAY_NAMES[d.day_of_week - 1]?.slice(0, 3) ?? `D${d.day_number}`;
                return (
                  <Pressable
                    key={d.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setPickedDayId(d.id);
                      setExpandedId(null);
                    }}
                    className="min-h-[54px] min-w-[64px] items-center justify-center rounded-xl border px-3"
                    style={{
                      borderColor: isSelected ? accentColor : c.border,
                      backgroundColor: isSelected ? accentColor : c.card,
                    }}
                  >
                    <Text
                      className="text-base font-bold"
                      style={{ color: isSelected ? '#FFFFFF' : c.textPrimary }}
                    >
                      {letter}
                    </Text>
                    <Text
                      className="text-[11px]"
                      style={{ color: isSelected ? '#FFFFFFCC' : c.textSecondary }}
                    >
                      {shortDay}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Ejercicios del día seleccionado */}
            {selectedDay ? (
              <View className="gap-3">
                <View className="mb-0.5 gap-0.5">
                  {!isGenericDayName(selectedDay.name) ? (
                    <Text className="text-xl font-bold text-primary dark:text-dark-primary">
                      {selectedDay.name}
                    </Text>
                  ) : null}
                  <Text
                    style={TAB_NUM}
                    className="text-sm text-secondary dark:text-dark-secondary"
                  >
                    {exercises.length} {exercises.length === 1 ? 'ejercicio' : 'ejercicios'} ·{' '}
                    {totalSets(exercises)} series · ~{estimateMinutes(exercises)} min
                  </Text>
                </View>

                {exercises.map((ex, idx) => (
                  <ExerciseAccordionCard
                    key={ex.id}
                    item={ex}
                    index={idx}
                    expanded={expandedId === ex.id}
                    accentColor={accentColor}
                    onToggle={() => {
                      void Haptics.selectionAsync();
                      setExpandedId((prev) => (prev === ex.id ? null : ex.id));
                    }}
                    onOpenExercise={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      router.push({
                        pathname: '/(client)/exercise/[id]',
                        params: {
                          id: String(ex.exercise_id),
                          returnTo: `/(client)/public-routine/${routine.id}`,
                        },
                      });
                    }}
                  />
                ))}
              </View>
            ) : null}
          </>
        ) : (
          <View className="items-center rounded-2xl border border-border bg-card p-6 dark:border-dark-border dark:bg-dark-card">
            <Text className="text-sm text-secondary dark:text-dark-secondary">
              Este plan aún no tiene días detallados.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Barra inferior fija */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        className="gap-3 border-t border-border/70 bg-card px-5 pt-3.5 dark:border-dark-border/70 dark:bg-dark-card"
      >
        {saveError ? (
          <View className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
            <Text className="text-xs font-medium text-danger">{saveError}</Text>
          </View>
        ) : null}

        {savedSuccess ? (
          <View className="flex-row items-center justify-center gap-2 rounded-xl border border-success/40 bg-success/10 px-3.5 py-2.5">
            <CheckCircle2 size={16} color={c.success} />
            <Text className="text-xs font-bold text-success">
              Plan guardado en tus rutinas. Abriendo tu copia...
            </Text>
          </View>
        ) : null}

        <View className="flex-row items-center justify-between gap-3">
          <Text className="flex-1 text-sm font-medium text-primary dark:text-dark-primary">
            Activar como mi rutina actual
          </Text>
          <Switch
            value={activateOnSave}
            disabled={cloneMutation.isPending || savedSuccess}
            onValueChange={(value) => {
              void Haptics.selectionAsync();
              setActivateOnSave(value);
            }}
            trackColor={{ true: c.accent, false: c.border }}
          />
        </View>

        <Button
          title={savedSuccess ? 'Plan guardado' : 'Guardar en mis rutinas'}
          loading={cloneMutation.isPending}
          disabled={savedSuccess}
          onPress={handleSaveRoutine}
        />
      </View>
    </SafeAreaView>
  );
}
