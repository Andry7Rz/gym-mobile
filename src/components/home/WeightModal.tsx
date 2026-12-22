import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { extractApiErrorMessage } from '../../api/client';
import { useLogWeight } from '../../api/home.queries';

type Props = { visible: boolean; onClose: () => void };

export function WeightModal({ visible, onClose }: Props) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | undefined>();
  const mutation = useLogWeight();

  const close = () => {
    setValue('');
    setError(undefined);
    onClose();
  };

  const submit = () => {
    const n = Number(value.replace(',', '.'));
    if (!Number.isFinite(n) || n < 20 || n > 400) {
      setError('Ingresa un peso válido entre 20 y 400 kg.');
      return;
    }
    setError(undefined);
    mutation.mutate(n, {
      onSuccess: close,
      onError: (e) => setError(extractApiErrorMessage(e)),
    });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <Pressable className="flex-1 justify-center bg-black/50 px-6" onPress={close}>
        <Pressable
          onPress={() => undefined}
          className="gap-4 rounded-xl border border-border bg-card p-5 dark:border-dark-border dark:bg-dark-card"
        >
          <View className="gap-1">
            <Text className="text-lg font-bold text-primary dark:text-dark-primary">Registrar peso</Text>
            <Text className="text-sm text-secondary dark:text-dark-secondary">
              Se guardará con la fecha de hoy.
            </Text>
          </View>
          <Input
            value={value}
            onChangeText={setValue}
            keyboardType="decimal-pad"
            placeholder="72.4"
            suffix="kg"
            error={error}
            autoFocus
          />
          <View className="gap-2">
            <Button title="Guardar" haptic loading={mutation.isPending} onPress={submit} />
            <Button title="Cancelar" variant="ghost" onPress={close} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
