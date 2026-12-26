import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Dumbbell } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../src/components/ui/Button';
import { ThemeToggleButton } from '../../src/components/ui/ThemeToggleButton';
import { useOnboardingStore } from '../../src/store/onboarding.store';
import { useThemeColors, useThemeStore } from '../../src/store/theme.store';

// Cuando agregues tu imagen local en assets/images/welcome-bg.jpg,
// reemplaza la lÃ­nea de abajo por:
// const WELCOME_BG = require('../../assets/images/welcome-bg.jpg');
const WELCOME_BG = {
  uri: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1400&q=80',
};

export default function WelcomeScreen() {
  const mode = useThemeStore((state) => state.mode);
  const themeColors = useThemeColors();
  const resetRegisterDraft = useOnboardingStore((state) => state.resetRegisterDraft);

  const handleStart = () => {
    resetRegisterDraft();
    router.push('/(auth)/register/step-1-role');
  };

  const handleLogin = () => {
    router.push('/(auth)/login');
  };

  return (
    <View className="flex-1 bg-background dark:bg-dark-background">
      <Image source={WELCOME_BG} resizeMode="cover" blurRadius={6} style={StyleSheet.absoluteFill} />
      <View
        className="flex-1"
        style={{
          backgroundColor:
            mode === 'dark' ? 'rgba(10, 12, 16, 0.78)' : 'rgba(248, 250, 252, 0.80)',
        }}
      >
        <SafeAreaView className="flex-1 justify-between px-6 pb-8 pt-4">
          <View className="flex-row justify-end">
            <ThemeToggleButton />
          </View>

          <View className="gap-7">
            <View className="gap-3">
              <View className="flex-row items-center gap-3">
                <View className="h-12 w-12 items-center justify-center rounded-2xl border border-accent/30 bg-accent/15 dark:border-dark-accent/30 dark:bg-dark-accent/15">
                  <Dumbbell size={24} color={themeColors.accent} />
                </View>
                <Text className="text-4xl font-extrabold tracking-tight text-primary dark:text-dark-primary">
                  GymLab
                </Text>
              </View>

              <Text
                numberOfLines={1}
                className="text-base font-medium text-secondary dark:text-dark-secondary"
              >
                Tu entrenamiento, medido con precisiÃ³n.
              </Text>
            </View>

            <View className="gap-3">
              <Button title="Empezar" haptic onPress={handleStart} />

              <Pressable
                accessibilityRole="button"
                onPress={handleLogin}
                className="min-h-[52px] items-center justify-center rounded-xl border border-border/90 bg-card/75 px-5 active:opacity-80 dark:border-dark-border/90 dark:bg-dark-card/70"
              >
                <Text className="text-base font-semibold tracking-tight text-primary dark:text-dark-primary">
                  Ya tengo cuenta
                </Text>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </View>
  );
}
