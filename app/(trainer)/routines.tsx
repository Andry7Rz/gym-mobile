import { Text, View } from 'react-native';
import { BookOpen, ClipboardList, Copy, Plus } from 'lucide-react-native';
import { ActionRow } from '../../src/components/ui/ActionRow';
import { Badge } from '../../src/components/ui/Badge';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { useThemeColors } from '../../src/store/theme.store';

export default function TrainerRoutinesScreen() {
  const c = useThemeColors();
  const soon = <Badge label="Pronto" tone="neutral" />;

  return (
    <ScreenContainer scroll>
      <ScreenHeader
        eyebrow="Biblioteca"
        title="Rutinas"
        subtitle="Crea plantillas y asígnalas a tus clientes."
      />

      <View className="gap-5">
        <View className="gap-3">
          <ActionRow
            icon={<Plus size={22} color={c.accent} />}
            title="Nueva rutina"
            description="Diseña una rutina desde cero"
            trailing={soon}
          />
          <ActionRow
            icon={<Copy size={22} color={c.accent} />}
            title="Plantillas"
            description="Reutiliza y duplica tus programas"
            trailing={soon}
          />
          <ActionRow
            icon={<BookOpen size={22} color={c.accent} />}
            title="Catálogo de ejercicios"
            description="Explora ejercicios por grupo muscular"
            trailing={soon}
          />
        </View>

        <View className="gap-3">
          <Text className="text-lg font-bold text-primary dark:text-dark-primary">Mis rutinas</Text>
          <EmptyState
            icon={<ClipboardList size={28} color={c.accent} />}
            title="Todavía no tienes rutinas"
            description="Tus plantillas y asignaciones a clientes aparecerán aquí cuando esta sección esté activa."
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
