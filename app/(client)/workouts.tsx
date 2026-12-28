import { Pressable, Text, View } from 'react-native';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { ProfileCornerButton } from '../../src/components/ui/UserAvatar';
import { useState } from 'react';
import { ExerciseCatalog } from '../../src/components/workouts/ExerciseCatalog';
import { MyRoutinesHub } from '../../src/components/workouts/MyRoutinesHub';
import { ProgressHub } from '../../src/components/progress/ProgressHub';

const SEGMENTS = ['Mis Rutinas', 'Catálogo', 'Progreso'] as const;

export default function ClientWorkoutsScreen() {
  const [segment, setSegment] = useState<(typeof SEGMENTS)[number]>('Mis Rutinas');

  return (
    <ScreenContainer>
      <View className="mb-5 flex-row items-center justify-between gap-3">
        <View className="flex-1 gap-1">
          <Text className="text-2xl font-bold text-primary dark:text-dark-primary">Entreno</Text>
          <Text className="text-sm text-secondary dark:text-dark-secondary">
            Tus rutinas y el catálogo de ejercicios.
          </Text>
        </View>
        <ProfileCornerButton />
      </View>

      <View className="mb-5 flex-row rounded-xl border border-border bg-card p-1 dark:border-dark-border dark:bg-dark-card">
        {SEGMENTS.map((s) => {
          const active = s === segment;
          return (
            <Pressable
              key={s}
              accessibilityRole="button"
              onPress={() => setSegment(s)}
              className={`min-h-[44px] flex-1 items-center justify-center rounded-lg ${
                active ? 'bg-accent dark:bg-dark-accent' : ''
              }`}
            >
              <Text
                className={`text-sm font-semibold ${
                  active ? 'text-white dark:text-dark-background' : 'text-secondary dark:text-dark-secondary'
                }`}
              >
                {s}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {segment === 'Catálogo' ? (
        <ExerciseCatalog />
      ) : segment === 'Progreso' ? (
        <ProgressHub onGoToRoutines={() => setSegment('Mis Rutinas')} />
      ) : (
        <MyRoutinesHub />
      )}
    </ScreenContainer>
  );
}
