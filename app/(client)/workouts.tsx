import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Dumbbell, Library, Sparkles } from 'lucide-react-native';
import { Button } from '../../src/components/ui/Button';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { useThemeColors } from '../../src/store/theme.store';

const SEGMENTS = ['Mis Rutinas', 'Catálogo'] as const;

export default function ClientWorkoutsScreen() {
  const c = useThemeColors();
  const [segment, setSegment] = useState<(typeof SEGMENTS)[number]>('Mis Rutinas');
  const isRoutines = segment === 'Mis Rutinas';

  return (
    <ScreenContainer scroll>
      <ScreenHeader
        eyebrow="Entrenamiento"
        title="Entreno"
        subtitle="Tus rutinas y el catálogo de ejercicios."
      />

      <View className="mb-5 flex-row rounded-2xl border border-border bg-card p-1 dark:border-dark-border dark:bg-dark-card">
        {SEGMENTS.map((s) => {
          const active = s === segment;
          return (
            <Pressable
              key={s}
              accessibilityRole="button"
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                setSegment(s);
              }}
              className={`min-h-[44px] flex-1 items-center justify-center rounded-xl ${
                active ? 'bg-accent dark:bg-dark-accent' : ''
              }`}
            >
              <Text
                className={`text-sm font-semibold ${
                  active
                    ? 'text-white dark:text-white'
                    : 'text-secondary dark:text-dark-secondary'
                }`}
              >
                {s}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {isRoutines ? (
        <EmptyState
          icon={<Dumbbell size={28} color={c.accent} />}
          title="Tus rutinas aparecerán aquí"
          description="Cuando tengas una rutina asignada o creada, podrás iniciarla desde esta pantalla."
          action={
            <Button
              title="Generar con IA"
              haptic
              onPress={() => router.push('/(client)/ai-coach-setup')}
            />
          }
        />
      ) : (
        <EmptyState
          icon={<Library size={28} color={c.accent} />}
          title="Catálogo próximamente"
          description="Explora ejercicios por grupo muscular, con técnica y variantes."
          action={
            <View className="flex-row items-center justify-center gap-2">
              <Sparkles size={14} color={c.textSecondary} />
              <Text className="text-xs text-secondary dark:text-dark-secondary">
                Se activará en la siguiente fase
              </Text>
            </View>
          }
        />
      )}
    </ScreenContainer>
  );
}
