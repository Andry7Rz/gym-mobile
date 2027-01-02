import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Check, Copy, Lock, RefreshCw, Trash2 } from 'lucide-react-native';
import {
  AdminTrainerItem,
  AdminUserItem,
  ProfileStatus,
  formatRelativeDate,
  formatShortDate,
  translateAdminSpecialty,
  translateGoalLabel,
  translateLevelLabel,
  translateProfileStatus,
  useRegenerateTrainerCode,
  useUpdateAdminUser,
} from '../../api/admin.api';
import { extractApiErrorMessage } from '../../api/client';
import {
  EditAdminUserFormValues,
  editAdminUserSchema,
} from '../../schemas/admin.schemas';
import { useThemeColors } from '../../store/theme.store';
import { RoleCode } from '../../types/auth.types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { UserAvatar } from '../ui/UserAvatar';
import { AdminSheet, InfoRow } from './AdminSheet';

const ROLE_TYPE_LABEL: Record<RoleCode, string> = {
  CLI: 'Cliente',
  TRN: 'Entrenador',
  ADM: 'Administrador',
};

const EDIT_ROLE_OPTIONS: readonly { value: RoleCode; label: string }[] = [
  { value: 'CLI', label: 'Cliente' },
  { value: 'TRN', label: 'Coach' },
  { value: 'ADM', label: 'Admin' },
] as const;

const EDIT_STATUS_OPTIONS: readonly { value: 'ACTIVE' | 'INACTIVE'; label: string }[] = [
  { value: 'ACTIVE', label: 'Activo' },
  { value: 'INACTIVE', label: 'Inactivo' },
] as const;

function roleBadgeTone(role: RoleCode): 'accent' | 'warning' | 'neutral' {
  if (role === 'ADM') return 'warning';
  if (role === 'TRN') return 'accent';
  return 'neutral';
}

type EditFormProps = {
  user: AdminUserItem;
  isSelf: boolean;
  onCancel: () => void;
  onSaved: () => void;
};

