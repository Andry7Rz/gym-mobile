import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { Moon, Sun } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AthleticHeroIllustration,
  GymLabMark,
} from '../../src/components/auth/AthleticHeroIllustration';
import { Button } from '../../src/components/ui/Button';
import { useOnboardingStore } from '../../src/store/onboarding.store';
import { useFontScaleMultiplier } from '../../src/store/settings.store';
import { useThemeColors, useThemeStore } from '../../src/store/theme.store';
import { triggerHaptic } from '../../src/utils/haptics';

export default function WelcomeScreen() {
  const themeColors = useThemeColors();
  const mode = useThemeStore((state) => state.mode);
  const toggleMode = useThemeStore((state) => state.toggleMode);
  const fontScale = useFontScaleMultiplier();
  const resetRegisterDraft = useOnboardingStore((state) => state.resetRegisterDraft);
  const { height } = useWindowDimensions();

  // Escala fluida para encajar con aire generoso tanto en pantallas compactas como grandes
  const illustrationSize = Math.max(210, Math.min(286, Math.round(height * 0.34)));

  const handleStart = () => {
    triggerHaptic('light');
    resetRegisterDraft();
    router.push('/(auth)/register/step-1-role');
  };

  const handleLogin = () => {
    triggerHaptic('selection');
    router.push('/(auth)/login');
  };

  const handleToggleTheme = () => {
    triggerHaptic('selection');
    toggleMode();
  };

  const headlineSize = Math.round(31 * fontScale);
  const headlineLineHeight = Math.round(37 * fontScale);
  const subtitleSize = Math.round(15 * fontScale);
  const subtitleLineHeight = Math.round(22 * fontScale);

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      className="flex-1 bg-background dark:bg-dark-background"
    >
      <View className="flex-1 justify-between px-6 pb-5 pt-3">
        {/* Zona Superior: Cabecera sobria con identidad y selector Claro/Oscuro */}
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2.5">
            <GymLabMark size={34} />
            <Text
              style={{ letterSpacing: -0.4 }}
              className="text-xl font-extrabold text-primary dark:text-dark-primary"
            >
              GymLab
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              mode === 'light' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'
            }
            hitSlop={6}
            onPress={handleToggleTheme}
            className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card active:scale-95 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
          >
            {mode === 'light' ? (
              <Moon size={19} color={themeColors.textPrimary} strokeWidth={2} />
            ) : (
              <Sun size={19} color={themeColors.textPrimary} strokeWidth={2} />
            )}
          </Pressable>
        </View>

        {/* Zona Central (~48%): Ilustración atlética protagonista con aire generoso */}
        <View className="flex-1 items-center justify-center py-4">
          <AthleticHeroIllustration size={illustrationSize} />
        </View>

        {/* Zona Inferior: Titular humano + Acciones en la zona del pulgar */}
        <View className="gap-6">
          <View className="gap-2.5">
            <Text
              style={{
                fontSize: headlineSize,
                lineHeight: headlineLineHeight,
                letterSpacing: -0.5,
              }}
              className="font-extrabold text-primary dark:text-dark-primary"
            >
              {'Entrena con orden.\n'}
              <Text className="text-accent dark:text-dark-accent">
                Supera tus marcas.
              </Text>
            </Text>

            <Text
              style={{
                fontSize: subtitleSize,
                lineHeight: subtitleLineHeight,
              }}
              className="text-secondary dark:text-dark-secondary"
            >
              Tus rutinas, tu progreso y tu entrenador en un solo lugar.
            </Text>
          </View>

          <View className="gap-3">
            <Button
              title="Empezar ahora"
              onPress={handleStart}
              className="min-h-[55px] rounded-2xl"
            />

            <Pressable
              accessibilityRole="button"
              onPress={handleLogin}
              className="min-h-[55px] items-center justify-center rounded-2xl border border-border bg-card px-5 active:scale-[0.98] active:opacity-85 dark:border-dark-border dark:bg-dark-card"
            >
              <Text className="text-base font-bold tracking-tight text-primary dark:text-dark-primary">
                Ya tengo cuenta
              </Text>
            </Pressable>

            <Text className="pt-1 text-center text-xs text-secondary/80 dark:text-dark-secondary/80">
              Sesión segura · Tu ritmo, tus reglas
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
