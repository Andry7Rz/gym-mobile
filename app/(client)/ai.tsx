import { Text, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { Badge } from '../../src/components/ui/Badge';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { useThemeColors } from '../../src/store/theme.store';

export default function ClientAiScreen() {
  const themeColors = useThemeColors();

  return (
    <ScreenContainer scroll>
      <View className="mb-5 gap-1">
        <Text className="text-2xl font-bold text-primary dark:text-dark-primary">Asistente IA</Text>
        <Text className="text-sm text-secondary dark:text-dark-secondary">
          Resuelve dudas sobre técnica, recuperación y entrenamiento.
        </Text>
      </View>

      <Card className="gap-3">
        <View className="flex-row items-center justify-between">
          <View className="h-10 w-10 items-center justify-center rounded-lg bg-accent/10 dark:bg-dark-accent/15">
            <Sparkles size={20} color={themeColors.accent} />
          </View>
          <Badge label="Fase 3" tone="neutral" />
        </View>
        <Text className="text-lg font-semibold text-primary dark:text-dark-primary">
          Consultas con inteligencia artificial
        </Text>
        <Text className="text-sm text-secondary dark:text-dark-secondary">
          En la siguiente fase podrás chatear con el asistente y consultar tu historial de
          recomendaciones.
        </Text>
      </Card>
    </ScreenContainer>
  );
}
