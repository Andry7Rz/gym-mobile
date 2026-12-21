import { Text, View } from 'react-native';
import { Users } from 'lucide-react-native';
import { Badge } from '../../src/components/ui/Badge';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { useAuthStore } from '../../src/store/auth.store';
import { useThemeColors } from '../../src/store/theme.store';

export default function TrainerClientsScreen() {
  const user = useAuthStore((state) => state.user);
  const themeColors = useThemeColors();

  return (
    <ScreenContainer scroll>
      <View className="mb-5 gap-1">
        <Text className="text-2xl font-bold text-primary dark:text-dark-primary">Clientes</Text>
        <Text className="text-sm text-secondary dark:text-dark-secondary">
          {user ? `Panel de ${user.first_name}. ` : ''}Gestiona tus clientes activos y solicitudes.
        </Text>
      </View>

      <Card className="gap-3">
        <View className="flex-row items-center justify-between">
          <View className="h-10 w-10 items-center justify-center rounded-lg bg-accent/10 dark:bg-dark-accent/15">
            <Users size={20} color={themeColors.accent} />
          </View>
          <Badge label="Fase 4" tone="neutral" />
        </View>
        <Text className="text-lg font-semibold text-primary dark:text-dark-primary">
          Clientes e invitaciones
        </Text>
        <Text className="text-sm text-secondary dark:text-dark-secondary">
          Aquí administrarás tu código de invitación, solicitudes pendientes y seguimiento de
          clientes.
        </Text>
      </Card>
    </ScreenContainer>
  );
}
