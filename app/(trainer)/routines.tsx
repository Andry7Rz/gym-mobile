import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Copy,
  Dumbbell,
  Globe,
  Lock,
  Plus,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { extractApiErrorMessage } from '../../src/api/client';
import { useToggleRoutineVisibility } from '../../src/api/routine.api';
import {
  type TrainerClientItem,
  type TrainerRoutine,
  useAssignRoutineToClient,
  useCloneRoutine,
  useMyClients,
  useTrainerRoutines,
} from '../../src/api/trainer.api';
import { toIsoDateOnly } from '../../src/components/trainer/trainer.utils';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { ProfileCornerSpacer, UserAvatar } from '../../src/components/ui/UserAvatar';
import { ExerciseCatalog } from '../../src/components/workouts/ExerciseCatalog';
import {
  DAY_LETTERS,
  goalLabel,
  routineStats,
} from '../../src/components/workouts/routine.utils';
import { useRoutineDraftStore } from '../../src/store/routineDraft.store';
import { useThemeColors } from '../../src/store/theme.store';

const SEGMENTS = ['Mis Planes', 'Catálogo'] as const;
const TAB_NUM = { fontVariant: ['tabular-nums' as const] };

function TrainerPlanCard({
  routine,
  onPress,
  onAssign,
  onDuplicate,
  onToggleVisibility,
  isDuplicating,
  isTogglingVisibility,
  disableActions,
}: {
  routine: TrainerRoutine;
  onPress: () => void;
  onAssign: () => void;
  onDuplicate: () => void;
  onToggleVisibility: () => void;
  isDuplicating: boolean;
  isTogglingVisibility: boolean;
  disableActions: boolean;
}) {
  const c = useThemeColors();
  const stats = routineStats(routine);
  const activeDows = routine.days.map((d) => d.day_of_week);
  const assignedCount = routine.assigned_clients_count;
  const assignedLabel =
    assignedCount > 0
      ? `${assignedCount} ${assignedCount === 1 ? 'alumno' : 'alumnos'}`
      : 'Sin asignar';

  return (
    <View className="overflow-hidden rounded-2xl border border-border bg-card dark:border-dark-border dark:bg-dark-card">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Editar rutina ${routine.name}`}
        onPress={onPress}
        className="gap-3 p-4 active:opacity-80"
      >
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 gap-1">
            <View className="flex-row flex-wrap items-center gap-2">
              <Badge label={goalLabel(routine.goal)} tone="accent" />
              <View
                className={`flex-row items-center gap-1 rounded-full border px-2.5 py-1 ${
                  assignedCount > 0
                    ? 'border-success/35 bg-success/10'
                    : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
                }`}
              >
                <Users
                  size={11}
                  color={assignedCount > 0 ? c.success : c.textSecondary}
                />
                <Text
                  style={TAB_NUM}
                  className={`text-xs font-semibold ${
                    assignedCount > 0
                      ? 'text-success'
                      : 'text-secondary dark:text-dark-secondary'
                  }`}
                >
                  {assignedLabel}
                </Text>
              </View>
            </View>
            <Text
              numberOfLines={2}
              className="mt-0.5 text-lg font-bold tracking-tight text-primary dark:text-dark-primary"
            >
              {routine.name}
            </Text>
            {routine.description ? (
              <Text
                numberOfLines={2}
                className="text-xs leading-5 text-secondary dark:text-dark-secondary"
              >
                {routine.description}
              </Text>
            ) : null}
          </View>
          <ChevronRight size={18} color={c.textSecondary} style={{ marginTop: 4 }} />
        </View>

        {/* Indicador de días de la semana */}
        <View className="flex-row gap-1.5">
          {DAY_LETTERS.map((letter, idx) => {
            const on = activeDows.includes(idx + 1);
            return (
              <View
                key={idx}
                className={`h-7 flex-1 items-center justify-center rounded-md ${
                  on
                    ? 'bg-accent/15 dark:bg-dark-accent/20'
                    : 'bg-background dark:bg-dark-background'
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    on
                      ? 'text-accent dark:text-dark-accent'
                      : 'text-secondary opacity-45 dark:text-dark-secondary'
                  }`}
                >
                  {on ? letter : '·'}
                </Text>
              </View>
            );
          })}
        </View>

        {/* Métricas de días y ejercicios */}
        <View className="flex-row flex-wrap items-center gap-2">
          <View className="flex-row items-center gap-1.5 rounded-full border border-border px-3 py-1 dark:border-dark-border">
            <CalendarDays size={12} color={c.textSecondary} />
            <Text
              style={TAB_NUM}
              className="text-xs font-semibold text-secondary dark:text-dark-secondary"
            >
              {stats.daysPerWeek} {stats.daysPerWeek === 1 ? 'día/sem' : 'días/sem'}
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5 rounded-full border border-border px-3 py-1 dark:border-dark-border">
            <Dumbbell size={12} color={c.textSecondary} />
            <Text
              style={TAB_NUM}
              className="text-xs font-semibold text-secondary dark:text-dark-secondary"
            >
              {stats.exercises} {stats.exercises === 1 ? 'ejercicio' : 'ejercicios'}
            </Text>
          </View>
        </View>
      </Pressable>

      {/* Control de visibilidad en Biblioteca de Coaches */}
      <View className="flex-row items-center justify-between gap-3 border-t border-border/60 px-4 py-3 dark:border-dark-border/60">
        <View className="flex-1 flex-row items-center gap-2">
          {routine.is_public ? (
            <Globe size={15} color={c.success} />
          ) : (
            <Lock size={15} color={c.textSecondary} />
          )}
          <Text
            numberOfLines={1}
            style={TAB_NUM}
            className={`flex-1 text-xs font-semibold ${
              routine.is_public
                ? 'text-success'
                : 'text-secondary dark:text-dark-secondary'
            }`}
          >
            {routine.is_public
              ? `Pública · ${routine.saves_count} ${routine.saves_count === 1 ? 'guardado' : 'guardados'}`
              : 'Privada'}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            routine.is_public
              ? `Ocultar rutina ${routine.name}`
              : `Publicar rutina ${routine.name}`
          }
          disabled={disableActions}
          onPress={onToggleVisibility}
          className={`min-h-[38px] min-w-[84px] flex-row items-center justify-center rounded-xl border px-3.5 active:scale-[0.98] active:opacity-80 ${
            routine.is_public
              ? 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
              : 'border-accent/40 bg-accent/10 dark:border-dark-accent/40 dark:bg-dark-accent/15'
          } ${disableActions && !isTogglingVisibility ? 'opacity-50' : ''}`}
        >
          {isTogglingVisibility ? (
            <ActivityIndicator
              size="small"
              color={routine.is_public ? c.textSecondary : c.accent}
            />
          ) : (
            <Text
              className={`text-xs font-bold ${
                routine.is_public
                  ? 'text-secondary dark:text-dark-secondary'
                  : 'text-accent dark:text-dark-accent'
              }`}
            >
              {routine.is_public ? 'Ocultar' : 'Publicar'}
            </Text>
          )}
        </Pressable>
      </View>

      {/* Accesos directos rápidos */}
      <View className="flex-row gap-2.5 border-t border-border/60 bg-background/40 px-4 py-3 dark:border-dark-border/60 dark:bg-dark-background/30">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Asignar rutina ${routine.name}`}
          disabled={disableActions}
          onPress={onAssign}
          className={`min-h-[48px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-accent/35 bg-accent/10 px-3 active:scale-[0.98] active:opacity-80 dark:border-dark-accent/35 dark:bg-dark-accent/15 ${
            disableActions ? 'opacity-50' : ''
          }`}
        >
          <UserPlus size={15} color={c.accent} />
          <Text className="text-xs font-bold text-accent dark:text-dark-accent">
            Asignar
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Duplicar rutina ${routine.name}`}
          disabled={disableActions}
          onPress={onDuplicate}
          className={`min-h-[48px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 active:scale-[0.98] active:opacity-80 dark:border-dark-border dark:bg-dark-card ${
            disableActions && !isDuplicating ? 'opacity-50' : ''
          }`}
        >
          {isDuplicating ? (
            <ActivityIndicator size="small" color={c.textPrimary} />
          ) : (
            <>
              <Copy size={15} color={c.textPrimary} />
              <Text className="text-xs font-bold text-primary dark:text-dark-primary">
                Duplicar
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

export default function TrainerRoutinesScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const [segment, setSegment] = useState<(typeof SEGMENTS)[number]>('Mis Planes');

  const routinesQuery = useTrainerRoutines();
  const clientsQuery = useMyClients();
  const assignMutation = useAssignRoutineToClient();
  const cloneMutation = useCloneRoutine();
  const toggleVisibilityMutation = useToggleRoutineVisibility();
  const startCreate = useRoutineDraftStore((s) => s.startCreate);
  const startEdit = useRoutineDraftStore((s) => s.startEdit);

  const [duplicatingId, setDuplicatingId] = useState<number | null>(null);
  const [togglingVisibilityId, setTogglingVisibilityId] = useState<number | null>(null);
  const [assignRoutine, setAssignRoutine] = useState<TrainerRoutine | null>(null);
  const [assigningClientId, setAssigningClientId] = useState<number | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const routines = routinesQuery.data ?? [];
  const activeClients = useMemo(
    () => (clientsQuery.data ?? []).filter((item) => item.status === 'ACTIVE'),
    [clientsQuery.data],
  );

  const handleCreateRoutine = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    startCreate('TRAINER');
    router.push('/(trainer)/routine-studio');
  };

  const handleOpenRoutine = (routine: TrainerRoutine) => {
    Haptics.selectionAsync().catch(() => undefined);
    startEdit(routine);
    router.push('/(trainer)/routine-studio');
  };

  const handleOpenAssignModal = (routine: TrainerRoutine) => {
    Haptics.selectionAsync().catch(() => undefined);
    setModalError(null);
    setAssignRoutine(routine);
    void clientsQuery.refetch();
  };

  const handleDuplicateRoutine = (routine: TrainerRoutine) => {
    if (cloneMutation.isPending) return;
    setFeedbackBanner(null);
    setDuplicatingId(routine.id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

    cloneMutation.mutate(
      { id: routine.id },
      {
        onSuccess: (cloned) => {
          setDuplicatingId(null);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          setFeedbackBanner({
            type: 'success',
            message: `Plantilla duplicada: "${cloned?.name || `${routine.name} (copia)`}".`,
          });
        },
        onError: (err) => {
          setDuplicatingId(null);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
            () => undefined,
          );
          setFeedbackBanner({
            type: 'error',
            message: extractApiErrorMessage(err),
          });
        },
      },
    );
  };

  const handleToggleVisibility = (routine: TrainerRoutine) => {
    if (toggleVisibilityMutation.isPending) return;
    const nextPublic = !routine.is_public;
    setFeedbackBanner(null);
    setTogglingVisibilityId(routine.id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

    toggleVisibilityMutation.mutate(
      { routineId: routine.id, isPublic: nextPublic },
      {
        onSuccess: (res) => {
          setTogglingVisibilityId(null);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          setFeedbackBanner({
            type: 'success',
            message:
              res.message ||
              (nextPublic
                ? `"${routine.name}" publicada en la Biblioteca de Coaches.`
                : `"${routine.name}" ahora es privada.`),
          });
        },
        onError: (err) => {
          setTogglingVisibilityId(null);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
            () => undefined,
          );
          setFeedbackBanner({
            type: 'error',
            message: extractApiErrorMessage(err),
          });
        },
      },
    );
  };

  const handleAssignToClient = (client: TrainerClientItem) => {
    if (!assignRoutine || assignMutation.isPending) return;
    if (client.active_routine?.routine_id === assignRoutine.id) {
      setFeedbackBanner(null);
      setModalError(`${client.full_name} ya ha sido asignado a esta rutina.`);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
      return;
    }
    setModalError(null);
    setFeedbackBanner(null);
    setAssigningClientId(client.client_id);

    const start = new Date();
    const end = new Date(start.getTime());
    end.setDate(end.getDate() + 30);

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

    assignMutation.mutate(
      {
        routine_id: assignRoutine.id,
        client_id: client.client_id,
        start_date: toIsoDateOnly(start),
        end_date: toIsoDateOnly(end),
      },
      {
        onSuccess: () => {
          const routineName = assignRoutine.name;
          setAssigningClientId(null);
          setAssignRoutine(null);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
          setFeedbackBanner({
            type: 'success',
            message: `"${routineName}" asignada a ${client.full_name} por 30 días.`,
          });
        },
        onError: (err) => {
          setAssigningClientId(null);
          setModalError(extractApiErrorMessage(err));
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
            () => undefined,
          );
        },
      },
    );
  };

  return (
    <ScreenContainer>
      {/* Cabecera */}
      <View className="mb-5 flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-0.5">
          <Text className="text-[28px] font-bold tracking-tight text-primary dark:text-dark-primary">
            Rutinas
          </Text>
          <Text className="text-sm text-secondary dark:text-dark-secondary">
            Diseña planes para tus alumnos y consulta el catálogo
          </Text>
        </View>
        <ProfileCornerSpacer />
      </View>

      {/* Control segmentado limpio */}
      <View className="mb-5 flex-row rounded-xl border border-border bg-card p-1 dark:border-dark-border dark:bg-dark-card">
        {SEGMENTS.map((item) => {
          const active = item === segment;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                Haptics.selectionAsync().catch(() => undefined);
                setSegment(item);
              }}
              className={`min-h-[44px] flex-1 items-center justify-center rounded-lg ${
                active ? 'bg-accent dark:bg-dark-accent' : ''
              }`}
            >
              <Text
                style={active ? { color: c.accentForeground } : undefined}
                className={`text-sm font-semibold ${
                  active ? '' : 'text-secondary dark:text-dark-secondary'
                }`}
              >
                {item}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {segment === 'Catálogo' ? (
        <ExerciseCatalog
          exerciseBasePath="/(trainer)/exercise/[id]"
          returnTo="/(trainer)/routines"
        />
      ) : (
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerClassName="gap-4 pb-8"
          refreshControl={
            <RefreshControl
              refreshing={routinesQuery.isRefetching}
              onRefresh={() => void routinesQuery.refetch()}
              tintColor={c.accent}
              colors={[c.accent]}
            />
          }
        >
          <Pressable
            accessibilityRole="button"
            onPress={handleCreateRoutine}
            className="min-h-[52px] flex-row items-center justify-center gap-2 rounded-xl bg-accent active:scale-[0.99] active:opacity-85 dark:bg-dark-accent"
          >
            <Plus size={19} color={c.accentForeground} strokeWidth={2.5} />
            <Text
              style={{ color: c.accentForeground }}
              className="text-base font-bold tracking-tight"
            >
              Nueva Rutina
            </Text>
          </Pressable>

          {feedbackBanner ? (
            <View
              className={`flex-row items-center justify-between gap-2.5 rounded-xl border px-4 py-3 ${
                feedbackBanner.type === 'success'
                  ? 'border-success/40 bg-success/10'
                  : 'border-danger/40 bg-danger/10'
              }`}
            >
              <View className="flex-1 flex-row items-center gap-2">
                {feedbackBanner.type === 'success' ? (
                  <CheckCircle2 size={16} color={c.success} />
                ) : null}
                <Text
                  className={`flex-1 text-xs font-semibold ${
                    feedbackBanner.type === 'success' ? 'text-success' : 'text-danger'
                  }`}
                >
                  {feedbackBanner.message}
                </Text>
              </View>
              <Pressable hitSlop={8} onPress={() => setFeedbackBanner(null)}>
                <X
                  size={15}
                  color={feedbackBanner.type === 'success' ? c.success : c.danger}
                />
              </Pressable>
            </View>
          ) : null}

          {routinesQuery.isLoading && !routinesQuery.data ? (
            <View className="gap-3">
              <Skeleton height={164} />
              <Skeleton height={164} />
              <Skeleton height={164} />
            </View>
          ) : routinesQuery.isError && !routinesQuery.data ? (
            <Card className="items-center gap-3 py-8">
              <Text className="text-center text-sm text-danger">
                {extractApiErrorMessage(routinesQuery.error)}
              </Text>
              <Button
                title="Reintentar"
                variant="secondary"
                loading={routinesQuery.isRefetching}
                onPress={() => void routinesQuery.refetch()}
              />
            </Card>
          ) : routines.length === 0 ? (
            <Card className="items-center gap-3 px-6 py-10">
              <View className="h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 dark:bg-dark-accent/15">
                <Dumbbell size={26} color={c.accent} />
              </View>
              <Text className="text-center text-lg font-bold text-primary dark:text-dark-primary">
                Aún no tienes planes creados
              </Text>
              <Text className="text-center text-sm leading-5 text-secondary dark:text-dark-secondary">
                Crea tu primera rutina personalizada en el Routine Studio para asignarla a tus
                alumnos activos.
              </Text>
            </Card>
          ) : (
            <View className="gap-3">
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                  Tus planes creados
                </Text>
                <Text
                  style={TAB_NUM}
                  className="text-xs font-semibold text-secondary dark:text-dark-secondary"
                >
                  {routines.length} {routines.length === 1 ? 'plan' : 'planes'}
                </Text>
              </View>

              {routines.map((routine) => (
                <TrainerPlanCard
                  key={routine.id}
                  routine={routine}
                  onPress={() => handleOpenRoutine(routine)}
                  onAssign={() => handleOpenAssignModal(routine)}
                  onDuplicate={() => handleDuplicateRoutine(routine)}
                  onToggleVisibility={() => handleToggleVisibility(routine)}
                  isDuplicating={cloneMutation.isPending && duplicatingId === routine.id}
                  isTogglingVisibility={
                    toggleVisibilityMutation.isPending && togglingVisibilityId === routine.id
                  }
                  disableActions={cloneMutation.isPending || toggleVisibilityMutation.isPending}
                />
              ))}
            </View>
          )}
        </ScrollView>
      )}

      {/* Modal rápido: Asignar plantilla a un alumno activo */}
      <Modal
        visible={assignRoutine !== null}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!assignMutation.isPending) setAssignRoutine(null);
        }}
      >
        <View className="flex-1 justify-end bg-black/55">
          <Pressable
            className="flex-1"
            onPress={() => {
              if (!assignMutation.isPending) setAssignRoutine(null);
            }}
          />

          <View
            style={{ paddingBottom: Math.max(insets.bottom, 24) }}
            className="max-h-[82%] rounded-t-3xl border-t border-border bg-card px-5 pt-4 dark:border-dark-border dark:bg-dark-card"
          >
            <View className="mb-4 h-1.5 w-11 self-center rounded-full bg-border dark:bg-dark-border" />

            <View className="mb-4 flex-row items-center justify-between gap-3">
              <View className="flex-1 gap-0.5">
                <Text className="text-lg font-bold text-primary dark:text-dark-primary">
                  Asignar a un alumno
                </Text>
                <Text
                  numberOfLines={1}
                  className="text-xs text-secondary dark:text-dark-secondary"
                >
                  {assignRoutine?.name} · 30 días desde hoy
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar modal de asignación"
                disabled={assignMutation.isPending}
                onPress={() => setAssignRoutine(null)}
                className="h-10 w-10 items-center justify-center rounded-full border border-border bg-background active:opacity-75 dark:border-dark-border dark:bg-dark-background"
              >
                <X size={18} color={c.textPrimary} />
              </Pressable>
            </View>

            {modalError ? (
              <View className="mb-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
                <Text className="text-xs font-medium text-danger">{modalError}</Text>
              </View>
            ) : null}

            {clientsQuery.isLoading && !clientsQuery.data ? (
              <View className="items-center justify-center gap-3 py-10">
                <ActivityIndicator color={c.accent} />
                <Text className="text-sm text-secondary dark:text-dark-secondary">
                  Cargando tus alumnos...
                </Text>
              </View>
            ) : clientsQuery.isError && !clientsQuery.data ? (
              <View className="items-center gap-3 py-6">
                <Text className="text-center text-sm text-danger">
                  {extractApiErrorMessage(clientsQuery.error)}
                </Text>
                <Button
                  title="Reintentar"
                  variant="secondary"
                  onPress={() => void clientsQuery.refetch()}
                />
              </View>
            ) : activeClients.length === 0 ? (
              <View className="items-center gap-3 py-8">
                <View className="h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 dark:bg-dark-accent/15">
                  <Users size={22} color={c.accent} />
                </View>
                <Text className="text-center text-base font-bold text-primary dark:text-dark-primary">
                  No tienes alumnos activos
                </Text>
                <Text className="px-4 text-center text-xs text-secondary dark:text-dark-secondary">
                  Cuando vincules y aceptes alumnos en la pestaña Clientes podrás asignarles
                  planes desde aquí.
                </Text>
              </View>
            ) : (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerClassName="gap-2.5 pb-2"
              >
                {activeClients.map((client) => {
                  const hasThisRoutine =
                    assignRoutine !== null &&
                    client.active_routine?.routine_id === assignRoutine.id;
                  const isLoadingThis =
                    assignMutation.isPending && assigningClientId === client.client_id;

                  return (
                    <Pressable
                      key={client.client_id}
                      accessibilityRole="button"
                      disabled={assignMutation.isPending}
                      onPress={() => handleAssignToClient(client)}
                      className={`flex-row items-center gap-3 rounded-2xl border p-3.5 active:opacity-80 ${
                        hasThisRoutine
                          ? 'border-accent/50 bg-accent/10 dark:border-dark-accent/50 dark:bg-dark-accent/15'
                          : 'border-border bg-background dark:border-dark-border dark:bg-dark-background'
                      } ${assignMutation.isPending && !isLoadingThis ? 'opacity-50' : ''}`}
                    >
                      <UserAvatar
                        size={42}
                        avatarId={client.avatar_id}
                        firstName={client.first_name}
                        lastName={client.last_name}
                        fullName={client.full_name}
                      />
                      <View className="flex-1 gap-0.5">
                        <View className="flex-row items-center gap-2">
                          <Text
                            numberOfLines={1}
                            className="flex-shrink text-sm font-bold text-primary dark:text-dark-primary"
                          >
                            {client.full_name}
                          </Text>
                          {hasThisRoutine ? <Badge label="Ya asignado" tone="success" /> : null}
                        </View>
                        <Text
                          numberOfLines={1}
                          className="text-xs text-secondary dark:text-dark-secondary"
                        >
                          {client.active_routine
                            ? `Plan actual: ${client.active_routine.routine_name}`
                            : 'Sin rutina asignada'}
                        </Text>
                      </View>

                      {isLoadingThis ? (
                        <ActivityIndicator size="small" color={c.accent} />
                      ) : hasThisRoutine ? null : (
                        <View className="rounded-lg bg-accent/15 px-3 py-1.5 dark:bg-dark-accent/20">
                          <Text className="text-xs font-bold text-accent dark:text-dark-accent">
                            Asignar
                          </Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}
