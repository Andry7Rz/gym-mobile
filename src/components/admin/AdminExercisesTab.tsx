import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronRight, Plus, Search, X } from 'lucide-react-native';
import {
  normalizeDifficultyEnum,
  translateDifficultyLabel,
  translateEquipmentLabel,
  translateMuscleGroupLabel,
} from '../../api/admin.api';
import { extractApiErrorMessage } from '../../api/client';
import type { Exercise } from '../../api/exercise.api';
import { useExercises } from '../../api/exercise.queries';
import { useThemeColors } from '../../store/theme.store';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ExerciseFormModal } from './ExerciseFormModal';

export type ExerciseIssue = 'no_video' | 'no_difficulty' | '';

const MUSCLE_CHIPS: readonly { key: string; label: string; groups: string[] }[] = [
  { key: 'ALL', label: 'Todos', groups: [] },
  { key: 'CHEST', label: 'Pecho', groups: ['CHEST'] },
  { key: 'BACK', label: 'Espalda', groups: ['BACK'] },
  { key: 'LEGS', label: 'Pierna', groups: ['QUADRICEPS', 'HAMSTRINGS'] },
  { key: 'SHOULDERS', label: 'Hombros', groups: ['SHOULDERS'] },
  { key: 'ARMS', label: 'Brazos', groups: ['ARMS'] },
  { key: 'CORE', label: 'Core', groups: ['CORE'] },
] as const;

