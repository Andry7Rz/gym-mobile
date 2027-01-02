import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Dumbbell, Flame } from 'lucide-react-native';
import { Button } from '../../../src/components/ui/Button';
import { OnboardingHeader } from '../../../src/components/ui/OnboardingHeader';
import { PrivacyNotice } from '../../../src/components/ui/PrivacyNotice';
import { ScreenContainer } from '../../../src/components/ui/ScreenContainer';
import { SelectCard } from '../../../src/components/ui/SelectCard';
import { RegisterRole, useOnboardingStore } from '../../../src/store/onboarding.store';
import { useFontScaleMultiplier } from '../../../src/store/settings.store';
import { useThemeColors } from '../../../src/store/theme.store';

const ROLE_OPTIONS: {
  value: RegisterRole;
  title: string;
  description: string;
}[] = [
  {
    value: 'CLI',
    title: 'Soy Cliente',
    description:
      'Sigo rutinas estructuradas, registro mis cargas y visualizo mi progreso semanal.',
  },
  {
    value: 'TRN',
    title: 'Soy Entrenador',
    description:
      'Diseño planes de entrenamiento, gestiono clientes y doy seguimiento a sus resultados.',
  },
];

export default function RegisterStep1RoleScreen() {
  const themeColors = useThemeColors();
  const fontScale = useFontScaleMultiplier();
  const roleCode = useOnboardingStore((state) => state.registerDraft.role_code);
  const updateRegisterDraft = useOnboardingStore((state) => state.updateRegisterDraft);

  const handleSelectRole = (value: RegisterRole) => {
    updateRegisterDraft({ role_code: value });
  };

  const handleContinue = () => {
    if (!roleCode) return;
    router.push('/(auth)/register/step-2-account');
  };

  const handleBackToWelcome = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(auth)/welcome');
    }
  };

  return (
    <ScreenContainer
      scroll
      header={
        <OnboardingHeader
          currentStep={1}
          totalSteps={3}
          onBack={handleBackToWelcome}
        />
      }
      footer={
        <View className="gap-2.5">
          <PrivacyNotice />
          <Button
            title="Continuar"
            haptic
            disabled={!roleCode}
            onPress={handleContinue}
          />
        </View>
      }
    >
      <View className="flex-1 pt-2">
        <View className="mb-8 gap-2">
          <Text
            style={{ fontSize: Math.round(28 * fontScale), lineHeight: Math.round(34 * fontScale) }}
            className="font-bold tracking-tight text-primary dark:text-dark-primary"
          >
            ¿Cómo usarás la app?
          </Text>
          <Text
            style={{ fontSize: Math.round(15 * fontScale), lineHeight: Math.round(22 * fontScale) }}
            className="text-secondary dark:text-dark-secondary"
          >
            Elige tu rol para adaptar las herramientas y métricas a tu objetivo.
          </Text>
        </View>

        <View className="gap-4">
          {ROLE_OPTIONS.map((option) => {
            const selected = roleCode === option.value;
            const iconColor = selected ? themeColors.accent : themeColors.textSecondary;
            return (
              <SelectCard
                key={option.value}
                title={option.title}
                description={option.description}
                selected={selected}
                onPress={() => handleSelectRole(option.value)}
                className="min-h-[104px] py-5"
                icon={
                  option.value === 'CLI' ? (
                    <Flame size={24} color={iconColor} />
                  ) : (
                    <Dumbbell size={24} color={iconColor} />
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