function EditUserForm({ user, isSelf, onCancel, onSaved }: EditFormProps) {
  const themeColors = useThemeColors();
  const updateMutation = useUpdateAdminUser();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<EditAdminUserFormValues>({
    resolver: zodResolver(editAdminUserSchema),
    defaultValues: {
      first_name: user.first_name,
      last_name: user.last_name,
      role_code: user.role_code,
      profile_status: user.profile_status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE',
      new_password: '',
    },
  });

  const onSubmit = handleSubmit((values) => {
    setServerError(null);

    const payload: {
      first_name: string;
      last_name: string;
      role_code?: RoleCode;
      profile_status?: ProfileStatus;
      new_password?: string;
    } = {
      first_name: values.first_name.trim(),
      last_name: values.last_name.trim(),
    };

    if (!isSelf) {
      payload.role_code = values.role_code;
      payload.profile_status = values.profile_status;
    }
    if (values.new_password.trim().length > 0) {
      payload.new_password = values.new_password;
    }

    updateMutation.mutate(
      { id: user.id, payload },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          onSaved();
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
    <View className="gap-4 pb-2">
      {serverError ? (
        <View className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
          <Text className="text-xs font-medium text-danger">{serverError}</Text>
        </View>
      ) : null}

      <View className="flex-row gap-3">
        <View className="flex-1">
          <Controller
            control={control}
            name="first_name"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Nombre"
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

      {isSelf ? (
        <View className="flex-row items-center gap-2.5 rounded-xl border border-warning/40 bg-warning/10 px-3.5 py-3">
          <Lock size={16} color={themeColors.warning} />
          <Text className="flex-1 text-xs font-medium leading-4 text-primary dark:text-dark-primary">
            No puedes modificar tu propio rol ni suspender tu cuenta
          </Text>
        </View>
      ) : null}

      <View className={`gap-2 ${isSelf ? 'opacity-50' : ''}`}>
        <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
          Rol
        </Text>
        <Controller
          control={control}
          name="role_code"
          render={({ field: { onChange, value } }) => (
            <View className="flex-row gap-2">
              {EDIT_ROLE_OPTIONS.map((opt) => {
                const active = value === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    accessibilityRole="button"
                    disabled={isSelf}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => undefined);
                      onChange(opt.value);
                    }}
                    className={`min-h-[46px] flex-1 items-center justify-center rounded-xl border px-2 ${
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

      <View className={`gap-2 ${isSelf ? 'opacity-50' : ''}`}>
        <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
          Estado de la cuenta
        </Text>
        <Controller
          control={control}
          name="profile_status"
          render={({ field: { onChange, value } }) => (
            <View className="flex-row gap-2">
              {EDIT_STATUS_OPTIONS.map((opt) => {
                const active = value === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    accessibilityRole="button"
                    disabled={isSelf}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => undefined);
                      onChange(opt.value);
                    }}
                    className={`min-h-[46px] flex-1 items-center justify-center rounded-xl border px-3 ${
                      active
                        ? opt.value === 'INACTIVE'
                          ? 'border-warning bg-warning/10'
                          : 'border-success bg-success/10'
                        : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
                    }`}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        active
                          ? opt.value === 'INACTIVE'
                            ? 'text-warning'
                            : 'text-success'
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
        name="new_password"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="Nueva contraseña (opcional)"
            placeholder="Dejar vacío para no cambiar"
            isPassword
            autoCapitalize="none"
            value={value}
            onBlur={onBlur}
            onChangeText={onChange}
            error={errors.new_password?.message}
          />
        )}
      />

      <View className="flex-row gap-3">
        <Button
          title="Cancelar"
          variant="secondary"
          className="flex-1"
          disabled={updateMutation.isPending}
          onPress={onCancel}
        />
        <Button
          title="Guardar"
          haptic
          className="flex-1"
          loading={updateMutation.isPending}
          onPress={() => void onSubmit()}
        />
      </View>
    </View>
  );
}

type Props = {
  user: AdminUserItem | null;
  trainer: AdminTrainerItem | null;
  isSelf: boolean;
  onClose: () => void;
  onEditTrainerProfile?: (trainerId: number) => void;
};

export function AdminUserDetailModal({
  user,
  trainer,
  isSelf,
  onClose,
  onEditTrainerProfile,
}: Props) {
  const themeColors = useThemeColors();
  const updateMutation = useUpdateAdminUser();
  const regenerateMutation = useRegenerateTrainerCode();

  const [editing, setEditing] = useState(false);
  const [lastUserId, setLastUserId] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  // Al cambiar de usuario, vuelve siempre a la ficha (modo lectura).
  const currentId = user?.id ?? null;
  if (currentId !== lastUserId) {
    setLastUserId(currentId);
    setEditing(false);
    setCopied(false);
  }

  const handleDelete = () => {
    if (!user || isSelf) return;
    Haptics.selectionAsync().catch(() => undefined);
    Alert.alert(
      'Eliminar cuenta',
      `¿Eliminar a ${user.full_name}? La cuenta dejará de estar disponible en GymLab.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            updateMutation.mutate(
              { id: user.id, payload: { profile_status: 'DELETED' } },
              {
                onSuccess: () => {
                  Haptics.notificationAsync(
                    Haptics.NotificationFeedbackType.Success,
                  ).catch(() => undefined);
                  onClose();
                },
                onError: (err) => {
                  Alert.alert('No se pudo eliminar', extractApiErrorMessage(err));
                },
              },
            );
          },
        },
      ],
    );
  };

  const handleCopy = async (code: string) => {
    await Clipboard.setStringAsync(code);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined,
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleRegenerate = () => {
    if (!trainer) return;
    Haptics.selectionAsync().catch(() => undefined);
    Alert.alert(
      'Regenerar código',
      `¿Generar un nuevo código para ${trainer.full_name}? El anterior dejará de funcionar.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Regenerar',
          style: 'destructive',
          onPress: () => {
            regenerateMutation.mutate(trainer.trainer_id, {
              onSuccess: () => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
                  () => undefined,
                );
              },
              onError: (err) => {
                Alert.alert('Error', extractApiErrorMessage(err));
              },
            });
          },
        },
      ],
    );
  };

  const statusInfo = user ? translateProfileStatus(user.profile_status) : null;
  const inviteCode = trainer?.invite_code ?? user?.trainer_profile?.invite_code ?? null;
  const canDelete = Boolean(user) && !isSelf && user?.profile_status !== 'DELETED';

  const footer =
    user && !editing ? (
      <View className="gap-2.5">
        {isSelf ? (
          <View className="flex-row items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2.5">
            <Lock size={14} color={themeColors.warning} />
            <Text className="flex-1 text-xs font-medium text-primary dark:text-dark-primary">
              No puedes modificar tu propio rol ni suspender tu cuenta
            </Text>
          </View>
        ) : null}
        <View className="flex-row gap-3">
          <Button
            title="Editar"
            variant="secondary"
            className="flex-1"
            onPress={() => {
              Haptics.selectionAsync().catch(() => undefined);
              setEditing(true);
            }}
          />
          {canDelete ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Eliminar cuenta"
              disabled={updateMutation.isPending}
              onPress={handleDelete}
              className="min-h-[56px] flex-1 flex-row items-center justify-center gap-2 rounded-2xl border border-danger/40 bg-danger/10 px-4 active:opacity-80 disabled:opacity-50"
            >
              <Trash2 size={16} color={themeColors.danger} />
              <Text className="text-base font-bold text-danger">Eliminar</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    ) : null;

  return (
    <AdminSheet
      visible={Boolean(user)}
      title={editing ? 'Editar cuenta' : (user?.full_name ?? '')}
      subtitle={user?.email}
      headerLeft={
        user ? (
          <UserAvatar
            size={46}
            avatarId={user.avatar_id}
            firstName={user.first_name}
            lastName={user.last_name}
            fullName={user.full_name}
          />
        ) : null
      }
      onClose={() => {
        if (!updateMutation.isPending) onClose();
      }}
      footer={footer}
    >
      {user && editing ? (
        <EditUserForm
          user={user}
          isSelf={isSelf}
          onCancel={() => setEditing(false)}
          onSaved={() => setEditing(false)}
        />
      ) : null}

      {user && !editing ? (
        <View className="gap-3 pb-1">
          <View className="flex-row flex-wrap items-center gap-2">
            <Badge label={ROLE_TYPE_LABEL[user.role_code]} tone={roleBadgeTone(user.role_code)} />
            {statusInfo ? <Badge label={statusInfo.label} tone={statusInfo.tone} /> : null}
          </View>

          <View>
            <InfoRow label="Registro" value={formatShortDate(user.created_at)} tabular />
            <InfoRow
              label="Último acceso"
              value={user.last_login ? formatRelativeDate(user.last_login) : 'Nunca'}
              tabular
            />

            {user.role_code === 'CLI' && user.client_profile ? (
              <>
                <InfoRow
                  label="Objetivo"
                  value={translateGoalLabel(
                    user.client_profile.goal ?? user.client_profile.primary_goal,
                  )}
                />
                <InfoRow
                  label="Nivel"
                  value={translateLevelLabel(
                    user.client_profile.fitness_level ??
                      user.client_profile.experience_level,
                  )}
                />
                <InfoRow
                  label="Estatura"
                  value={
                    user.client_profile.height_cm != null
                      ? `${user.client_profile.height_cm} cm`
                      : '—'
                  }
                  tabular
                />
              </>
            ) : null}

            {user.role_code === 'TRN' ? (
              <>
                <InfoRow
                  label="Especialidad"
                  value={translateAdminSpecialty(
                    trainer?.specialty ?? user.trainer_profile?.specialty,
                  )}
                />
                <InfoRow
                  label="Experiencia"
                  value={(() => {
                    const years =
                      trainer?.experience_years ?? user.trainer_profile?.experience_years;
                    return years != null ? `${years} ${years === 1 ? 'año' : 'años'}` : '—';
                  })()}
                  tabular
                />
                <InfoRow
                  label="Disponibilidad"
                  value={
                    (trainer?.status ?? user.trainer_profile?.status) === 'BUSY'
                      ? 'Ocupado'
                      : 'Disponible'
                  }
                />
                {trainer ? (
                  <InfoRow
                    label="Alumnos · Planes"
                    value={`${trainer.active_clients_count} alumnos · ${trainer.public_routines_count} planes`}
                    tabular
                  />
                ) : null}
              </>
            ) : null}
          </View>

          {user.role_code === 'TRN' && inviteCode ? (
            <View className="gap-2 rounded-xl border border-border bg-background px-3.5 py-3 dark:border-dark-border dark:bg-dark-background">
              <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                Código de invitación
              </Text>
              <View className="flex-row items-center justify-between gap-2">
                <Text
                  style={{ fontVariant: ['tabular-nums'] }}
                  className="flex-1 text-lg font-bold tracking-widest text-primary dark:text-dark-primary"
                >
                  {inviteCode}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Copiar código"
                  onPress={() => void handleCopy(inviteCode)}
                  className="min-h-[40px] flex-row items-center gap-1.5 rounded-lg border border-border bg-card px-3 active:opacity-75 dark:border-dark-border dark:bg-dark-card"
                >
                  {copied ? (
                    <Check size={14} color={themeColors.success} />
                  ) : (
                    <Copy size={14} color={themeColors.textPrimary} />
                  )}
                  <Text className="text-xs font-semibold text-primary dark:text-dark-primary">
                    {copied ? 'Copiado' : 'Copiar'}
                  </Text>
                </Pressable>
                {trainer ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Regenerar código"
                    disabled={regenerateMutation.isPending}
                    onPress={handleRegenerate}
                    className="min-h-[40px] flex-row items-center gap-1.5 rounded-lg border border-border bg-card px-3 active:opacity-75 disabled:opacity-50 dark:border-dark-border dark:bg-dark-card"
                  >
                    <RefreshCw size={14} color={themeColors.accent} />
                    <Text className="text-xs font-semibold text-accent dark:text-dark-accent">
                      Regenerar
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}

          {user.role_code === 'TRN' && trainer && onEditTrainerProfile ? (
            <Button
              title="Editar perfil de coach"
              variant="ghost"
              onPress={() => onEditTrainerProfile(trainer.trainer_id)}
            />
          ) : null}
        </View>
      ) : null}
    </AdminSheet>
  );
}
