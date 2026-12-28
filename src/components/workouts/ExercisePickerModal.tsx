import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Check, Info, Search, SearchX, X } from 'lucide-react-native';
import { useExercises } from '../../api/exercise.queries';
import type { Exercise } from '../../api/exercise.api';
import { useThemeColors } from '../../store/theme.store';
import { Button } from '../ui/Button';
import { ScreenContainer } from '../ui/ScreenContainer';
import { Skeleton } from '../ui/Skeleton';
import { MUSCLE_FILTERS, MuscleFilterKey, matchesMuscleFilter, normalize } from './exercise.utils';
import { muscleLabelOf } from './routine.utils';

type Props = {
  addedIds: number[];
  onClose: () => void;
  onConfirm: (exercises: Exercise[]) => void;
};

/** Montar solo cuando esté abierto: el estado interno se reinicia en cada apertura. */
export function ExercisePickerModal({ addedIds, onClose, onConfirm }: Props) {
  const c = useThemeColors();
  const { data, isLoading, isError, refetch } = useExercises();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<MuscleFilterKey>('ALL');
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [previewId, setPreviewId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = normalize(query);
    return (data ?? []).filter(
      (e) =>
        matchesMuscleFilter(e, filter) &&
        (q === '' || normalize(e.name).includes(q) || normalize(e.primary_muscle).includes(q)),
    );
  }, [data, query, filter]);

  const toggle = (id: string) => {
    void Haptics.selectionAsync();
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const confirm = () => {
    const picked = (data ?? []).filter((e) => selected.has(String(e.id)));
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onConfirm(picked);
  };

  const count = selected.size;

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <ScreenContainer
        footer={
          <Button
            title={count === 0 ? 'Selecciona ejercicios' : `Agregar ${count} ejercicio${count === 1 ? '' : 's'}`}
            disabled={count === 0}
            haptic
            onPress={confirm}
          />
        }
      >
        <View className="mb-4 flex-row items-center justify-between">
          <Text className="text-xl font-bold text-primary dark:text-dark-primary">Agregar ejercicios</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
            onPress={onClose}
            className="h-11 w-11 items-center justify-center rounded-full active:opacity-70"
          >
            <X size={22} color={c.textPrimary} />
          </Pressable>
        </View>

        <View className="mb-3 min-h-[48px] flex-row items-center gap-2 rounded-xl border border-border bg-card px-3 dark:border-dark-border dark:bg-dark-card">
          <Search size={18} color={c.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar ejercicio o músculo"
            placeholderTextColor={c.textSecondary}
            className="min-h-[48px] flex-1 text-base text-primary dark:text-dark-primary"
          />
        </View>

        <View className="mb-3">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            {MUSCLE_FILTERS.map((f) => {
              const on = f.key === filter;
              return (
                <Pressable
                  key={f.key}
                  accessibilityRole="button"
                  onPress={() => setFilter(f.key)}
                  className={`min-h-[40px] items-center justify-center rounded-full border px-4 ${
                    on
                      ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
                      : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
                  }`}
                >
                  <Text
                    className={`text-sm font-semibold ${
                      on ? 'text-white dark:text-dark-background' : 'text-primary dark:text-dark-primary'
                    }`}
                  >
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {isLoading ? (
          <View className="gap-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} height={64} />
            ))}
          </View>
        ) : isError ? (
          <View className="items-center gap-3 py-10">
            <Text className="text-secondary dark:text-dark-secondary">No se pudo cargar el catálogo.</Text>
            <Button title="Reintentar" variant="secondary" onPress={() => void refetch()} />
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(e) => String(e.id)}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View className="h-2" />}
            ListEmptyComponent={
              <View className="items-center gap-2 py-10">
                <SearchX size={28} color={c.textSecondary} />
                <Text className="text-secondary dark:text-dark-secondary">Sin resultados</Text>
              </View>
            }
            renderItem={({ item }) => {
              const id = String(item.id);
              const on = selected.has(id);
              const already = addedIds.includes(Number(item.id));
              const preview = previewId === id;
              return (
                <View
                  className={`rounded-xl border bg-card dark:bg-dark-card ${
                    on ? 'border-accent dark:border-dark-accent' : 'border-border dark:border-dark-border'
                  }`}
                >
                  <View className="flex-row items-center">
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      onPress={() => toggle(id)}
                      className="min-h-[64px] flex-1 flex-row items-center gap-3 p-3 active:opacity-70"
                    >
                      <View
                        className={`h-6 w-6 items-center justify-center rounded-md border ${
                          on
                            ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
                            : 'border-border dark:border-dark-border'
                        }`}
                      >
                        {on ? <Check size={14} color={c.accentForeground} /> : null}
                      </View>
                      <View className="flex-1 gap-0.5">
                        <Text numberOfLines={2} className="text-base font-semibold text-primary dark:text-dark-primary">
                          {item.name}
                        </Text>
                        <Text numberOfLines={1} className="text-xs text-secondary dark:text-dark-secondary">
                          {muscleLabelOf(item)}
                          {item.equipment ? ` · ${item.equipment}` : ''}
                          {already ? ' · ya en el día' : ''}
                        </Text>
                      </View>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Previsualizar"
                      onPress={() => setPreviewId(preview ? null : id)}
                      className="h-12 w-12 items-center justify-center active:opacity-70"
                    >
                      <Info size={20} color={preview ? c.accent : c.textSecondary} />
                    </Pressable>
                  </View>
                  {preview ? (
                    <View className="gap-3 border-t border-border px-3 pb-3 pt-3 dark:border-dark-border">
                      <Text className="text-sm text-secondary dark:text-dark-secondary">
                        {item.description || item.purpose || 'Sin descripción disponible.'}
                      </Text>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => {
                          onClose();
                          router.push({
                            pathname: '/(client)/exercise/[id]',
                            params: {
                              id: String(item.id),
                              returnTo: '/(client)/routine-studio',
                            },
                          });
                        }}
                        className="min-h-[44px] items-center justify-center rounded-lg border border-accent active:opacity-70 dark:border-dark-accent"
                      >
                        <Text className="text-sm font-semibold text-accent dark:text-dark-accent">
                          {item.video_url ? 'Ver ficha y video' : 'Ver ficha'}
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              );
            }}
          />
        )}
      </ScreenContainer>
    </Modal>
  );
}
