import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as Haptics from 'expo-haptics';
import { X } from 'lucide-react-native';
import {
  ADMIN_SPECIALTY_OPTIONS,
  AdminTrainerSpecialty,
  useCreateAdminUser,
} from '../../api/admin.api';
import { extractApiErrorMessage } from '../../api/client';
import {
  CreateAdminUserFormValues,
  createAdminUserSchema,
} from '../../schemas/admin.schemas';
import { useThemeColors } from '../../store/theme.store';
import { RoleCode } from '../../types/auth.types';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

type Props = {
  visible: boolean;
  onClose: () => void;
};

const ROLE_OPTIONS: readonly { value: RoleCode; label: string }[] = [
  { value: 'CLI', label: 'Cliente' },
  { value: 'TRN', label: 'Coach' },
  { value: 'ADM', label: 'Admin' },
] as const;

export function CreateAdminUserModal({ visible, onClose }: Props) {
  const themeColors = useThemeColors();
  const createMutation = useCreateAdminUser();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateAdminUserFormValues>({
    resolver: zodResolver(createAdminUserSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
      email: '',
      password: '',
      role_code: 'CLI',
      specialty: 'GENERAL_CONDITIONING',
    },
  });

  const selectedRole = useWatch({ control, name: 'role_code' });

  useEffect(() => {
    if (visible) {
      reset({
        first_name: '',
        last_name: '',
        email: '',
        password: '',
        role_code: 'CLI',
        specialty: 'GENERAL_CONDITIONING',
      });
    }
  }, [visible, reset]);

  const handleRequestClose = () => {
    if (!createMutation.isPending) {
      setServerError(null);
      onClose();
    }
  };

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    createMutation.mutate(
      {
        first_name: values.first_name.trim(),
        last_name: values.last_name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        role_code: values.role_code,
        ...(values.role_code === 'TRN'
          ? {
              specialty: (values.specialty ??
                'GENERAL_CONDITIONING') as AdminTrainerSpecialty,
            }
          : {}),
      },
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
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleRequestClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 justify-end bg-black/55"
      >
        <Pressable className="flex-1" onPress={handleRequestClose} />

        <View className="max-h-[88%] rounded-t-3xl border-t border-border bg-card px-5 pb-8 pt-4 dark:border-dark-border dark:bg-dark-card">
          <View className="mb-4 h-1.5 w-11 self-center rounded-full bg-border dark:bg-dark-border" />

          <View className="mb-4 flex-row items-center justify-between gap-3">
            <View className="flex-1 gap-0.5">
              <Text className="text-lg font-bold text-primary dark:text-dark-primary">
                Nuevo usuario
              </Text>
              <Text className="text-xs text-secondary dark:text-dark-secondary">
                Crea una cuenta directa en GymLab.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar modal"
              onPress={handleRequestClose}
              className="h-10 w-10 items-center justify-center rounded-full border border-border bg-background active:opacity-75 dark:border-dark-border dark:bg-dark-background"
            >
              <X size={18} color={themeColors.textPrimary} />
            </Pressable>
          </View>

          {serverError ? (
            <View className="mb-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
              <Text className="text-xs font-medium text-danger">{serverError}</Text>
            </View>
          ) : null}

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View className="gap-4 pb-4">
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Controller
                    control={control}
                    name="first_name"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <Input
                        label="Nombre"
                        placeholder="Ej. Carlos"
                        autoCapitalize="words"
                        value={value}
                        onBlur={onBlur}
                        onChangeText={onChange}
                        error={errors.first_name?.message}
                      />
                    )}
                  />
                </View>
                <View className="flex-1">
                  <Controller
                    control={control}
                    name="last_name"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <Input
                        label="Apellido"
                        placeholder="Ej. Méndez"
                        autoCapitalize="words"
                        value={value}
                        onBlur={onBlur}
                        onChangeText={onChange}
                        error={errors.last_name?.message}
                      />
                    )}
                  />
                </View>
              </View>

              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Correo electrónico"
                    placeholder="usuario@gymlab.com"
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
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
                    label="Contraseña inicial"
                    placeholder="Mínimo 6 caracteres"
                    isPassword
                    autoCapitalize="none"
                    value={value}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    error={errors.password?.message}
                  />
                )}
              />

              {/* Selector de Rol */}
              <View className="gap-2">
                <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                  Rol de cuenta
                </Text>
                <Controller
                  control={control}
                  name="role_code"
                  render={({ field: { onChange, value } }) => (
                    <View className="flex-row gap-2">
                      {ROLE_OPTIONS.map((opt) => {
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
                              {opt.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                />
              </View>

              {/* Selector de Especialidad si es Coach */}
              {selectedRole === 'TRN' ? (
                <View className="gap-2">
                  <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                    Especialidad del entrenador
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
              ) : null}

              <View className="pt-2">
                <Button
                  title="Crear cuenta"
                  haptic
                  loading={createMutation.isPending}
                  onPress={() => void onSubmit()}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
