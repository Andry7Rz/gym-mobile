import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Award,
  Clock,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  UserMinus,
  Users,
} from 'lucide-react-native';
import { extractApiErrorMessage } from '../../../src/api/client';
import {
  translateSpecialty,
  translateTrainerStatus,
  useRequestTrainerById,
  useTrainerPublicProfile,
  useUnlinkTrainer,
} from '../../../src/api/trainer.api';
import { Button } from '../../../src/components/ui/Button';
import { Card } from '../../../src/components/ui/Card';
import { UserAvatar } from '../../../src/components/ui/UserAvatar';
import { useThemeColors } from '../../../src/store/theme.store';

export default function TrainerPublicProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trainerId = Number(id);
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const [actionError, setActionError] = useState<string | null>(null);

  const profileQuery = useTrainerPublicProfile(trainerId);
  const requestMutation = useRequestTrainerById();
  const unlinkMutation = useUnlinkTrainer();

  const handleGoBack = useCallback(() => {
    Haptics.selectionAsync().catch(() => undefined);
    router.navigate('/(client)/find-trainer');
  }, []);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        router.navigate('/(client)/find-trainer');
        return true;
      });
      return () => subscription.remove();
    }, []),
  );

  const trainer = profileQuery.data;
  const statusInfo = translateTrainerStatus(trainer?.status);

  const handleRequestLink = () => {
    if (!trainer) return;
    setActionError(null);
    requestMutation.mutate(trainer.trainer_id, {
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      },
      onError: (err) => {
        setActionError(extractApiErrorMessage(err));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
      },
    });
  };

  const handleCancelRequest = () => {
    if (!trainer) return;
    Alert.alert(
      'Cancelar solicitud',
      `¿Deseas cancelar la solicitud enviada a ${trainer.full_name}?`,
      [
        { text: 'Volver', style: 'cancel' },
        {
          text: 'Cancelar solicitud',
          style: 'destructive',
          onPress: () => {
            setActionError(null);
            unlinkMutation.mutate(trainer.trainer_id, {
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

  const handleUnlinkActive = () => {
    if (!trainer) return;
    Alert.alert(
      'Desvincular entrenador',
      `¿Seguro que quieres desvincularte de ${trainer.full_name}? Perderás acceso directo al chat y a su seguimiento activo.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desvincular',
          style: 'destructive',
          onPress: () => {
            setActionError(null);
            unlinkMutation.mutate(trainer.trainer_id, {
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

  const experienceYears = trainer?.experience_years ?? 0;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background dark:bg-dark-background">
      <View className="flex-row items-center justify-between border-b border-border/70 px-5 py-3 dark:border-dark-border/70">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver a Coach"
          onPress={handleGoBack}
          className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-card active:opacity-80 dark:border-dark-border dark:bg-dark-card"
        >
          <ArrowLeft size={20} color={c.textPrimary} />
        </Pressable>

        <Text className="text-base font-bold text-primary dark:text-dark-primary">
          Perfil del Entrenador
        </Text>

        <View className="w-12" />
      </View>

      {profileQuery.isLoading ? (
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator color={c.accent} size="large" />
          <Text className="mt-3 text-sm text-secondary dark:text-dark-secondary">
            Cargando perfil...
          </Text>
        </View>
      ) : profileQuery.isError || !trainer ? (
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <Text className="text-center text-base font-semibold text-primary dark:text-dark-primary">
            No pudimos cargar este perfil
          </Text>
          <Text className="text-center text-sm text-secondary dark:text-dark-secondary">
            {profileQuery.error
              ? extractApiErrorMessage(profileQuery.error)
              : 'El entrenador no está disponible o el identificador es inválido.'}
          </Text>
          <Button title="Reintentar" variant="secondary" onPress={() => void profileQuery.refetch()} />
        </View>
      ) : (
        <>
          <ScrollView
            className="flex-1"
            contentContainerClassName="gap-5 px-5 py-6 pb-10"
            showsVerticalScrollIndicator={false}
          >
            <View className="items-center gap-3">
              <UserAvatar
                size={84}
                avatarId={trainer.avatar_id}
                firstName={trainer.first_name}
                lastName={trainer.last_name}
                fullName={trainer.full_name}
              />

              <View className="items-center gap-1">
                <Text className="text-center text-2xl font-bold tracking-tight text-primary dark:text-dark-primary">
                  {trainer.full_name}
                </Text>
                <Text className="text-sm font-semibold text-accent dark:text-dark-accent">
                  {translateSpecialty(trainer.specialty)}
                </Text>
              </View>

              <View
                className={`flex-row items-center gap-1.5 rounded-full px-3 py-1 ${
                  statusInfo.available ? 'bg-success/15' : 'bg-warning/15'
                }`}
              >
                <View
                  className={`h-2 w-2 rounded-full ${
                    statusInfo.available ? 'bg-success' : 'bg-warning'
                  }`}
                />
                <Text
                  className={`text-xs font-semibold ${
                    statusInfo.available ? 'text-success' : 'text-warning'
                  }`}
                >
                  {statusInfo.label}
                </Text>
              </View>
            </View>

            <View className="flex-row gap-3">
              <Card className="flex-1 gap-2 p-4">
                <View className="flex-row items-center gap-1.5">
                  <Award size={15} color={c.accent} />
                  <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                    Experiencia
                  </Text>
                </View>
                <Text
                  style={{ fontVariant: ['tabular-nums'] }}
                  className="text-xl font-bold text-primary dark:text-dark-primary"
                >
                  {experienceYears} {experienceYears === 1 ? 'año' : 'años'}
                </Text>
              </Card>

              <Card className="flex-1 gap-2 p-4">
                <View className="flex-row items-center gap-1.5">
                  <Users size={15} color={c.accent} />
                  <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                    Alumnos activos
                  </Text>
                </View>
                <Text
                  style={{ fontVariant: ['tabular-nums'] }}
                  className="text-xl font-bold text-primary dark:text-dark-primary"
                >
                  {trainer.active_clients_count}
                </Text>
              </Card>
            </View>

            <View className="gap-2">
              <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                Sobre el entrenador
              </Text>
              <Card className="p-4">
                <Text className="text-sm leading-6 text-primary dark:text-dark-primary">
                  {trainer.bio ?? 'Este entrenador aún no ha agregado una biografía.'}
                </Text>
              </Card>
            </View>

            <View className="gap-2">
              <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                Contacto directo
              </Text>

              {trainer.relationship_status === 'ACTIVE' ? (
                <Card className="gap-3 p-4">
                  {trainer.email ? (
                    <View className="flex-row items-center gap-3">
                      <View className="h-9 w-9 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
                        <Mail size={16} color={c.accent} />
                      </View>
                      <View className="flex-1">
                        <Text className="text-xs text-secondary dark:text-dark-secondary">
                          Correo electrónico
                        </Text>
                        <Text className="text-sm font-medium text-primary dark:text-dark-primary">
                          {trainer.email}
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  {trainer.phone ? (
                    <View className="flex-row items-center gap-3">
                      <View className="h-9 w-9 items-center justify-center rounded-xl bg-accent/10 dark:bg-dark-accent/15">
                        <Phone size={16} color={c.accent} />
                      </View>
                      <View className="flex-1">
                        <Text className="text-xs text-secondary dark:text-dark-secondary">
                          Teléfono
                        </Text>
                        <Text
                          style={{ fontVariant: ['tabular-nums'] }}
                          className="text-sm font-medium text-primary dark:text-dark-primary"
                        >
                          {trainer.phone}
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  {!trainer.email && !trainer.phone ? (
                    <Text className="text-sm text-secondary dark:text-dark-secondary">
                      Tu entrenador no ha registrado correo o teléfono de contacto.
                    </Text>
                  ) : null}
                </Card>
              ) : (
                <View className="flex-row items-center gap-3 rounded-2xl border border-border bg-card/70 p-4 dark:border-dark-border dark:bg-dark-card/70">
                  <View className="h-9 w-9 items-center justify-center rounded-xl bg-background dark:bg-dark-background">
                    <Lock size={16} color={c.textSecondary} />
                  </View>
                  <Text className="flex-1 text-sm leading-5 text-secondary dark:text-dark-secondary">
                    Los datos de contacto y el chat se habilitan al vincularse
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>

          <View
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
            className="gap-3 border-t border-border bg-card px-5 pt-3.5 dark:border-dark-border dark:bg-dark-card"
          >
            {actionError ? (
              <View className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2">
                <Text className="text-xs font-medium text-danger">{actionError}</Text>
              </View>
            ) : null}

            {trainer.relationship_status === null ? (
              <Button
                title="Solicitar vinculación"
                haptic
                loading={requestMutation.isPending}
                onPress={handleRequestLink}
                className="min-h-[52px]"
              />
            ) : trainer.relationship_status === 'PENDING' ? (
              <View className="gap-2.5">
                <View className="flex-row items-center justify-center gap-2 rounded-xl bg-warning/15 py-2">
                  <Clock size={15} color={c.warning} />
                  <Text className="text-xs font-semibold text-warning">Solicitud pendiente</Text>
                </View>
                <Button
                  title="Cancelar solicitud"
                  variant="secondary"
                  haptic
                  loading={unlinkMutation.isPending}
                  onPress={handleCancelRequest}
                  className="min-h-[50px]"
                />
              </View>
            ) : (
              <View className="gap-2">
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
                    router.push(`/(client)/chat/${trainer.trainer_id}`);
                  }}
                  className="min-h-[52px] flex-row items-center justify-center gap-2 rounded-2xl bg-accent px-6 active:scale-[0.98] active:opacity-90 dark:bg-dark-accent"
                >
                  <MessageCircle size={18} color={c.accentForeground} />
                  <Text
                    style={{ color: c.accentForeground }}
                    className="text-base font-bold tracking-tight"
                  >
                    Enviar mensaje
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  disabled={unlinkMutation.isPending}
                  onPress={handleUnlinkActive}
                  className="min-h-[44px] flex-row items-center justify-center gap-1.5 rounded-xl active:opacity-70"
                >
                  {unlinkMutation.isPending ? (
                    <ActivityIndicator size="small" color={c.danger} />
                  ) : (
                    <>
                      <UserMinus size={15} color={c.danger} />
                      <Text className="text-sm font-semibold text-danger">Desvincular</Text>
                    </>
                  )}
                </Pressable>
              </View>
            )}
          </View>
        </>
      )}
    </SafeAreaView>
  );
}
