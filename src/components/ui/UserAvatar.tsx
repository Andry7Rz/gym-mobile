import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { getAvatarById } from '../../constants/avatars';
import { useAuthStore } from '../../store/auth.store';
import { useThemeColors, useThemeStore } from '../../store/theme.store';
import { triggerHaptic } from '../../utils/haptics';

type UserAvatarProps = {
  size?: number;
  avatarId?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
};

function computeInitials(
  firstName?: string | null,
  lastName?: string | null,
  fullName?: string | null,
): string {
  const first = firstName?.trim() ?? '';
  const last = lastName?.trim() ?? '';
  if (first || last) {
    const a = first[0] ?? '';
    const b = last[0] ?? (first.length > 1 ? first[1] : '');
    return `${a}${b}`.toUpperCase() || 'U';
  }
  const parts = (fullName ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return 'U';
}

export function UserAvatar({
  size = 40,
  avatarId,
  firstName,
  lastName,
  fullName,
}: UserAvatarProps) {
  const mode = useThemeStore((s) => s.mode);
  const themeColors = useThemeColors();
  const preset = getAvatarById(avatarId);

  if (preset) {
    const Icon = preset.icon;
    const bg = mode === 'dark' ? preset.bgDark : preset.bgLight;
    const fg = mode === 'dark' ? preset.fgDark : preset.fgLight;
    const ring = mode === 'dark' ? preset.ringDark : preset.ringLight;

    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
          borderColor: ring,
          borderWidth: 1.5,
        }}
        className="items-center justify-center"
      >
        <Icon size={Math.round(size * 0.46)} color={fg} strokeWidth={2.2} />
      </View>
    );
  }

  const initials = computeInitials(firstName, lastName, fullName);

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.5,
      }}
      className="items-center justify-center border-accent/35 bg-accent/15 dark:border-dark-accent/40 dark:bg-dark-accent/20"
    >
      <Text
        style={{
          fontSize: Math.max(12, Math.round(size * 0.36)),
          color: themeColors.accent,
        }}
        className="font-bold tracking-tight"
      >
        {initials}
      </Text>
    </View>
  );
}

/** Hueco que reserva el sitio de los botones flotantes (Configuración + Perfil) en las cabeceras. */
export function ProfileCornerSpacer() {
  return <View className="h-11 w-[94px]" />;
}

type ProfileHref = '/(client)/profile' | '/(trainer)/profile' | '/(admin)/profile';
type SettingsHref = '/(client)/settings' | '/(trainer)/settings' | '/(admin)/settings';

export function ProfileCornerButton({
  href,
}: {
  href?: ProfileHref;
} = {}) {
  const user = useAuthStore((s) => s.user);
  const targetHref: ProfileHref =
    href ??
    (user?.role_code === 'ADM'
      ? '/(admin)/profile'
      : user?.role_code === 'TRN'
        ? '/(trainer)/profile'
        : '/(client)/profile');

  const handlePress = () => {
    triggerHaptic('selection');
    router.push(targetHref);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Abrir mi perfil"
      hitSlop={6}
      onPress={handlePress}
      className="h-11 w-11 items-center justify-center rounded-full active:scale-95 active:opacity-80"
    >
      <UserAvatar
        size={40}
        avatarId={user?.avatar_id}
        firstName={user?.first_name}
        lastName={user?.last_name}
      />
    </Pressable>
  );
}

export function HeaderCornerActions({
  profileHref,
  settingsHref,
}: {
  profileHref?: ProfileHref;
  settingsHref?: SettingsHref;
} = {}) {
  const user = useAuthStore((s) => s.user);
  const themeColors = useThemeColors();

  const resolvedSettingsHref: SettingsHref =
    settingsHref ??
    (user?.role_code === 'ADM'
      ? '/(admin)/settings'
      : user?.role_code === 'TRN'
        ? '/(trainer)/settings'
        : '/(client)/settings');

  return (
    <View className="flex-row items-center gap-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Abrir configuración"
        hitSlop={6}
        onPress={() => {
          triggerHaptic('selection');
          router.push(resolvedSettingsHref);
        }}
        className="h-10 w-10 items-center justify-center rounded-full border border-border bg-card active:scale-95 active:opacity-80 dark:border-dark-border dark:bg-dark-card"
      >
        <Settings size={19} color={themeColors.textPrimary} strokeWidth={2} />
      </Pressable>
      <ProfileCornerButton href={profileHref} />
    </View>
  );
}
