import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import type {
  WorkoutSessionHistory,
  WorkoutSessionHistorySet,
} from '../../api/analytics.api';
import { useThemeColors } from '../../store/theme.store';
import {
  formatKg,
  formatWeekdayDate,
  rpeHumanLabel,
} from './progress.utils';

interface SessionHistorySectionProps {
  sessions: WorkoutSessionHistory[];
}

interface GroupedExerciseSets {
  key: string;
  name: string;
  sets: WorkoutSessionHistorySet[];
}

function groupSetsByExercise(sets: WorkoutSessionHistorySet[]): GroupedExerciseSets[] {
  const groups: GroupedExerciseSets[] = [];
  const map = new Map<string, GroupedExerciseSets>();

  for (const s of sets) {
    const exerciseId = s.routine_exercise?.exercise?.id;
    const exerciseName = s.routine_exercise?.exercise?.name ?? 'Ejercicio';
    const key = exerciseId ? `ex-${exerciseId}` : `name-${exerciseName}`;

    let group = map.get(key);
    if (!group) {
      group = { key, name: exerciseName, sets: [] };
      map.set(key, group);
      groups.push(group);
    }
    group.sets.push(s);
  }

  for (const g of groups) {
    g.sets.sort((a, b) => a.set_number - b.set_number);
  }

  return groups;
}

export function SessionHistorySection({ sessions }: SessionHistorySectionProps) {
  const c = useThemeColors();
  const [expandedId, setExpandedId] = useState<number | null>(null);

  if (sessions.length === 0) return null;

  return (
    <View className="gap-3">
      <View className="gap-0.5">
        <Text className="text-lg font-bold text-primary dark:text-dark-primary">
          Historial de entrenamientos
        </Text>
        <Text className="text-xs text-secondary dark:text-dark-secondary">
          Toca cualquier sesión para revisar tus series.
        </Text>
      </View>

      <View className="gap-3">
        {sessions.map((session) => {
          const isExpanded = expandedId === session.id;
          const summaryParts: string[] = [];
          if (session.duration_minutes && session.duration_minutes > 0) {
            summaryParts.push(`${Math.round(session.duration_minutes)} min`);
          }
          if (session.total_volume_kg > 0) {
            summaryParts.push(formatKg(session.total_volume_kg));
          }
          const setsCount =
            session.completed_sets_count > 0
              ? session.completed_sets_count
              : session.total_sets_count;
          if (setsCount > 0) {
            summaryParts.push(`${setsCount} ${setsCount === 1 ? 'serie' : 'series'}`);
          }

          const grouped = isExpanded ? groupSetsByExercise(session.set_record) : [];

          return (
            <View
              key={session.id}
              className="overflow-hidden rounded-2xl border border-border bg-card dark:border-dark-border dark:bg-dark-card"
            >
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: isExpanded }}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setExpandedId((prev) => (prev === session.id ? null : session.id));
                }}
                className="min-h-[76px] flex-row items-center justify-between gap-3 px-4 py-3.5 active:opacity-75"
              >
                <View className="flex-1 gap-1">
                  <Text
                    className="text-xs font-semibold uppercase tracking-wider text-accent dark:text-dark-accent"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {formatWeekdayDate(session.session_date)}
                  </Text>

                  <Text
                    numberOfLines={1}
                    className="text-base font-bold text-primary dark:text-dark-primary"
                  >
                    {session.day_name || 'Sesión de entrenamiento'}
                  </Text>

                  {session.routine_name ? (
                    <Text
                      numberOfLines={1}
                      className="text-xs font-medium text-secondary dark:text-dark-secondary"
                    >
                      {session.routine_name}
                    </Text>
                  ) : null}

                  {summaryParts.length > 0 ? (
                    <Text
                      numberOfLines={1}
                      className="mt-0.5 text-xs font-semibold text-secondary dark:text-dark-secondary"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {summaryParts.join(' · ')}
                    </Text>
                  ) : null}
                </View>

                {isExpanded ? (
                  <ChevronUp size={20} color={c.accent} />
                ) : (
                  <ChevronDown size={20} color={c.textSecondary} />
                )}
              </Pressable>

              {isExpanded ? (
                <View className="gap-4 border-t border-border/70 px-4 pb-4 pt-3.5 dark:border-dark-border/70">
                  {grouped.length > 0 ? (
                    <View className="gap-3.5">
                      {grouped.map((group) => (
                        <View key={group.key} className="gap-1.5">
                          <Text className="text-sm font-bold text-primary dark:text-dark-primary">
                            {group.name}
                          </Text>
                          <View className="gap-1 pl-1">
                            {group.sets.map((s) => {
                              const weightLabel =
                                s.weight_kg > 0 ? formatKg(s.weight_kg) : 'Peso corporal';
                              return (
                                <View
                                  key={s.id || `${group.key}-${s.set_number}`}
                                  className="flex-row items-center justify-between py-0.5"
                                >
                                  <Text
                                    className="text-xs font-medium text-secondary dark:text-dark-secondary"
                                    style={{ fontVariant: ['tabular-nums'] }}
                                  >
                                    Serie {s.set_number}
                                  </Text>
                                  <Text
                                    className={`text-xs font-semibold ${
                                      s.completed
                                        ? 'text-primary dark:text-dark-primary'
                                        : 'text-secondary dark:text-dark-secondary'
                                    }`}
                                    style={{ fontVariant: ['tabular-nums'] }}
                                  >
                                    {weightLabel} × {s.reps_performed} reps
                                  </Text>
                                </View>
                              );
                            })}
                          </View>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text className="text-xs text-secondary dark:text-dark-secondary">
                      No hay series detalladas registradas en esta sesión.
                    </Text>
                  )}

                  {session.perceived_exertion || session.notes ? (
                    <View className="gap-1.5 rounded-xl bg-background px-3.5 py-2.5 dark:bg-dark-background">
                      {session.perceived_exertion ? (
                        <Text
                          className="text-xs font-semibold text-primary dark:text-dark-primary"
                          style={{ fontVariant: ['tabular-nums'] }}
                        >
                          Esfuerzo percibido · {session.perceived_exertion}/10 (
                          {rpeHumanLabel(session.perceived_exertion)})
                        </Text>
                      ) : null}
                      {session.notes ? (
                        <Text className="text-xs leading-4 text-secondary dark:text-dark-secondary">
                          {session.notes}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}
