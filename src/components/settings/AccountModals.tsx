import { useState } from 'react';
import {
  Alert,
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
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, X } from 'lucide-react-native';
import { useChangePassword } from '../../api/auth.api';
import { extractApiErrorMessage } from '../../api/client';
import { useDeleteMyAccount } from '../../api/profile.api';
import {
  ChangePasswordFormValues,
  changePasswordSchema,
  DeleteAccountFormValues,
  deleteAccountSchema,
} from '../../schemas/settings.schemas';
import { useAuthStore } from '../../store/auth.store';
import { useSettingsStore } from '../../store/settings.store';
import { useThemeColors } from '../../store/theme.store';
import { clearDeviceCache } from '../../utils/cacheManager';
import { triggerHaptic } from '../../utils/haptics';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

function SettingsModalShell({
  visible,
  title,
  subtitle,
  onClose,
  disabled,
  children,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const themeColors = useThemeColors();
  const reduceMotion = useSettingsStore((s) => s.reduceMotion);

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'slide'}
      onRequestClose={() => {
        if (!disabled) onClose();
      }}
    >
      <KeyboardAvoidingView
        className="flex-1 justify-end bg-black/55"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          className="flex-1"
          onPress={() => {
            if (!disabled) onClose();
          }}
        />
        <View className="max-h-[88%] rounded-t-3xl border-t border-border bg-background pb-6 dark:border-dark-border dark:bg-dark-background">
          <View className="flex-row items-center justify-between gap-3 border-b border-border px-5 py-4 dark:border-dark-border">
            <View className="flex-1">
              <Text className="text-lg font-bold text-primary dark:text-dark-primary">
                {title}
              </Text>
              {subtitle ? (
                <Text className="mt-0.5 text-xs text-secondary dark:text-dark-secondary">
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              disabled={disabled}
              onPress={onClose}
              className="h-10 w-10 items-center justify-center rounded-full border border-border bg-card active:opacity-75 dark:border-dark-border dark:bg-dark-card"
            >
              <X size={18} color={themeColors.textPrimary} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="gap-4 px-5 pt-4 pb-2"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function ChangePasswordModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const changePasswordMutation = useChangePassword();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      current_password: '',
      new_password: '',
      confirm_password: '',
    },
  });

  const handleClose = () => {
    if (changePasswordMutation.isPending) return;
    setServerError(null);
    reset();
    onClose();
  };

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    changePasswordMutation.mutate(
      {
        current_password: values.current_password,
        new_password: values.new_password,
      },
      {
        onSuccess: (res) => {
          triggerHaptic('success');
          reset();
          onClose();
          Alert.alert(
            'Contraseña actualizada',
            res.message ?? 'Tu contraseña se ha actualizado correctamente.',
          );
        },
        onError: (err) => {
          triggerHaptic('error');
          setServerError(extractApiErrorMessage(err));
        },
      },
    );
  });

  return (
    <SettingsModalShell
      visible={visible}
      title="Cambiar contraseña"
      subtitle="Usa una contraseña segura de al menos 6 caracteres."
      onClose={handleClose}
      disabled={changePasswordMutation.isPending}
    >
      {serverError ? (
        <View className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
          <Text className="text-xs font-medium text-danger">{serverError}</Text>
        </View>
      ) : null}

      <Controller
        control={control}
        name="current_password"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="Contraseña actual"
            placeholder="Ingresa tu contraseña actual"
            isPassword
            autoCapitalize="none"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.current_password?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="new_password"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="Nueva contraseña"
            placeholder="Mínimo 6 caracteres"
            isPassword
            autoCapitalize="none"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.new_password?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="confirm_password"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="Confirmar nueva contraseña"
            placeholder="Repite la nueva contraseña"
            isPassword
            autoCapitalize="none"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.confirm_password?.message}
          />
        )}
      />

      <View className="mt-1 flex-row gap-3">
        <View className="flex-1">
          <Button
            title="Cancelar"
            variant="secondary"
            disabled={changePasswordMutation.isPending}
            onPress={handleClose}
          />
        </View>
        <View className="flex-1">
          <Button
            title="Guardar"
            loading={changePasswordMutation.isPending}
            onPress={() => void onSubmit()}
          />
        </View>
      </View>
    </SettingsModalShell>
  );
}

export function DeleteAccountModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const themeColors = useThemeColors();
  const queryClient = useQueryClient();
  const logout = useAuthStore((s) => s.logout);
  const deleteAccountMutation = useDeleteMyAccount();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DeleteAccountFormValues>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: { password: '' },
  });

  const handleClose = () => {
    if (deleteAccountMutation.isPending) return;
    setServerError(null);
    reset();
    onClose();
  };

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    deleteAccountMutation.mutate(
      { password: values.password },
      {
        onSuccess: async () => {
          triggerHaptic('warning');
          reset();
          onClose();
          await clearDeviceCache(queryClient).catch(() => undefined);
          await logout();
        },
        onError: (err) => {
          triggerHaptic('error');
          setServerError(extractApiErrorMessage(err));
        },
      },
    );
  });

  return (
    <SettingsModalShell
      visible={visible}
      title="Eliminar cuenta"
      subtitle="Esta acción desactivará tu cuenta de forma permanente."
      onClose={handleClose}
      disabled={deleteAccountMutation.isPending}
    >
      <View className="flex-row items-start gap-3 rounded-2xl border border-danger/40 bg-danger/10 p-3.5">
        <AlertTriangle size={20} color={themeColors.danger} />
        <View className="flex-1 gap-1">
          <Text className="text-sm font-bold text-danger">
            Acción irreversible
          </Text>
          <Text className="text-xs leading-5 text-primary dark:text-dark-primary">
            Perderás el acceso a tu perfil, rutinas, historial de entrenamiento y mensajes en
            GymLab. Para continuar, confirma tu contraseña actual.
          </Text>
        </View>
      </View>

      {serverError ? (
        <View className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
          <Text className="text-xs font-medium text-danger">{serverError}</Text>
        </View>
      ) : null}

      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="Contraseña actual"
            placeholder="Confirma tu contraseña"
            isPassword
            autoCapitalize="none"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.password?.message}
          />
        )}
      />

      <View className="mt-1 flex-row gap-3">
        <View className="flex-1">
          <Button
            title="Cancelar"
            variant="secondary"
            disabled={deleteAccountMutation.isPending}
            onPress={handleClose}
          />
        </View>
        <View className="flex-1">
          <Button
            title="Eliminar"
            variant="danger"
            loading={deleteAccountMutation.isPending}
            onPress={() => void onSubmit()}
          />
        </View>
      </View>
    </SettingsModalShell>
  );
}
