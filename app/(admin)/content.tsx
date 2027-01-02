import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  AdminExercisesTab,
  ExerciseIssue,
} from '../../src/components/admin/AdminExercisesTab';
import { AdminRoutinesTab } from '../../src/components/admin/AdminRoutinesTab';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { HeaderCornerActions } from '../../src/components/ui/UserAvatar';

type ContentSegment = 'exercises' | 'routines';

const SEGMENTS: readonly { key: ContentSegment; label: string }[] = [
  { key: 'exercises', label: 'Ejercicios' },
  { key: 'routines', label: 'Rutinas' },
] as const;

export default function AdminContentScreen() {
  const params = useLocalSearchParams<{ tab?: string; issue?: string; t?: string }>();

  const paramTab: ContentSegment | null =
    params.tab === 'exercises' || params.tab === 'routines' ? params.tab : null;
  const paramIssue: ExerciseIssue =
    params.issue === 'no_video' || params.issue === 'no_difficulty' ? params.issue : '';
  const paramsKey = `${paramTab ?? ''}|${paramIssue}|${params.t ?? ''}`;

  const [appliedKey, setAppliedKey] = useState(paramsKey);
  const [activeSegment, setActiveSegment] = useState<ContentSegment>(
    paramTab ?? 'exercises',
  );

  if (paramsKey !== appliedKey) {
    setAppliedKey(paramsKey);
    if (paramTab) setActiveSegment(paramTab);
  }

  return (
    <ScreenContainer className="gap-4 pb-0">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-[26px] font-bold tracking-tight text-primary dark:text-dark-primary">
          Contenido
        </Text>
        <HeaderCornerActions
          profileHref="/(admin)/profile"
          settingsHref="/(admin)/settings"
        />
      </View>

      <View className="flex-row rounded-2xl border border-border bg-card p-1 dark:border-dark-border dark:bg-dark-card">
        {SEGMENTS.map((segment) => {
          const isActive = activeSegment === segment.key;
          return (
            <Pressable
              key={segment.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                setActiveSegment(segment.key);
              }}
              className={`min-h-[42px] flex-1 items-center justify-center rounded-xl px-2 ${
                isActive ? 'bg-accent dark:bg-dark-accent' : 'bg-transparent'
              }`}
            >
              <Text
                className={`text-xs font-bold ${
                  isActive ? 'text-white' : 'text-secondary dark:text-dark-secondary'
                }`}
              >
                {segment.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View className="flex-1">
        {activeSegment === 'exercises' ? (
          <AdminExercisesTab initialIssue={paramIssue} paramsKey={paramsKey} />
        ) : (
          <AdminRoutinesTab />
        )}
      </View>
    </ScreenContainer>
  );
}
