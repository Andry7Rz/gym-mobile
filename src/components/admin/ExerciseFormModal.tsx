import { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as Haptics from 'expo-haptics';
import { Play, Trash2, VideoOff } from 'lucide-react-native';
import {
  EXERCISE_DIFFICULTY_OPTIONS,
  EXERCISE_MUSCLE_OPTIONS,
  ExerciseFormPayload,
  isConflictError,
  normalizeDifficultyEnum,
  translateEquipmentLabel,
  useCreateAdminExercise,
  useDeleteAdminExercise,
  useUpdateAdminExercise,
} from '../../api/admin.api';
import { extractApiErrorMessage } from '../../api/client';
import type { Exercise } from '../../api/exercise.api';
import { ExerciseFormValues, exerciseFormSchema } from '../../schemas/admin.schemas';
import { useThemeColors } from '../../store/theme.store';
import { getCachedVideoUri } from '../../utils/cacheManager';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { AdminSheet } from './AdminSheet';

const VALID_URL = /^https?:\/\/\S+$/i;

function VideoPreview({ url }: { url: string }) {
  const themeColors = useThemeColors();
  const [resolvedUrl, setResolvedUrl] = useState<string>(url);

  useEffect(() => {
    let active = true;
    void getCachedVideoUri(url).then((uri) => {
      if (active) setResolvedUrl(uri);
    });
    return () => {
      active = false;
    };
  }, [url]);

  const player = useVideoPlayer(resolvedUrl, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  const { status } = useEvent(player, 'statusChange', { status: player.status });

  if (status === 'error') {
    return (
      <View className="h-40 items-center justify-center gap-2 rounded-xl border border-danger/40 bg-danger/10">
        <VideoOff size={22} color={themeColors.danger} />
        <Text className="px-4 text-center text-xs font-medium text-danger">
          No se pudo cargar el video. Verifica que el enlace sea un .mp4 público.
        </Text>
      </View>
    );
  }

  return (
    <View className="h-48 overflow-hidden rounded-xl border border-border bg-black dark:border-dark-border">
      <VideoView
        player={player}
        style={{ width: '100%', height: '100%' }}
        contentFit="contain"
        nativeControls
      />
    </View>
  );
}

type Props = {
  exercise: Exercise | null;
  equipmentSuggestions: string[];
  onClose: () => void;
};

/** Montar solo cuando se crea/edita: los valores iniciales salen del ejercicio. */
export function ExerciseFormModal({ exercise, equipmentSuggestions, onClose }: Props) {
  const themeColors = useThemeColors();
  const createMutation = useCreateAdminExercise();
  const updateMutation = useUpdateAdminExercise();
  const deleteMutation = useDeleteAdminExercise();
  const [serverError, setServerError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const isEditing = exercise !== null;
  const busy =
    createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  const initialMuscle = EXERCISE_MUSCLE_OPTIONS.find(
    (o) => o.value === (exercise?.muscle_group ?? '').trim().toUpperCase(),
  )?.value;

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ExerciseFormValues>({
    resolver: zodResolver(exerciseFormSchema),
    defaultValues: {
      name: exercise?.name ?? '',
      muscle_group: initialMuscle ?? 'CHEST',
      primary_muscle: exercise?.primary_muscle ?? '',
      equipment: exercise?.equipment ?? '',
      difficulty:
        normalizeDifficultyEnum(exercise?.difficulty ?? exercise?.difficulty_level) ??
        'BEGINNER',
      video_url: exercise?.video_url ?? '',
      description: exercise?.description ?? '',
      instructions: exercise?.instructions ?? '',
    },
  });

  const watchedUrl = (useWatch({ control, name: 'video_url' }) ?? '').trim();
  const urlIsValid = VALID_URL.test(watchedUrl);

  const handleClose = () => {
    if (!busy) onClose();
  };

  const onSubmit = handleSubmit((values) => {
    setServerError(null);

    const payload: ExerciseFormPayload = {
      name: values.name.trim(),
      muscle_group: values.muscle_group,
      primary_muscle: values.primary_muscle.trim() || null,
      equipment: values.equipment.trim(),
      difficulty: values.difficulty,
      video_url: values.video_url.trim() || null,
      description: values.description.trim() || null,
      instructions: values.instructions.trim() || null,
    };

    const handlers = {
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
          () => undefined,
        );
        onClose();
      },
      onError: (err: unknown) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
          () => undefined,
        );
        setServerError(extractApiErrorMessage(err));
      },
    };

    if (exercise) {
      updateMutation.mutate({ id: exercise.id, payload }, handlers);
    } else {
      createMutation.mutate(payload, handlers);
    }
  });

  const handleDelete = () => {
    if (!exercise) return;
    Haptics.selectionAsync().catch(() => undefined);
    Alert.alert('Eliminar ejercicio', `¿Eliminar "${exercise.name}" del catálogo?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          deleteMutation.mutate(exercise.id, {
            onSuccess: () => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
                () => undefined,
              );
              onClose();
            },
            onError: (err) => {
              Alert.alert(
                isConflictError(err) ? 'No se puede eliminar' : 'Error',
                extractApiErrorMessage(err),
              );
            },
          });
        },
      },
    ]);
  };

  return (
    <AdminSheet
      visible
      title={isEditing ? 'Editar ejercicio' : 'Nuevo ejercicio'}
      subtitle={isEditing ? exercise.name : 'Agrega un ejercicio al catálogo.'}
      onClose={handleClose}
      footer={
        <View className="gap-2.5">
          <Button
            title={isEditing ? 'Guardar cambios' : 'Crear ejercicio'}
            haptic
            loading={createMutation.isPending || updateMutation.isPending}
            disabled={deleteMutation.isPending}
            onPress={() => void onSubmit()}
          />
          {isEditing ? (
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={handleDelete}
              className="min-h-[52px] flex-row items-center justify-center gap-2 rounded-2xl border border-danger/40 bg-danger/10 px-4 active:opacity-80 disabled:opacity-50"
            >
              <Trash2 size={16} color={themeColors.danger} />
              <Text className="text-sm font-bold text-danger">Eliminar ejercicio</Text>
            </Pressable>
          ) : null}
        </View>
      }
    >
      {serverError ? (
        <View className="mb-3 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5">
          <Text className="text-xs font-medium text-danger">{serverError}</Text>
        </View>
      ) : null}

      <View className="gap-4 pb-2">
        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Nombre *"
              placeholder="Ej. Press de banca con barra"
              autoCapitalize="sentences"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              error={errors.name?.message}
            />
          )}
        />

        <View className="gap-2">
          <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
            Grupo muscular *
          </Text>
          <Controller
            control={control}
            name="muscle_group"
            render={({ field: { onChange, value } }) => (
              <View className="flex-row flex-wrap gap-2">
                {EXERCISE_MUSCLE_OPTIONS.map((opt) => {
                  const active = value === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      accessibilityRole="button"
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => undefined);
                        onChange(opt.value);
                      }}
                      className={`min-h-[42px] items-center justify-center rounded-xl border px-3.5 py-2 ${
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

        <Controller
          control={control}
          name="primary_muscle"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Músculo principal"
              placeholder="Ej. Pectoral mayor"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              error={errors.primary_muscle?.message}
            />
          )}
        />

        <View className="gap-2">
          <Controller
            control={control}
            name="equipment"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Equipamiento *"
                placeholder="Ej. BARBELL"
                autoCapitalize="characters"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                error={errors.equipment?.message}
              />
            )}
          />
          {equipmentSuggestions.length > 0 ? (
            <View className="flex-row flex-wrap gap-2">
              {equipmentSuggestions.map((eq) => (
                <Pressable
                  key={eq}
                  accessibilityRole="button"
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => undefined);
                    setValue('equipment', eq, { shouldValidate: true });
                  }}
                  className="min-h-[34px] items-center justify-center rounded-full border border-border bg-background px-3 py-1 active:opacity-75 dark:border-dark-border dark:bg-dark-background"
                >
                  <Text className="text-xs font-semibold text-secondary dark:text-dark-secondary">
                    {translateEquipmentLabel(eq)}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        <View className="gap-2">
          <Text className="text-sm font-semibold text-primary dark:text-dark-primary">
            Dificultad *
          </Text>
          <Controller
            control={control}
            name="difficulty"
            render={({ field: { onChange, value } }) => (
              <View className="flex-row gap-2">
                {EXERCISE_DIFFICULTY_OPTIONS.map((opt) => {
                  const active = value === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      accessibilityRole="button"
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
                        numberOfLines={1}
                        adjustsFontSizeToFit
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

        <View className="gap-2">
          <Controller
            control={control}
            name="video_url"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="URL de video (.mp4) (Opcional)"
                placeholder="https://cdn.jsdelivr.net/gh/.../ejercicio.mp4"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                helperText="Puedes crear el ejercicio sin video y agregar el enlace de GitHub/jsDelivr después."
                value={value}
                onBlur={onBlur}
                onChangeText={(text) => {
                  setPreviewOpen(false);
                  onChange(text);
                }}
                error={errors.video_url?.message}
              />
            )}
          />
          {urlIsValid ? (
            <>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  Haptics.selectionAsync().catch(() => undefined);
                  setPreviewOpen((prev) => !prev);
                }}
                className="min-h-[44px] flex-row items-center justify-center gap-2 rounded-xl border border-accent/40 bg-accent/10 px-4 active:opacity-80 dark:border-dark-accent/40 dark:bg-dark-accent/15"
              >
                <Play size={15} color={themeColors.accent} />
                <Text className="text-sm font-semibold text-accent dark:text-dark-accent">
                  {previewOpen ? 'Ocultar video' : 'Previsualizar video'}
                </Text>
              </Pressable>
              {previewOpen ? <VideoPreview key={watchedUrl} url={watchedUrl} /> : null}
            </>
          ) : null}
        </View>

        <Controller
          control={control}
          name="description"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Descripción"
              placeholder="Resumen breve del ejercicio"
              multiline
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              error={errors.description?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="instructions"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Instrucciones"
              placeholder={'Un paso por línea:\n1. Posición inicial...'}
              multiline
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              error={errors.instructions?.message}
            />
          )}
        />
      </View>
    </AdminSheet>
  );
}
