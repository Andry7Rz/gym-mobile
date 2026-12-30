import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  Compass,
  Search,
  X,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { extractApiErrorMessage } from '../../src/api/client';
import {
  type PublicRoutineItem,
  type PublicRoutinesFilters,
  type RoutineDifficulty,
  type RoutineGoal,
  useCloneRoutine,
  usePublicRoutines,
} from '../../src/api/routine.api';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { UserAvatar } from '../../src/components/ui/UserAvatar';
import {
  DIFFICULTY_OPTIONS,
  GOAL_OPTIONS,
  ORIGIN_META,
  alpha,
  difficultyLabel,
  goalLabel,
} from '../../src/components/workouts/routine.utils';
import { useThemeColors } from '../../src/store/theme.store';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

const GOAL_FILTERS: { key: RoutineGoal | ''; label: string }[] = [
  { key: '', label: 'Todos' },
  ...GOAL_OPTIONS,
];

const DIFFICULTY_FILTERS: { key: RoutineDifficulty | ''; label: string }[] = [
  { key: '', label: 'Todos' },
  ...DIFFICULTY_OPTIONS,
];

const DAYS_FILTERS: { key: number | null; label: string }[] = [
  { key: null, label: 'Todos' },
  { key: 3, label: '3d' },
  { key: 4, label: '4d' },
  { key: 5, label: '5d' },
  { key: 6, label: '6d' },
];

