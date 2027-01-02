import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Plus, Search, Trash2, X } from 'lucide-react-native';
import {
  AdminRoutineItem,
  AdminRoutineOrigin,
  useAdminRoutines,
  useDeleteAdminRoutine,
  useSetAdminRoutineVisibility,
} from '../../api/admin.api';
import { extractApiErrorMessage } from '../../api/client';
import { useRoutineDraftStore } from '../../store/routineDraft.store';
import { useThemeColors } from '../../store/theme.store';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

type VisibilityFilter = 'all' | 'public' | 'private';

const VISIBILITY_CHIPS: readonly { key: VisibilityFilter; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'public', label: 'Públicas' },
  { key: 'private', label: 'Privadas' },
] as const;

const ORIGIN_CHIPS: readonly { key: AdminRoutineOrigin | ''; label: string }[] = [
  { key: '', label: 'Todos' },
  { key: 'TRAINER', label: 'Coach' },
  { key: 'AI', label: 'IA' },
  { key: 'CLIENT', label: 'Cliente' },
] as const;

function Chip({
  label,
  active,
  onPress,
  small = false,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  small?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        Haptics.selectionAsync().catch(() => undefined);
        onPress();
      }}
      className={`items-center justify-center rounded-full border px-3.5 ${
        small ? 'min-h-[34px] py-1' : 'min-h-[38px] py-1.5'
      } ${
        active
          ? small
            ? 'border-accent/50 bg-accent/10 dark:border-dark-accent/50 dark:bg-dark-accent/15'
            : 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
          : small
            ? 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
            : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
      }`}
    >
      <Text
        className={`text-xs font-semibold ${
          active
            ? small
              ? 'text-accent dark:text-dark-accent'
              : 'text-white'
            : 'text-secondary dark:text-dark-secondary'
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function roleTone(role: string): 'accent' | 'warning' | 'neutral' {
  if (role === 'ADM') return 'warning';
  if (role === 'TRN') return 'accent';
  return 'neutral';
}

export function AdminRoutinesTab() {
  const themeColors = useThemeColors();
  const startCreate = useRoutineDraftStore((s) => s.startCreate);
  const setIsPublic = useRoutineDraftStore((s) => s.setIsPublic);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [visibility, setVisibility] = useState<VisibilityFilter>('all');
  const [origin, setOrigin] = useState<AdminRoutineOrigin | ''>('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const routinesQuery = useAdminRoutines({
    search: debouncedSearch,
    origin,
    is_public: visibility === 'all' ? '' : visibility === 'public',
  });
  const visibilityMutation = useSetAdminRoutineVisibility();
  const deleteMutation = useDeleteAdminRoutine();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await routinesQuery.refetch();
    setRefreshing(false);
  }, [routinesQuery]);

  const routines = routinesQuery.data?.routines ?? [];

  const handleToggle = (routine: AdminRoutineItem, next: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    setBusyId(routine.id);
    visibilityMutation.mutate(
      { routineId: routine.id, isPublic: next },
      {
        onError: (err) => Alert.alert('No se pudo actualizar', extractApiErrorMessage(err)),
        onSettled: () => setBusyId(null),
      },
    );
  };

  const handleDelete = (routine: AdminRoutineItem) => {
    Haptics.selectionAsync().catch(() => undefined);
    Alert.alert('Eliminar rutina', `¿Eliminar "${routine.name}"? Esta acción no se puede deshacer.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          setBusyId(routine.id);
          deleteMutation.mutate(routine.id, {
            onSuccess: () => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
                () => undefined,
              );
            },
            onError: (err) => Alert.alert('No se pudo eliminar', extractApiErrorMessage(err)),
            onSettled: () => setBusyId(null),
          });
        },
      },
    ]);
  };

  const handleOfficialPlan = () => {
    Haptics.selectionAsync().catch(() => undefined);
    startCreate('TRAINER');
    setIsPublic(true);
    router.push('/(client)/routine-studio');
  };

  const header = (
    <View className="gap-3 pb-3">
      <View className="min-h-[48px] flex-row items-center gap-2.5 rounded-2xl border border-border bg-card px-3.5 dark:border-dark-border dark:bg-dark-card">
        <Search size={18} color={themeColors.textSecondary} />
        <TextInput
          value={searchInput}
          onChangeText={setSearchInput}
          placeholder="Buscar rutina..."
          placeholderTextColor={themeColors.textSecondary}
          autoCorrect={false}
          className="min-h-[48px] flex-1 text-sm text-primary dark:text-dark-primary"
        />
        {searchInput.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Limpiar búsqueda"
            onPress={() => setSearchInput('')}
            className="h-8 w-8 items-center justify-center rounded-full active:opacity-70"
          >
            <X size={16} color={themeColors.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-2">
          {VISIBILITY_CHIPS.map((chip) => (
            <Chip
              key={chip.key}
              label={chip.label}
              active={visibility === chip.key}
              onPress={() => setVisibility(chip.key)}
            />
          ))}
        </View>
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-2">
          {ORIGIN_CHIPS.map((chip) => (
            <Chip
              key={chip.key || 'all'}
              small
              label={chip.label}
              active={origin === chip.key}
              onPress={() => setOrigin(chip.key)}
            />
          ))}
        </View>
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        onPress={handleOfficialPlan}
        className="min-h-[48px] flex-row items-center justify-center gap-2 rounded-2xl border border-accent/40 bg-accent/10 px-4 active:opacity-80 dark:border-dark-accent/40 dark:bg-dark-accent/15"
      >
        <Plus size={16} color={themeColors.accent} />
        <Text className="text-sm font-bold text-accent dark:text-dark-accent">
          Plan Oficial
        </Text>
      </Pressable>
    </View>
  );

  return (
    <FlatList
      data={routines}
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
        routinesQuery.isLoading ? (
          <View className="items-center justify-center py-12">
            <ActivityIndicator size="large" color={themeColors.accent} />
          </View>
        ) : routinesQuery.isError ? (
          <Card className="gap-3 border-danger/40">
            <Text className="text-sm text-danger">
              {extractApiErrorMessage(routinesQuery.error)}
            </Text>
            <Button
              title="Reintentar"
              variant="secondary"
              onPress={() => void routinesQuery.refetch()}
            />
          </Card>
        ) : (
          <Card className="items-center gap-1.5 py-8">
            <Text className="text-sm font-bold text-primary dark:text-dark-primary">
              Sin rutinas
            </Text>
            <Text className="text-center text-xs text-secondary dark:text-dark-secondary">
              No hay rutinas que coincidan con estos filtros.
            </Text>
          </Card>
        )
      }
      renderItem={({ item }) => {
        const isBusy = busyId === item.id;
        return (
          <View className="gap-3 rounded-2xl border border-border bg-card p-4 dark:border-dark-border dark:bg-dark-card">
            <View className="gap-1.5">
              <Text
                numberOfLines={2}
                className="text-base font-bold text-primary dark:text-dark-primary"
              >
                {item.name}
              </Text>
              <View className="flex-row items-center gap-2">
                <Text
                  numberOfLines={1}
                  className="shrink text-xs text-secondary dark:text-dark-secondary"
                >
                  {item.author?.full_name ?? 'Sin autor'}
                </Text>
                {item.author ? (
                  <Badge
                    label={item.author.role_code}
                    tone={roleTone(item.author.role_code)}
                  />
                ) : null}
              </View>
              <Text
                style={TAB_NUM}
                className="text-xs font-medium text-secondary dark:text-dark-secondary"
              >
                {item.days_count} días · {item.exercises_count} ejercicios ·{' '}
                {item.saves_count} guardados
              </Text>
            </View>

            <View className="flex-row items-center justify-between gap-3 border-t border-border/60 pt-3 dark:border-dark-border/60">
              <View className="flex-row items-center gap-2.5">
                <Switch
                  value={item.is_public}
                  disabled={isBusy}
                  onValueChange={(next) => handleToggle(item, next)}
                  trackColor={{ false: themeColors.border, true: themeColors.accent }}
                  thumbColor="#FFFFFF"
                />
                <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                  Pública
                </Text>
              </View>

              <Pressable
                accessibilityRole="button"
                disabled={isBusy}
                onPress={() => handleDelete(item)}
                className="min-h-[40px] flex-row items-center gap-1.5 rounded-xl px-3 active:opacity-70 disabled:opacity-50"
              >
                {isBusy ? (
                  <ActivityIndicator size="small" color={themeColors.danger} />
                ) : (
                  <Trash2 size={14} color={themeColors.danger} />
                )}
                <Text className="text-xs font-semibold text-danger">Eliminar</Text>
              </Pressable>
            </View>
          </View>
        );
      }}
    />
  );
}
