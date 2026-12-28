import { ActivityIndicator, Switch, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Moon, Sun } from 'lucide-react-native';
import { extractApiErrorMessage } from '../api/client';
import { getMyProfileApi } from '../api/profile.api';
import { useAuthStore } from '../store/auth.store';
import { useThemeColors, useThemeStore } from '../store/theme.store';
import {
  ExperienceLevel,
  Gender,
  PrimaryGoal,
  RoleCode,
  TrainerSpecialty,
} from '../types/auth.types';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { ScreenContainer } from './ui/ScreenContainer';

const ROLE_LABELS: Record<RoleCode, string> = {
  CLI: 'Cliente',
  TRN: 'Entrenador',
  ADM: 'Administrador',
};

const GENDER_LABELS: Record<Gender, string> = {
  MALE: 'Masculino',
  FEMALE: 'Femenino',
  OTHER: 'Otro',
};

const GOAL_LABELS: Record<PrimaryGoal, string> = {
  HYPERTROPHY: 'Hipertrofia',
  STRENGTH: 'Fuerza',
  FAT_LOSS: 'Pérdida de grasa',
  HEALTH: 'Salud general',
};

const LEVEL_LABELS: Record<ExperienceLevel, string> = {
  BEGINNER: 'Principiante',
  INTERMEDIATE: 'Intermedio',
  ADVANCED: 'Avanzado',
};

const SPECIALTY_LABELS: Record<TrainerSpecialty, string> = {
  HYPERTROPHY: 'Hipertrofia',
  STRENGTH: 'Fuerza',
  FAT_LOSS: 'Pérdida de grasa',
  HEALTH_AND_REHABILITATION: 'Salud y rehabilitación',
  GENERAL_CONDITIONING: 'Acondicionamiento general',
};

function InfoRow({
  label,
  value,
  tabular = false,
}: {
  label: string;
  value: string;
  tabular?: boolean;
}) {
  return (
    <View className="flex-row items-center justify-between gap-4 border-b border-border py-2.5 last:border-b-0 dark:border-dark-border">
      <Text className="text-sm text-secondary dark:text-dark-secondary">{label}</Text>
      <Text
        className="flex-shrink text-right text-sm font-medium text-primary dark:text-dark-primary"
        style={tabular ? { fontVariant: ['tabular-nums'] } : undefined}
      >
        {value}
      </Text>
    </View>
  );
}

