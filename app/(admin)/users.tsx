import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Plus } from 'lucide-react-native';
import { ProfileStatus } from '../../src/api/admin.api';
import { AdminLinksTab } from '../../src/components/admin/AdminLinksTab';
import { AdminTrainersTab } from '../../src/components/admin/AdminTrainersTab';
import { AdminUsersTab } from '../../src/components/admin/AdminUsersTab';
import { CreateAdminUserModal } from '../../src/components/admin/CreateAdminUserModal';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { HeaderCornerActions } from '../../src/components/ui/UserAvatar';

type ManagementSegment = 'accounts' | 'trainers' | 'links';

const SEGMENTS: readonly { key: ManagementSegment; label: string }[] = [
  { key: 'accounts', label: 'Cuentas' },
  { key: 'trainers', label: 'Coaches' },
  { key: 'links', label: 'Vínculos' },
] as const;

export default function AdminUsersScreen() {
  const params = useLocalSearchParams<{
    tab?: string;
    status?: string;
    userId?: string;
    search?: string;
    t?: string;
  }>();

  const paramTab: ManagementSegment | null =
    params.tab === 'accounts' || params.tab === 'trainers' || params.tab === 'links'
      ? params.tab
      : null;
  const paramStatus: ProfileStatus | '' =
    params.status === 'ACTIVE' ||
    params.status === 'INACTIVE' ||
    params.status === 'DELETED'
      ? params.status
      : '';
  const paramSearch = typeof params.search === 'string' ? params.search : '';
  const paramUserId =
    typeof params.userId === 'string' && params.userId.length > 0
      ? Number(params.userId)
      : null;
  const focusUserId =
    paramUserId != null && Number.isFinite(paramUserId) ? paramUserId : null;
  const paramsKey = `${paramTab ?? ''}|${paramStatus}|${paramSearch}|${focusUserId ?? ''}|${params.t ?? ''}`;

  const [appliedKey, setAppliedKey] = useState(paramsKey);
  const [activeSegment, setActiveSegment] = useState<ManagementSegment>(
    paramTab ?? 'accounts',
  );
  const [createModalOpen, setCreateModalOpen] = useState(false);

  if (paramsKey !== appliedKey) {
    setAppliedKey(paramsKey);
    if (paramTab) setActiveSegment(paramTab);
  }

  return (
    <ScreenContainer className="gap-4 pb-0">
      {/* Cabecera */}
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-[26px] font-bold tracking-tight text-primary dark:text-dark-primary">
          Gestión
        </Text>

        <View className="flex-row items-center gap-2.5">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Crear nuevo usuario"
            onPress={() => {
              Haptics.selectionAsync().catch(() => undefined);
              setCreateModalOpen(true);
            }}
            className="min-h-[42px] flex-row items-center gap-1.5 rounded-xl bg-accent px-3.5 active:opacity-85 dark:bg-dark-accent"
          >
            <Plus size={16} color="#FFFFFF" strokeWidth={2.5} />
            <Text className="text-xs font-bold text-white">Nuevo</Text>
          </Pressable>
          <HeaderCornerActions
            profileHref="/(admin)/profile"
            settingsHref="/(admin)/settings"
          />
        </View>
      </View>

      {/* Control segmentado de 3 vistas */}
      <View className="flex-row rounded-2xl border border-border bg-card p-1 dark:border-dark-border dark:bg-dark-card">
        {SEGMENTS.map((segment) => {
          const isActive = activeSegment === segment.key;
          return (
            <Pressable
              key={segment.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                setActiveSegment(segment.key);
              }}
              className={`min-h-[42px] flex-1 items-center justify-center rounded-xl px-2 ${
                isActive ? 'bg-accent dark:bg-dark-accent' : 'bg-transparent'
              }`}
            >
              <Text
                className={`text-xs font-bold ${
                  isActive ? 'text-white' : 'text-secondary dark:text-dark-secondary'
                }`}
              >
                {segment.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View className="flex-1">
        {activeSegment === 'accounts' ? (
          <AdminUsersTab
            initialStatus={paramStatus}
            initialSearch={paramSearch}
            focusUserId={focusUserId}
            paramsKey={paramsKey}
          />
        ) : activeSegment === 'trainers' ? (
          <AdminTrainersTab />
        ) : (
          <AdminLinksTab />
        )}
      </View>

      <CreateAdminUserModal
        visible={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />
    </ScreenContainer>
  );
}
