import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Compass,
  KeyRound,
  MessageCircle,
  Search,
  User,
  Users,
  X,
} from 'lucide-react-native';
import { extractApiErrorMessage } from '../../src/api/client';
import { useConversations } from '../../src/api/message.api';
import { useMyProfile } from '../../src/api/profile.api';
import {
  formatTrainerCodeError,
  SPECIALTY_OPTIONS,
  TrainerDirectoryItem,
  translateSpecialty,
  useRequestByCode,
  useTrainersDirectory,
  useUnlinkTrainer,
} from '../../src/api/trainer.api';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { ProfileCornerButton, UserAvatar } from '../../src/components/ui/UserAvatar';
import { useAuthStore } from '../../src/store/auth.store';
import { useThemeColors } from '../../src/store/theme.store';

function formatShortTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

interface TrainerDirectorySectionProps {
  search: string;
  onSearchChange: (text: string) => void;
  specialty: string;
  onSpecialtyChange: (value: string) => void;
  trainers: TrainerDirectoryItem[];
  isLoading: boolean;
  isError: boolean;
  errorMessage: string | null;
  onRetry: () => void;
}

function TrainerDirectorySection({
  search,
  onSearchChange,
  specialty,
  onSpecialtyChange,
  trainers,
  isLoading,
  isError,
  errorMessage,
  onRetry,
}: TrainerDirectorySectionProps) {
  const c = useThemeColors();

  return (
    <View className="gap-4">
      <View className="min-h-[48px] flex-row items-center rounded-xl border border-border bg-card px-3.5 dark:border-dark-border dark:bg-dark-card">
        <Search size={18} color={c.textSecondary} />
        <TextInput
          value={search}
          onChangeText={onSearchChange}
          placeholder="Buscar por nombre o biografía..."
          placeholderTextColor={c.textSecondary}
          returnKeyType="search"
          autoCorrect={false}
          className="ml-2.5 flex-1 py-3 text-sm text-primary dark:text-dark-primary"
        />
        {search.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Limpiar búsqueda"
            hitSlop={8}
            onPress={() => onSearchChange('')}
            className="h-8 w-8 items-center justify-center rounded-full"
          >
            <X size={16} color={c.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2 pr-2"
      >
        {SPECIALTY_OPTIONS.map((option) => {
          const selected = specialty === option.value;
          return (
            <Pressable
              key={option.value || 'ALL'}
              accessibilityRole="button"
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                onSpecialtyChange(option.value);
              }}
              className={`min-h-[40px] items-center justify-center rounded-xl border px-3.5 ${
                selected
                  ? 'border-accent bg-accent dark:border-dark-accent dark:bg-dark-accent'
                  : 'border-border bg-card dark:border-dark-border dark:bg-dark-card'
              }`}
            >
              <Text
                style={selected ? { color: c.accentForeground } : undefined}
                className={`text-xs font-semibold ${
                  selected ? '' : 'text-secondary dark:text-dark-secondary'
                }`}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {isLoading ? (
        <Card className="items-center justify-center py-10">
          <ActivityIndicator color={c.accent} />
          <Text className="mt-3 text-sm text-secondary dark:text-dark-secondary">
            Buscando entrenadores...
          </Text>
        </Card>
      ) : isError ? (
        <Card className="items-center gap-3 py-8">
          <Text className="text-center text-sm text-danger">
            {errorMessage ?? 'No se pudo cargar el directorio de entrenadores.'}
          </Text>
          <Button title="Reintentar" variant="secondary" onPress={onRetry} className="min-h-[44px]" />
        </Card>
      ) : trainers.length === 0 ? (
        <Card className="items-center gap-2 py-8">
          <Users size={24} color={c.textSecondary} />
          <Text className="text-base font-semibold text-primary dark:text-dark-primary">
            Sin resultados
          </Text>
          <Text className="px-4 text-center text-sm text-secondary dark:text-dark-secondary">
            No encontramos entrenadores con ese criterio. Prueba con otro nombre o especialidad.
          </Text>
        </Card>
      ) : (
        <View className="gap-3">
          {trainers.map((trainer) => {
            const years = trainer.experience_years ?? 0;
            const clients = trainer.active_clients_count;
            return (
              <Pressable
                key={trainer.trainer_id}
                accessibilityRole="button"
                onPress={() => {
                  Haptics.selectionAsync().catch(() => undefined);
                  router.push(`/(client)/trainer/${trainer.trainer_id}`);
                }}
                className="rounded-2xl border border-border bg-card p-4 active:opacity-85 dark:border-dark-border dark:bg-dark-card"
              >
                <View className="flex-row items-center gap-3.5">
                  <UserAvatar
                    size={50}
                    avatarId={trainer.avatar_id}
                    firstName={trainer.first_name}
                    lastName={trainer.last_name}
                    fullName={trainer.full_name}
                  />
                  <View className="flex-1 gap-0.5">
                    <View className="flex-row items-center gap-2">
                      <Text
                        numberOfLines={1}
                        className="flex-shrink text-base font-bold text-primary dark:text-dark-primary"
                      >
                        {trainer.full_name}
                      </Text>
                      {trainer.relationship_status === 'ACTIVE' ? (
                        <View className="rounded-full bg-success/15 px-2 py-0.5">
                          <Text className="text-[11px] font-semibold text-success">Vinculado</Text>
                        </View>
                      ) : trainer.relationship_status === 'PENDING' ? (
                        <View className="rounded-full bg-warning/15 px-2 py-0.5">
                          <Text className="text-[11px] font-semibold text-warning">Pendiente</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text className="text-xs font-semibold text-accent dark:text-dark-accent">
                      {translateSpecialty(trainer.specialty)}
                    </Text>
                  </View>
                  <ChevronRight size={18} color={c.textSecondary} />
                </View>

                {trainer.bio ? (
                  <Text
                    numberOfLines={2}
                    className="mt-3 text-sm leading-5 text-secondary dark:text-dark-secondary"
                  >
                    {trainer.bio}
                  </Text>
                ) : null}

                <View className="mt-3 flex-row items-center gap-4 border-t border-border/60 pt-3 dark:border-dark-border/60">
                  <View className="flex-row items-center gap-1.5">
                    <Award size={14} color={c.textSecondary} />
                    <Text
                      style={{ fontVariant: ['tabular-nums'] }}
                      className="text-xs font-medium text-secondary dark:text-dark-secondary"
                    >
                      {years} {years === 1 ? 'año exp.' : 'años exp.'}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1.5">
                    <Users size={14} color={c.textSecondary} />
                    <Text
                      style={{ fontVariant: ['tabular-nums'] }}
                      className="text-xs font-medium text-secondary dark:text-dark-secondary"
                    >
                      {clients} {clients === 1 ? 'alumno activo' : 'alumnos activos'}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

export default function FindTrainerScreen() {
  const c = useThemeColors();
  const authUser = useAuthStore((s) => s.user);
  const currentUserId = authUser?.id !== undefined ? Number(authUser.id) : 0;

  const [inviteCode, setInviteCode] = useState('');
  const [codeFeedback, setCodeFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [showDirectoryWhenActive, setShowDirectoryWhenActive] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const profileQuery = useMyProfile();
  const conversationsQuery = useConversations();
  const directoryQuery = useTrainersDirectory(debouncedSearch, selectedSpecialty);

  const requestByCodeMutation = useRequestByCode();
  const unlinkMutation = useUnlinkTrainer();

  const linkedTrainer = profileQuery.data?.linked_trainer ?? null;
  const isActiveTrainer = linkedTrainer !== null && linkedTrainer.status === 'ACTIVE';
  const isPendingTrainer = linkedTrainer !== null && linkedTrainer.status === 'PENDING';

  const linkedConversation = useMemo(() => {
    if (!linkedTrainer || !conversationsQuery.data) return null;
    const trainerNumId = Number(linkedTrainer.trainer_id);
    return (
      conversationsQuery.data.find((conv) => Number(conv.other_user.id) === trainerNumId) ?? null
    );
  }, [linkedTrainer, conversationsQuery.data]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        profileQuery.refetch(),
        conversationsQuery.refetch(),
        directoryQuery.refetch(),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  }, [profileQuery, conversationsQuery, directoryQuery]);

  const handleSubmitCode = () => {
    const trimmed = inviteCode.trim();
    if (!trimmed) {
      setCodeFeedback({
        type: 'error',
        message: 'Ingresa el código de tu entrenador para continuar.',
      });
      return;
    }

    setCodeFeedback(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

    requestByCodeMutation.mutate(trimmed, {
      onSuccess: () => {
        setInviteCode('');
        setCodeFeedback({
          type: 'success',
          message: 'Solicitud enviada al entrenador.',
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      },
      onError: (err) => {
        setCodeFeedback({
          type: 'error',
          message: formatTrainerCodeError(err),
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
      },
    });
  };

  const handleCancelPendingRequest = () => {
    if (!linkedTrainer) return;
    Alert.alert(
      'Cancelar solicitud',
      `¿Seguro que deseas cancelar tu solicitud enviada a ${linkedTrainer.full_name}?`,
      [
        { text: 'Volver', style: 'cancel' },
        {
          text: 'Cancelar solicitud',
          style: 'destructive',
          onPress: () => {
            setActionError(null);
            unlinkMutation.mutate(linkedTrainer.trainer_id, {
              onSuccess: () => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
                  () => undefined,
                );
              },
              onError: (err) => {
                setActionError(extractApiErrorMessage(err));
              },
            });
          },
        },
      ],
    );
  };

  const unreadCount = linkedConversation?.unread_count ?? 0;
  const lastMessage = linkedConversation?.last_message ?? null;

  return (
    <ScreenContainer
      scroll
      keyboardAvoiding
      className="pb-8"
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => void handleRefresh()}
          tintColor={c.accent}
          colors={[c.accent]}
        />
      }
    >
      <View className="mb-6 flex-row items-center justify-between gap-3">
        <View className="flex-1 gap-0.5">
          <Text className="text-[28px] font-bold tracking-tight text-primary dark:text-dark-primary">
            Coach
          </Text>
          <Text className="text-sm text-secondary dark:text-dark-secondary">
            {isActiveTrainer
              ? 'Comunícate y gestiona tu acompañamiento'
              : isPendingTrainer
                ? 'Estado de tu solicitud de entrenamiento'
                : 'Conecta con un entrenador personal'}
          </Text>
        </View>
        <ProfileCornerButton />
      </View>

      {profileQuery.isLoading && !profileQuery.data ? (
        <Card className="items-center justify-center py-12">
          <ActivityIndicator color={c.accent} />
          <Text className="mt-3 text-sm text-secondary dark:text-dark-secondary">
            Cargando información de tu entrenador...
          </Text>
        </Card>
      ) : isActiveTrainer && linkedTrainer ? (
        <View className="gap-5">
          <Card className="gap-5 p-5">
            <View className="flex-row items-center justify-between">
              <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                Tu Entrenador
              </Text>
              <View className="flex-row items-center gap-1.5 rounded-full bg-success/15 px-2.5 py-1">
                <View className="h-2 w-2 rounded-full bg-success" />
                <Text className="text-xs font-semibold text-success">Vinculado</Text>
              </View>
            </View>

            <View className="flex-row items-center gap-4">
              <UserAvatar
                size={64}
                avatarId={linkedTrainer.avatar_id}
                firstName={linkedTrainer.first_name}
                lastName={linkedTrainer.last_name}
                fullName={linkedTrainer.full_name}
              />
              <View className="flex-1 gap-1">
                <Text className="text-xl font-bold tracking-tight text-primary dark:text-dark-primary">
                  {linkedTrainer.full_name}
                </Text>
                <Text className="text-sm font-medium text-accent dark:text-dark-accent">
                  {translateSpecialty(linkedTrainer.specialty)}
                </Text>
              </View>
            </View>

            {lastMessage ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  Haptics.selectionAsync().catch(() => undefined);
                  router.push(`/(client)/chat/${linkedTrainer.trainer_id}`);
                }}
                className="flex-row items-center gap-3 rounded-xl border border-border bg-background px-3.5 py-3 active:opacity-80 dark:border-dark-border dark:bg-dark-background"
              >
                <View className="flex-1 gap-0.5">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">
                      Último mensaje
                    </Text>
                    <Text
                      style={{ fontVariant: ['tabular-nums'] }}
                      className="text-[11px] text-secondary dark:text-dark-secondary"
                    >
                      {formatShortTime(lastMessage.created_at)}
                    </Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    className="text-sm text-primary dark:text-dark-primary"
                  >
                    {lastMessage.sender_id === currentUserId ? 'Tú: ' : ''}
                    {lastMessage.content}
                  </Text>
                </View>

                {unreadCount > 0 ? (
                  <View className="min-w-[24px] items-center justify-center rounded-full bg-accent px-2 py-0.5 dark:bg-dark-accent">
                    <Text
                      style={{
                        fontVariant: ['tabular-nums'],
                        color: c.accentForeground,
                      }}
                      className="text-xs font-bold"
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            ) : unreadCount > 0 ? (
              <View className="flex-row items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5 dark:border-dark-border dark:bg-dark-background">
                <Text className="text-xs font-medium text-secondary dark:text-dark-secondary">
                  Tienes mensajes sin leer
                </Text>
                <View className="min-w-[24px] items-center justify-center rounded-full bg-accent px-2 py-0.5 dark:bg-dark-accent">
                  <Text
                    style={{
                      fontVariant: ['tabular-nums'],
                      color: c.accentForeground,
                    }}
                    className="text-xs font-bold"
                  >
                    {unreadCount}
                  </Text>
                </View>
              </View>
            ) : null}

            <View className="flex-row gap-3">
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
                  router.push(`/(client)/chat/${linkedTrainer.trainer_id}`);
                }}
                className="min-h-[50px] flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-accent px-4 active:scale-[0.98] active:opacity-90 dark:bg-dark-accent"
              >
                <MessageCircle size={18} color={c.accentForeground} />
                <Text
                  style={{ color: c.accentForeground }}
                  className="text-sm font-bold tracking-tight"
                >
                  Abrir chat
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  Haptics.selectionAsync().catch(() => undefined);
                  router.push(`/(client)/trainer/${linkedTrainer.trainer_id}`);
                }}
                className="min-h-[50px] flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 active:scale-[0.98] active:opacity-85 dark:border-dark-border dark:bg-dark-background"
              >
                <User size={18} color={c.textPrimary} />
                <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                  Ver perfil
                </Text>
              </Pressable>
            </View>
          </Card>

          <View className="gap-3">
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                setShowDirectoryWhenActive((prev) => !prev);
              }}
              className="min-h-[52px] flex-row items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 active:opacity-85 dark:border-dark-border dark:bg-dark-card"
            >
              <View className="flex-row items-center gap-2.5">
                <Compass size={18} color={c.textSecondary} />
                <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
                  Explorar directorio de entrenadores
                </Text>
              </View>
              {showDirectoryWhenActive ? (
                <ChevronUp size={18} color={c.textSecondary} />
              ) : (
                <ChevronDown size={18} color={c.textSecondary} />
              )}
            </Pressable>

            {showDirectoryWhenActive ? (
              <TrainerDirectorySection
                search={searchInput}
                onSearchChange={setSearchInput}
                specialty={selectedSpecialty}
                onSpecialtyChange={setSelectedSpecialty}
                trainers={directoryQuery.data ?? []}
                isLoading={directoryQuery.isLoading}
                isError={directoryQuery.isError}
                errorMessage={
                  directoryQuery.error ? extractApiErrorMessage(directoryQuery.error) : null
                }
                onRetry={() => void directoryQuery.refetch()}
              />
            ) : null}
          </View>
        </View>
      ) : isPendingTrainer && linkedTrainer ? (
        <View className="gap-5">
          <Card className="gap-5 p-5">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2 rounded-full bg-warning/15 px-3 py-1">
                <Clock size={14} color={c.warning} />
                <Text className="text-xs font-semibold text-warning">Solicitud en revisión</Text>
              </View>
            </View>

            <View className="flex-row items-center gap-4">
              <UserAvatar
                size={58}
                avatarId={linkedTrainer.avatar_id}
                firstName={linkedTrainer.first_name}
                lastName={linkedTrainer.last_name}
                fullName={linkedTrainer.full_name}
              />
              <View className="flex-1 gap-0.5">
                <Text className="text-lg font-bold text-primary dark:text-dark-primary">
                  {linkedTrainer.full_name}
                </Text>
                <Text className="text-sm font-medium text-accent dark:text-dark-accent">
                  {translateSpecialty(linkedTrainer.specialty)}
                </Text>
              </View>
            </View>

            <Text className="text-sm leading-5 text-secondary dark:text-dark-secondary">
              Tu solicitud fue enviada. El entrenador debe aprobarla para activar el chat directo y
              las rutinas personalizadas.
            </Text>

            {actionError ? (
              <View className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
                <Text className="text-xs font-medium text-danger">{actionError}</Text>
              </View>
            ) : null}

            <View className="flex-row gap-3">
              <Button
                title="Ver perfil"
                variant="secondary"
                haptic
                onPress={() => router.push(`/(client)/trainer/${linkedTrainer.trainer_id}`)}
                className="min-h-[50px] flex-1 px-4"
              />
              <Pressable
                accessibilityRole="button"
                disabled={unlinkMutation.isPending}
                onPress={handleCancelPendingRequest}
                className={`min-h-[50px] flex-1 items-center justify-center rounded-2xl border border-danger/35 bg-danger/10 px-3 active:scale-[0.98] active:opacity-85 ${
                  unlinkMutation.isPending ? 'opacity-50' : ''
                }`}
              >
                {unlinkMutation.isPending ? (
                  <ActivityIndicator size="small" color={c.danger} />
                ) : (
                  <Text className="text-sm font-bold text-danger">Cancelar solicitud</Text>
                )}
              </Pressable>
            </View>
          </Card>
        </View>
      ) : (
        <View className="gap-6">
          <Card className="gap-4 p-5">
            <View className="flex-row items-center gap-2.5">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
                <KeyRound size={18} color={c.accent} />
              </View>
              <View className="flex-1">
                <Text className="text-base font-bold text-primary dark:text-dark-primary">
                  ¿Tienes un código de entrenador?
                </Text>
              </View>
            </View>

            <View className="gap-1.5">
              <View className="min-h-[52px] flex-row items-center rounded-xl border border-border bg-background px-3.5 dark:border-dark-border dark:bg-dark-background">
                <View className="mr-3 border-r border-border pr-3 dark:border-dark-border">
                  <Text className="text-xs font-bold tracking-wider text-secondary dark:text-dark-secondary">
                    COACH
                  </Text>
                </View>
                <TextInput
                  value={inviteCode}
                  onChangeText={(text) => {
                    setInviteCode(text.toUpperCase());
                    if (codeFeedback) setCodeFeedback(null);
                  }}
                  placeholder="Ej: 7K2P o COACH7K2P"
                  placeholderTextColor={c.textSecondary}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  returnKeyType="done"
                  onSubmitEditing={handleSubmitCode}
                  className="flex-1 py-3 text-sm font-semibold tracking-wide text-primary dark:text-dark-primary"
                />
              </View>
              <Text className="px-1 text-xs text-secondary dark:text-dark-secondary">
                No hace falta escribir el guion (-)
              </Text>
            </View>

            {codeFeedback ? (
              <View
                className={`flex-row items-center gap-2 rounded-xl border px-3.5 py-2.5 ${
                  codeFeedback.type === 'success'
                    ? 'border-success/40 bg-success/10'
                    : 'border-danger/40 bg-danger/10'
                }`}
              >
                {codeFeedback.type === 'success' ? (
                  <CheckCircle2 size={16} color={c.success} />
                ) : null}
                <Text
                  className={`flex-1 text-xs font-medium ${
                    codeFeedback.type === 'success' ? 'text-success' : 'text-danger'
                  }`}
                >
                  {codeFeedback.message}
                </Text>
              </View>
            ) : null}

            <Button
              title="Vincular"
              haptic
              loading={requestByCodeMutation.isPending}
              disabled={inviteCode.trim().length === 0}
              onPress={handleSubmitCode}
              className="min-h-[50px]"
            />
          </Card>

          <View className="gap-3.5">
            <View className="flex-row items-center justify-between">
              <Text className="text-lg font-bold tracking-tight text-primary dark:text-dark-primary">
                Explorar Entrenadores
              </Text>
              {directoryQuery.data ? (
                <Text
                  style={{ fontVariant: ['tabular-nums'] }}
                  className="text-xs font-medium text-secondary dark:text-dark-secondary"
                >
                  {directoryQuery.data.length}{' '}
                  {directoryQuery.data.length === 1 ? 'disponible' : 'disponibles'}
                </Text>
              ) : null}
            </View>

            <TrainerDirectorySection
              search={searchInput}
              onSearchChange={setSearchInput}
              specialty={selectedSpecialty}
              onSpecialtyChange={setSelectedSpecialty}
              trainers={directoryQuery.data ?? []}
              isLoading={directoryQuery.isLoading}
              isError={directoryQuery.isError}
              errorMessage={
                directoryQuery.error ? extractApiErrorMessage(directoryQuery.error) : null
              }
              onRetry={() => void directoryQuery.refetch()}
            />
          </View>
        </View>
      )}
    </ScreenContainer>
  );
}
