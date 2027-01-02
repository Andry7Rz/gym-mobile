import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react-native';
import {
  AdminUserItem,
  ProfileStatus,
  translateProfileStatus,
  useAdminTrainers,
  useAdminUsers,
} from '../../api/admin.api';
import { extractApiErrorMessage } from '../../api/client';
import { useAuthStore } from '../../store/auth.store';
import { useThemeColors } from '../../store/theme.store';
import { RoleCode } from '../../types/auth.types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { UserAvatar } from '../ui/UserAvatar';
import { AdminUserDetailModal } from './AdminUserDetailModal';
import { EditAdminTrainerModal } from './EditAdminTrainerModal';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

const ROLE_FILTER_CHIPS: readonly { value: RoleCode | ''; label: string }[] = [
  { value: '', label: 'Todos' },
  { value: 'CLI', label: 'Clientes' },
  { value: 'TRN', label: 'Coaches' },
  { value: 'ADM', label: 'Admins' },
] as const;

const STATUS_FILTER_CHIPS: readonly { value: ProfileStatus | ''; label: string }[] = [
  { value: '', label: 'Todos' },
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'INACTIVE', label: 'Inactivos' },
  { value: 'DELETED', label: 'Eliminados' },
] as const;

function roleBadgeTone(role: RoleCode): 'accent' | 'warning' | 'neutral' {
  if (role === 'ADM') return 'warning';
  if (role === 'TRN') return 'accent';
  return 'neutral';
}

type Props = {
  initialStatus?: ProfileStatus | '';
  initialSearch?: string;
  focusUserId?: number | null;
  paramsKey?: string;
};

