import { Text, View } from 'react-native';
import { Dumbbell } from 'lucide-react-native';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { useThemeColors } from '../../src/store/theme.store';
import { useState } from 'react';
import { Pressable } from 'react-native';

const SEGMENTS = ['Mis Rutinas', 'Catálogo'] as const;

export default function ClientWorkoutsScreen() {
  const c = useThemeColors();
  const [segment, setSegment] = useState<(typeof SEGMENTS)[number]>('Mis Rutinas');

  return (
    <ScreenContainer scroll>
      <View className="mb-5 gap-1">
        <Text className="text-2xl font-bold text-primary dark:text-dark-primary">Entreno</Text>
        <Text className="text-sm text-secondary dark:text-dark-secondary">
          Tus rutinas y el catálogo de ejercicios.
        </Text>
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

      <Card className="items-center gap-3 py-10">
        <View className="h-12 w-12 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
          <Dumbbell size={24} color={c.accent} />
        </View>
        <Text className="text-lg font-semibold text-primary dark:text-dark-primary">
          {segment === 'Mis Rutinas' ? 'Tus rutinas aparecerán aquí' : 'Catálogo próximamente'}
        </Text>
        <Text className="px-4 text-center text-sm text-secondary dark:text-dark-secondary">
          Esta sección se activará en la siguiente fase.
        </Text>
      </Card>
    </ScreenContainer>
  );
}
