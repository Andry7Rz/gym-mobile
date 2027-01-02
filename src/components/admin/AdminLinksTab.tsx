import { ReactNode, useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Check, ChevronDown, ChevronUp, Plus, Search, Unlink } from 'lucide-react-native';
import {
  AdminLinkItem,
  AdminLinkParty,
  RelationshipStatus,
  formatRelativeDate,
  formatShortDate,
  translateAdminSpecialty,
  translateGoalLabel,
  translateRelationshipStatus,
  useAdminLinks,
  useAdminTrainers,
  useAdminUsers,
  useDeleteAdminLink,
  useUpsertAdminLink,
} from '../../api/admin.api';
import { extractApiErrorMessage } from '../../api/client';
import { useThemeColors } from '../../store/theme.store';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { UserAvatar } from '../ui/UserAvatar';
import { AdminSheet, InfoRow } from './AdminSheet';

const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

const LINK_FILTER_CHIPS: readonly { value: RelationshipStatus | ''; label: string }[] = [
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'PENDING', label: 'Pendientes' },
  { value: '', label: 'Todos' },
] as const;

type TrainerGroup = {
  trainerId: number;
  trainer: AdminLinkParty;
  links: AdminLinkItem[];
};

// ─── Modal vincular / reasignar ──────────────────────────────────────────────

type UpsertModalProps = {
  presetClientId?: number | null;
  onClose: () => void;
};

