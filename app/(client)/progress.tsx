import { View } from 'react-native';
import { TrendingUp } from 'lucide-react-native';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { useThemeColors } from '../../src/store/theme.store';

export default function ClientProgressScreen() {
  const c = useThemeColors();

  return (
    <ScreenContainer scroll>
      <ScreenHeader
        eyebrow="Evolución"
        title="Progreso"
        subtitle="Métricas, marcas personales e historial de sesiones."
      />
      <View>
        <EmptyState
          icon={<TrendingUp size={28} color={c.accent} />}
          title="Tu evolución, en un solo lugar"
          description="Pronto verás aquí tu progreso de cargas, volumen semanal e historial completo de entrenamientos."
        />
      </View>
    </ScreenContainer>
  );
}
