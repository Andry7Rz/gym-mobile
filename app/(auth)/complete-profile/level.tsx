import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Award, Sprout, Zap } from 'lucide-react-native';
import { Button } from '../../../src/components/ui/Button';
import { OnboardingHeader } from '../../../src/components/ui/OnboardingHeader';
import { PrivacyNotice } from '../../../src/components/ui/PrivacyNotice';
import { ScreenContainer } from '../../../src/components/ui/ScreenContainer';
import { SelectCard } from '../../../src/components/ui/SelectCard';
import { useOnboardingStore } from '../../../src/store/onboarding.store';
import { useThemeColors } from '../../../src/store/theme.store';
import { ExperienceLevel } from '../../../src/types/auth.types';

const LEVEL_OPTIONS: Array<{
  value: ExperienceLevel;
  title: string;
  description: string;
}> = [
  {
    value: 'BEGINNER',
    title: 'Principiante',
    description: 'Menos de 6 meses entrenando o retomando desde cero.',
  },
  {
    value: 'INTERMEDIATE',
    title: 'Intermedio',
    description: 'Entreno con constancia entre 6 meses y 2 años.',
  },
  {
    value: 'ADVANCED',
    title: 'Avanzado',
    description: 'Más de 2 años de entrenamiento estructurado y técnica sólida.',
  },
];

export default function CompleteProfileLevelScreen() {
  const themeColors = useThemeColors();
  const experienceLevel = useOnboardingStore((state) => state.clientProfileDraft.experience_level);
  const updateClientProfileDraft = useOnboardingStore((state) => state.updateClientProfileDraft);

  const handleContinue = () => {
    if (!experienceLevel) return;
    router.push('/(auth)/complete-profile/body');
  };

  return (
    <ScreenContainer
      scroll
      header={<OnboardingHeader currentStep={2} totalSteps={3} />}
      footer={
        <View className="gap-2.5">
          <PrivacyNotice />
          <Button
            title="Continuar"
            haptic
            disabled={!experienceLevel}
            onPress={handleContinue}
          />
        </View>
      }
    >
      <View className="flex-1 pt-2">
        <View className="mb-7 gap-2">
          <Text className="text-3xl font-bold tracking-tight text-primary dark:text-dark-primary">
            Tu nivel de experiencia
          </Text>
          <Text className="text-base leading-6 text-secondary dark:text-dark-secondary">
            Ajustaremos la intensidad y recomendaciones a tu punto de partida actual.
          </Text>
        </View>

        <View className="gap-3.5">
          {LEVEL_OPTIONS.map((option) => {
            const selected = experienceLevel === option.value;
            const iconColor = selected ? themeColors.accent : themeColors.textSecondary;
            return (
              <SelectCard
                key={option.value}
                title={option.title}
                description={option.description}
                selected={selected}
                onPress={() => updateClientProfileDraft({ experience_level: option.value })}
                className="min-h-[96px]"
                icon={
                  option.value === 'BEGINNER' ? (
                    <Sprout size={22} color={iconColor} />
                  ) : option.value === 'INTERMEDIATE' ? (
                    <Zap size={22} color={iconColor} />
                  ) : (
                    <Award size={22} color={iconColor} />
                  )
                }
              />
            );
          })}
        </View>
      </View>
    </ScreenContainer>
  );
}