function PublicPlanCard({
  item,
  saving,
  saved,
  disableSave,
  onOpenPlan,
  onOpenAuthor,
  onSave,
}: {
  item: PublicRoutineItem;
  saving: boolean;
  saved: boolean;
  disableSave: boolean;
  onOpenPlan: () => void;
  onOpenAuthor: () => void;
  onSave: () => void;
}) {
  const c = useThemeColors();
  const author = item.author;
  const isCoach = author?.role_code === 'TRN';
  const isOfficial = !author || author.role_code === 'ADM';
  const authorName = author?.full_name ?? 'GymLab';
  const authorRoleLabel = isCoach ? 'Coach' : isOfficial ? 'Oficial GymLab' : 'Coach';

  const diffText = difficultyLabel(item.difficulty_level);
  const daysText = `${item.days_count} ${item.days_count === 1 ? 'día/sem' : 'días/sem'}`;
  const summaryLine = [goalLabel(item.goal), daysText, ...(diffText ? [diffText] : [])].join(' · ');

  return (
    <View className="gap-4 rounded-2xl border border-border bg-card p-5 dark:border-dark-border dark:bg-dark-card">
      {/* Fila superior: Autoría */}
      <Pressable
        accessibilityRole={isCoach ? 'button' : 'none'}
        disabled={!isCoach}
        onPress={isCoach ? onOpenAuthor : undefined}
        className={`flex-row items-center justify-between gap-2 ${isCoach ? 'active:opacity-70' : ''}`}
      >
        <View className="flex-1 flex-row items-center gap-2.5">
          <UserAvatar
            size={28}
            avatarId={author?.avatar_id}
            firstName={author?.first_name}
            lastName={author?.last_name}
            fullName={authorName}
          />
          <Text
            numberOfLines={1}
            className="flex-shrink text-sm font-semibold text-primary dark:text-dark-primary"
          >
            {authorName}
          </Text>
          <View
            className="rounded-md px-2 py-0.5"
            style={{
              backgroundColor: isCoach
                ? alpha(ORIGIN_META.TRAINER.color, 0.14)
                : alpha(c.accent, 0.12),
            }}
          >
            <Text
              className="text-[11px] font-semibold"
              style={{ color: isCoach ? ORIGIN_META.TRAINER.color : c.accent }}
            >
              {authorRoleLabel}
            </Text>
          </View>
        </View>
      </Pressable>

      {/* Cuerpo */}
      <Pressable
        accessibilityRole="button"
        onPress={onOpenPlan}
        className="gap-1.5 active:opacity-75"
      >
        <Text
          numberOfLines={2}
          style={{ fontSize: 18, lineHeight: 24 }}
          className="font-bold tracking-tight text-primary dark:text-dark-primary"
        >
          {item.name}
        </Text>
        {item.description ? (
          <Text
            numberOfLines={2}
            className="text-sm leading-5 text-secondary dark:text-dark-secondary"
          >
            {item.description}
          </Text>
        ) : null}
      </Pressable>

      {/* Línea única de resumen limpio */}
      <View className="flex-row items-center justify-between gap-3 border-t border-border/60 pt-3 dark:border-dark-border/60">
        <Text
          numberOfLines={1}
          style={TAB_NUM}
          className="flex-1 text-xs font-medium text-secondary dark:text-dark-secondary"
        >
          {summaryLine}
        </Text>
        <View className="flex-row items-center gap-1">
          <Bookmark size={14} color={c.textSecondary} />
          <Text
            style={TAB_NUM}
            className="text-xs font-semibold text-secondary dark:text-dark-secondary"
          >
            {item.saves_count}
          </Text>
        </View>
      </View>

      {/* Pie de tarjeta */}
      <View className="flex-row gap-2.5">
        <Pressable
          accessibilityRole="button"
          onPress={onOpenPlan}
          className="min-h-[48px] flex-1 items-center justify-center rounded-xl border border-border bg-background px-4 active:opacity-75 dark:border-dark-border dark:bg-dark-background"
        >
          <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
            Ver plan
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={disableSave}
          onPress={onSave}
          className={`min-h-[48px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl px-4 active:opacity-85 ${
            saved
              ? 'border border-success/40 bg-success/15'
              : 'bg-accent dark:bg-dark-accent'
          } ${disableSave && !saving ? 'opacity-55' : ''}`}
        >
          {saving ? (
            <ActivityIndicator size="small" color={saved ? c.success : c.accentForeground} />
          ) : saved ? (
            <>
              <Check size={16} color={c.success} />
              <Text className="text-sm font-bold text-success">Guardado</Text>
            </>
          ) : (
            <>
              <Bookmark size={15} color={c.accentForeground} />
              <Text
                style={{ color: c.accentForeground }}
                className="text-sm font-bold"
              >
                Guardar
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

export default function PublicRoutinesScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [goal, setGoal] = useState<RoutineGoal | ''>('');
  const [difficulty, setDifficulty] = useState<RoutineDifficulty | ''>('');
  const [days, setDays] = useState<number | null>(null);

  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedIds, setSavedIds] = useState<Record<number, number>>({});
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    clonedId?: number;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const filters = useMemo<PublicRoutinesFilters>(
    () => ({
      search: debouncedSearch,
      goal,
      difficulty,
      days,
    }),
    [debouncedSearch, goal, difficulty, days],
  );

  const hasActiveFilters =
    searchInput.trim().length > 0 || goal !== '' || difficulty !== '' || days !== null;

  const query = usePublicRoutines(filters);
  const cloneMutation = useCloneRoutine();

  const routines = query.data ?? [];

  const goBack = useCallback(() => {
    void Haptics.selectionAsync();
    router.navigate('/(client)/workouts');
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

  const clearFilters = () => {
    void Haptics.selectionAsync();
    setSearchInput('');
    setDebouncedSearch('');
    setGoal('');
    setDifficulty('');
    setDays(null);
  };

  const handleQuickSave = (item: PublicRoutineItem) => {
    if (cloneMutation.isPending) return;
    setFeedback(null);
    setSavingId(item.id);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    cloneMutation.mutate(
      { routineId: item.id, activate: false },
      {
        onSuccess: (cloned) => {
          setSavingId(null);
          const clonedId =
            cloned && typeof cloned.id === 'number' && cloned.id > 0 ? cloned.id : undefined;
          setSavedIds((prev) => ({ ...prev, [item.id]: clonedId ?? item.id }));
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setFeedback({
            type: 'success',
            message: `"${item.name}" se guardó en tus rutinas.`,
            clonedId,
          });
        },
        onError: (err) => {
          setSavingId(null);
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          setFeedback({
            type: 'error',
            message: extractApiErrorMessage(err),
          });
        },
      },
    );
  };

  return (
    <ScreenContainer>
      {/* Cabecera limpia */}
      <View className="mb-4 flex-row items-center gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver a Entreno"
          onPress={goBack}
          className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-card active:opacity-70 dark:border-dark-border dark:bg-dark-card"
        >
          <ChevronLeft size={22} color={c.textPrimary} />
        </Pressable>
        <View className="flex-1 gap-0.5">
          <Text className="text-2xl font-bold tracking-tight text-primary dark:text-dark-primary">
            Planes de Coaches
          </Text>
          <Text className="text-xs text-secondary dark:text-dark-secondary">
            Rutinas verificadas listas para guardar
          </Text>
        </View>
      </View>

      {/* Buscador limpio */}
      <View className="mb-3 flex-row items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 dark:border-dark-border dark:bg-dark-card">
        <Search size={18} color={c.textSecondary} />
        <TextInput
          value={searchInput}
          onChangeText={setSearchInput}
          placeholder="Buscar por nombre o descripción..."
          placeholderTextColor={c.textSecondary}
          returnKeyType="search"
          autoCorrect={false}
          className="min-h-[48px] flex-1 text-sm text-primary dark:text-dark-primary"
        />
        {searchInput.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Limpiar búsqueda"
            hitSlop={8}
            onPress={() => {
              setSearchInput('');
              setDebouncedSearch('');
            }}
            className="h-8 w-8 items-center justify-center rounded-full active:opacity-70"
          >
            <X size={16} color={c.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      {/* Fila 1: Chips de Objetivo */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2 pb-1"
        className="mb-2.5 grow-0"
      >
        {GOAL_FILTERS.map((opt) => {
          const active = goal === opt.key;
          return (
            <Pressable
              key={opt.key || 'all-goals'}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                void Haptics.selectionAsync();
                setGoal(opt.key);
              }}
              className={`min-h-[38px] items-center justify-center rounded-full border px-3.5 active:opacity-75 ${
                active
                  ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
                  : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
              }`}
            >
              <Text
                style={active ? { color: c.accentForeground } : undefined}
                className={`text-xs font-semibold ${
                  active ? '' : 'text-secondary dark:text-dark-secondary'
                }`}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Fila 2: Nivel + Días compactos + Limpiar */}
      <View className="mb-4 flex-row items-center gap-2">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="items-center gap-1.5 pr-2"
          className="flex-1 grow-0"
        >
          <Text className="mr-0.5 text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
            Nivel
          </Text>
          {DIFFICULTY_FILTERS.map((opt) => {
            const active = difficulty === opt.key;
            return (
              <Pressable
                key={opt.key || 'all-diff'}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setDifficulty(opt.key);
                }}
                className={`min-h-[32px] items-center justify-center rounded-lg px-2.5 active:opacity-75 ${
                  active
                    ? 'bg-accent/15 dark:bg-dark-accent/20'
                    : 'bg-transparent'
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    active
                      ? 'text-accent dark:text-dark-accent'
                      : 'text-secondary dark:text-dark-secondary'
                  }`}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}

          <View className="mx-1.5 h-4 w-[1px] bg-border dark:bg-dark-border" />

          <Text className="mr-0.5 text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
            Días
          </Text>
          {DAYS_FILTERS.map((opt) => {
            const active = days === opt.key;
            return (
              <Pressable
                key={opt.key === null ? 'all-days' : `days-${opt.key}`}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setDays(opt.key);
                }}
                className={`min-h-[32px] items-center justify-center rounded-lg px-2.5 active:opacity-75 ${
                  active
                    ? 'bg-accent/15 dark:bg-dark-accent/20'
                    : 'bg-transparent'
                }`}
              >
                <Text
                  style={TAB_NUM}
                  className={`text-xs font-semibold ${
                    active
                      ? 'text-accent dark:text-dark-accent'
                      : 'text-secondary dark:text-dark-secondary'
                  }`}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {hasActiveFilters ? (
          <Pressable
            accessibilityRole="button"
            onPress={clearFilters}
            hitSlop={6}
            className="min-h-[32px] items-center justify-center rounded-lg px-2 active:opacity-70"
          >
            <Text className="text-xs font-semibold text-accent dark:text-dark-accent">
              Limpiar
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Feedback de guardado */}
      {feedback ? (
        <View
          className={`mb-4 flex-row items-center justify-between gap-2.5 rounded-xl border px-3.5 py-3 ${
            feedback.type === 'success'
              ? 'border-success/40 bg-success/10'
              : 'border-danger/40 bg-danger/10'
          }`}
        >
          <View className="flex-1 flex-row items-center gap-2">
            {feedback.type === 'success' ? <CheckCircle2 size={16} color={c.success} /> : null}
            <Text
              className={`flex-1 text-xs font-semibold ${
                feedback.type === 'success' ? 'text-success' : 'text-danger'
              }`}
            >
              {feedback.message}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            {feedback.clonedId ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  const targetId = feedback.clonedId;
                  setFeedback(null);
                  if (targetId) {
                    router.push(`/(client)/routine/${targetId}`);
                  }
                }}
                className="rounded-lg bg-success/20 px-2.5 py-1 active:opacity-75"
              >
                <Text className="text-xs font-bold text-success">Abrir</Text>
              </Pressable>
            ) : null}
            <Pressable hitSlop={8} onPress={() => setFeedback(null)}>
              <X size={15} color={feedback.type === 'success' ? c.success : c.danger} />
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* Lista de planes públicos */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          gap: 16,
          paddingBottom: Math.max(insets.bottom, 24),
        }}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
            tintColor={c.accent}
            colors={[c.accent]}
          />
        }
      >
        {query.isLoading && !query.data ? (
          <View className="gap-4">
            <Skeleton height={188} />
            <Skeleton height={188} />
            <Skeleton height={188} />
          </View>
        ) : query.isError && !query.data ? (
          <Card className="items-center gap-3 py-8">
            <Text className="text-center text-sm font-medium text-danger">
              {extractApiErrorMessage(query.error)}
            </Text>
            <Button
              title="Reintentar"
              variant="secondary"
              loading={query.isRefetching}
              onPress={() => void query.refetch()}
            />
          </Card>
        ) : routines.length === 0 ? (
          <Card className="items-center gap-3 px-6 py-10">
            <View
              className="h-14 w-14 items-center justify-center rounded-2xl"
              style={{ backgroundColor: alpha(ORIGIN_META.TRAINER.color, 0.14) }}
            >
              <Compass size={26} color={ORIGIN_META.TRAINER.color} />
            </View>
            <Text className="text-center text-lg font-bold text-primary dark:text-dark-primary">
              {hasActiveFilters ? 'Sin planes con estos filtros' : 'Aún no hay planes publicados'}
            </Text>
            <Text className="text-center text-sm leading-5 text-secondary dark:text-dark-secondary">
              {hasActiveFilters
                ? 'Prueba ajustando el objetivo, nivel o cantidad de días para descubrir más opciones.'
                : 'Pronto verás rutinas verificadas de nuestros coaches listas para guardar en tu plan.'}
            </Text>
            {hasActiveFilters ? (
              <View className="mt-1 w-full">
                <Button title="Limpiar filtros" variant="secondary" onPress={clearFilters} />
              </View>
            ) : null}
          </Card>
        ) : (
          routines.map((item) => (
            <PublicPlanCard
              key={item.id}
              item={item}
              saving={cloneMutation.isPending && savingId === item.id}
              saved={Boolean(savedIds[item.id])}
              disableSave={cloneMutation.isPending}
              onOpenPlan={() => {
                void Haptics.selectionAsync();
                router.push(`/(client)/public-routine/${item.id}`);
              }}
              onOpenAuthor={() => {
                if (item.author && item.author.role_code === 'TRN') {
                  void Haptics.selectionAsync();
                  router.push(`/(client)/trainer/${item.author.id}`);
                }
              }}
              onSave={() => handleQuickSave(item)}
            />
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