export function AdminUsersTab({
  initialStatus = '',
  initialSearch = '',
  focusUserId = null,
  paramsKey = '',
}: Props) {
  const themeColors = useThemeColors();
  const currentUser = useAuthStore((s) => s.user);

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [roleFilter, setRoleFilter] = useState<RoleCode | ''>('');
  const [statusFilter, setStatusFilter] = useState<ProfileStatus | ''>(initialStatus);
  const [page, setPage] = useState(1);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [editingTrainerId, setEditingTrainerId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Parámetros de ruta nuevos (desde el Panel) → reinicia filtros y enfoque.
  const [appliedKey, setAppliedKey] = useState(paramsKey);
  const [handledFocusKey, setHandledFocusKey] = useState<string | null>(null);
  if (paramsKey !== appliedKey) {
    setAppliedKey(paramsKey);
    setStatusFilter(initialStatus);
    setSearchInput(initialSearch);
    setDebouncedSearch(initialSearch);
    setRoleFilter('');
    setPage(1);
    setHandledFocusKey(null);
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const usersQuery = useAdminUsers({
    search: debouncedSearch,
    role: roleFilter,
    status: statusFilter,
    page,
    limit: 20,
  });
  const trainersQuery = useAdminTrainers();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await usersQuery.refetch();
    setRefreshing(false);
  }, [usersQuery]);

  const rawUsers = usersQuery.data?.users;
  const users = useMemo(() => {
    const list = rawUsers ?? [];
    // Con el filtro en "Todos" se ocultan las cuentas eliminadas.
    return statusFilter === '' ? list.filter((u) => u.profile_status !== 'DELETED') : list;
  }, [rawUsers, statusFilter]);

  const total = usersQuery.data?.total ?? 0;
  const currentPage = usersQuery.data?.page ?? page;
  const totalPages = usersQuery.data?.total_pages ?? 1;

  // Abre la ficha del usuario enfocado desde el Panel cuando aparece en la lista.
  if (focusUserId != null && handledFocusKey !== paramsKey) {
    const found = users.find((u) => u.id === focusUserId);
    if (found) {
      setHandledFocusKey(paramsKey);
      setSelectedUserId(found.id);
    }
  }

  const selectedUser: AdminUserItem | null =
    users.find((u) => u.id === selectedUserId) ?? null;
  const allTrainers = trainersQuery.data?.trainers;
  const selectedTrainer =
    selectedUser && selectedUser.role_code === 'TRN'
      ? ((allTrainers ?? []).find(
          (t) => t.trainer_id === selectedUser.id || t.email === selectedUser.email,
        ) ?? null)
      : null;
  const editingTrainer =
    editingTrainerId != null
      ? ((allTrainers ?? []).find((t) => t.trainer_id === editingTrainerId) ?? null)
      : null;

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="gap-4 pb-8"
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void onRefresh()}
          tintColor={themeColors.accent}
          colors={[themeColors.accent]}
        />
      }
    >
      {/* Buscador */}
      <View className="min-h-[48px] flex-row items-center gap-2.5 rounded-2xl border border-border bg-card px-3.5 dark:border-dark-border dark:bg-dark-card">
        <Search size={18} color={themeColors.textSecondary} />
        <TextInput
          value={searchInput}
          onChangeText={setSearchInput}
          placeholder="Buscar por nombre o correo..."
          placeholderTextColor={themeColors.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          className="min-h-[48px] flex-1 text-sm text-primary dark:text-dark-primary"
        />
        {searchInput.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Limpiar búsqueda"
            onPress={() => setSearchInput('')}
            className="h-8 w-8 items-center justify-center rounded-full active:opacity-70"
          >
            <X size={16} color={themeColors.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      {/* Chips de filtros (Rol + Estado) */}
      <View className="gap-2.5">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-2">
            {ROLE_FILTER_CHIPS.map((chip) => {
              const active = roleFilter === chip.value;
              return (
                <Pressable
                  key={`role-${chip.value || 'all'}`}
                  accessibilityRole="button"
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => undefined);
                    setRoleFilter(chip.value);
                    setPage(1);
                  }}
                  className={`min-h-[38px] items-center justify-center rounded-full border px-3.5 py-1.5 ${
                    active
                      ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
                      : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      active ? 'text-white' : 'text-secondary dark:text-dark-secondary'
                    }`}
                  >
                    {chip.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row items-center gap-2">
            {STATUS_FILTER_CHIPS.map((chip) => {
              const active = statusFilter === chip.value;
              return (
                <Pressable
                  key={`status-${chip.value || 'all'}`}
                  accessibilityRole="button"
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => undefined);
                    setStatusFilter(chip.value);
                    setPage(1);
                  }}
                  className={`min-h-[34px] items-center justify-center rounded-full border px-3 py-1 ${
                    active
                      ? 'border-accent/50 bg-accent/10 dark:border-dark-accent/50 dark:bg-dark-accent/15'
                      : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      active
                        ? 'text-accent dark:text-dark-accent'
                        : 'text-secondary dark:text-dark-secondary'
                    }`}
                  >
                    {chip.label}
                  </Text>
                </Pressable>
              );
            })}
            <Text
              style={TAB_NUM}
              className="ml-1 text-xs font-medium text-secondary dark:text-dark-secondary"
            >
              {statusFilter === '' ? users.length : total}{' '}
              {(statusFilter === '' ? users.length : total) === 1 ? 'cuenta' : 'cuentas'}
            </Text>
          </View>
        </ScrollView>
      </View>

      {usersQuery.isLoading && users.length === 0 ? (
        <View className="items-center justify-center py-12">
          <ActivityIndicator size="large" color={themeColors.accent} />
        </View>
      ) : usersQuery.isError ? (
        <Card className="gap-3 border-danger/40">
          <Text className="text-sm text-danger">
            {extractApiErrorMessage(usersQuery.error)}
          </Text>
          <Button
            title="Reintentar"
            variant="secondary"
            onPress={() => void usersQuery.refetch()}
          />
        </Card>
      ) : users.length === 0 ? (
        <Card className="items-center gap-1.5 py-8">
          <Text className="text-sm font-bold text-primary dark:text-dark-primary">
            Sin resultados
          </Text>
          <Text className="text-center text-xs text-secondary dark:text-dark-secondary">
            No encontramos cuentas que coincidan con estos filtros.
          </Text>
        </Card>
      ) : (
        <View className="gap-2.5">
          {users.map((item) => {
            const statusInfo = translateProfileStatus(item.profile_status);
            const isSelf =
              currentUser != null && Number(currentUser.id) === Number(item.id);

            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() => {
                  Haptics.selectionAsync().catch(() => undefined);
                  setSelectedUserId(item.id);
                }}
                className="rounded-2xl border border-border bg-card p-3.5 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
              >
                <View className="flex-row items-center gap-3">
                  <UserAvatar
                    size={44}
                    avatarId={item.avatar_id}
                    firstName={item.first_name}
                    lastName={item.last_name}
                    fullName={item.full_name}
                  />
                  <View className="flex-1 gap-0.5">
                    <View className="flex-row items-center gap-1.5">
                      <Text
                        numberOfLines={1}
                        className="shrink text-sm font-bold text-primary dark:text-dark-primary"
                      >
                        {item.full_name}
                      </Text>
                      {isSelf ? (
                        <Text className="text-[11px] font-semibold text-accent dark:text-dark-accent">
                          (Tú)
                        </Text>
                      ) : null}
                    </View>
                    <Text
                      numberOfLines={1}
                      className="text-xs text-secondary dark:text-dark-secondary"
                    >
                      {item.email}
                    </Text>
                  </View>
                  <View className="items-end gap-1">
                    <Badge label={item.role_code} tone={roleBadgeTone(item.role_code)} />
                    <Badge label={statusInfo.label} tone={statusInfo.tone} />
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      {totalPages > 1 ? (
        <View className="flex-row items-center justify-between gap-3 pt-1">
          <Pressable
            accessibilityRole="button"
            disabled={currentPage <= 1 || usersQuery.isFetching}
            onPress={() => {
              Haptics.selectionAsync().catch(() => undefined);
              setPage((prev) => Math.max(1, prev - 1));
            }}
            className="min-h-[44px] flex-row items-center gap-1 rounded-xl border border-border bg-card px-3.5 disabled:opacity-40 dark:border-dark-border dark:bg-dark-card"
          >
            <ChevronLeft size={16} color={themeColors.textPrimary} />
            <Text className="text-xs font-semibold text-primary dark:text-dark-primary">
              Anterior
            </Text>
          </Pressable>

          <Text
            style={TAB_NUM}
            className="text-xs font-semibold text-secondary dark:text-dark-secondary"
          >
            Página {currentPage} de {totalPages}
          </Text>

          <Pressable
            accessibilityRole="button"
            disabled={currentPage >= totalPages || usersQuery.isFetching}
            onPress={() => {
              Haptics.selectionAsync().catch(() => undefined);
              setPage((prev) => Math.min(totalPages, prev + 1));
            }}
            className="min-h-[44px] flex-row items-center gap-1 rounded-xl border border-border bg-card px-3.5 disabled:opacity-40 dark:border-dark-border dark:bg-dark-card"
          >
            <Text className="text-xs font-semibold text-primary dark:text-dark-primary">
              Siguiente
            </Text>
            <ChevronRight size={16} color={themeColors.textPrimary} />
          </Pressable>
        </View>
      ) : null}

      <AdminUserDetailModal
        user={selectedUser}
        trainer={selectedTrainer}
        isSelf={
          selectedUser != null &&
          currentUser != null &&
          Number(currentUser.id) === Number(selectedUser.id)
        }
        onClose={() => setSelectedUserId(null)}
        onEditTrainerProfile={(trainerId) => {
          setSelectedUserId(null);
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
