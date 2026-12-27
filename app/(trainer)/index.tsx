import { Pressable, Share, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Inbox, Share2, UserCheck, UserPlus, Users } from 'lucide-react-native';
import { Avatar } from '../../src/components/ui/Avatar';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { ScreenContainer } from '../../src/components/ui/ScreenContainer';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { StatCard } from '../../src/components/ui/StatCard';
import { useAuthStore } from '../../src/store/auth.store';
import { useThemeColors } from '../../src/store/theme.store';

export default function TrainerClientsScreen() {
  const user = useAuthStore((state) => state.user);
  const c = useThemeColors();
  const inviteCode = user?.trainer_profile?.invite_code ?? null;
  const fullName = user ? `${user.first_name} ${user.last_name}` : 'Entrenador';

  const shareCode = () => {
    if (!inviteCode) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    Share.share({
      message: `Únete a mi equipo en GymLab con mi código de invitación: ${inviteCode}`,
    }).catch(() => undefined);
  };

  return (
    <ScreenContainer scroll>
      <ScreenHeader
        eyebrow="Panel del entrenador"
        title={user ? `Hola, ${user.first_name}` : 'Clientes'}
        subtitle="Gestiona tus clientes y solicitudes."
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ir al perfil"
            onPress={() => {
              Haptics.selectionAsync().catch(() => undefined);
              router.push('/(trainer)/profile');
            }}
            className="active:opacity-80"
          >
            <Avatar name={fullName} size={48} />
          </Pressable>
        }
      />

      <View className="gap-5">
        {/* Código de invitación */}
        <Card className="gap-4 border-accent/30 bg-accent/5 dark:border-dark-accent/30 dark:bg-dark-accent/10">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <UserPlus size={18} color={c.accent} />
              <Text className="text-xs font-semibold uppercase tracking-wider text-secondary dark:text-dark-secondary">
                Tu código de invitación
              </Text>
            </View>
            <Badge label={inviteCode ? 'Activo' : 'No disponible'} tone={inviteCode ? 'success' : 'neutral'} />
          </View>
          <Text
            selectable
            style={{ fontVariant: ['tabular-nums'] }}
            className="text-4xl font-extrabold tracking-widest text-primary dark:text-dark-primary"
          >
            {inviteCode ?? '------'}
          </Text>
          <Text className="text-sm leading-5 text-secondary dark:text-dark-secondary">
            Compártelo con tus clientes para que te encuentren y soliciten entrenar contigo.
          </Text>
          <Button
            title="Compartir código"
            haptic
            disabled={!inviteCode}
            onPress={shareCode}
          />
        </Card>

        {/* Resumen */}
        <View className="flex-row gap-3">
          <StatCard
            label="Activos"
            value="--"
            icon={<UserCheck size={18} color={c.accent} />}
          />
          <StatCard
            label="Solicitudes"
            value="--"
            icon={<Inbox size={18} color={c.accent} />}
          />
        </View>

        {/* Lista */}
        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-bold text-primary dark:text-dark-primary">Mis clientes</Text>
            <Pressable hitSlop={8} onPress={shareCode} disabled={!inviteCode}>
              <View className="flex-row items-center gap-1.5">
                <Share2 size={14} color={c.accent} />
                <Text className="text-sm font-semibold text-accent dark:text-dark-accent">Invitar</Text>
              </View>
            </Pressable>
          </View>
          <EmptyState
            icon={<Users size={28} color={c.accent} />}
            title="Aún no hay clientes"
            description="Cuando alguien use tu código de invitación, su solicitud aparecerá aquí para que la apruebes."
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
