import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronRight } from 'lucide-react-native';
import {
  AdminTrainerItem,
  AdminUserItem,
  translateAdminSpecialty,
  useAdminTrainers,
} from '../../api/admin.api';
import { extractApiErrorMessage } from '../../api/client';
import { useAuthStore } from '../../store/auth.store';
import { useThemeColors } from '../../store/theme.store';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { UserAvatar } from '../ui/UserAvatar';
import { AdminUserDetailModal } from './AdminUserDetailModal';
import { EditAdminTrainerModal } from './EditAdminTrainerModal';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

/** Construye la ficha de usuario a partir del coach (el trainer_id es el id de usuario). */
function userFromTrainer(trainer: AdminTrainerItem): AdminUserItem {
  return {
    id: trainer.trainer_id,
    first_name: trainer.first_name,
    last_name: trainer.last_name,
    full_name: trainer.full_name,
    email: trainer.email,
    role_code: 'TRN',
    avatar_id: trainer.avatar_id,
    profile_status: trainer.profile_status,
    created_at: null,
    last_login: null,
    trainer_profile: {
      specialty: trainer.specialty,
      bio: trainer.bio,
      experience_years: trainer.experience_years,
      status: trainer.status,
      invite_code: trainer.invite_code,
    },
    client_profile: null,
  };
}

export function AdminTrainersTab() {
  const themeColors = useThemeColors();
  const currentUser = useAuthStore((s) => s.user);
  const trainersQuery = useAdminTrainers();

  const [selectedTrainerId, setSelectedTrainerId] = useState<number | null>(null);
  const [editingTrainerId, setEditingTrainerId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await trainersQuery.refetch();
    setRefreshing(false);
  }, [trainersQuery]);

  const trainers = trainersQuery.data?.trainers ?? [];
  const selectedTrainer = trainers.find((t) => t.trainer_id === selectedTrainerId) ?? null;
  const editingTrainer = trainers.find((t) => t.trainer_id === editingTrainerId) ?? null;

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="gap-3 pb-8"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void onRefresh()}
          tintColor={themeColors.accent}
          colors={[themeColors.accent]}
        />
      }
    >
      {trainersQuery.isLoading && trainers.length === 0 ? (
        <View className="items-center justify-center py-12">
          <ActivityIndicator size="large" color={themeColors.accent} />
        </View>
      ) : trainersQuery.isError ? (
        <Card className="gap-3 border-danger/40">
          <Text className="text-sm text-danger">
            {extractApiErrorMessage(trainersQuery.error)}
          </Text>
          <Button
            title="Reintentar"
            variant="secondary"
            onPress={() => void trainersQuery.refetch()}
          />
        </Card>
      ) : trainers.length === 0 ? (
        <Card className="items-center gap-1.5 py-8">
          <Text className="text-sm font-bold text-primary dark:text-dark-primary">
            Sin entrenadores registrados
          </Text>
          <Text className="text-center text-xs text-secondary dark:text-dark-secondary">
            Crea una cuenta con rol Coach usando el botón + Nuevo.
          </Text>
        </Card>
      ) : (
        trainers.map((trainer) => {
          const isAvailable = trainer.status === 'AVAILABLE';

          return (
            <Pressable
              key={trainer.trainer_id}
              accessibilityRole="button"
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                setSelectedTrainerId(trainer.trainer_id);
              }}
              className="gap-3 rounded-2xl border border-border bg-card p-4 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
            >
              <View className="flex-row items-center gap-3">
                <UserAvatar
                  size={44}
                  avatarId={trainer.avatar_id}
                  firstName={trainer.first_name}
                  lastName={trainer.last_name}
                  fullName={trainer.full_name}
                />
                <View className="flex-1 gap-0.5">
                  <Text
                    numberOfLines={1}
                    className="text-base font-bold text-primary dark:text-dark-primary"
                  >
                    {trainer.full_name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="text-xs font-medium text-secondary dark:text-dark-secondary"
                  >
                    {translateAdminSpecialty(trainer.specialty)}
                  </Text>
                </View>
                <View className="items-end gap-1.5">
                  <Badge
                    label={isAvailable ? 'Disponible' : 'Ocupado'}
                    tone={isAvailable ? 'success' : 'warning'}
                  />
                </View>
                <ChevronRight size={18} color={themeColors.textSecondary} />
              </View>

              <View className="rounded-xl bg-background px-3 py-2.5 dark:bg-dark-background">
                <Text
                  style={TAB_NUM}
                  className="text-xs font-semibold leading-5 text-secondary dark:text-dark-secondary"
                >
                  {trainer.active_clients_count} alumnos · {trainer.public_routines_count}{' '}
                  públicos · {trainer.total_public_saves} guardados ·{' '}
                  {trainer.reviewed_sessions_count} revisiones
                </Text>
              </View>
            </Pressable>
          );
        })
      )}

      <AdminUserDetailModal
        user={selectedTrainer ? userFromTrainer(selectedTrainer) : null}
        trainer={selectedTrainer}
        isSelf={
          selectedTrainer != null &&
          currentUser != null &&
          Number(currentUser.id) === selectedTrainer.trainer_id
        }
        onClose={() => setSelectedTrainerId(null)}
        onEditTrainerProfile={(trainerId) => {
          setSelectedTrainerId(null);
          setEditingTrainerId(trainerId);
        }}
      />

      {editingTrainer ? (
        <EditAdminTrainerModal
          trainer={editingTrainer}
          onClose={() => setEditingTrainerId(null)}
        />
      ) : null}
    </ScrollView>
  );
}
