import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Dumbbell, Flame, HeartPulse, LogOut, Trophy } from 'lucide-react-native';
import { Button } from '../../../src/components/ui/Button';
import { OnboardingHeader } from '../../../src/components/ui/OnboardingHeader';
import { PrivacyNotice } from '../../../src/components/ui/PrivacyNotice';
import { ScreenContainer } from '../../../src/components/ui/ScreenContainer';
import { SelectCard } from '../../../src/components/ui/SelectCard';
import { useAuthStore } from '../../../src/store/auth.store';
import { useOnboardingStore } from '../../../src/store/onboarding.store';
import { useThemeColors } from '../../../src/store/theme.store';
import { PrimaryGoal } from '../../../src/types/auth.types';

const GOAL_OPTIONS: Array<{
  value: PrimaryGoal;
  title: string;
  description: string;
}> = [
  {
    value: 'HYPERTROPHY',
    title: 'Hipertrofia muscular',
    description: 'Aumentar volumen y masa muscular de forma progresiva.',
  },
  {
    value: 'STRENGTH',
    title: 'Fuerza máxima',
    description: 'Superar tus marcas en levantamientos básicos y compuestos.',
  },
  {
    value: 'FAT_LOSS',
    title: 'Pérdida de grasa',
    description: 'Reducir porcentaje graso manteniendo tu rendimiento.',
  },
  {
    value: 'HEALTH',
    title: 'Salud y bienestar',
    description: 'Mantenerte activo, mejorar tu energía y movilidad diaria.',
  },
];

export default function CompleteProfileGoalScreen() {
  const themeColors = useThemeColors();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const primaryGoal = useOnboardingStore((state) => state.clientProfileDraft.primary_goal);
  const updateClientProfileDraft = useOnboardingStore((state) => state.updateClientProfileDraft);
  const resetAll = useOnboardingStore((state) => state.resetAll);

  const handleLogout = async () => {
    resetAll();
    await logout();
    router.replace('/(auth)/welcome');
  };

  const handleContinue = () => {
    if (!primaryGoal) return;
    router.push('/(auth)/complete-profile/level');
  };

  return (
    <ScreenContainer
      scroll
      header={
        <OnboardingHeader
          currentStep={1}
          totalSteps={3}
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
            disabled={!primaryGoal}
            onPress={handleContinue}
          />
        </View>
      }
    >
      <View className="flex-1 pt-2">
        <View className="mb-7 gap-2">
          <Text className="text-3xl font-bold tracking-tight text-primary dark:text-dark-primary">
            {user ? `¿Cuál es tu objetivo, ${user.first_name}?` : '¿Cuál es tu objetivo principal?'}
          </Text>
          <Text className="text-base leading-6 text-secondary dark:text-dark-secondary">
            Usaremos esto para priorizar tus rutinas y métricas clave.
          </Text>
        </View>

        <View className="gap-3.5">
          {GOAL_OPTIONS.map((option) => {
            const selected = primaryGoal === option.value;
            const iconColor = selected ? themeColors.accent : themeColors.textSecondary;
            return (
              <SelectCard
                key={option.value}
                title={option.title}
                description={option.description}
                selected={selected}
                onPress={() => updateClientProfileDraft({ primary_goal: option.value })}
                icon={
                  option.value === 'HYPERTROPHY' ? (
                    <Dumbbell size={22} color={iconColor} />
                  ) : option.value === 'STRENGTH' ? (
                    <Trophy size={22} color={iconColor} />
                  ) : option.value === 'FAT_LOSS' ? (
                    <Flame size={22} color={iconColor} />
                  ) : (
                    <HeartPulse size={22} color={iconColor} />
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
