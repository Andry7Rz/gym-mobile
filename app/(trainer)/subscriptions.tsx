import { Text, View } from 'react-native';
import { CreditCard } from 'lucide-react-native';
import { Badge } from '../../src/components/ui/Badge';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { useThemeColors } from '../../src/store/theme.store';

export default function TrainerSubscriptionsScreen() {
  const themeColors = useThemeColors();

  return (
    <ScreenContainer scroll>
      <View className="mb-5 gap-1">
        <Text className="text-2xl font-bold text-primary dark:text-dark-primary">Pagos</Text>
        <Text className="text-sm text-secondary dark:text-dark-secondary">
          Control de mensualidades y estados de suscripción.
        </Text>
      </View>

      <Card className="gap-3">
        <View className="flex-row items-center justify-between">
          <View className="h-10 w-10 items-center justify-center rounded-lg bg-accent/10 dark:bg-dark-accent/15">
            <CreditCard size={20} color={themeColors.accent} />
          </View>
          <Badge label="Fase 4" tone="neutral" />
        </View>
        <Text className="text-lg font-semibold text-primary dark:text-dark-primary">
          Gestión de mensualidades
        </Text>
        <Text className="text-sm text-secondary dark:text-dark-secondary">
          Aquí llevarás el control de renovaciones, pagos recibidos y vencimientos de clientes.
        </Text>
      </Card>
    </ScreenContainer>
  );
}
