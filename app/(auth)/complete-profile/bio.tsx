import { useState } from 'react';
import { Text, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { Controller, useForm } from 'react-hook-form';
import { extractApiErrorMessage } from '../../../src/api/client';
import { createTrainerProfileApi } from '../../../src/api/profile.api';
import { Button } from '../../../src/components/ui/Button';
import { Input } from '../../../src/components/ui/Input';
import { OnboardingHeader } from '../../../src/components/ui/OnboardingHeader';
import { PrivacyNotice } from '../../../src/components/ui/PrivacyNotice';
import { ScreenContainer } from '../../../src/components/ui/ScreenContainer';
import { TrainerBioFormValues, trainerBioSchema } from '../../../src/schemas/auth.schemas';
import { useAuthStore } from '../../../src/store/auth.store';
import { useOnboardingStore } from '../../../src/store/onboarding.store';

export default function CompleteProfileBioScreen() {
  const queryClient = useQueryClient();
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const trainerDraft = useOnboardingStore((state) => state.trainerProfileDraft);
  const updateTrainerProfileDraft = useOnboardingStore((state) => state.updateTrainerProfileDraft);
  const resetTrainerProfileDraft = useOnboardingStore((state) => state.resetTrainerProfileDraft);

  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<TrainerBioFormValues>({
    resolver: zodResolver(trainerBioSchema),
    defaultValues: {
      years_experience: trainerDraft.years_experience,
      phone: trainerDraft.phone,
      biography: trainerDraft.biography,
    },
  });

  const mutation = useMutation({
    mutationFn: async (values: TrainerBioFormValues) => {
      await createTrainerProfileApi({
        specialty: trainerDraft.specialty ?? 'HYPERTROPHY',
        years_experience: Number(values.years_experience),
        phone: values.phone?.trim() || undefined,
        biography: values.biography?.trim() || undefined,
      });

      const updatedUser = await refreshProfile();
      queryClient.setQueryData(['profile', 'me'], updatedUser);
      return updatedUser;
    },
    onSuccess: () => {
      setServerError(null);
      resetTrainerProfileDraft();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    },
    onError: (error: unknown) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
      setServerError(extractApiErrorMessage(error));
    },
  });

  const onSubmit = (values: TrainerBioFormValues) => {
    setServerError(null);
    updateTrainerProfileDraft({
      years_experience: values.years_experience,
      phone: values.phone ?? '',
      biography: values.biography ?? '',
    });
    mutation.mutate(values);
  };

  return (
    <ScreenContainer
      scroll
      keyboardAvoiding
      header={<OnboardingHeader currentStep={2} totalSteps={2} />}
      footer={
        <View className="gap-2.5">
          <PrivacyNotice />
          <Button
            title="Activar perfil profesional"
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
            Tu experiencia profesional
          </Text>
          <Text className="text-base leading-6 text-secondary dark:text-dark-secondary">
            Completa tu perfil para comenzar a recibir y gestionar clientes.
          </Text>
        </View>

        <View className="gap-5">
          {serverError ? (
            <View className="rounded-xl border border-danger/40 bg-danger/10 p-3.5">
              <Text className="text-sm leading-5 text-danger">{serverError}</Text>
            </View>
          ) : null}

          <View className="flex-row gap-3">
            <View className="flex-1">
              <Controller
                control={control}
                name="years_experience"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Experiencia"
                    placeholder="5"
                    suffix="años"
                    keyboardType="number-pad"
                    style={{ fontVariant: ['tabular-nums'] }}
                    value={value}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    error={errors.years_experience?.message}
                  />
                )}
              />
            </View>

            <View className="flex-1">
              <Controller
                control={control}
                name="phone"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Teléfono (opcional)"
                    placeholder="+58 412..."
                    keyboardType="phone-pad"
                    style={{ fontVariant: ['tabular-nums'] }}
                    value={value ?? ''}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    error={errors.phone?.message}
                  />
                )}
              />
            </View>
          </View>

          <Controller
            control={control}
            name="biography"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Biografía profesional (opcional)"
                placeholder="Cuéntale a tus clientes tu metodología, certificaciones y enfoque..."
                helperText="Máximo 600 caracteres."
                multiline
                value={value ?? ''}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.biography?.message}
              />
            )}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