/** Montar solo cuando esté abierto: el cliente preseleccionado sale de las props. */
function UpsertAdminLinkModal({ presetClientId = null, onClose }: UpsertModalProps) {
  const themeColors = useThemeColors();
  const trainersQuery = useAdminTrainers();
  const clientsQuery = useAdminUsers({ role: 'CLI', limit: 100 });
  const upsertMutation = useUpsertAdminLink();

  const [selectedTrainerId, setSelectedTrainerId] = useState<number | null>(null);
  const [selectedClientId, setSelectedClientId] = useState<number | null>(presetClientId);
  const [trainerQuery, setTrainerQuery] = useState('');
  const [clientQuery, setClientQuery] = useState('');
  const [serverError, setServerError] = useState<string | null>(null);

  const trainers = useMemo(() => {
    const list = trainersQuery.data?.trainers ?? [];
    const q = trainerQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (t) => t.full_name.toLowerCase().includes(q) || t.email.toLowerCase().includes(q),
    );
  }, [trainersQuery.data?.trainers, trainerQuery]);

  const clients = useMemo(() => {
    const list = clientsQuery.data?.users ?? [];
    const q = clientQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) => c.full_name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q),
    );
  }, [clientsQuery.data?.users, clientQuery]);

  const handleClose = () => {
    if (!upsertMutation.isPending) onClose();
  };

  const handleSubmit = () => {
    if (!selectedTrainerId || !selectedClientId) {
      setServerError('Selecciona un entrenador y un cliente para crear el vínculo.');
      return;
    }

    setServerError(null);
    upsertMutation.mutate(
      { trainer_id: selectedTrainerId, client_id: selectedClientId, status: 'ACTIVE' },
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
  };

  return (
    <AdminSheet
      visible
      title={presetClientId ? 'Reasignar a otro coach' : 'Vincular / Reasignar'}
      subtitle="Activa directamente una relación Coach ↔ Cliente."
      onClose={handleClose}
    >
      {serverError ? (
        <View className="mb-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
          <Text className="text-xs font-medium text-danger">{serverError}</Text>
        </View>
      ) : null}

      <View className="gap-5 pb-2">
        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
            1. Selecciona un coach
          </Text>
          <View className="min-h-[44px] flex-row items-center gap-2 rounded-xl border border-border bg-background px-3 dark:border-dark-border dark:bg-dark-background">
            <Search size={15} color={themeColors.textSecondary} />
            <TextInput
              value={trainerQuery}
              onChangeText={setTrainerQuery}
              placeholder="Filtrar coaches..."
              placeholderTextColor={themeColors.textSecondary}
              className="min-h-[44px] flex-1 text-xs text-primary dark:text-dark-primary"
            />
          </View>

          {trainersQuery.isLoading ? (
            <ActivityIndicator size="small" color={themeColors.accent} />
          ) : trainers.length === 0 ? (
            <Text className="py-2 text-xs text-secondary dark:text-dark-secondary">
              Sin coaches disponibles.
            </Text>
          ) : (
            <View className="gap-2">
              {trainers.map((t) => {
                const active = selectedTrainerId === t.trainer_id;
                return (
                  <Pressable
                    key={t.trainer_id}
                    accessibilityRole="button"
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => undefined);
                      setSelectedTrainerId(t.trainer_id);
                    }}
                    className={`flex-row items-center gap-3 rounded-xl border px-3 py-2.5 ${
                      active
                        ? 'border-accent bg-accent/10 dark:border-dark-accent dark:bg-dark-accent/15'
                        : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
                    }`}
                  >
                    <UserAvatar
                      size={34}
                      avatarId={t.avatar_id}
                      firstName={t.first_name}
                      lastName={t.last_name}
                      fullName={t.full_name}
                    />
                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        className="text-sm font-semibold text-primary dark:text-dark-primary"
                      >
                        {t.full_name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        className="text-[11px] text-secondary dark:text-dark-secondary"
                      >
                        {translateAdminSpecialty(t.specialty)}
                      </Text>
                    </View>
                    {active ? <Check size={16} color={themeColors.accent} /> : null}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        <View className="gap-2">
          <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
            2. Selecciona un cliente
          </Text>
          <View className="min-h-[44px] flex-row items-center gap-2 rounded-xl border border-border bg-background px-3 dark:border-dark-border dark:bg-dark-background">
            <Search size={15} color={themeColors.textSecondary} />
            <TextInput
              value={clientQuery}
              onChangeText={setClientQuery}
              placeholder="Filtrar clientes..."
              placeholderTextColor={themeColors.textSecondary}
              className="min-h-[44px] flex-1 text-xs text-primary dark:text-dark-primary"
            />
          </View>

          {clientsQuery.isLoading ? (
            <ActivityIndicator size="small" color={themeColors.accent} />
          ) : clients.length === 0 ? (
            <Text className="py-2 text-xs text-secondary dark:text-dark-secondary">
              Sin clientes encontrados.
            </Text>
          ) : (
            <View className="gap-2">
              {clients.map((c) => {
                const active = selectedClientId === c.id;
                return (
                  <Pressable
                    key={c.id}
                    accessibilityRole="button"
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => undefined);
                      setSelectedClientId(c.id);
                    }}
                    className={`flex-row items-center gap-3 rounded-xl border px-3 py-2.5 ${
                      active
                        ? 'border-accent bg-accent/10 dark:border-dark-accent dark:bg-dark-accent/15'
                        : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
                    }`}
                  >
                    <UserAvatar
                      size={34}
                      avatarId={c.avatar_id}
                      firstName={c.first_name}
                      lastName={c.last_name}
                      fullName={c.full_name}
                    />
                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        className="text-sm font-semibold text-primary dark:text-dark-primary"
                      >
                        {c.full_name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        className="text-[11px] text-secondary dark:text-dark-secondary"
                      >
                        {c.email}
                      </Text>
                    </View>
                    {active ? <Check size={16} color={themeColors.accent} /> : null}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        <Button
          title="Activar vínculo"
          haptic
          disabled={!selectedTrainerId || !selectedClientId}
          loading={upsertMutation.isPending}
          onPress={handleSubmit}
        />
      </View>
    </AdminSheet>
  );
}

// ─── Nodos del árbol ─────────────────────────────────────────────────────────

function Branch({
  isLast,
  children,
}: {
  isLast: boolean;
  children: ReactNode;
}) {
  const themeColors = useThemeColors();
  const lineStyle = { backgroundColor: themeColors.textSecondary, opacity: 0.35 };

  return (
    <View className="flex-row items-stretch">
      <View style={{ width: 28 }}>
        {/* Línea vertical */}
        <View
          style={[
            lineStyle,
            {
              position: 'absolute',
              left: 13,
              top: 0,
              bottom: isLast ? '50%' : 0,
              width: 2,
            },
          ]}
        />
        {/* Conector horizontal ├ / └ */}
        <View
          style={[
            lineStyle,
            { position: 'absolute', left: 13, top: '50%', width: 15, height: 2 },
          ]}
        />
      </View>
      <View className="flex-1 py-1">{children}</View>
    </View>
  );
}

type LinkedClientModalProps = {
  link: AdminLinkItem;
  email: string;
  goal: string | null;
  busy: boolean;
  onReassign: () => void;
  onUnlink: () => void;
  onClose: () => void;
};

function LinkedClientModal({
  link,
  email,
  goal,
  busy,
  onReassign,
  onUnlink,
  onClose,
}: LinkedClientModalProps) {
  const themeColors = useThemeColors();
  const statusInfo = translateRelationshipStatus(link.status);
  const canUnlink = link.status === 'ACTIVE' || link.status === 'PENDING';

  return (
    <AdminSheet
      visible
      title={link.client.full_name}
      subtitle={`Coach: ${link.trainer.full_name}`}
      headerLeft={
        <UserAvatar
          size={46}
          avatarId={link.client.avatar_id}
          firstName={link.client.first_name}
          lastName={link.client.last_name}
          fullName={link.client.full_name}
        />
      }
      onClose={onClose}
      footer={
        <View className="gap-2.5">
          <Button
            title="Reasignar a otro coach"
            variant="secondary"
            disabled={busy}
            onPress={onReassign}
          />
          {canUnlink ? (
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={onUnlink}
              className="min-h-[56px] flex-row items-center justify-center gap-2 rounded-2xl border border-danger/40 bg-danger/10 px-4 active:opacity-80 disabled:opacity-50"
            >
              {busy ? (
                <ActivityIndicator size="small" color={themeColors.danger} />
              ) : (
                <Unlink size={16} color={themeColors.danger} />
              )}
              <Text className="text-base font-bold text-danger">
                {link.status === 'PENDING' ? 'Cancelar solicitud' : 'Desvincular'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      }
    >
      <View className="gap-3">
        <View className="flex-row flex-wrap items-center gap-2">
          <Badge label="Cliente" tone="neutral" />
          <Badge label={statusInfo.label} tone={statusInfo.tone} />
        </View>
        <View>
          <InfoRow label="Correo" value={email || link.client.email || '—'} />
          <InfoRow label="Objetivo" value={goal ? translateGoalLabel(goal) : 'Sin definir'} />
          <InfoRow label="Vinculado" value={formatShortDate(link.assigned_at)} tabular />
        </View>
      </View>
    </AdminSheet>
  );
}

// ─── Pestaña Vínculos ────────────────────────────────────────────────────────

export function AdminLinksTab() {
  const themeColors = useThemeColors();
  const [statusFilter, setStatusFilter] = useState<RelationshipStatus | ''>('ACTIVE');
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [reassignClientId, setReassignClientId] = useState<number | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const linksQuery = useAdminLinks({ status: statusFilter });
  const clientsQuery = useAdminUsers({ role: 'CLI', limit: 100 });
  const deleteMutation = useDeleteAdminLink();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await linksQuery.refetch();
    setRefreshing(false);
  }, [linksQuery]);

  const rawLinks = linksQuery.data?.links;
  const groups = useMemo<TrainerGroup[]>(() => {
    const map = new Map<number, TrainerGroup>();
    for (const link of rawLinks ?? []) {
      const existing = map.get(link.trainer_id);
      if (existing) {
        existing.links.push(link);
      } else {
        map.set(link.trainer_id, {
          trainerId: link.trainer_id,
          trainer: link.trainer,
          links: [link],
        });
      }
    }
    return [...map.values()].sort((a, b) =>
      a.trainer.full_name.localeCompare(b.trainer.full_name, 'es'),
    );
  }, [rawLinks]);

  const linkKey = (l: AdminLinkItem) => `${l.trainer_id}-${l.client_id}`;
  const selectedLink = (rawLinks ?? []).find((l) => linkKey(l) === selectedKey) ?? null;
  const selectedClient = selectedLink
    ? ((clientsQuery.data?.users ?? []).find((u) => u.id === selectedLink.client_id) ?? null)
    : null;

  const handleUnlink = (link: AdminLinkItem) => {
    const isPending = link.status === 'PENDING';
    Haptics.selectionAsync().catch(() => undefined);
    Alert.alert(
      isPending ? 'Cancelar solicitud' : 'Desvincular relación',
      `¿Seguro que deseas ${
        isPending ? 'cancelar la solicitud' : 'desvincular la relación'
      } entre ${link.trainer.full_name} y ${link.client.full_name}?`,
      [
        { text: 'Volver', style: 'cancel' },
        {
          text: isPending ? 'Cancelar solicitud' : 'Desvincular',
          style: 'destructive',
          onPress: () => {
            setBusyKey(linkKey(link));
            deleteMutation.mutate(
              { trainerId: link.trainer_id, clientId: link.client_id },
              {
                onSuccess: () => {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
                    () => undefined,
                  );
                  setSelectedKey(null);
                },
                onError: (err) => {
                  Alert.alert('Error', extractApiErrorMessage(err));
                },
                onSettled: () => setBusyKey(null),
              },
            );
          },
        },
      ],
    );
  };

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="gap-4 pb-8"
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
      <View className="gap-3">
        <View className="flex-row gap-2">
          {LINK_FILTER_CHIPS.map((chip) => {
            const active = statusFilter === chip.value;
            return (
              <Pressable
                key={`link-${chip.value || 'all'}`}
                accessibilityRole="button"
                onPress={() => {
                  Haptics.selectionAsync().catch(() => undefined);
                  setStatusFilter(chip.value);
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

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            Haptics.selectionAsync().catch(() => undefined);
            setCreateOpen(true);
          }}
          className="min-h-[48px] flex-row items-center justify-center gap-2 rounded-2xl border border-accent/40 bg-accent/10 px-4 active:opacity-80 dark:border-dark-accent/40 dark:bg-dark-accent/15"
        >
          <Plus size={16} color={themeColors.accent} />
          <Text className="text-sm font-bold text-accent dark:text-dark-accent">
            Vincular / Reasignar
          </Text>
        </Pressable>
      </View>

      {linksQuery.isLoading && groups.length === 0 ? (
        <View className="items-center justify-center py-12">
          <ActivityIndicator size="large" color={themeColors.accent} />
        </View>
      ) : linksQuery.isError ? (
        <Card className="gap-3 border-danger/40">
          <Text className="text-sm text-danger">
            {extractApiErrorMessage(linksQuery.error)}
          </Text>
          <Button
            title="Reintentar"
            variant="secondary"
            onPress={() => void linksQuery.refetch()}
          />
        </Card>
      ) : groups.length === 0 ? (
        <Card className="items-center gap-1.5 py-8">
          <Text className="text-sm font-bold text-primary dark:text-dark-primary">
            Sin vínculos en esta vista
          </Text>
          <Text className="text-center text-xs text-secondary dark:text-dark-secondary">
            Usa &quot;Vincular / Reasignar&quot; para conectar un coach con un cliente.
          </Text>
        </Card>
      ) : (
        <View className="gap-3">
          {groups.map((group) => {
            const isOpen = expanded[group.trainerId] === true;
            const count = group.links.length;

            return (
              <View key={group.trainerId}>
                {/* Nodo raíz: coach */}
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOpen }}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => undefined);
                    setExpanded((prev) => ({ ...prev, [group.trainerId]: !isOpen }));
                  }}
                  className="min-h-[68px] flex-row items-center gap-3 rounded-2xl border border-border bg-card p-3.5 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
                >
                  <UserAvatar
                    size={44}
                    avatarId={group.trainer.avatar_id}
                    firstName={group.trainer.first_name}
                    lastName={group.trainer.last_name}
                    fullName={group.trainer.full_name}
                  />
                  <View className="flex-1 gap-0.5">
                    <Text
                      numberOfLines={1}
                      className="text-base font-bold text-primary dark:text-dark-primary"
                    >
                      {group.trainer.full_name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      className="text-xs text-secondary dark:text-dark-secondary"
                    >
                      {translateAdminSpecialty(group.trainer.specialty)}
                    </Text>
                  </View>
                  <View className="rounded-full border border-accent/40 bg-accent/10 px-2.5 py-1 dark:border-dark-accent/40 dark:bg-dark-accent/15">
                    <Text
                      style={TAB_NUM}
                      className="text-xs font-bold text-accent dark:text-dark-accent"
                    >
                      {count} {count === 1 ? 'alumno' : 'alumnos'}
                    </Text>
                  </View>
                  {isOpen ? (
                    <ChevronUp size={18} color={themeColors.textSecondary} />
                  ) : (
                    <ChevronDown size={18} color={themeColors.textSecondary} />
                  )}
                </Pressable>

                {/* Ramas: clientes */}
                {isOpen ? (
                  <View className="pl-4 pt-1">
                    {group.links.map((link, idx) => {
                      const statusInfo = translateRelationshipStatus(link.status);
                      return (
                        <Branch key={linkKey(link)} isLast={idx === group.links.length - 1}>
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => {
                              Haptics.selectionAsync().catch(() => undefined);
                              setSelectedKey(linkKey(link));
                            }}
                            className="min-h-[56px] flex-row items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
                          >
                            <UserAvatar
                              size={32}
                              avatarId={link.client.avatar_id}
                              firstName={link.client.first_name}
                              lastName={link.client.last_name}
                              fullName={link.client.full_name}
                            />
                            <View className="flex-1 gap-0.5">
                              <Text
                                numberOfLines={1}
                                className="text-sm font-semibold text-primary dark:text-dark-primary"
                              >
                                {link.client.full_name}
                              </Text>
                              <Text
                                style={TAB_NUM}
                                className="text-[11px] text-secondary dark:text-dark-secondary"
                              >
                                {formatRelativeDate(link.assigned_at)}
                              </Text>
                            </View>
                            <Badge label={statusInfo.label} tone={statusInfo.tone} />
                          </Pressable>
                        </Branch>
                      );
                    })}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      {createOpen ? <UpsertAdminLinkModal onClose={() => setCreateOpen(false)} /> : null}

      {reassignClientId != null ? (
        <UpsertAdminLinkModal
          presetClientId={reassignClientId}
          onClose={() => setReassignClientId(null)}
        />
      ) : null}

      {selectedLink ? (
        <LinkedClientModal
          link={selectedLink}
          email={selectedClient?.email ?? selectedLink.client.email}
          goal={
            selectedClient?.client_profile?.goal ??
            selectedClient?.client_profile?.primary_goal ??
            null
          }
          busy={busyKey === linkKey(selectedLink)}
          onClose={() => setSelectedKey(null)}
          onUnlink={() => handleUnlink(selectedLink)}
          onReassign={() => {
            const clientId = selectedLink.client_id;
            setSelectedKey(null);
            setReassignClientId(clientId);
          }}
        />
      ) : null}
    </ScrollView>
  );
}
