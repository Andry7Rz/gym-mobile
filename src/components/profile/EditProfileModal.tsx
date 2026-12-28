import { useEffect } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as Haptics from 'expo-haptics';
import { X } from 'lucide-react-native';
import { MyProfileData, UpdateMyProfilePayload } from '../../api/profile.api';
import { EditProfileFormValues, editProfileSchema } from '../../schemas/profile.schemas';
import { useThemeColors } from '../../store/theme.store';
import { ExperienceLevel, PrimaryGoal } from '../../types/auth.types';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

type Props = {
  visible: boolean;
  profile: MyProfileData;
  isSaving: boolean;
  errorMessage?: string | null;
  onSubmitPayload: (payload: UpdateMyProfilePayload) => void;
  onClose: () => void;
};

const GOAL_OPTIONS: readonly { value: PrimaryGoal; label: string }[] = [
  { value: 'HYPERTROPHY', label: 'Hipertrofia' },
  { value: 'STRENGTH', label: 'Fuerza' },
  { value: 'FAT_LOSS', label: 'Pérdida de grasa' },
  { value: 'HEALTH', label: 'Salud' },
];

const LEVEL_OPTIONS: readonly { value: ExperienceLevel; label: string }[] = [
  { value: 'BEGINNER', label: 'Principiante' },
  { value: 'INTERMEDIATE', label: 'Intermedio' },
  { value: 'ADVANCED', label: 'Avanzado' },
];

function isPrimaryGoal(value: string | null | undefined): value is PrimaryGoal {
  return (
    value === 'HYPERTROPHY' ||
    value === 'STRENGTH' ||
    value === 'FAT_LOSS' ||
    value === 'HEALTH'
  );
}

function isExperienceLevel(value: string | null | undefined): value is ExperienceLevel {
  return value === 'BEGINNER' || value === 'INTERMEDIATE' || value === 'ADVANCED';
}

