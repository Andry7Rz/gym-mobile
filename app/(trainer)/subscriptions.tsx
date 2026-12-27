import { Text, View } from 'react-native';
import { AlertTriangle, CheckCircle2, CreditCard, Wallet } from 'lucide-react-native';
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
        <View className="flex-row">
          <StatCard label="Ingresos del mes" value="--" icon={<Wallet size={18} color={c.accent} />} />
        </View>

        <View className="gap-4 rounded-2xl border border-dashed border-border px-6 py-8 dark:border-dark-border">
          <Text className="text-lg font-bold text-primary dark:text-dark-primary">Suscripciones</Text>
          <View className="items-center gap-4 py-2">
            <View className="h-16 w-16 items-center justify-center rounded-2xl bg-accent/10 dark:bg-dark-accent/15">
              <CreditCard size={28} color={c.accent} />
            </View>
            <View className="items-center gap-1.5">
              <Text className="text-center text-lg font-bold text-primary dark:text-dark-primary">
                Sin suscripciones activas
              </Text>
              <Text className="text-center text-sm leading-5 text-secondary dark:text-dark-secondary">
                Cuando tus clientes se suscriban verás aquí su estado de pago y próximos vencimientos.
              </Text>
            </View>
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
}