export function ProfileView() {
  const queryClient = useQueryClient();
  const storeUser = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const mode = useThemeStore((state) => state.mode);
  const toggleMode = useThemeStore((state) => state.toggleMode);
  const themeColors = useThemeColors();

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['profile', 'me'],
    queryFn: getMyProfileApi,
    initialData: storeUser ?? undefined,
  });

  const user = data ?? storeUser;

  const handleLogout = async () => {
    queryClient.clear();
    await logout();
    router.replace('/(auth)/welcome');
  };

  return (
    <ScreenContainer scroll>
      <View className="mb-5 gap-1">
        <Text className="text-2xl font-bold text-primary dark:text-dark-primary">Perfil</Text>
        <Text className="text-sm text-secondary dark:text-dark-secondary">
          Información de tu cuenta y preferencias de la aplicación.
        </Text>
      </View>

      {isLoading && !user ? (
        <View className="items-center justify-center py-12">
          <ActivityIndicator size="large" color={themeColors.accent} />
        </View>
      ) : null}

      {isError ? (
        <Card className="mb-4 gap-3 border-danger/40">
          <Text className="text-sm text-danger">{extractApiErrorMessage(error)}</Text>
          <Button
            title="Reintentar"
            variant="secondary"
            loading={isRefetching}
            onPress={() => void refetch()}
          />
        </Card>
      ) : null}

      {user ? (
        <View className="gap-4">
          <Card className="gap-3">
            <View className="flex-row items-start justify-between gap-3">
              <View className="flex-1 gap-0.5">
                <Text className="text-xl font-bold text-primary dark:text-dark-primary">
                  {user.first_name} {user.last_name}
                </Text>
                <Text className="text-sm text-secondary dark:text-dark-secondary">
                  {user.email}
                </Text>
              </View>
              <Badge label={ROLE_LABELS[user.role_code]} tone="accent" />
            </View>

            <View className="mt-1">
              {user.birth_date ? (
                <InfoRow
                  label="Fecha de nacimiento"
                  value={user.birth_date.slice(0, 10)}
                  tabular
                />
              ) : null}
              {user.gender ? (
                <InfoRow label="Género" value={GENDER_LABELS[user.gender]} />
              ) : null}
            </View>
          </Card>

          {user.client_profile ? (
            <Card className="gap-2">
              <Text className="text-base font-semibold text-primary dark:text-dark-primary">
                Perfil de entrenamiento
              </Text>
              <View>
                {user.client_profile.height != null ? (
                  <InfoRow label="Estatura" value={`${user.client_profile.height} cm`} tabular />
                ) : null}
                {user.client_profile.initial_body_fat_percentage != null ? (
                  <InfoRow
                    label="Grasa corporal inicial"
                    value={`${user.client_profile.initial_body_fat_percentage}%`}
                    tabular
                  />
                ) : null}
                <InfoRow
                  label="Objetivo principal"
                  value={GOAL_LABELS[user.client_profile.primary_goal]}
                />
                <InfoRow
                  label="Nivel de experiencia"
                  value={LEVEL_LABELS[user.client_profile.experience_level]}
                />
                {user.client_profile.medical_condition ? (
                  <InfoRow
                    label="Condición médica"
                    value={user.client_profile.medical_condition}
                  />
                ) : null}
              </View>
            </Card>
          ) : null}

          {user.trainer_profile ? (
            <Card className="gap-2">
              <Text className="text-base font-semibold text-primary dark:text-dark-primary">
                Perfil profesional
              </Text>
              <View>
                <InfoRow
                  label="Especialidad"
                  value={
                    SPECIALTY_LABELS[user.trainer_profile.specialty as TrainerSpecialty] ??
                    user.trainer_profile.specialty
                  }
                />
                {user.trainer_profile.years_experience != null ? (
                  <InfoRow
                    label="Experiencia"
                    value={`${user.trainer_profile.years_experience} años`}
                    tabular
                  />
                ) : null}
                {user.trainer_profile.phone ? (
                  <InfoRow label="Teléfono" value={user.trainer_profile.phone} tabular />
                ) : null}
                {user.trainer_profile.invite_code ? (
                  <InfoRow
                    label="Código de invitación"
                    value={user.trainer_profile.invite_code}
                    tabular
                  />
                ) : null}
                {user.trainer_profile.biography ? (
                  <View className="pt-2.5">
                    <Text className="mb-1 text-sm text-secondary dark:text-dark-secondary">
                      Biografía
                    </Text>
                    <Text className="text-sm text-primary dark:text-dark-primary">
                      {user.trainer_profile.biography}
                    </Text>
                  </View>
                ) : null}
              </View>
            </Card>
          ) : null}

          <Card>
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1 flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-lg bg-background dark:bg-dark-background">
                  {mode === 'dark' ? (
                    <Moon size={18} color={themeColors.accent} />
                  ) : (
                    <Sun size={18} color={themeColors.accent} />
                  )}
                </View>
                <View className="flex-1">
                  <Text className="text-base font-semibold text-primary dark:text-dark-primary">
                    Tema oscuro
                  </Text>
                  <Text className="text-xs text-secondary dark:text-dark-secondary">
                    {mode === 'dark' ? 'Modo oscuro activado' : 'Modo claro activado'}
                  </Text>
                </View>
              </View>
              <Switch
                value={mode === 'dark'}
                onValueChange={toggleMode}
                trackColor={{ false: themeColors.border, true: themeColors.accent }}
                thumbColor="#FFFFFF"
              />
            </View>
          </Card>

          <Button
            title="Cerrar sesión"
            variant="danger"
            onPress={() => void handleLogout()}
          />
        </View>
      ) : null}
    </ScreenContainer>
  );
}
