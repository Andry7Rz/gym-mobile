import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Dumbbell, LineChart, Sparkles, Users } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../src/components/ui/Button';
import { ThemeToggleButton } from '../../src/components/ui/ThemeToggleButton';
import { useOnboardingStore } from '../../src/store/onboarding.store';
import { useThemeColors } from '../../src/store/theme.store';

export default function WelcomeScreen() {
  const themeColors = useThemeColors();
  const resetRegisterDraft = useOnboardingStore((state) => state.resetRegisterDraft);

  const features = [
    {
      label: 'Rutinas',
      desc: 'Planes a tu medida y registro de series en segundos.',
      Icon: Dumbbell,
      tint: themeColors.accent,
    },
    {
      label: 'Progreso',
      desc: 'Gráficas de peso, volumen y récords personales.',
      Icon: LineChart,
      tint: themeColors.success,
    },
    {
      label: 'Entrenadores',
      desc: 'Conecta con profesionales y recibe feedback real.',
      Icon: Users,
      tint: themeColors.warning,
    },
    {
      label: 'Coach IA',
      desc: 'Sugerencias inteligentes que se adaptan a ti.',
      Icon: Sparkles,
      tint: '#8B5CF6',
    },
  ] as const;

  const handleStart = () => {
    resetRegisterDraft();
    router.push('/(auth)/register/step-1-role');
  };

  return (
    <View className="flex-1 bg-background dark:bg-dark-background">
      {/* Hero */}
      <View className="overflow-hidden rounded-b-[40px] bg-accent dark:bg-dark-accent">
        <View className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
        <View className="absolute -left-12 bottom-6 h-40 w-40 rounded-full bg-white/10" />
        <View className="absolute right-16 top-40 h-20 w-20 rounded-full bg-white/10" />

        <SafeAreaView edges={['top']}>
          <View className="gap-8 px-6 pb-12 pt-3">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2.5">
                <View className="h-11 w-11 items-center justify-center rounded-2xl bg-white/20">
                  <Dumbbell size={22} color="#FFFFFF" />
                </View>
                <Text className="text-xl font-extrabold tracking-tight text-white">GymLab</Text>
              </View>
              <ThemeToggleButton />
            </View>

            <View className="gap-3">
              <Text className="text-[40px] font-extrabold leading-[44px] tracking-tight text-white">
                Entrena con método.
              </Text>
              <Text className="text-lg leading-7 text-white/85">
                Mide cada avance y conecta con tu entrenador en un solo lugar.
              </Text>
            </View>
          </View>
        </SafeAreaView>
      </View>

      {/* Contenido */}
      <SafeAreaView edges={['bottom']} className="flex-1 justify-between px-6 pb-6 pt-8">
        <View className="gap-4">
          <View className="flex-row flex-wrap justify-between gap-y-3">
            {features.map(({ label, desc, Icon, tint }) => (
              <View
                key={label}
                className="w-[48.5%] gap-2 rounded-2xl border border-border bg-card p-3.5 dark:border-dark-border dark:bg-dark-card"
              >
                <View
                  className="h-10 w-10 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${tint}22` }}
                >
                  <Icon size={20} color={tint} />
                </View>
                <Text className="text-base font-bold tracking-tight text-primary dark:text-dark-primary">
                  {label}
                </Text>
                <Text className="text-xs leading-4 text-secondary dark:text-dark-secondary">
                  {desc}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View className="gap-3">
          <Button title="Crear cuenta" haptic onPress={handleStart} />
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/(auth)/login')}
            className="min-h-[56px] items-center justify-center rounded-2xl border border-border bg-card px-5 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
          >
            <Text className="text-base font-bold tracking-tight text-primary dark:text-dark-primary">
              Ya tengo cuenta
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}
