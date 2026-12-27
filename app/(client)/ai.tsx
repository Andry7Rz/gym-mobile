import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { HeartPulse, Moon, Salad, Sparkles, Wrench } from 'lucide-react-native';
import { ActionRow } from '../../src/components/ui/ActionRow';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { useThemeColors } from '../../src/store/theme.store';

const TOPICS = [
  { title: 'Técnica de ejercicios', description: 'Postura, rango y errores comunes', Icon: Wrench },
  { title: 'Recuperación', description: 'Descanso, sueño y fatiga', Icon: Moon },
  { title: 'Nutrición básica', description: 'Hábitos para tu objetivo', Icon: Salad },
  { title: 'Lesiones y molestias', description: 'Cómo adaptar tu entreno', Icon: HeartPulse },
] as const;

export default function ClientAiScreen() {
  const c = useThemeColors();

  return (
    <ScreenContainer scroll>
      <ScreenHeader
        eyebrow="GymLab IA"
        title="Asistente"
        subtitle="Tu coach de bolsillo para dudas de entrenamiento."
      />

      <View className="gap-5">
        <Card className="gap-4 border-accent/30 bg-accent/5 dark:border-dark-accent/30 dark:bg-dark-accent/10">
          <View className="flex-row items-center justify-between">
            <View className="h-12 w-12 items-center justify-center rounded-xl bg-accent dark:bg-dark-accent">
              <Sparkles size={24} color={c.accentForeground} />
            </View>
            <Badge label="Próximamente" tone="accent" />
          </View>
          <View className="gap-1">
            <Text className="text-xl font-bold text-primary dark:text-dark-primary">
              Chatea con tu coach IA
            </Text>
            <Text className="text-sm leading-5 text-secondary dark:text-dark-secondary">
              Pronto podrás hacer preguntas y recibir recomendaciones personalizadas. Mientras tanto,
              configura tus preferencias para que tu coach te conozca.
            </Text>
          </View>
          <Button
            title="Configurar mi coach"
            haptic
            onPress={() => router.push('/(client)/ai-coach-setup')}
          />
        </Card>

        <View className="gap-3">
          <Text className="text-lg font-bold text-primary dark:text-dark-primary">
            Podrás consultar sobre
          </Text>
          {TOPICS.map(({ title, description, Icon }) => (
            <ActionRow
              key={title}
              icon={<Icon size={22} color={c.accent} />}
              title={title}
              description={description}
              trailing={<Badge label="Pronto" tone="neutral" />}
            />
          ))}
        </View>
      </View>
    </ScreenContainer>
  );
}
