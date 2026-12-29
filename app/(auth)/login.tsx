import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { Link, router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { ArrowLeft } from 'lucide-react-native';
import { loginApi } from '../../src/api/auth.api';
import { extractApiErrorMessage } from '../../src/api/client';
import { AuthBanner } from '../../src/components/ui/AuthBanner';
import { Button } from '../../src/components/ui/Button';
import { Input, TextInputHandle } from '../../src/components/ui/Input';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { ThemeToggleButton } from '../../src/components/ui/ThemeToggleButton';
import { LoginFormValues, loginSchema } from '../../src/schemas/auth.schemas';
import { useAuthStore } from '../../src/store/auth.store';
import { useThemeColors } from '../../src/store/theme.store';

export default function LoginScreen() {
  const themeColors = useThemeColors();
  const loginStore = useAuthStore((state) => state.login);
  const [serverError, setServerError] = useState<string | null>(null);
  const passwordRef = useRef<TextInputHandle>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const loginMutation = useMutation({
    mutationFn: async (values: LoginFormValues) => {
      const response = await loginApi(values);
      return loginStore(response.token, response.user);
    },
    onSuccess: () => {
      setServerError(null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    },
    onError: (error: unknown) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
      setServerError(extractApiErrorMessage(error));
    },
  });

  const onSubmit = (values: LoginFormValues) => {
    setServerError(null);
    loginMutation.mutate(values);
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(auth)/welcome');
    }
  };

  return (
    <ScreenContainer
      scroll
      keyboardAvoiding
      header={
        <View className="flex-row items-center justify-between pb-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            onPress={handleBack}
            className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-card active:opacity-80 dark:border-dark-border dark:bg-dark-card"
          >
            <ArrowLeft size={20} color={themeColors.textPrimary} />
          </Pressable>
          <ThemeToggleButton />
        </View>
      }
      footer={
        <View className="gap-3">
          <Button
            title="Iniciar sesión"
            haptic
            loading={loginMutation.isPending}
            onPress={() => void handleSubmit(onSubmit)()}
          />
          <View className="flex-row items-center justify-center gap-1.5">
            <Text className="text-sm text-secondary dark:text-dark-secondary">
              ¿No tienes cuenta?
            </Text>
            <Link href="/(auth)/register/step-1-role" asChild>
              <Pressable className="min-h-[40px] justify-center px-1">
                <Text className="text-sm font-semibold text-accent dark:text-dark-accent">
                  Crear cuenta
                </Text>
              </Pressable>
            </Link>
          </View>
        </View>
      }
    >
      <View className="flex-1 pt-4">
        <View className="mb-8">
          <AuthBanner
            title="Bienvenido de nuevo"
            subtitle="Ingresa tus credenciales para continuar tu entrenamiento."
          />
        </View>

        <View className="gap-5">
          {serverError ? (
            <View className="rounded-xl border border-danger/40 bg-danger/10 p-3.5">
              <Text className="text-sm leading-5 text-danger">{serverError}</Text>
            </View>
          ) : null}

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Correo electrónico"
                placeholder="tu@correo.com"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="emailAddress"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => passwordRef.current?.focus()}
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.email?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                inputRef={passwordRef}
                label="Contraseña"
                placeholder="Tu contraseña"
                isPassword
                autoCapitalize="none"
                textContentType="password"
                returnKeyType="done"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                onSubmitEditing={() => void handleSubmit(onSubmit)()}
                error={errors.password?.message}
              />
            )}
          />

          <View className="items-end">
            <Link href="/(auth)/recover-password" asChild>
              <Pressable className="min-h-[44px] justify-center px-1">
                <Text className="text-sm font-semibold text-accent dark:text-dark-accent">
                  ¿Olvidaste tu contraseña?
                </Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
}
