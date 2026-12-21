import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Activity, Dumbbell, Flame, HeartPulse, LogOut, Trophy } from 'lucide-react-native';
import { Button } from '../../../src/components/ui/Button';
import { OnboardingHeader } from '../../../src/components/ui/OnboardingHeader';
import { PrivacyNotice } from '../../../src/components/ui/PrivacyNotice';
import { ScreenContainer } from '../../../src/components/ui/ScreenContainer';
import { SelectCard } from '../../../src/components/ui/SelectCard';
import { useAuthStore } from '../../../src/store/auth.store';
import { useOnboardingStore } from '../../../src/store/onboarding.store';
import { useThemeColors } from '../../../src/store/theme.store';
import { TrainerSpecialty } from '../../../src/types/auth.types';

const SPECIALTY_OPTIONS: Array<{
  value: TrainerSpecialty;
  title: string;
  description: string;
}> = [
  {
    value: 'HYPERTROPHY',
    title: 'Hipertrofia',
    description: 'Programación enfocada en ganancia muscular y estética.',
  },
  {
    value: 'STRENGTH',
    title: 'Fuerza',
    description: 'Powerlifting, levantamientos pesados y progresión de cargas.',
  },
  {
    value: 'FAT_LOSS',
    title: 'Pérdida de grasa',
    description: 'Recomposición corporal y acondicionamiento metabólico.',
  },
  {
    value: 'HEALTH_AND_REHABILITATION',
    title: 'Salud y rehabilitación',
    description: 'Readaptación física, postura y prevención de lesiones.',
  },
  {
    value: 'GENERAL_CONDITIONING',
    title: 'Acondicionamiento general',
    description: 'Rendimiento integral, resistencia y preparación atlética.',
  },
];

export default function CompleteProfileSpecialtyScreen() {
  const themeColors = useThemeColors();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const specialty = useOnboardingStore((state) => state.trainerProfileDraft.specialty);
  const updateTrainerProfileDraft = useOnboardingStore((state) => state.updateTrainerProfileDraft);
  const resetAll = useOnboardingStore((state) => state.resetAll);

  const handleLogout = async () => {
    resetAll();
    await logout();
    router.replace('/(auth)/welcome');
  };

  const handleContinue = () => {
    if (!specialty) return;
    router.push('/(auth)/complete-profile/bio');
  };

  return (
    <ScreenContainer
      scroll
      header={
        <OnboardingHeader
          currentStep={1}
          totalSteps={2}
          showBack={false}
          rightAction={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar sesión"
              onPress={() => void handleLogout()}
              className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-card active:opacity-80 dark:border-dark-border dark:bg-dark-card"
            >
              <LogOut size={18} color={themeColors.textSecondary} />
            </Pressable>
          }
        />
      }
      footer={
        <View className="gap-2.5">
          <PrivacyNotice />
          <Button
            title="Continuar"
            haptic
            disabled={!specialty}
            onPress={handleContinue}
          />
        </View>
      }
    >
      <View className="flex-1 pt-2">
        <View className="mb-7 gap-2">
          <Text className="text-3xl font-bold tracking-tight text-primary dark:text-dark-primary">
            {user ? `Tu especialidad, ${user.first_name}` : 'Tu especialidad principal'}
          </Text>
          <Text className="text-base leading-6 text-secondary dark:text-dark-secondary">
            Selecciona el área principal en la que entrenas y asesoras a tus clientes.
          </Text>
        </View>

        <View className="gap-3">
          {SPECIALTY_OPTIONS.map((option) => {
            const selected = specialty === option.value;
            const iconColor = selected ? themeColors.accent : themeColors.textSecondary;
            return (
              <SelectCard
                key={option.value}
                title={option.title}
                description={option.description}
                selected={selected}
                onPress={() => updateTrainerProfileDraft({ specialty: option.value })}
                icon={
                  option.value === 'HYPERTROPHY' ? (
                    <Dumbbell size={22} color={iconColor} />
                  ) : option.value === 'STRENGTH' ? (
                    <Trophy size={22} color={iconColor} />
                  ) : option.value === 'FAT_LOSS' ? (
                    <Flame size={22} color={iconColor} />
                  ) : option.value === 'HEALTH_AND_REHABILITATION' ? (
                    <HeartPulse size={22} color={iconColor} />
                  ) : (
                    <Activity size={22} color={iconColor} />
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
