import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as Haptics from 'expo-haptics';
import {
  ADMIN_SPECIALTY_OPTIONS,
  AdminTrainerItem,
  AdminTrainerSpecialty,
  TrainerAvailabilityStatus,
  useUpdateAdminTrainer,
} from '../../api/admin.api';
import { extractApiErrorMessage } from '../../api/client';
import {
  EditAdminTrainerFormValues,
  editAdminTrainerSchema,
} from '../../schemas/admin.schemas';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { AdminSheet } from './AdminSheet';

const TRAINER_STATUS_OPTIONS: readonly {
  value: TrainerAvailabilityStatus;
  label: string;
}[] = [
  { value: 'AVAILABLE', label: 'Disponible' },
  { value: 'BUSY', label: 'Ocupado' },
] as const;

function normalizeSpecialtyEnum(raw?: string | null): AdminTrainerSpecialty {
  const upper = (raw ?? '').trim().toUpperCase();
  const match = ADMIN_SPECIALTY_OPTIONS.find((opt) => opt.value === upper);
  return match ? match.value : 'GENERAL_CONDITIONING';
}

type Props = {
  trainer: AdminTrainerItem;
  onClose: () => void;
};

/** Montar solo cuando hay un coach seleccionado: los valores iniciales salen del coach. */
export function EditAdminTrainerModal({ trainer, onClose }: Props) {
  const updateMutation = useUpdateAdminTrainer();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<EditAdminTrainerFormValues>({
    resolver: zodResolver(editAdminTrainerSchema),
    defaultValues: {
      status: trainer.status === 'BUSY' ? 'BUSY' : 'AVAILABLE',
      specialty: normalizeSpecialtyEnum(trainer.specialty),
      experience_years:
        trainer.experience_years != null ? String(trainer.experience_years) : '',
      bio: trainer.bio ?? '',
    },
  });

  const handleClose = () => {
    if (!updateMutation.isPending) onClose();
  };

  const onSubmit = handleSubmit((values) => {
    setServerError(null);

    const payload: {
      status: TrainerAvailabilityStatus;
      specialty: AdminTrainerSpecialty;
      experience_years?: number;
      bio: string;
    } = {
      status: values.status,
      specialty: values.specialty,
      bio: values.bio.trim(),
    };

    if (values.experience_years.trim().length > 0) {
      payload.experience_years = Number(values.experience_years.trim());
    }

    updateMutation.mutate(
      { trainerId: trainer.trainer_id, payload },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          onClose();
        },
        onError: (err) => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
            () => undefined,
          );
          setServerError(extractApiErrorMessage(err));
        },
      },
    );
  });

  return (
    <AdminSheet
      visible
      title="Perfil de coach"
      subtitle={trainer.full_name}
      onClose={handleClose}
    >
      {serverError ? (
        <View className="mb-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
          <Text className="text-xs font-medium text-danger">{serverError}</Text>
        </View>
      ) : null}

      <View className="gap-4 pb-2">
        <View className="gap-2">
          <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
            Disponibilidad
          </Text>
          <Controller
            control={control}
            name="status"
            render={({ field: { onChange, value } }) => (
              <View className="flex-row gap-2">
                {TRAINER_STATUS_OPTIONS.map((opt) => {
                  const active = value === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      accessibilityRole="button"
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => undefined);
                        onChange(opt.value);
                      }}
                      className={`min-h-[48px] flex-1 items-center justify-center rounded-xl border px-3 ${
                        active
                          ? opt.value === 'AVAILABLE'
                            ? 'border-success bg-success/10'
                            : 'border-warning bg-warning/10'
                          : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
                      }`}
                    >
                      <Text
                        className={`text-sm font-semibold ${
                          active
                            ? opt.value === 'AVAILABLE'
                              ? 'text-success'
                              : 'text-warning'
                            : 'text-primary dark:text-dark-primary'
                        }`}
                      >
                        {opt.label}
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
            Especialidad
          </Text>
          <Controller
            control={control}
            name="specialty"
            render={({ field: { onChange, value } }) => (
              <View className="flex-row flex-wrap gap-2">
                {ADMIN_SPECIALTY_OPTIONS.map((opt) => {
                  const active = value === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      accessibilityRole="button"
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => undefined);
                        onChange(opt.value);
                      }}
                      className={`min-h-[42px] items-center justify-center rounded-xl border px-3.5 py-2 ${
                        active
                          ? 'border-accent bg-accent/10 dark:border-dark-accent dark:bg-dark-accent/15'
                          : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
                      }`}
                    >
                      <Text
                        className={`text-xs font-semibold ${
                          active
                            ? 'text-accent dark:text-dark-accent'
                            : 'text-primary dark:text-dark-primary'
                        }`}
                      >
                        {opt.label}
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
          name="experience_years"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Años de experiencia"
              placeholder="Ej. 5"
              keyboardType="number-pad"
              suffix="años"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              error={errors.experience_years?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="bio"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Biografía"
              placeholder="Experiencia, certificaciones y metodología..."
              multiline
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              error={errors.bio?.message}
            />
          )}
        />

        <Button
          title="Guardar cambios"
          haptic
          loading={updateMutation.isPending}
          onPress={() => void onSubmit()}
        />
      </View>
    </AdminSheet>
  );
}
