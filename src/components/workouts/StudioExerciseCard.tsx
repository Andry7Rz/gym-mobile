import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronDown, ChevronUp, Minus, PlayCircle, Plus, Trash2 } from 'lucide-react-native';
import { useThemeColors } from '../../store/theme.store';
import type { DraftExercise } from '../../store/routineDraft.store';
import { Card } from '../ui/Card';
import { muscleLabelOf, REPS_PRESETS, REST_PRESETS, RPE_PRESETS } from './routine.utils';

type Props = {
  item: DraftExercise;
  index: number;
  total: number;
  onChange: (patch: Partial<Omit<DraftExercise, 'key' | 'exercise'>>) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  onInfo: () => void;
};

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      className={`min-h-[40px] min-w-[48px] items-center justify-center rounded-lg border px-3 active:opacity-70 ${
        active
          ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
          : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
      }`}
    >
      <Text
        className={`text-sm font-semibold ${
          active ? 'text-white dark:text-dark-background' : 'text-primary dark:text-dark-primary'
        }`}
        style={{ fontVariant: ['tabular-nums'] }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function Label({ children }: { children: string }) {
  return (
    <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
      {children}
    </Text>
  );
}

export function StudioExerciseCard({ item, index, total, onChange, onMove, onRemove, onInfo }: Props) {
  const c = useThemeColors();
  const [open, setOpen] = useState(false);

  const stepper = (delta: number) => {
    const next = Math.min(10, Math.max(1, item.sets + delta));
    if (next !== item.sets) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onChange({ sets: next });
    }
  };

  const summary = `${item.sets} × ${item.reps_range} · ${item.rest_seconds}s${
    item.target_rpe ? ` · RPE ${item.target_rpe}` : ''
  }`;

  return (
    <Card className="gap-3 p-0">
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen((v) => !v)}
        className="flex-row items-center gap-3 p-3 active:opacity-70"
      >
        <View className="h-9 w-9 items-center justify-center rounded-lg bg-accent/10 dark:bg-dark-accent/15">
          <Text
            className="text-sm font-bold text-accent dark:text-dark-accent"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {index + 1}
          </Text>
        </View>
        <View className="flex-1 gap-0.5">
          <Text numberOfLines={2} className="text-base font-bold text-primary dark:text-dark-primary">
            {item.exercise.name}
          </Text>
          <Text
            numberOfLines={1}
            className="text-xs text-secondary dark:text-dark-secondary"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {muscleLabelOf(item.exercise)} · {summary}
          </Text>
        </View>
        {open ? (
          <ChevronUp size={20} color={c.textSecondary} />
        ) : (
          <ChevronDown size={20} color={c.textSecondary} />
        )}
      </Pressable>

      {open ? (
        <View className="gap-4 border-t border-border px-3 pb-3 pt-3 dark:border-dark-border">
          <View>
            <Label>Series</Label>
            <View className="flex-row items-center gap-4">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Quitar una serie"
                onPress={() => stepper(-1)}
                className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-background active:opacity-70 dark:border-dark-border dark:bg-dark-background"
              >
                <Minus size={20} color={c.textPrimary} />
              </Pressable>
              <Text
                className="min-w-[40px] text-center text-3xl font-bold text-primary dark:text-dark-primary"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {item.sets}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Agregar una serie"
                onPress={() => stepper(1)}
                className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-background active:opacity-70 dark:border-dark-border dark:bg-dark-background"
              >
                <Plus size={20} color={c.textPrimary} />
              </Pressable>
            </View>
          </View>

          <View>
            <Label>Repeticiones / Tiempo</Label>
            <View className="flex-row flex-wrap items-center gap-2">
              {REPS_PRESETS.map((p) => (
                <Chip
                  key={p}
                  label={p}
                  active={item.reps_range === p}
                  onPress={() => onChange({ reps_range: p })}
                />
              ))}
              <TextInput
                value={item.reps_range}
                onChangeText={(t) => onChange({ reps_range: t.slice(0, 12) })}
                placeholder="8-12"
                placeholderTextColor={c.textSecondary}
                maxLength={12}
                className="min-h-[40px] w-20 rounded-lg border border-border bg-background px-3 text-center text-sm font-semibold text-primary dark:border-dark-border dark:bg-dark-background dark:text-dark-primary"
              />
            </View>
          </View>

          <View>
            <Label>Descanso</Label>
            <View className="flex-row flex-wrap gap-2">
              {REST_PRESETS.map((s) => (
                <Chip
                  key={s}
                  label={`${s}s`}
                  active={item.rest_seconds === s}
                  onPress={() => onChange({ rest_seconds: s })}
                />
              ))}
            </View>
          </View>

          <View>
            <Label>RPE objetivo (opcional)</Label>
            <View className="flex-row flex-wrap gap-2">
              {RPE_PRESETS.map((r) => (
                <Chip
                  key={r}
                  label={String(r)}
                  active={item.target_rpe === r}
                  onPress={() => onChange({ target_rpe: item.target_rpe === r ? null : r })}
                />
              ))}
            </View>
          </View>

          <View>
            <Label>Nota técnica</Label>
            <TextInput
              value={item.notes}
              onChangeText={(t) => onChange({ notes: t.slice(0, 200) })}
              placeholder="Pausa 2s abajo, tempo controlado"
              placeholderTextColor={c.textSecondary}
              multiline
              className="min-h-[48px] rounded-lg border border-border bg-background px-3 py-2 text-sm text-primary dark:border-dark-border dark:bg-dark-background dark:text-dark-primary"
            />
          </View>

          <View className="flex-row items-center justify-between">
            <View className="flex-row gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Subir ejercicio"
                disabled={index === 0}
                onPress={() => {
                  void Haptics.selectionAsync();
                  onMove(-1);
                }}
                className={`h-11 w-11 items-center justify-center rounded-xl border border-border dark:border-dark-border ${
                  index === 0 ? 'opacity-30' : 'active:opacity-70'
                }`}
              >
                <ChevronUp size={20} color={c.textPrimary} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Bajar ejercicio"
                disabled={index === total - 1}
                onPress={() => {
                  void Haptics.selectionAsync();
                  onMove(1);
                }}
                className={`h-11 w-11 items-center justify-center rounded-xl border border-border dark:border-dark-border ${
                  index === total - 1 ? 'opacity-30' : 'active:opacity-70'
                }`}
              >
                <ChevronDown size={20} color={c.textPrimary} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ver ficha y video"
                onPress={onInfo}
                className="h-11 w-11 items-center justify-center rounded-xl border border-border active:opacity-70 dark:border-dark-border"
              >
                <PlayCircle size={20} color={c.accent} />
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Quitar ejercicio"
              onPress={() => {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                onRemove();
              }}
              className="h-11 flex-row items-center gap-2 rounded-xl px-3 active:opacity-70"
            >
              <Trash2 size={18} color={c.danger} />
              <Text className="text-sm font-semibold text-danger">Quitar</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </Card>
  );
}
