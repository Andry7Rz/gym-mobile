import { useState } from 'react';
import { Text, View } from 'react-native';
import { Badge } from '../src/components/ui/Badge';
import { Button } from '../src/components/ui/Button';
import { Card } from '../src/components/ui/Card';
import { Input } from '../src/components/ui/Input';
import { ScreenContainer } from '../src/components/ui/ScreenContainer';

export default function DesignSystemPreview() {
  const [value, setValue] = useState('');

  return (
    <ScreenContainer scroll>
      <Text className="mb-1 text-3xl font-bold text-primary">Gym Mobile</Text>
      <Text className="mb-6 text-base text-secondary">Design System · verificación base</Text>

      <Card className="mb-4 gap-3">
        <View className="flex-row items-center justify-between">
          <Text className="text-lg font-semibold text-primary">Press de banca</Text>
          <Badge label="Activo" tone="success" />
        </View>
        <Text className="text-sm text-secondary">Última sesión</Text>
        <Text className="text-2xl font-bold text-primary" style={{ fontVariant: ['tabular-nums'] }}>
          82.5 kg × 8
        </Text>
      </Card>

      <View className="gap-4">
        <Input
          label="Peso (kg)"
          placeholder="0.0"
          keyboardType="decimal-pad"
          value={value}
          onChangeText={setValue}
        />
        <Button title="Continuar" onPress={() => undefined} />
      </View>
    </ScreenContainer>
  );
}
