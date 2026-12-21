import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { Controller, useForm } from 'react-hook-form';
import { extractApiErrorMessage } from '../../../src/api/client';
import { createClientProfileApi } from '../../../src/api/profile.api';
import { Button } from '../../../src/components/ui/Button';
import { Input } from '../../../src/components/ui/Input';
import { OnboardingHeader } from '../../../src/components/ui/OnboardingHeader';
import { PrivacyNotice } from '../../../src/components/ui/PrivacyNotice';
import { RulerPicker } from '../../../src/components/ui/RulerPicker';
import { ScreenContainer } from '../../../src/components/ui/ScreenContainer';
import { ClientBodyFormValues, clientBodySchema } from '../../../src/schemas/auth.schemas';
import { useAuthStore } from '../../../src/store/auth.store';
import { useOnboardingStore } from '../../../src/store/onboarding.store';

const MIN_HEIGHT_CM = 130;
const MAX_HEIGHT_CM = 220;
const DEFAULT_HEIGHT_CM = 170;

function parseInitialHeight(raw: string): number {
  const n = Number(raw.replace(',', '.'));
  if (Number.isFinite(n) && n >= MIN_HEIGHT_CM && n <= MAX_HEIGHT_CM) {
    return Math.round(n);
  }
  return DEFAULT_HEIGHT_CM;
}

export default function CompleteProfileBodyScreen() {
  const queryClient = useQueryClient();
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const clientDraft = useOnboardingStore((state) => state.clientProfileDraft);
  const updateClientProfileDraft = useOnboardingStore((state) => state.updateClientProfileDraft);
  const resetClientProfileDraft = useOnboardingStore((state) => state.resetClientProfileDraft);

  const initialHeight = useMemo(
    () => parseInitialHeight(clientDraft.height),
    [clientDraft.height],
  );

  const [heightCm, setHeightCm] = useState<number>(initialHeight);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ClientBodyFormValues>({
    resolver: zodResolver(clientBodySchema),
    defaultValues: {
      height: String(initialHeight),
      initial_body_fat_percentage: clientDraft.initial_body_fat_percentage,
      medical_condition: clientDraft.medical_condition,
    },
  });

  const handleHeightChange = (nextCm: number) => {
    setHeightCm(nextCm);
    setValue('height', String(nextCm), { shouldValidate: true });
  };

  const mutation = useMutation({
    mutationFn: async (values: ClientBodyFormValues) => {
      const height = Number(values.height.replace(',', '.'));
      const bodyFatStr = values.initial_body_fat_percentage?.trim();
      const bodyFat = bodyFatStr ? Number(bodyFatStr.replace(',', '.')) : undefined;
      const medical = values.medical_condition?.trim() || undefined;

      await createClientProfileApi({
        height,
        initial_body_fat_percentage: bodyFat,
        primary_goal: clientDraft.primary_goal ?? 'HYPERTROPHY',
        experience_level: clientDraft.experience_level ?? 'BEGINNER',
        medical_condition: medical,
      });

      const updatedUser = await refreshProfile();
      queryClient.setQueryData(['profile', 'me'], updatedUser);
      return updatedUser;
    },
    onSuccess: () => {
      setServerError(null);
      resetClientProfileDraft();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    },
    onError: (error: unknown) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
      setServerError(extractApiErrorMessage(error));
    },
  });

  const onSubmit = (values: ClientBodyFormValues) => {
    setServerError(null);
    updateClientProfileDraft({
      height: values.height,
      initial_body_fat_percentage: values.initial_body_fat_percentage ?? '',
      medical_condition: values.medical_condition ?? '',
    });
    mutation.mutate(values);
  };

  return (
    <ScreenContainer
      scroll
      keyboardAvoiding
      header={<OnboardingHeader currentStep={3} totalSteps={3} />}
      footer={
        <View className="gap-2.5">
          <PrivacyNotice />
          <Button
            title="Finalizar configuración"
            haptic
            loading={mutation.isPending}
            onPress={() => void handleSubmit(onSubmit)()}
          />
        </View>
      }
    >
      <View className="flex-1 pt-2">
        <View className="mb-7 gap-2">
          <Text className="text-3xl font-bold tracking-tight text-primary dark:text-dark-primary">
            Tu estatura y medidas
          </Text>
          <Text className="text-base leading-6 text-secondary dark:text-dark-secondary">
            Desliza la regla para ajustar tu estatura en centímetros.
          </Text>
        </View>

        <View className="gap-6">
          {serverError ? (
            <View className="rounded-xl border border-danger/40 bg-danger/10 p-3.5">
              <Text className="text-sm leading-5 text-danger">{serverError}</Text>
            </View>
          ) : null}

          <View className="gap-1.5">
            <RulerPicker
              label="Estatura"
              min={MIN_HEIGHT_CM}
              max={MAX_HEIGHT_CM}
              value={heightCm}
              unit="cm"
              onChange={handleHeightChange}
            />
            {errors.height?.message ? (
              <Text className="text-center text-xs font-medium text-danger">
                {errors.height.message}
              </Text>
            ) : null}
          </View>

          <Controller
            control={control}
            name="initial_body_fat_percentage"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="% Grasa corporal (opcional)"
                placeholder="18.5"
                suffix="%"
                keyboardType="decimal-pad"
                style={{ fontVariant: ['tabular-nums'] }}
                value={value ?? ''}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.initial_body_fat_percentage?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="medical_condition"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Condiciones médicas o lesiones (opcional)"
                placeholder="Ej. molestia lumbar leve, tendinitis en hombro..."
                helperText="Ayuda a tu entrenador a adaptar los ejercicios de forma segura."
                multiline
                value={value ?? ''}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.medical_condition?.message}
              />
            )}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
