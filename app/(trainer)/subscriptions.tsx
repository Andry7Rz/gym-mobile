import { Text, View } from 'react-native';
import { AlertTriangle, CheckCircle2, CreditCard, Wallet } from 'lucide-react-native';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { StatCard } from '../../src/components/ui/StatCard';
import { useThemeColors } from '../../src/store/theme.store';

export default function TrainerSubscriptionsScreen() {
  const c = useThemeColors();

  return (
    <ScreenContainer scroll>
      <ScreenHeader
        eyebrow="Finanzas"
        title="Pagos"
        subtitle="Mensualidades, renovaciones y vencimientos."
      />

      <View className="gap-5">
        <View className="flex-row gap-3">
          <StatCard label="Al día" value="--" icon={<CheckCircle2 size={18} color={c.success} />} />
          <StatCard label="Por vencer" value="--" icon={<AlertTriangle size={18} color={c.warning} />} />
        </View>
        <StatCard label="Ingresos del mes" value="--" icon={<Wallet size={18} color={c.accent} />} />

        <View className="gap-3">
          <Text className="text-lg font-bold text-primary dark:text-dark-primary">Suscripciones</Text>
          <EmptyState
            icon={<CreditCard size={28} color={c.accent} />}
            title="Sin suscripciones activas"
            description="Cuando tus clientes se suscriban verás aquí su estado de pago y próximos vencimientos."
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
