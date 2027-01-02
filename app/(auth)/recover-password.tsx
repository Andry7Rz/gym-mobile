import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { ArrowLeft, CheckCircle2 } from 'lucide-react-native';
import { recoverPasswordApi } from '../../src/api/auth.api';
import { extractApiErrorMessage } from '../../src/api/client';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { Input } from '../../src/components/ui/Input';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import {
  RecoverPasswordFormValues,
  recoverPasswordSchema,
} from '../../src/schemas/auth.schemas';
import { useThemeColors } from '../../src/store/theme.store';
import { triggerHaptic } from '../../src/utils/haptics';

export default function RecoverPasswordScreen() {
  const themeColors = useThemeColors();
  const [serverError, setServerError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RecoverPasswordFormValues>({
    resolver: zodResolver(recoverPasswordSchema),
    defaultValues: { email: '' },
  });

  const recoverMutation = useMutation({
    mutationFn: (values: RecoverPasswordFormValues) => recoverPasswordApi(values),
    onSuccess: (response) => {
      setServerError(null);
      setSentMessage(
        response.message ??
          'Si el correo está registrado, recibirás instrucciones para restablecer tu contraseña.',
      );
    },
    onError: (error: unknown) => {
      setSentMessage(null);
      setServerError(extractApiErrorMessage(error));
    },
  });

  const onSubmit = (values: RecoverPasswordFormValues) => {
    setServerError(null);
    setSentMessage(null);
    recoverMutation.mutate(values);
  };

  return (
    <ScreenContainer scroll keyboardAvoiding>
      <View className="mb-4 flex-row items-center">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={() => {
            triggerHaptic('selection');
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(auth)/login');
            }
          }}
          className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-card active:opacity-80 dark:border-dark-border dark:bg-dark-card"
        >
          <ArrowLeft size={20} color={themeColors.textPrimary} />
        </Pressable>
      </View>

      <View className="flex-1 justify-center pb-10">
        <View className="mb-6 gap-1">
          <Text className="text-3xl font-bold text-primary dark:text-dark-primary">
            Recuperar contraseña
          </Text>
          <Text className="text-base text-secondary dark:text-dark-secondary">
            Ingresa el correo asociado a tu cuenta y te enviaremos las instrucciones.
          </Text>
        </View>

        <Card className="gap-4">
          {serverError ? (
            <View className="rounded-md border border-danger/40 bg-danger/10 p-3">
              <Text className="text-sm text-danger">{serverError}</Text>
            </View>
          ) : null}

          {sentMessage ? (
            <View className="gap-3 rounded-md border border-success/40 bg-success/10 p-4">
              <View className="flex-row items-center gap-2">
                <CheckCircle2 size={20} color={themeColors.success} />
                <Text className="text-sm font-semibold text-success">Solicitud enviada</Text>
              </View>
              <Text className="text-sm text-primary dark:text-dark-primary">{sentMessage}</Text>
              <Button
                title="Volver a iniciar sesión"
                variant="secondary"
                onPress={() => router.replace('/(auth)/login')}
              />
            </View>
          ) : (
            <>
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
                    value={value}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    error={errors.email?.message}
                  />
                )}
              />

              <Button
                title="Enviar instrucciones"
                loading={recoverMutation.isPending}
                onPress={() => void handleSubmit(onSubmit)()}
              />
            </>
          )}
        </Card>
      </View>
    </ScreenContainer>
  );
}