function normalizeText(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function hasVideo(ex: Exercise): boolean {
  return Boolean(ex.video_url && ex.video_url.trim().length > 0);
}

type Props = {
  initialIssue?: ExerciseIssue;
  paramsKey?: string;
};

export function AdminExercisesTab({ initialIssue = '', paramsKey = '' }: Props) {
  const themeColors = useThemeColors();
  const exercisesQuery = useExercises();

  const [search, setSearch] = useState('');
  const [muscleKey, setMuscleKey] = useState('ALL');
  const [issue, setIssue] = useState<ExerciseIssue>(initialIssue);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [appliedKey, setAppliedKey] = useState(paramsKey);
  if (paramsKey !== appliedKey) {
    setAppliedKey(paramsKey);
    setIssue(initialIssue);
    setMuscleKey('ALL');
    setSearch('');
  }

  const all = exercisesQuery.data;

  const filtered = useMemo(() => {
    const q = normalizeText(search);
    const groups = MUSCLE_CHIPS.find((c) => c.key === muscleKey)?.groups ?? [];
    return (all ?? []).filter((ex) => {
      if (q && !normalizeText(ex.name).includes(q)) return false;
      if (groups.length > 0 && !groups.includes((ex.muscle_group ?? '').toUpperCase())) {
        return false;
      }
      if (issue === 'no_video' && hasVideo(ex)) return false;
      if (
        issue === 'no_difficulty' &&
        normalizeDifficultyEnum(ex.difficulty ?? ex.difficulty_level) !== null
      ) {
        return false;
      }
      return true;
    });
  }, [all, search, muscleKey, issue]);

  const equipmentSuggestions = useMemo(() => {
    const set = new Set<string>();
    for (const ex of all ?? []) {
      if (ex.equipment && ex.equipment.trim()) set.add(ex.equipment.trim());
    }
    return [...set].sort().slice(0, 14);
  }, [all]);

  const editingExercise =
    editingId != null ? ((all ?? []).find((e) => e.id === editingId) ?? null) : null;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await exercisesQuery.refetch();
    setRefreshing(false);
  }, [exercisesQuery]);

  const header = (
    <View className="gap-3 pb-3">
      <View className="min-h-[48px] flex-row items-center gap-2.5 rounded-2xl border border-border bg-card px-3.5 dark:border-dark-border dark:bg-dark-card">
        <Search size={18} color={themeColors.textSecondary} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar ejercicio..."
          placeholderTextColor={themeColors.textSecondary}
          autoCorrect={false}
          className="min-h-[48px] flex-1 text-sm text-primary dark:text-dark-primary"
        />
        {search.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Limpiar búsqueda"
            onPress={() => setSearch('')}
            className="h-8 w-8 items-center justify-center rounded-full active:opacity-70"
          >
            <X size={16} color={themeColors.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-2">
          {MUSCLE_CHIPS.map((chip) => {
            const active = muscleKey === chip.key;
            return (
              <Pressable
                key={chip.key}
                accessibilityRole="button"
                onPress={() => {
                  Haptics.selectionAsync().catch(() => undefined);
                  setMuscleKey(chip.key);
                }}
                className={`min-h-[38px] items-center justify-center rounded-full border px-3.5 py-1.5 ${
                  active
                    ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
                    : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    active ? 'text-white' : 'text-secondary dark:text-dark-secondary'
                  }`}
                >
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {issue ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            Haptics.selectionAsync().catch(() => undefined);
            setIssue('');
          }}
          className="min-h-[38px] flex-row items-center gap-2 self-start rounded-full border border-warning/40 bg-warning/10 px-3.5 py-1.5 active:opacity-80"
        >
          <Text className="text-xs font-semibold text-warning">
            {issue === 'no_video' ? 'Solo sin video' : 'Solo sin dificultad'}
          </Text>
          <X size={13} color={themeColors.warning} />
        </Pressable>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => {
          Haptics.selectionAsync().catch(() => undefined);
          setCreating(true);
        }}
        className="min-h-[48px] flex-row items-center justify-center gap-2 rounded-2xl border border-accent/40 bg-accent/10 px-4 active:opacity-80 dark:border-dark-accent/40 dark:bg-dark-accent/15"
      >
        <Plus size={16} color={themeColors.accent} />
        <Text className="text-sm font-bold text-accent dark:text-dark-accent">
          Nuevo Ejercicio
        </Text>
      </Pressable>
    </View>
  );

  return (
    <View className="flex-1">
      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        ItemSeparatorComponent={() => <View className="h-2.5" />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={themeColors.accent}
            colors={[themeColors.accent]}
          />
        }
        ListEmptyComponent={
          exercisesQuery.isLoading ? (
            <View className="items-center justify-center py-12">
              <ActivityIndicator size="large" color={themeColors.accent} />
            </View>
          ) : exercisesQuery.isError ? (
            <Card className="gap-3 border-danger/40">
              <Text className="text-sm text-danger">
                {extractApiErrorMessage(exercisesQuery.error)}
              </Text>
              <Button
                title="Reintentar"
                variant="secondary"
                onPress={() => void exercisesQuery.refetch()}
              />
            </Card>
          ) : (
            <Card className="items-center gap-1.5 py-8">
              <Text className="text-sm font-bold text-primary dark:text-dark-primary">
                Sin ejercicios
              </Text>
              <Text className="text-center text-xs text-secondary dark:text-dark-secondary">
                No hay ejercicios que coincidan con estos filtros.
              </Text>
            </Card>
          )
        }
        renderItem={({ item }) => {
          const diffEnum = normalizeDifficultyEnum(item.difficulty ?? item.difficulty_level);
          const diffLabel = translateDifficultyLabel(item.difficulty ?? item.difficulty_level);
          const diffTone =
            diffEnum === 'BEGINNER'
              ? 'success'
              : diffEnum === 'INTERMEDIATE'
                ? 'warning'
                : diffEnum === 'ADVANCED'
                  ? 'danger'
                  : 'neutral';
          const video = hasVideo(item);

          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                setEditingId(item.id);
              }}
              className="gap-2.5 rounded-2xl border border-border bg-card p-3.5 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
            >
              <View className="flex-row items-center gap-3">
                <View className="flex-1 gap-0.5">
                  <Text
                    numberOfLines={2}
                    className="text-sm font-bold text-primary dark:text-dark-primary"
                  >
                    {item.name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="text-xs text-secondary dark:text-dark-secondary"
                  >
                    {translateMuscleGroupLabel(item.muscle_group)} ·{' '}
                    {translateEquipmentLabel(item.equipment)}
                  </Text>
                </View>
                <ChevronRight size={18} color={themeColors.textSecondary} />
              </View>

              <View className="flex-row items-center justify-between gap-2">
                {diffLabel ? (
                  <Badge label={diffLabel} tone={diffTone} />
                ) : (
                  <Badge label="Sin dificultad" tone="warning" />
                )}
                <Text
                  className={`text-xs font-semibold ${
                    video ? 'text-success' : 'text-warning'
                  }`}
                >
                  {video ? 'Video ✓' : 'Sin video'}
                </Text>
              </View>
            </Pressable>
          );
        }}
      />

      {creating ? (
        <ExerciseFormModal
          exercise={null}
          equipmentSuggestions={equipmentSuggestions}
          onClose={() => setCreating(false)}
        />
      ) : null}

      {editingExercise ? (
        <ExerciseFormModal
          key={String(editingExercise.id)}
          exercise={editingExercise}
          equipmentSuggestions={equipmentSuggestions}
          onClose={() => setEditingId(null)}
        />
      ) : null}
    </View>
  );
}