export function EditProfileModal({
  visible,
  profile,
  isSaving,
  errorMessage,
  onSubmitPayload,
  onClose,
}: Props) {
  const themeColors = useThemeColors();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditProfileFormValues>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      first_name: profile.first_name,
      last_name: profile.last_name,
      weight_kg:
        profile.client_profile?.weight_kg != null
          ? String(profile.client_profile.weight_kg)
          : '',
      height_cm:
        profile.client_profile?.height_cm != null
          ? String(profile.client_profile.height_cm)
          : '',
      goal: isPrimaryGoal(profile.client_profile?.goal)
        ? profile.client_profile.goal
        : undefined,
      fitness_level: isExperienceLevel(profile.client_profile?.fitness_level)
        ? profile.client_profile.fitness_level
        : undefined,
    },
  });

  useEffect(() => {
    if (visible) {
      reset({
        first_name: profile.first_name,
        last_name: profile.last_name,
        weight_kg:
          profile.client_profile?.weight_kg != null
            ? String(profile.client_profile.weight_kg)
            : '',
        height_cm:
          profile.client_profile?.height_cm != null
            ? String(profile.client_profile.height_cm)
            : '',
        goal: isPrimaryGoal(profile.client_profile?.goal)
          ? profile.client_profile.goal
          : undefined,
        fitness_level: isExperienceLevel(profile.client_profile?.fitness_level)
          ? profile.client_profile.fitness_level
          : undefined,
      });
    }
  }, [visible, profile, reset]);

  const onSubmit = handleSubmit((values) => {
    const payload: UpdateMyProfilePayload = {
      first_name: values.first_name.trim(),
      last_name: values.last_name.trim(),
    };

    if (values.weight_kg.trim().length > 0) {
      const parsedWeight = Number(values.weight_kg.trim().replace(',', '.'));
      if (Number.isFinite(parsedWeight)) {
        payload.weight_kg = parsedWeight;
      }
    }

    if (values.height_cm.trim().length > 0) {
      const parsedHeight = Number(values.height_cm.trim().replace(',', '.'));
      if (Number.isFinite(parsedHeight)) {
        payload.height_cm = parsedHeight;
      }
    }

    if (values.goal) {
      payload.goal = values.goal;
    }

    if (values.fitness_level) {
      payload.fitness_level = values.fitness_level;
    }

    onSubmitPayload(payload);
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        className="flex-1 justify-end bg-black/55"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable className="flex-1" onPress={onClose} />

        <View className="max-h-[90%] rounded-t-3xl border-t border-border bg-card px-5 pb-7 pt-4 dark:border-dark-border dark:bg-dark-card">
          <View className="mb-4 self-center h-1.5 w-11 rounded-full bg-border dark:bg-dark-border" />

          <View className="mb-4 flex-row items-center justify-between gap-3">
            <View className="flex-1 gap-0.5">
              <Text className="text-lg font-bold text-primary dark:text-dark-primary">
                Editar perfil
              </Text>
              <Text className="text-xs text-secondary dark:text-dark-secondary">
                Actualiza tus datos personales, medidas y objetivo.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar edición de perfil"
              onPress={onClose}
              className="h-10 w-10 items-center justify-center rounded-full border border-border bg-background active:opacity-75 dark:border-dark-border dark:bg-dark-background"
            >
              <X size={18} color={themeColors.textPrimary} />
            </Pressable>
          </View>

          {errorMessage ? (
            <View className="mb-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
              <Text className="text-xs font-medium text-danger">{errorMessage}</Text>
            </View>
          ) : null}

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="gap-4 pb-3"
          >
            <View className="flex-row gap-3">
              <View className="flex-1">
                <Controller
                  control={control}
                  name="first_name"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <Input
                      label="Nombre"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      placeholder="Tu nombre"
                      autoCapitalize="words"
                      error={errors.first_name?.message}
                    />
                  )}
                />
              </View>
              <View className="flex-1">
                <Controller
                  control={control}
                  name="last_name"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <Input
                      label="Apellido"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      placeholder="Tu apellido"
                      autoCapitalize="words"
                      error={errors.last_name?.message}
                    />
                  )}
                />
              </View>
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1">
                <Controller
                  control={control}
                  name="weight_kg"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <Input
                      label="Peso"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      placeholder="75.0"
                      suffix="kg"
                      keyboardType="decimal-pad"
                      error={errors.weight_kg?.message}
                    />
                  )}
                />
              </View>
              <View className="flex-1">
                <Controller
                  control={control}
                  name="height_cm"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <Input
                      label="Estatura"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      placeholder="175"
                      suffix="cm"
                      keyboardType="decimal-pad"
                      error={errors.height_cm?.message}
                    />
                  )}
                />
              </View>
            </View>

            <View className="gap-2">
              <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                Objetivo principal
              </Text>
              <Controller
                control={control}
                name="goal"
                render={({ field: { value, onChange } }) => (
                  <View className="flex-row flex-wrap gap-2">
                    {GOAL_OPTIONS.map((option) => {
                      const active = value === option.value;
                      return (
                        <Pressable
                          key={option.value}
                          accessibilityRole="button"
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => undefined);
                            onChange(option.value);
                          }}
                          style={{ width: '48.5%' }}
                          className={`min-h-[48px] items-center justify-center rounded-xl border px-3 py-2.5 ${
                            active
                              ? 'border-accent bg-accent/10 dark:border-dark-accent dark:bg-dark-accent/15'
                              : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
                          }`}
                        >
                          <Text
                            className={`text-sm font-semibold ${
                              active
                                ? 'text-accent dark:text-dark-accent'
                                : 'text-primary dark:text-dark-primary'
                            }`}
                          >
                            {option.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                Nivel de experiencia
              </Text>
              <Controller
                control={control}
                name="fitness_level"
                render={({ field: { value, onChange } }) => (
                  <View className="flex-row gap-2">
                    {LEVEL_OPTIONS.map((option) => {
                      const active = value === option.value;
                      return (
                        <Pressable
                          key={option.value}
                          accessibilityRole="button"
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => undefined);
                            onChange(option.value);
                          }}
                          className={`min-h-[48px] flex-1 items-center justify-center rounded-xl border px-2 py-2.5 ${
                            active
                              ? 'border-accent bg-accent/10 dark:border-dark-accent dark:bg-dark-accent/15'
                              : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
                          }`}
                        >
                          <Text
                            numberOfLines={1}
                            className={`text-xs font-semibold ${
                              active
                                ? 'text-accent dark:text-dark-accent'
                                : 'text-primary dark:text-dark-primary'
                            }`}
                          >
                            {option.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              />
            </View>

            <View className="mt-2 gap-2.5">
              <Button
                title="Guardar cambios"
                haptic
                loading={isSaving}
                onPress={() => void onSubmit()}
              />
              <Button
                title="Cancelar"
                variant="ghost"
                disabled={isSaving}
                onPress={onClose}
              />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
