import { Text, View } from 'react-native';
import { Dumbbell } from 'lucide-react-native';
import { Badge } from '../../src/components/ui/Badge';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { useAuthStore } from '../../src/store/auth.store';
import { useThemeColors } from '../../src/store/theme.store';

export default function ClientTodayScreen() {
  const user = useAuthStore((state) => state.user);
  const themeColors = useThemeColors();

  return (
    <ScreenContainer scroll>
      <View className="mb-5 gap-1">
        <Text className="text-2xl font-bold text-primary dark:text-dark-primary">
          Hola{user ? `, ${user.first_name}` : ''}
        </Text>
        <Text className="text-sm text-secondary dark:text-dark-secondary">
          Tu resumen de entrenamiento de hoy.
        </Text>
      </View>

      <Card className="gap-3">
        <View className="flex-row items-center justify-between">
          <View className="h-10 w-10 items-center justify-center rounded-lg bg-accent/10 dark:bg-dark-accent/15">
            <Dumbbell size={20} color={themeColors.accent} />
          </View>
          <Badge label="Fase 3" tone="neutral" />
        </View>
        <Text className="text-lg font-semibold text-primary dark:text-dark-primary">
          Rutina activa y modo entrenamiento
        </Text>
        <Text className="text-sm text-secondary dark:text-dark-secondary">
          Aquí verás tu rutina asignada, el código de vinculación con tu entrenador y el registro
          de sesiones.
        </Text>
      </Card>
    </ScreenContainer>
  );
}
