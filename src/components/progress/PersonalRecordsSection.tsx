import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronDown, ChevronUp, TrendingUp } from 'lucide-react-native';
import type { PersonalRecord } from '../../api/analytics.api';
import { useThemeColors } from '../../store/theme.store';
import {
  formatKg,
  formatShortDate,
  formatWeightNumber,
  translateMuscleGroup,
} from './progress.utils';

interface PersonalRecordsSectionProps {
  records: PersonalRecord[];
}

const INITIAL_VISIBLE = 5;

export function PersonalRecordsSection({ records }: PersonalRecordsSectionProps) {
  const c = useThemeColors();
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);

  if (records.length === 0) return null;

  const visibleRecords = showAll ? records : records.slice(0, INITIAL_VISIBLE);
  const hasMore = records.length > INITIAL_VISIBLE;

  return (
    <View className="gap-3">
      <View className="flex-row items-end justify-between">
        <View className="gap-0.5">
          <Text className="text-lg font-bold text-primary dark:text-dark-primary">
            Tus mejores marcas
          </Text>
          <Text className="text-xs text-secondary dark:text-dark-secondary">
            Tu peso máximo logrado en cada ejercicio.
          </Text>
        </View>
      </View>

      <View className="gap-3">
        {visibleRecords.map((record) => {
          const isExpanded = expandedId === record.exercise_id;
          return (
            <View
              key={record.exercise_id}
              className="overflow-hidden rounded-2xl border border-border bg-card dark:border-dark-border dark:bg-dark-card"
            >
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: isExpanded }}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setExpandedId((prev) =>
                    prev === record.exercise_id ? null : record.exercise_id,
                  );
                }}
                className="min-h-[68px] flex-row items-center justify-between gap-3 px-4 py-3.5 active:opacity-75"
              >
                <View className="flex-1 gap-0.5">
                  <Text
                    numberOfLines={2}
                    className="text-base font-bold text-primary dark:text-dark-primary"
                  >
                    {record.exercise_name}
                  </Text>
                  <Text className="text-xs font-medium text-secondary dark:text-dark-secondary">
                    {translateMuscleGroup(record.muscle_group)}
                  </Text>
                </View>

                <View className="flex-row items-center gap-2.5">
                  <View className="items-end">
                    <Text
                      className="text-xl font-extrabold text-primary dark:text-dark-primary"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {record.max_weight_kg > 0 ? formatKg(record.max_weight_kg) : 'Corporal'}
                    </Text>
                    {record.achieved_at ? (
                      <Text
                        className="text-[11px] text-secondary dark:text-dark-secondary"
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        {formatShortDate(record.achieved_at)}
                      </Text>
                    ) : null}
                  </View>

                  {isExpanded ? (
                    <ChevronUp size={18} color={c.accent} />
                  ) : (
                    <ChevronDown size={18} color={c.textSecondary} />
                  )}
                </View>
              </Pressable>

              {isExpanded ? (
                <View className="gap-3 border-t border-border/70 px-4 pb-4 pt-3 dark:border-dark-border/70">
                  <View className="flex-row items-center justify-between rounded-xl bg-background px-3.5 py-2.5 dark:bg-dark-background">
                    <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                      Mejor serie
                    </Text>
                    <Text
                      className="text-sm font-bold text-primary dark:text-dark-primary"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {formatKg(record.best_set_volume)}
                    </Text>
                  </View>

                  {record.history.length > 0 ? (
                    <View className="gap-2">
                      <Text className="text-[11px] font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                        Evolución
                      </Text>
                      {record.history.map((point, idx) => {
                        const prev = idx > 0 ? record.history[idx - 1] : null;
                        const delta = prev ? point.max_weight_kg - prev.max_weight_kg : 0;
                        const improved = delta > 0.01;

                        return (
                          <View
                            key={`${record.exercise_id}-${point.date}-${idx}`}
                            className="flex-row items-center justify-between gap-2 py-1"
                          >
                            <Text
                              className="text-xs font-medium text-secondary dark:text-dark-secondary"
                              style={{ fontVariant: ['tabular-nums'] }}
                            >
                              {formatShortDate(point.date)}
                            </Text>

                            <View className="flex-row items-center gap-2">
                              <Text
                                className="text-sm font-bold text-primary dark:text-dark-primary"
                                style={{ fontVariant: ['tabular-nums'] }}
                              >
                                {formatKg(point.max_weight_kg)}
                              </Text>
                              <Text
                                className="text-xs text-secondary dark:text-dark-secondary"
                                style={{ fontVariant: ['tabular-nums'] }}
                              >
                                · {formatKg(point.volume_kg)}
                              </Text>
                              {improved ? (
                                <View className="flex-row items-center gap-0.5 rounded-full bg-success/15 px-2 py-0.5">
                                  <TrendingUp size={11} color={c.success} />
                                  <Text
                                    className="text-[11px] font-bold text-success"
                                    style={{ fontVariant: ['tabular-nums'] }}
                                  >
                                    +{formatWeightNumber(delta)} kg
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>

      {hasMore ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            void Haptics.selectionAsync();
            setShowAll((prev) => !prev);
          }}
          className="min-h-[48px] items-center justify-center rounded-xl border border-border bg-card active:opacity-75 dark:border-dark-border dark:bg-dark-card"
        >
          <Text className="text-sm font-semibold text-accent dark:text-dark-accent">
            {showAll ? 'Ver menos' : `Ver todas (${records.length})`}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
