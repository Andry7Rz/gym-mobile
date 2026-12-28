import { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ChevronRight, PlayCircle, Search, SearchX, Dumbbell, Construction, X } from 'lucide-react-native';
import { useExercises } from '../../api/exercise.queries';
import type { Exercise } from '../../api/exercise.api';
import { useThemeColors } from '../../store/theme.store';
import { Card } from '../ui/Card';
import { Skeleton } from '../ui/Skeleton';
import { Badge } from '../ui/Badge';
import {
  MUSCLE_FILTERS,
  MuscleFilterKey,
  difficultyInfo,
  matchesMuscleFilter,
  normalize,
} from './exercise.utils';

type ExerciseBasePath = '/(client)/exercise/[id]' | '/(trainer)/exercise/[id]';

const ExerciseCard = memo(function ExerciseCard({
  item,
  exerciseBasePath,
  returnTo,
}: {
  item: Exercise;
  exerciseBasePath: ExerciseBasePath;
  returnTo: string;
}) {
  const c = useThemeColors();
  const diff = difficultyInfo(item.difficulty, item.difficulty_level);
  const subtitle = [item.primary_muscle, item.equipment].filter(Boolean).join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.name}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push({
          pathname: exerciseBasePath,
          params: {
            id: String(item.id),
            returnTo,
          },
        });
      }}
      className="active:opacity-70"
    >
      <Card className="flex-row items-center gap-3 p-3">
        <View className="h-12 w-12 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
          {item.video_url ? (
            <PlayCircle size={22} color={c.accent} />
          ) : (
            <Dumbbell size={22} color={c.accent} />
          )}
        </View>
        <View className="flex-1 gap-1">
          <Text
            numberOfLines={2}
            className="text-base font-bold text-primary dark:text-dark-primary"
            style={{ fontSize: 16 }}
          >
            {item.name}
          </Text>
          {subtitle ? (
            <Text numberOfLines={1} className="text-[13px] text-secondary dark:text-dark-secondary">
              {subtitle}
            </Text>
          ) : null}
          {diff ? <Badge label={diff.label} tone={diff.tone} /> : null}
        </View>
        <ChevronRight size={18} color={c.textSecondary} />
      </Card>
    </Pressable>
  );
});

function ListSkeleton() {
  return (
    <View className="gap-3">
      {[0, 1, 2, 3, 4].map((i) => (
        <Card key={i} className="flex-row items-center gap-3 p-3">
          <Skeleton width={48} height={48} />
          <View className="flex-1 gap-2">
            <Skeleton width="70%" height={16} />
            <Skeleton width="45%" height={12} />
          </View>
        </Card>
      ))}
    </View>
  );
}

type EmptyProps = {
  icon: 'soon' | 'none';
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
};

function EmptyState({ icon, title, subtitle, actionLabel, onAction }: EmptyProps) {
  const c = useThemeColors();
  const Icon = icon === 'soon' ? Construction : SearchX;
  return (
    <View className="items-center gap-3 px-4 py-12">
      <View className="h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 dark:bg-dark-accent/15">
        <Icon size={26} color={c.accent} />
      </View>
      <Text className="text-lg font-bold text-primary dark:text-dark-primary">{title}</Text>
      <Text className="text-center text-sm text-secondary dark:text-dark-secondary">{subtitle}</Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          className="mt-2 min-h-[48px] items-center justify-center rounded-xl border border-border px-5 active:opacity-70 dark:border-dark-border"
        >
          <Text className="text-sm font-semibold text-accent dark:text-dark-accent">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export interface ExerciseCatalogProps {
  exerciseBasePath?: ExerciseBasePath;
  returnTo?: string;
}

export function ExerciseCatalog({
  exerciseBasePath = '/(client)/exercise/[id]',
  returnTo = '/(client)/workouts',
}: ExerciseCatalogProps = {}) {
  const c = useThemeColors();
  const { data, isLoading, isError, refetch, isRefetching } = useExercises();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<MuscleFilterKey>('ALL');

  const filtered = useMemo(() => {
    const q = normalize(query);
    return (data ?? []).filter((e) => {
      if (!matchesMuscleFilter(e, filter)) return false;
      if (!q) return true;
      return [e.name, e.primary_muscle, e.equipment].some((v) => normalize(v).includes(q));
    });
  }, [data, query, filter]);

  const renderItem = useCallback(
    ({ item }: { item: Exercise }) => (
      <ExerciseCard
        item={item}
        exerciseBasePath={exerciseBasePath}
        returnTo={returnTo}
      />
    ),
    [exerciseBasePath, returnTo],
  );
  const keyExtractor = useCallback((item: Exercise) => String(item.id), []);

  const resetFilter = () => {
    void Haptics.selectionAsync();
    setFilter('ALL');
    setQuery('');
  };

  let empty: React.ReactElement | null = null;
  if (isLoading) {
    empty = <ListSkeleton />;
  } else if (isError) {
    empty = (
      <EmptyState
        icon="none"
        title="No se pudo cargar el catálogo"
        subtitle="Revisa tu conexión e inténtalo de nuevo."
        actionLabel="Reintentar"
        onAction={() => void refetch()}
      />
    );
  } else if (query.trim().length > 0) {
    empty = (
      <EmptyState
        icon="none"
        title="Sin resultados"
        subtitle="Prueba con otro nombre, músculo o equipo."
        actionLabel="Ver todos los ejercicios"
        onAction={resetFilter}
      />
    );
  } else if (filter !== 'ALL') {
    empty = (
      <EmptyState
        icon="soon"
        title="Próximamente en GymLab"
        subtitle="Aún no hay ejercicios cargados en esta categoría."
        actionLabel="Ver todos los ejercicios"
        onAction={resetFilter}
      />
    );
  } else {
    empty = (
      <EmptyState icon="soon" title="Próximamente en GymLab" subtitle="Aún no hay ejercicios cargados." />
    );
  }

  return (
    <View className="flex-1">
      <View className="mb-3 min-h-[48px] flex-row items-center gap-2 rounded-xl border border-border bg-card px-3 dark:border-dark-border dark:bg-dark-card">
        <Search size={18} color={c.textSecondary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar ejercicio, músculo o equipo"
          placeholderTextColor={c.textSecondary}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          className="min-h-[48px] flex-1 text-base text-primary dark:text-dark-primary"
          style={{ color: c.textPrimary }}
        />
        {query.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Limpiar búsqueda"
            hitSlop={10}
            onPress={() => setQuery('')}
          >
            <X size={18} color={c.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      <View className="mb-3" style={{ height: 40 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: 8, alignItems: 'center' }}
        >
          {MUSCLE_FILTERS.map((f) => {
            const active = f.key === filter;
            return (
              <Pressable
                key={f.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setFilter(f.key);
                }}
                className={`h-10 items-center justify-center rounded-full border px-4 ${
                  active
                    ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
                    : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
                }`}
              >
                <Text
                  className={`text-sm font-semibold ${
                    active ? 'text-white dark:text-dark-background' : 'text-secondary dark:text-dark-secondary'
                  }`}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={isLoading || isError ? [] : filtered}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ItemSeparatorComponent={() => <View className="h-3" />}
        ListEmptyComponent={empty}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 16, flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={c.accent}
            colors={[c.accent]}
          />
        }
      />
    </View>
  );
}
