import { Text, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { ArrowLeft, Clock, Sparkles } from 'lucide-react-native';
import { Pressable } from 'react-native';
import { useState } from 'react';
import { extractApiErrorMessage } from '../../src/api/client';
import { useRequestTrainer } from '../../src/api/home.queries';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { Input } from '../../src/components/ui/Input';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { TrainerCodeForm, trainerCodeSchema } from '../../src/schemas/trainer.schemas';
import { useCoachStore } from '../../src/store/coach.store';
import { useThemeColors } from '../../src/store/theme.store';

export default function FindTrainerScreen() {
  const c = useThemeColors();
  const pending = useCoachStore((s) => s.pendingTrainerCode);
  const setPending = useCoachStore((s) => s.setPendingTrainerCode);
  const mutation = useRequestTrainer();
  const [apiError, setApiError] = useState<string | null>(null);

  const { control, handleSubmit, formState } = useForm<TrainerCodeForm>({
    resolver: zodResolver(trainerCodeSchema),
    defaultValues: { invite_code: '' },
  });

  const onSubmit = handleSubmit((values) => {
    setApiError(null);
    mutation.mutate(values.invite_code, {
      onSuccess: () => setPending(values.invite_code),
      onError: (e) => setApiError(extractApiErrorMessage(e)),
    });
  });

  return (
    <ScreenContainer scroll keyboardAvoiding>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver"
        onPress={() => router.back()}
        className="mb-4 h-12 w-12 items-center justify-center rounded-xl border border-border bg-card dark:border-dark-border dark:bg-dark-card"
      >
        <ArrowLeft size={20} color={c.textPrimary} />
      </Pressable>

      <View className="mb-6 gap-1">
        <Text className="text-2xl font-bold text-primary dark:text-dark-primary">Buscar entrenador</Text>
        <Text className="text-sm text-secondary dark:text-dark-secondary">
          Pide el código a tu entrenador e ingrésalo para enviarle una solicitud.
        </Text>
      </View>

      {pending ? (
        <Card className="items-center gap-3 py-8">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-warning/15">
            <Clock size={24} color={c.warning} />
          </View>
          <Text className="text-lg font-semibold text-primary dark:text-dark-primary">
            Solicitud pendiente de aprobación
          </Text>
          <Text className="px-2 text-center text-sm text-secondary dark:text-dark-secondary">
            Enviaste el código {pending}. Te avisaremos cuando tu entrenador la acepte.
          </Text>
          <Button
            title="Enviar otro código"
            variant="ghost"
            onPress={() => setPending(null)}
          />
        </Card>
      ) : (
        <View className="gap-4">
          <Controller
            control={control}
            name="invite_code"
            render={({ field: { value, onChange, onBlur } }) => (
              <Input
                label="Código del entrenador"
                value={value}
                onChangeText={(t) => onChange(t.toUpperCase())}
                onBlur={onBlur}
                autoCapitalize="characters"
                autoCorrect={false}
                placeholder="COACH-XXXX"
                error={formState.errors.invite_code?.message ?? apiError ?? undefined}
              />
            )}
          />
          <Button title="Enviar solicitud" haptic loading={mutation.isPending} onPress={() => void onSubmit()} />
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/(client)/ai-coach-setup')}
        className="mt-8 min-h-[48px] flex-row items-center justify-center gap-2"
      >
        <Sparkles size={16} color={c.accent} />
        <Text className="text-sm text-secondary dark:text-dark-secondary">
          ¿No tienes entrenador?{' '}
          <Text className="font-semibold text-accent dark:text-dark-accent">Activa tu Coach IA</Text>
        </Text>
      </Pressable>
    </ScreenContainer>
  );
}
