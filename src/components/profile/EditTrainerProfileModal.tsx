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
import {
  EditTrainerProfileFormValues,
  editTrainerProfileSchema,
} from '../../schemas/profile.schemas';
import { useThemeColors } from '../../store/theme.store';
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

const SPECIALTY_CHOICES = [
  { value: 'HYPERTROPHY', label: 'Hipertrofia' },
  { value: 'STRENGTH', label: 'Fuerza' },
  { value: 'FAT_LOSS', label: 'Pérdida de grasa' },
  { value: 'HEALTH_AND_REHABILITATION', label: 'Salud y rehab.' },
  { value: 'GENERAL_CONDITIONING', label: 'General' },
] as const;

const STATUS_CHOICES = [
  { value: 'AVAILABLE', label: 'Disponible' },
  { value: 'BUSY', label: 'Cupo limitado' },
  { value: 'UNAVAILABLE', label: 'No disponible' },
] as const;

function normalizeStatusChoice(
  raw?: string | null,
): 'AVAILABLE' | 'BUSY' | 'UNAVAILABLE' {
  const upper = (raw ?? '').trim().toUpperCase();
  if (upper === 'BUSY' || upper === 'LIMITED') return 'BUSY';
  if (upper === 'UNAVAILABLE' || upper === 'INACTIVE') return 'UNAVAILABLE';
  return 'AVAILABLE';
}

export function EditTrainerProfileModal({
  visible,
  profile,
  isSaving,
  errorMessage,
  onSubmitPayload,
  onClose,
}: Props) {
  const themeColors = useThemeColors();
  const tp = profile.trainer_profile;

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditTrainerProfileFormValues>({
    resolver: zodResolver(editTrainerProfileSchema),
    defaultValues: {
      first_name: profile.first_name,
      last_name: profile.last_name,
      specialty: tp?.specialty ?? 'GENERAL_CONDITIONING',
      experience_years:
        tp?.experience_years != null
          ? String(tp.experience_years)
          : tp?.years_experience != null
            ? String(tp.years_experience)
            : '',
      phone: tp?.phone ?? '',
      bio: tp?.bio ?? tp?.biography ?? '',
      status: normalizeStatusChoice(tp?.status),
    },
  });

  useEffect(() => {
    if (visible) {
      reset({
        first_name: profile.first_name,
        last_name: profile.last_name,
        specialty: tp?.specialty ?? 'GENERAL_CONDITIONING',
        experience_years:
          tp?.experience_years != null
            ? String(tp.experience_years)
            : tp?.years_experience != null
              ? String(tp.years_experience)
              : '',
        phone: tp?.phone ?? '',
        bio: tp?.bio ?? tp?.biography ?? '',
        status: normalizeStatusChoice(tp?.status),
      });
    }
  }, [visible, profile, tp, reset]);

  const onSubmit = handleSubmit((values) => {
    const payload: UpdateMyProfilePayload = {
      first_name: values.first_name.trim(),
      last_name: values.last_name.trim(),
      specialty: values.specialty.trim(),
      bio: values.bio.trim(),
      phone: values.phone.trim(),
      status: values.status,
    };

    if (values.experience_years.trim().length > 0) {
      const parsed = Number(values.experience_years.trim());
      if (Number.isFinite(parsed)) {
        payload.experience_years = Math.round(parsed);
      }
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
          <View className="mb-4 h-1.5 w-11 self-center rounded-full bg-border dark:bg-dark-border" />

          <View className="mb-4 flex-row items-center justify-between gap-3">
            <View className="flex-1 gap-0.5">
              <Text className="text-lg font-bold text-primary dark:text-dark-primary">
                Editar perfil profesional
              </Text>
              <Text className="text-xs text-secondary dark:text-dark-secondary">
                Actualiza tu especialidad, experiencia, teléfono y biografía.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar edición"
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

            <View className="gap-2">
              <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                Especialidad
              </Text>
              <Controller
                control={control}
                name="specialty"
                render={({ field: { value, onChange } }) => (
                  <View className="flex-row flex-wrap gap-2">
                    {SPECIALTY_CHOICES.map((option) => {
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
                          className={`min-h-[46px] items-center justify-center rounded-xl border px-3 py-2 ${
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
              {errors.specialty?.message ? (
                <Text className="text-xs font-medium text-danger">
                  {errors.specialty.message}
                </Text>
              ) : null}
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1">
                <Controller
                  control={control}
                  name="experience_years"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <Input
                      label="Experiencia"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      placeholder="5"
                      suffix="años"
                      keyboardType="number-pad"
                      error={errors.experience_years?.message}
                    />
                  )}
                />
              </View>
              <View className="flex-1">
                <Controller
                  control={control}
                  name="phone"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <Input
                      label="Teléfono"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      placeholder="+58 412 0000000"
                      keyboardType="phone-pad"
                      error={errors.phone?.message}
                    />
                  )}
                />
              </View>
            </View>

            <View className="gap-2">
              <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                Disponibilidad
              </Text>
              <Controller
                control={control}
                name="status"
                render={({ field: { value, onChange } }) => (
                  <View className="flex-row gap-2">
                    {STATUS_CHOICES.map((option) => {
                      const active = value === option.value;
                      return (
                        <Pressable
                          key={option.value}
                          accessibilityRole="button"
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => undefined);
                            onChange(option.value);
                          }}
                          className={`min-h-[46px] flex-1 items-center justify-center rounded-xl border px-2 py-2 ${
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

            <Controller
              control={control}
              name="bio"
              render={({ field: { value, onChange, onBlur } }) => (
                <Input
                  label="Biografía"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder="Cuéntales a tus alumnos sobre tu enfoque y certificaciones..."
                  multiline
                  maxLength={500}
                  error={errors.bio?.message}
                />
              )}
            />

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
